-- Manejo de los vehículos (lo usan el jugador en su cliente y los bots en el servidor).
-- Cada vehículo tiene 4 ruedas con bisagra motorizada y 2 bisagras de dirección en las delanteras.
local Drive = {}

local MAX_STEER = math.rad(32)
local flipTimers = setmetatable({}, { __mode = "k" })

local function hinge(model, name)
	local h = model:FindFirstChild(name, true)
	return h
end

-- aplica acelerador (-1..1) y dirección (-1..1); llamar cada frame desde quien es dueño de la física
function Drive.apply(model, throttle, steer, dt)
	local chassis = model.PrimaryPart
	if not chassis or model:GetAttribute("Dead") or model:GetAttribute("Frozen") then return end
	local spd = model:GetAttribute("Speed") or 80
	local acc = model:GetAttribute("Accel") or 60
	local r = model:GetAttribute("WheelR") or 2
	local now = workspace:GetServerTimeNow()
	local boost = (model:GetAttribute("BoostUntil") or 0) > now
	local slow = (model:GetAttribute("SlowUntil") or 0) > now
	local mult = (boost and 1.45 or 1) * (slow and 0.55 or 1)

	-- velocidad hacia adelante (el frente del vehículo es -Z)
	local fwd = chassis.CFrame.LookVector
	local vel = chassis.AssemblyLinearVelocity
	local vf = vel:Dot(fwd)

	local target = throttle * spd * mult
	if throttle < 0 then target = throttle * spd * 0.45 end -- marcha atrás más lenta
	local ang = -target / r
	local torque = 4e5 * (model:GetAttribute("Mass") or 1)
	-- sin acelerador: rueda libre con algo de freno de motor
	if math.abs(throttle) < 0.05 then
		ang = -vf * 0.92 / r
		torque = 6e4 * (model:GetAttribute("Mass") or 1)
	end
	for _, n in ipairs({ "MotorFL", "MotorFR", "MotorRL", "MotorRR" }) do
		local h = hinge(model, n)
		if h then
			h.AngularVelocity = ang
			h.MotorMaxTorque = torque
			h.MotorMaxAcceleration = (acc * mult * 2.2) / r
		end
	end
	-- dirección: gira menos a alta velocidad para que no vuelque
	local turnScale = math.clamp(1.15 - math.abs(vf) / (spd * 1.6), 0.45, 1)
	local angle = -steer * MAX_STEER * turnScale * math.deg(1)
	for _, n in ipairs({ "SteerL", "SteerR" }) do
		local h = hinge(model, n)
		if h then h.TargetAngle = angle end
	end

	-- ayuda de giro (los vehículos de juego giran más que los de verdad)
	local turn = model:GetAttribute("Turn") or 2
	if math.abs(steer) > 0.05 and math.abs(vf) > 4 then
		local yaw = -steer * turn * 0.55 * math.sign(vf) * math.clamp(math.abs(vf) / 30, 0.3, 1)
		local av = chassis.AssemblyAngularVelocity
		local up = chassis.CFrame.UpVector
		local cur = av:Dot(up)
		chassis.AssemblyAngularVelocity = av + up * ((yaw - cur) * math.clamp(dt * 6, 0, 1))
	end

	-- enderezarse solo si quedó volcado
	local tilt = chassis.CFrame.UpVector.Y
	local flipT = flipTimers[model] or 0
	if tilt < 0.35 and vel.Magnitude < 12 then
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
	if boost then
		local m = chassis.AssemblyMass
		chassis:ApplyImpulse(fwd * m * 55 * dt)
	end
end

return Drive
