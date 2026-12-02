-- Manejo de los vehículos (lo usan el jugador en su cliente y los bots en el servidor).
-- Cada vehículo tiene 4 ruedas con bisagra motorizada y 2 bisagras de dirección en las delanteras.
local Drive = {}

local MAX_STEER = math.rad(32)
local flipTimers = setmetatable({}, { __mode = "k" })
local drifts = setmetatable({}, { __mode = "k" }) -- derrape de cada kart: { dir, charge }
local smooth = setmetatable({}, { __mode = "k" }) -- acelerador y dirección suavizados (teclado → analógico)

-- nivel del derrape (0 nada, 1 azul, 2 naranja, 3 morado) para las chispas
function Drive.driftLevel(model)
	local d = drifts[model]
	if not d then return 0 end
	local c = d.charge
	return c > 3.1 and 3 or (c > 1.8 and 2 or (c > 0.9 and 1 or 0)), d.dir
end

local function hinge(model, name)
	local h = model:FindFirstChild(name, true)
	return h
end

-- aplica acelerador (-1..1) y dirección (-1..1); llamar cada frame desde quien es dueño de la física
function Drive.apply(model, throttle, steer, dt, drift)
	local chassis = model.PrimaryPart
	if not chassis or model:GetAttribute("Dead") or model:GetAttribute("Frozen") then return end
	-- entradas suaves: la dirección entra y vuelve al centro con un poco de recorrido, el acelerador sube progresivo
	do
		local st0 = smooth[model]
		if not st0 then st0 = { th = 0, st = 0 } smooth[model] = st0 end
		local kart = model:GetAttribute("Kart")
		local rs = (math.abs(steer) < math.abs(st0.st) or steer * st0.st < 0) and (kart and 9 or 16) or (kart and 5.5 or 11)
		st0.st += (steer - st0.st) * math.clamp(dt * rs, 0, 1)
		local rt = (throttle * st0.th < 0 or math.abs(throttle) < math.abs(st0.th)) and 10 or 4
		st0.th += (throttle - st0.th) * math.clamp(dt * rt, 0, 1)
		steer, throttle = st0.st, st0.th
	end
	local spd = model:GetAttribute("Speed") or 80
	local acc = model:GetAttribute("Accel") or 60
	local r = model:GetAttribute("WheelR") or 2
	local now = workspace:GetServerTimeNow()
	local boost = (model:GetAttribute("BoostUntil") or 0) > now
	local slow = (model:GetAttribute("SlowUntil") or 0) > now
	local mult = (boost and 1.42 * (model:GetAttribute("Kick") or 1) or 1) * (slow and 0.55 or 1)

	-- velocidad hacia adelante (el frente del vehículo es -Z)
	local fwd = chassis.CFrame.LookVector
	local vel = chassis.AssemblyLinearVelocity
	local vf = vel:Dot(fwd)

	local target = throttle * spd * mult
	if throttle < 0 then target = throttle * spd * 0.45 end -- marcha atrás más lenta
	local ang = -target / r
	-- fuerza justa para su peso (con demasiada, los karts livianos se paran en dos ruedas y vuelcan)
	local massA = chassis.AssemblyMass
	local torque = massA * acc * mult * r * 5
	-- sin acelerador: rueda libre con algo de freno de motor
	if math.abs(throttle) < 0.05 then
		ang = -vf * 0.92 / r
		torque = massA * acc * r * 0.8
	end
	local isKartA = model:GetAttribute("Kart")
	for _, n in ipairs({ "MotorFL", "MotorFR", "MotorRL", "MotorRR" }) do
		local h = hinge(model, n)
		if h then
			if isKartA then
				-- en los karts las ruedas solo giran a la par (el empuje es directo, más abajo)
				h.AngularVelocity = -vf / r
				h.MotorMaxTorque = massA * r * 3
				h.MotorMaxAcceleration = 200
			else
				h.AngularVelocity = ang
				h.MotorMaxTorque = torque
				h.MotorMaxAcceleration = (acc * mult * 2.2) / r
			end
		end
	end
	-- derrape (karts): giro cerrado mientras se carga el mini turbo; al soltar, sale disparado
	local turn = model:GetAttribute("Turn") or 2
	local d = drifts[model]
	if drift and math.abs(vf) > spd * 0.3 and (d or math.abs(steer) > 0.25) then
		if not d then
			d = { dir = steer > 0 and 1 or -1, charge = 0 }
			drifts[model] = d
		end
		-- dirección: siempre hacia el lado del derrape, más o menos cerrado
		local k = math.clamp(0.55 + 0.6 * steer * d.dir, 0.2, 1.3)
		steer = d.dir * k
		d.charge += dt * (model:GetAttribute("MiniMul") or 1) * (k > 0.9 and 1.25 or 0.8)
		turn *= 1.35
	elseif d then
		drifts[model] = nil
		local c = d.charge
		local tm = model:GetAttribute("TurboMul") or 1
		local dur = c > 3.1 and 2.1 or (c > 1.8 and 1.25 or (c > 0.9 and 0.75 or 0))
		if dur > 0 then
			model:SetAttribute("BoostUntil", math.max(model:GetAttribute("BoostUntil") or 0, now + dur * tm))
			model:SetAttribute("MiniLevel", c > 3.1 and 3 or (c > 1.8 and 2 or 1))
			model:SetAttribute("MiniAt", now)
		end
	end
	-- dirección: gira menos a alta velocidad para que no vuelque
	local isKart = model:GetAttribute("Kart")
	local turnScale = math.clamp(1.15 - math.abs(vf) / (spd * 1.6), isKart and 0.45 or 0.6, 1)
	local angle = -steer * MAX_STEER * turnScale * math.deg(1)
	for _, n in ipairs({ "SteerL", "SteerR" }) do
		local h = hinge(model, n)
		if h then h.TargetAngle = angle end
	end

	-- ayuda de giro (los vehículos de juego giran más que los de verdad)
	-- (los de combate giran más vivo, incluso casi parados, y sueltan el giro al soltar la tecla)
	local grounded = chassis.CFrame.UpVector.Y > 0.75 and math.abs(vel.Y) < 10
	if isKart then
		-- manejo arcade como en la web: el kart va hacia donde apunta; acelera, frena y gira de forma directa
		local rp = RaycastParams.new()
		rp.FilterType = Enum.RaycastFilterType.Exclude
		rp.FilterDescendantsInstances = { model }
		local onGround = workspace:Raycast(chassis.Position, -chassis.CFrame.UpVector * (chassis.Size.Y / 2 + (model:GetAttribute("WheelR") or 2) * 2 + 2.5), rp)
		local up = onGround and onGround.Normal or Vector3.yAxis
		local fwdF = (fwd - up * fwd:Dot(up))
		fwdF = fwdF.Magnitude > 0.05 and fwdF.Unit or fwd
		local rightF = fwdF:Cross(up).Unit
		local v0 = vel:Dot(fwdF)
		local want = (throttle >= 0) and (throttle * spd * mult) or (throttle * spd * 0.45)
		local rate
		if math.abs(throttle) < 0.05 then
			rate = acc * 0.45 -- rueda libre
		elseif want * v0 < 0 or math.abs(want) < math.abs(v0) then
			rate = acc * 2.6 -- freno
		else
			rate = acc * mult * (v0 < spd * 0.5 and 1.25 or 0.8)
		end
		local v1 = v0 + math.clamp(want - v0, -rate * dt, rate * dt)
		if onGround then
			local grip = (model:GetAttribute("Grip") or 1)
			local vr = vel:Dot(rightF)
			local keep = drift and 0.985 or (1 - math.clamp(dt * 10 * grip, 0, 0.6))
			chassis.AssemblyLinearVelocity = fwdF * v1 + rightF * (vr * keep) + up * math.min(vel:Dot(up), 30)
		end
		-- giro: directo y proporcional a la velocidad (parado no gira)
		local av = chassis.AssemblyAngularVelocity
		local upC = chassis.CFrame.UpVector
		local cur = av:Dot(upC)
		local spdK = math.clamp(math.abs(v1) / 14, math.abs(throttle) > 0.05 and 0.55 or 0, 1)
		local yawWant = -steer * turn * 1.05 * spdK * (v1 >= 0 and 1 or -1)
		if not onGround then yawWant = cur end
		chassis.AssemblyAngularVelocity = av + upC * ((yawWant - cur) * math.clamp(dt * 14, 0, 1))
	elseif grounded and math.abs(vf) > 1.5 then
		local yaw = -steer * turn * 0.9 * math.sign(vf) * math.clamp(math.abs(vf) / 16, 0.4, 1)
		local av = chassis.AssemblyAngularVelocity
		local up = chassis.CFrame.UpVector
		local cur = av:Dot(up)
		chassis.AssemblyAngularVelocity = av + up * ((yaw - cur) * math.clamp(dt * (math.abs(steer) > 0.05 and 10 or 7), 0, 1))
	end
	-- agarre lateral: el vehículo va hacia donde apunta en vez de patinar de costado
	if not isKart and grounded then
		local right = chassis.CFrame.RightVector
		local vr = vel:Dot(right)
		local grip = (model:GetAttribute("Grip") or 1) * 6
		chassis.AssemblyLinearVelocity = vel - right * vr * math.clamp(dt * grip, 0, 0.5)
	end

	-- estabilidad: lleva suave el cabeceo y el vuelco hacia "derecho" (más en los karts) para que no den vueltas
	do
		local up = chassis.CFrame.UpVector
		local axis = up:Cross(Vector3.yAxis)
		local av = chassis.AssemblyAngularVelocity
		local keep = up * av:Dot(up)
		local rest = av - keep
		local target = axis * (model:GetAttribute("Kart") and 5 or 4)
		local a = math.clamp(dt * (model:GetAttribute("Kart") and 11 or 6), 0, 1)
		chassis.AssemblyAngularVelocity = keep + rest:Lerp(target, a)
	end
	-- enderezarse solo si quedó volcado
	local tilt = chassis.CFrame.UpVector.Y
	local flipT = flipTimers[model] or 0
	if tilt < 0.35 then
		flipT += dt
		if flipT > 1.6 then
			flipT = 0
			local pos = chassis.Position + Vector3.new(0, 6, 0)
			local look = Vector3.new(fwd.X, 0, fwd.Z)
			if look.Magnitude < 0.1 then look = Vector3.new(0, 0, -1) end
			model:PivotTo(CFrame.lookAt(pos, pos + look))
			chassis.AssemblyLinearVelocity = Vector3.zero
			chassis.AssemblyAngularVelocity = Vector3.zero
		end
	else
		flipT = 0
	end
	flipTimers[model] = flipT

	-- nitro: empujón extra hacia adelante
	if boost and not isKart then
		local m = chassis.AssemblyMass
		chassis:ApplyImpulse(fwd * m * 55 * dt)
	end
end

return Drive
