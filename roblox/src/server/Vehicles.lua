-- Construye los vehículos de Destrucción: chasis con física (4 ruedas motorizadas y dirección),
-- encima la carrocería 3D del juego web (ServerStorage.AethraModelos.<id>) y su etiqueta de vida.
-- Si falta el modelo 3D, se arma una carrocería con piezas básicas.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")
local Config = require(ReplicatedStorage.Aethra.Config)
local S = Config.S

local Vehicles = {}
local PhysicsService = game:GetService("PhysicsService")
pcall(function()
	PhysicsService:RegisterCollisionGroup("Pilotos")
	PhysicsService:CollisionGroupSetCollidable("Pilotos", "Default", false)
	PhysicsService:CollisionGroupSetCollidable("Pilotos", "Pilotos", false)
end)

-- el piloto sentado no choca con nada ni pesa (si no, sus pies frenan el kart contra el suelo)
function Vehicles.pilot(char, on)
	if not char then return end
	for _, p in ipairs(char:GetDescendants()) do
		if p:IsA("BasePart") then
			p.CollisionGroup = on and "Pilotos" or "Default"
			p.Massless = on
		end
	end
end

local function part(props)
	local p = Instance.new("Part")
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for k, v in pairs(props) do
		p[k] = v
	end
	return p
end

local function weld(a, b)
	local w = Instance.new("WeldConstraint")
	w.Part0 = a
	w.Part1 = b
	w.Parent = a
	return w
end

local function visualOnly(p)
	p.Anchored = false
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.Massless = true
	p.CastShadow = true
end

local function deco(model, chassis, size, offset, color, material)
	local p = part({ Size = size, CFrame = chassis.CFrame * offset, Color = color, Material = material or Enum.Material.Metal })
	visualOnly(p)
	p.Parent = model
	weld(chassis, p)
	return p
end

local function attachment(parent, cf, name)
	local a = Instance.new("Attachment")
	a.Name = name or "A"
	a.CFrame = cf
	a.Parent = parent
	return a
end

local function makeTag(chassis, label, h)
	-- etiqueta discreta: mide en studs (se achica con la distancia) y se oculta lejos
	local bb = Instance.new("BillboardGui")
	bb.Name = "Tag"
	bb.Size = UDim2.new(6, 0, 1.15, 0)
	bb.StudsOffset = Vector3.new(0, h, 0)
	bb.MaxDistance = 130
	bb.LightInfluence = 0
	bb.Adornee = chassis
	local name = Instance.new("TextLabel")
	name.Name = "Name"
	name.BackgroundTransparency = 1
	name.Size = UDim2.fromScale(1, 0.62)
	name.Font = Enum.Font.GothamBold
	name.TextScaled = true
	name.TextColor3 = Color3.fromRGB(245, 245, 245)
	name.TextStrokeTransparency = 0.55
	name.TextTransparency = 0.08
	name.Text = label
	name.Parent = bb
	local bar = Instance.new("Frame")
	bar.Name = "Bar"
	bar.AnchorPoint = Vector2.new(0.5, 0)
	bar.Position = UDim2.fromScale(0.5, 0.72)
	bar.Size = UDim2.fromScale(0.62, 0.16)
	bar.BackgroundColor3 = Color3.fromRGB(20, 16, 16)
	bar.BackgroundTransparency = 0.25
	bar.BorderSizePixel = 0
	bar.Parent = bb
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(1, 0)
	corner.Parent = bar
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = Color3.fromRGB(90, 220, 90)
	fill.BorderSizePixel = 0
	fill.Parent = bar
	corner:Clone().Parent = fill
	bb.Parent = chassis
end

function Vehicles.updateTag(model)
	local chassis = model.PrimaryPart
	if not chassis then return end
	local tag = chassis:FindFirstChild("Tag")
	if not tag then return end
	local f = math.clamp((model:GetAttribute("HP") or 0) / (model:GetAttribute("MaxHP") or 1), 0, 1)
	tag.Bar.Fill.Size = UDim2.fromScale(f, 1)
	tag.Bar.Fill.BackgroundColor3 = f > 0.5 and Color3.fromRGB(90, 220, 90)
		or (f > 0.25 and Color3.fromRGB(240, 200, 60) or Color3.fromRGB(235, 70, 60))
end

-- carrocería con piezas básicas (solo si no está el modelo 3D)
local function decorate(model, chassis, V, w, h, l)
	local body = V.color
	local dark = Color3.fromRGB(40, 38, 36)
	local steel = Color3.fromRGB(150, 150, 155)
	deco(model, chassis, Vector3.new(w * 0.9, h * 1.6, l * 0.4), CFrame.new(0, h * 1.2, l * 0.05), body, Enum.Material.SmoothPlastic)
	deco(model, chassis, Vector3.new(w * 0.7, h * 0.7, 0.15), CFrame.new(0, h * 1.5, l * 0.05 - l * 0.2 - 0.05), Color3.fromRGB(150, 200, 230), Enum.Material.Glass)
	deco(model, chassis, Vector3.new(w * 1.02, 0.7, 0.8), CFrame.new(0, -h * 0.1, -l / 2 - 0.3), steel, Enum.Material.DiamondPlate)
	for _, sx in ipairs({ -1, 1 }) do
		deco(model, chassis, Vector3.new(0.7, 0.5, 0.2), CFrame.new(sx * w * 0.32, h * 0.1, -l / 2 - 0.05), Color3.fromRGB(255, 240, 190), Enum.Material.Neon)
		deco(model, chassis, Vector3.new(0.3, 0.3, 1.6), CFrame.new(sx * w * 0.3, h * 0.8, l / 2 + 0.2), dark)
	end
end

local function getShell(id, folderName)
	local folder = ServerStorage:FindFirstChild(folderName or "AethraModelos")
	local src = folder and folder:FindFirstChild(id)
	if not src then return nil end
	local shell = src:Clone()
	if not shell:IsA("Model") then
		local m = Instance.new("Model")
		shell.Parent = m
		shell = m
	end
	return shell
end

-- piezas de las mejoras del taller, a la vista (como en la web): placas, escapes y púas
function Vehicles.addUpgrades(model, up)
	if not up then return end
	local b, m, e = up[1] or 0, up[2] or 0, up[3] or 0
	if b + m + e == 0 then return end
	local ch = model.PrimaryPart
	local shell = model:FindFirstChild("Carroceria")
	local cf, size
	if shell then cf, size = shell:GetBoundingBox() else cf, size = ch.CFrame, ch.Size end
	cf = ch.CFrame.Rotation + cf.Position
	local steel = Color3.fromRGB(140, 146, 152)
	local dark = Color3.fromRGB(46, 44, 42)
	local function add(sz, off, col, mat, shape)
		local p = part({ Size = sz, CFrame = cf * off, Color = col, Material = mat or Enum.Material.DiamondPlate })
		if shape then p.Shape = shape end
		visualOnly(p)
		p.Parent = model
		weld(ch, p)
		return p
	end
	-- blindaje: placas a los costados con remaches
	for k = 1, b do
		for _, sx in ipairs({ -1, 1 }) do
			add(Vector3.new(0.35, size.Y * 0.22, size.Z * (0.25 + 0.12 * k)), CFrame.new(sx * (size.X / 2 + 0.1), -size.Y * 0.15 + (k - 2) * size.Y * 0.08, 0), steel)
			add(Vector3.new(0.5, 0.5, 0.5), CFrame.new(sx * (size.X / 2 + 0.3), -size.Y * 0.15 + (k - 2) * size.Y * 0.08, size.Z * 0.1), dark, Enum.Material.Metal, Enum.PartType.Ball)
		end
	end
	-- motor: escapes atrás que echan llamas con el turbo
	for k = 1, m do
		for _, sx in ipairs({ -1, 1 }) do
			local pipe = add(Vector3.new(size.Y * 0.35, 0.9, 0.9), CFrame.new(sx * size.X * (0.12 + 0.1 * k), size.Y * 0.25, size.Z / 2 - 0.4) * CFrame.Angles(0, 0, math.rad(90)) * CFrame.Angles(0, 0, math.rad(-25)), steel, Enum.Material.Metal, Enum.PartType.Cylinder)
			pipe.Name = "Escape"
		end
	end
	-- embestida: púas al frente
	for k = 1, e * 2 + 1 do
		local x = (k - (e + 1)) * size.X / (e * 2 + 2)
		local sp = add(Vector3.new(1.8, 0.7, 0.7), CFrame.new(x, -size.Y * 0.2, -size.Z / 2 - 0.6) * CFrame.Angles(0, math.rad(90), 0), steel, Enum.Material.Metal, Enum.PartType.Cylinder)
		sp.Name = "Pua"
	end
end

-- crea el vehículo V en cf; label = nombre que se ve encima; paint = color opcional
function Vehicles.build(V, cf, label, grip)
	local model = Instance.new("Model")
	model.Name = "Vehiculo_" .. V.id
	local F = V.fit or {}
	local Ls = (F.L or 4.6) * S -- largo en studs

	-- carrocería 3D: se escala al largo del juego web
	local shell = getShell(V.model or V.id, V.folder)
	local Ws, Hs = 2.6 * S, 1.6 * S
	if shell then
		local _, size = shell:GetBoundingBox()
		local k = F.W and (F.W * S / math.max(size.X, 0.01)) or (Ls / math.max(size.Z, 0.01))
		shell:ScaleTo(shell:GetScale() * k)
		_, size = shell:GetBoundingBox()
		Ws, Hs = size.X, size.Y
		if F.W then Ls = size.Z end
	end

	local wheeled = shell and not F.tracks and not F.noWheels
	local r = (wheeled and F.wr or (shell and 0.62 or V.wr)) * S
	local w = math.min(Ws * 0.72, 3.2 * S)
	local h = math.clamp(Hs * 0.28, 1.6, 4)
	local l = Ls * 0.82
	if not shell then
		w, h, l = V.size and V.size.X * S or w, V.size and V.size.Y * S or h, V.size and V.size.Z * S or l
		r = V.wr * S
	end
	local clearance = math.max(0.4, r * 0.55)
	local groundY = -h / 2 - clearance -- altura del suelo vista desde el centro del chasis
	local axleY = groundY + r

	local chassis = part({
		Name = "Chassis",
		Size = Vector3.new(w, h, l),
		CFrame = cf,
		Color = V.color,
		Material = Enum.Material.SmoothPlastic,
		Transparency = shell and 1 or 0,
		CustomPhysicalProperties = PhysicalProperties.new(0.9 * V.mass, 0.3, 0.1, 1, 1),
	})
	chassis.Parent = model
	model.PrimaryPart = chassis

	-- lastre bajo el chasis: centro de gravedad bajo para que no vuelque
	local ballast = part({
		Name = "Ballast",
		Size = Vector3.new(w * 0.8, 0.4, l * 0.8),
		CFrame = cf * CFrame.new(0, -h / 2, 0),
		Transparency = 1,
		CanCollide = false,
		CanTouch = false,
		CanQuery = false,
		CustomPhysicalProperties = PhysicalProperties.new((F.W and 14 or 6) * V.mass, 0.3, 0, 1, 1),
	})
	ballast.Parent = model
	weld(chassis, ballast)

	local seat = Instance.new("VehicleSeat")
	seat.Name = "Seat"
	seat.Size = Vector3.new(2, 1, 2)
	seat.CFrame = cf * CFrame.new(0, h / 2 + 0.5, l * 0.05)
	seat.Transparency = 1
	seat.CanCollide = false
	seat.Massless = true
	seat.MaxSpeed = 0
	seat.Torque = 0
	seat.TurnSpeed = 0
	seat.HeadsUpDisplay = false
	seat.Parent = model

	-- coloca la carrocería: base al nivel del suelo (o un poco más arriba si lleva ruedas aparte)
	if shell then
		local bottom = groundY + (wheeled and math.max(0, (F.wr - (F.wy or 0))) * S * 0.55 or 0)
		local bcf, bsize = shell:GetBoundingBox()
		-- el importador deja el frente del modelo hacia +Z: se gira para que mire a -Z (adelante en Roblox)
		local target = cf * CFrame.new(0, bottom + bsize.Y / 2, 0) * CFrame.Angles(0, math.pi, 0)
		shell:PivotTo(target * bcf:ToObjectSpace(shell:GetPivot()))
		shell.Name = "Carroceria"
		for _, p in ipairs(shell:GetDescendants()) do
			if p:IsA("BasePart") then
				visualOnly(p)
				weld(chassis, p)
			end
		end
		shell.Parent = model
		-- asiento donde va el piloto en la web (altura sobre la base y posición a lo largo; frente en -z)
		if F.seat then
			seat.CFrame = cf * CFrame.new(0, bottom + F.seat[1] * S - 1.4, -F.seat[2] * S)
		end
	end

	weld(chassis, seat)

	local ww = math.max(1.2, r * 0.6) -- ancho de rueda
	local zF, zR = -l * 0.36, l * 0.36
	local xW = w / 2 + ww / 2 + 0.15
	if wheeled then
		zF, zR = -F.zf * S, -F.zr * S
		xW = Ws / 2 - 0.12 * S + (F.out or 0) * S
	elseif shell then
		zF, zR = -Ls * 0.32, Ls * 0.3
		xW = math.max(w / 2 + ww / 2 + 0.2, Ws * 0.36)
	end
	local fr = math.clamp(1.8 * (grip or 1), 0.5, 2)
	local wheelPhys = PhysicalProperties.new(0.7, fr, 0, 4, 1)
	local wheelVisible = not shell or wheeled

	local function makeWheel(name, x, z)
		local wheel = part({
			Name = name,
			Shape = Enum.PartType.Cylinder,
			Size = Vector3.new(ww, r * 2, r * 2),
			CFrame = cf * CFrame.new(x, axleY, z),
			Color = Color3.fromRGB(46, 44, 42),
			Material = Enum.Material.Rubber,
			Transparency = wheelVisible and 0 or 1,
			CustomPhysicalProperties = wheelPhys,
		})
		wheel.Parent = model
		-- la rueda no debe rozar el chasis (si se tocan, frena como un freno de mano)
		local nc = Instance.new("NoCollisionConstraint")
		nc.Part0, nc.Part1 = wheel, chassis
		nc.Parent = wheel
		if wheelVisible then
			local hub = part({ Name = "Hub", Shape = Enum.PartType.Cylinder, Size = Vector3.new(ww + 0.1, r * 1.1, r * 1.1), CFrame = wheel.CFrame, Color = Color3.fromRGB(170, 160, 150), Material = Enum.Material.Metal })
			visualOnly(hub)
			hub.Parent = model
			weld(wheel, hub)
			-- tacos de la rueda
			for i = 0, 13 do
				local a = i / 14 * math.pi * 2
				local t = part({ Name = "Taco", Size = Vector3.new(ww * 1.02, 0.22, r * 0.3), CFrame = wheel.CFrame * CFrame.Angles(a, 0, 0) * CFrame.new(0, r - 0.02, 0), Color = Color3.fromRGB(62, 58, 54), Material = Enum.Material.Rubber })
				visualOnly(t)
				t.Parent = model
				weld(wheel, t)
			end
			if V.id == "pincho" then
				local s = part({ Name = "Spike", Size = Vector3.new(1.4, 0.4, 0.4), CFrame = wheel.CFrame * CFrame.new(x > 0 and ww / 2 + 0.6 or -ww / 2 - 0.6, 0, 0), Color = Color3.fromRGB(210, 210, 215), Material = Enum.Material.Metal })
				visualOnly(s)
				s.Parent = model
				weld(wheel, s)
			end
		end
		return wheel
	end

	local function motor(name, a0, a1)
		local hc = Instance.new("HingeConstraint")
		hc.Name = name
		hc.Attachment0 = a0
		hc.Attachment1 = a1
		hc.ActuatorType = Enum.ActuatorType.Motor
		hc.MotorMaxTorque = 1e5
		hc.AngularVelocity = 0
		hc.Parent = model
		return hc
	end

	for _, info in ipairs({ { "WheelRL", "MotorRL", -1 }, { "WheelRR", "MotorRR", 1 } }) do
		local x = info[3] * xW
		local wheel = makeWheel(info[1], x, zR)
		motor(info[2], attachment(chassis, CFrame.new(x, axleY, zR), info[1] .. "A0"), attachment(wheel, CFrame.new(), "A1"))
	end
	local up = CFrame.Angles(0, 0, math.pi / 2)
	for _, info in ipairs({ { "WheelFL", "MotorFL", "SteerL", -1 }, { "WheelFR", "MotorFR", "SteerR", 1 } }) do
		local sx = info[4]
		local xk = sx * (w / 2 - 0.3)
		local knuckle = part({
			Name = "Knuckle" .. info[3],
			Size = Vector3.new(1, 1, 1),
			CFrame = cf * CFrame.new(xk, axleY, zF),
			Transparency = 1,
			CanCollide = false,
			CanTouch = false,
			CanQuery = false,
			CustomPhysicalProperties = PhysicalProperties.new(10, 0.3, 0, 1, 1),
		})
		knuckle.Parent = model
		local steer = Instance.new("HingeConstraint")
		steer.Name = info[3]
		steer.Attachment0 = attachment(chassis, CFrame.new(xk, axleY, zF) * up, info[3] .. "A0")
		steer.Attachment1 = attachment(knuckle, up, "S1")
		steer.ActuatorType = Enum.ActuatorType.Servo
		-- servo firme pero no exagerado (con fuerza enorme y pieza liviana la dirección tiembla sola)
		steer.ServoMaxTorque = 2.5e5
		steer.AngularSpeed = 5
		pcall(function() steer.AngularResponsiveness = 45 end)
		steer.LimitsEnabled = true
		steer.LowerAngle = -38
		steer.UpperAngle = 38
		steer.Parent = model
		local x = sx * xW
		local wheel = makeWheel(info[1], x, zF)
		motor(info[2], attachment(knuckle, CFrame.new(x - xk, 0, 0), "W0"), attachment(wheel, CFrame.new(), "A1"))
	end

	if not shell then decorate(model, chassis, V, w, h, l) end

	model:SetAttribute("VehicleId", V.id)
	model:SetAttribute("Speed", V.spd * S)
	model:SetAttribute("Accel", V.acc * S)
	model:SetAttribute("Turn", V.turn)
	model:SetAttribute("Grip", grip or 1)
	model:SetAttribute("WheelR", r)
	model:SetAttribute("Mass", V.mass)
	model:SetAttribute("Ram", V.ram)
	model:SetAttribute("MaxHP", V.hp)
	model:SetAttribute("HP", V.hp)
	model:SetAttribute("Weapon", "")
	model:SetAttribute("Charges", 0)
	model:SetAttribute("Label", label)
	model:SetAttribute("TopY", shell and (groundY + Hs) or (h / 2 + 3))
	makeTag(chassis, label, (shell and (groundY + Hs) or h) + 1.6)
	model:AddTag(V.tag or "AethraVehicle")
	if V.up then Vehicles.addUpgrades(model, V.up) end
	-- arma montada arriba (la del arma que lleva; sin arma, una torreta doble como en la web)
	if F.gun and not F.noGun then
		local gy = groundY + (wheeled and math.max(0, (F.wr - (F.wy or 0))) * S * 0.55 or 0) + F.gun[1] * S
		local mount = Instance.new("Attachment")
		mount.Name = "ArmaPunto"
		mount.CFrame = CFrame.new(0, gy, -F.gun[2] * S)
		mount.Parent = chassis
		local width = math.clamp(Ws * 0.45, 3.4, 6.2)
		local function refresh()
			local old = model:FindFirstChild("Arma")
			if old then old:Destroy() end
			local w = model:GetAttribute("Weapon") or ""
			local name = (w ~= "" and ("arma_" .. w)) or "arma_torreta"
			local Scen = require(script.Parent.Scenery)
			local vis = Scen.visual(name, width, true, chassis.CFrame * mount.CFrame * CFrame.Angles(0, math.pi, 0), chassis, model)
				or Scen.visual("arma_torreta", width, true, chassis.CFrame * mount.CFrame * CFrame.Angles(0, math.pi, 0), chassis, model)
			if vis then vis.Name = "Arma" end
		end
		refresh()
		model:GetAttributeChangedSignal("Weapon"):Connect(refresh)
	end
	return model
end

return Vehicles
