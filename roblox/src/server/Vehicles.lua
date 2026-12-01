-- Construye los vehículos de Destrucción con piezas de Roblox: chasis, 4 ruedas motorizadas,
-- dirección en las delanteras, asiento de conductor, decoración según el modelo y su etiqueta de vida.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage.Aethra.Config)
local S = Config.S

local Vehicles = {}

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

-- pieza decorativa pegada al chasis (sin colisión ni masa)
local function deco(model, chassis, size, offset, color, material, shape)
	local p = part({
		Size = size,
		CFrame = chassis.CFrame * offset,
		Color = color,
		Material = material or Enum.Material.Metal,
		CanCollide = false,
		CanTouch = false,
		CanQuery = false,
		Massless = true,
		Anchored = false,
	})
	if shape then p.Shape = shape end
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

local function makeTag(model, chassis, label, h)
	local bb = Instance.new("BillboardGui")
	bb.Name = "Tag"
	bb.Size = UDim2.fromOffset(150, 40)
	bb.StudsOffset = Vector3.new(0, h + 4, 0)
	bb.MaxDistance = 260
	bb.AlwaysOnTop = false
	bb.LightInfluence = 0
	bb.Adornee = chassis
	local name = Instance.new("TextLabel")
	name.Name = "Name"
	name.BackgroundTransparency = 1
	name.Size = UDim2.new(1, 0, 0, 20)
	name.Font = Enum.Font.GothamBold
	name.TextScaled = true
	name.TextColor3 = Color3.new(1, 1, 1)
	name.TextStrokeTransparency = 0.4
	name.Text = label
	name.Parent = bb
	local bar = Instance.new("Frame")
	bar.Name = "Bar"
	bar.Position = UDim2.new(0.1, 0, 0, 24)
	bar.Size = UDim2.new(0.8, 0, 0, 9)
	bar.BackgroundColor3 = Color3.fromRGB(30, 20, 20)
	bar.BorderSizePixel = 0
	bar.Parent = bb
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 4)
	corner.Parent = bar
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = Color3.fromRGB(90, 220, 90)
	fill.BorderSizePixel = 0
	fill.Parent = bar
	local c2 = corner:Clone()
	c2.Parent = fill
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

-- decoración propia de cada vehículo
local function decorate(model, chassis, V, w, h, l)
	local body = V.color
	local dark = Color3.fromRGB(40, 38, 36)
	local steel = Color3.fromRGB(150, 150, 155)
	local rust = Color3.fromRGB(140, 72, 40)
	-- faros
	for _, sx in ipairs({ -1, 1 }) do
		local f = deco(model, chassis, Vector3.new(0.7, 0.5, 0.2), CFrame.new(sx * w * 0.32, h * 0.1, -l / 2 - 0.05),
			Color3.fromRGB(255, 240, 190), Enum.Material.Neon)
		f.Name = "Light"
	end
	if V.id == "chatarra" then
		-- buggy de chatarra: jaula de tubos, placas oxidadas y escape
		deco(model, chassis, Vector3.new(w * 0.9, 0.25, l * 0.5), CFrame.new(0, h / 2 + 0.12, -l * 0.15), rust, Enum.Material.CorrodedMetal)
		for _, sx in ipairs({ -1, 1 }) do
			for _, sz in ipairs({ -1, 1 }) do
				deco(model, chassis, Vector3.new(0.3, 3.2, 0.3), CFrame.new(sx * w * 0.38, h / 2 + 1.6, l * 0.08 + sz * 1.6), steel)
			end
			deco(model, chassis, Vector3.new(0.3, 0.3, 3.5), CFrame.new(sx * w * 0.38, h / 2 + 3.2, l * 0.08), steel)
		end
		deco(model, chassis, Vector3.new(w * 0.76, 0.3, 0.3), CFrame.new(0, h / 2 + 3.2, l * 0.08 - 1.6), steel)
		deco(model, chassis, Vector3.new(w * 0.76, 0.3, 0.3), CFrame.new(0, h / 2 + 3.2, l * 0.08 + 1.6), steel)
		deco(model, chassis, Vector3.new(0.6, 0.6, 2.4), CFrame.new(w * 0.3, h / 2 + 0.6, l * 0.42) * CFrame.Angles(math.rad(-30), 0, 0), dark)
	elseif V.id == "monstruo" then
		-- camión monstruo: cabina alta, caja trasera, barra de luces
		deco(model, chassis, Vector3.new(w * 0.9, 3.2, l * 0.36), CFrame.new(0, h / 2 + 1.6, -l * 0.05), body, Enum.Material.SmoothPlastic)
		deco(model, chassis, Vector3.new(w * 0.86, 1.4, 0.15), CFrame.new(0, h / 2 + 2.3, -l * 0.05 - l * 0.18 - 0.05), Color3.fromRGB(150, 200, 230), Enum.Material.Glass)
		deco(model, chassis, Vector3.new(w * 0.92, 1.1, l * 0.38), CFrame.new(0, h / 2 + 0.55, l * 0.3), body:Lerp(dark, 0.3), Enum.Material.SmoothPlastic)
		deco(model, chassis, Vector3.new(w * 0.7, 0.4, 0.5), CFrame.new(0, h / 2 + 3.4, -l * 0.08), Color3.fromRGB(255, 220, 120), Enum.Material.Neon)
		deco(model, chassis, Vector3.new(w * 1.02, 0.7, 0.8), CFrame.new(0, -h * 0.1, -l / 2 - 0.3), steel, Enum.Material.DiamondPlate)
	elseif V.id == "ariete" then
		-- blindado con pala de acero al frente
		deco(model, chassis, Vector3.new(w * 0.86, 2.6, l * 0.5), CFrame.new(0, h / 2 + 1.3, l * 0.05), body, Enum.Material.DiamondPlate)
		deco(model, chassis, Vector3.new(w * 0.6, 0.7, 0.15), CFrame.new(0, h / 2 + 2.0, l * 0.05 - l * 0.25 - 0.05), Color3.fromRGB(40, 50, 60), Enum.Material.Glass)
		local plow = deco(model, chassis, Vector3.new(w * 1.35, 2.6, 0.6), CFrame.new(0, 0.2, -l / 2 - 1.1) * CFrame.Angles(math.rad(18), 0, 0), steel, Enum.Material.DiamondPlate)
		plow.Name = "Plow"
		for i = -2, 2 do
			deco(model, chassis, Vector3.new(0.5, 0.5, 1.4), CFrame.new(i * w * 0.27, -0.2, -l / 2 - 1.8), dark)
		end
	elseif V.id == "pincho" then
		-- bólido amarillo con aguijón y alerón
		deco(model, chassis, Vector3.new(w * 0.7, 1.2, l * 0.32), CFrame.new(0, h / 2 + 0.6, l * 0.05), dark, Enum.Material.Glass)
		deco(model, chassis, Vector3.new(w * 1.05, 0.25, 1.2), CFrame.new(0, h / 2 + 1.6, l * 0.45), body, Enum.Material.SmoothPlastic)
		for _, sx in ipairs({ -1, 1 }) do
			deco(model, chassis, Vector3.new(0.25, 1.4, 0.4), CFrame.new(sx * w * 0.42, h / 2 + 0.9, l * 0.45), dark)
		end
		local sting = deco(model, chassis, Vector3.new(0.6, 0.6, 2.4), CFrame.new(0, h * 0.2, -l / 2 - 1.0), steel)
		sting.Shape = Enum.PartType.Cylinder
		sting.CFrame = chassis.CFrame * CFrame.new(0, h * 0.2, -l / 2 - 1.0) * CFrame.Angles(0, math.rad(90), 0)
	end
end

-- crea el vehículo V en cf; label = nombre que se ve encima
function Vehicles.build(V, cf, label)
	local model = Instance.new("Model")
	model.Name = "Vehiculo_" .. V.id
	local w, h, l = V.size.X * S, V.size.Y * S, V.size.Z * S
	local r = V.wr * S
	local ww = math.max(1.2, r * 0.6) -- ancho de rueda

	local chassis = part({
		Name = "Chassis",
		Size = Vector3.new(w, h, l),
		CFrame = cf,
		Color = V.color,
		Material = Enum.Material.SmoothPlastic,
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
		CustomPhysicalProperties = PhysicalProperties.new(6 * V.mass, 0.3, 0, 1, 1),
	})
	ballast.Parent = model
	weld(chassis, ballast)

	local seat = Instance.new("VehicleSeat")
	seat.Name = "Seat"
	seat.Size = Vector3.new(2, 1, 2)
	seat.CFrame = cf * CFrame.new(0, h / 2 + 0.5, l * 0.08)
	seat.Transparency = 1
	seat.CanCollide = false
	seat.Massless = true
	seat.MaxSpeed = 0
	seat.Torque = 0
	seat.TurnSpeed = 0
	seat.HeadsUpDisplay = false
	seat.Parent = model
	weld(chassis, seat)

	local axleY = -h * 0.25
	if V.id == "monstruo" then axleY = -h * 0.1 end
	local zF, zR = -l * 0.34, l * 0.34
	local xW = w / 2 + ww / 2 + 0.15
	local wheelPhys = PhysicalProperties.new(0.7, 1.8, 0, 4, 1)

	local function makeWheel(name, x, z)
		local wheel = part({
			Name = name,
			Shape = Enum.PartType.Cylinder,
			Size = Vector3.new(ww, r * 2, r * 2),
			CFrame = cf * CFrame.new(x, axleY, z),
			Color = Color3.fromRGB(28, 28, 30),
			Material = Enum.Material.Rubber,
			CustomPhysicalProperties = wheelPhys,
		})
		wheel.Parent = model
		-- llanta
		local hub = part({
			Name = "Hub",
			Shape = Enum.PartType.Cylinder,
			Size = Vector3.new(ww + 0.1, r * 1.1, r * 1.1),
			CFrame = wheel.CFrame,
			Color = Color3.fromRGB(170, 160, 150),
			Material = Enum.Material.Metal,
			CanCollide = false,
			CanTouch = false,
			CanQuery = false,
			Massless = true,
		})
		hub.Parent = model
		weld(wheel, hub)
		if V.id == "pincho" then
			for i = 0, 5 do
				local a = i * math.pi / 3
				local s = part({
					Name = "Spike",
					Size = Vector3.new(0.3, 0.3, 1.2),
					CFrame = wheel.CFrame * CFrame.new(x > 0 and ww / 2 + 0.5 or -ww / 2 - 0.5, math.cos(a) * r * 0.4, math.sin(a) * r * 0.4) * CFrame.Angles(0, math.rad(90), 0),
					Color = Color3.fromRGB(200, 200, 205),
					Material = Enum.Material.Metal,
					CanCollide = false,
					CanTouch = false,
					CanQuery = false,
					Massless = true,
				})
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

	-- traseras: directo al chasis
	for _, info in ipairs({ { "WheelRL", "MotorRL", -1 }, { "WheelRR", "MotorRR", 1 } }) do
		local x = info[3] * xW
		local wheel = makeWheel(info[1], x, zR)
		local a0 = attachment(chassis, CFrame.new(x, axleY, zR), info[1] .. "A0")
		local a1 = attachment(wheel, CFrame.new(), "A1")
		motor(info[2], a0, a1)
	end
	-- delanteras: con mangueta que gira para la dirección
	local up = CFrame.Angles(0, 0, math.pi / 2)
	for _, info in ipairs({ { "WheelFL", "MotorFL", "SteerL", -1 }, { "WheelFR", "MotorFR", "SteerR", 1 } }) do
		local sx = info[4]
		local xk = sx * (w / 2 - 0.3)
		local knuckle = part({
			Name = "Knuckle" .. info[3],
			Size = Vector3.new(0.6, 0.6, 0.6),
			CFrame = cf * CFrame.new(xk, axleY, zF),
			Transparency = 1,
			CanCollide = false,
			CanTouch = false,
			CanQuery = false,
			CustomPhysicalProperties = PhysicalProperties.new(2, 0.3, 0, 1, 1),
		})
		knuckle.Parent = model
		local s0 = attachment(chassis, CFrame.new(xk, axleY, zF) * up, info[3] .. "A0")
		local s1 = attachment(knuckle, up, "S1")
		local steer = Instance.new("HingeConstraint")
		steer.Name = info[3]
		steer.Attachment0 = s0
		steer.Attachment1 = s1
		steer.ActuatorType = Enum.ActuatorType.Servo
		steer.ServoMaxTorque = 1e7
		steer.AngularSpeed = 7
		steer.LimitsEnabled = true
		steer.LowerAngle = -38
		steer.UpperAngle = 38
		steer.Parent = model
		local x = sx * xW
		local wheel = makeWheel(info[1], x, zF)
		local a0 = attachment(knuckle, CFrame.new(x - xk, 0, 0), "W0")
		local a1 = attachment(wheel, CFrame.new(), "A1")
		motor(info[2], a0, a1)
	end

	decorate(model, chassis, V, w, h, l)

	model:SetAttribute("VehicleId", V.id)
	model:SetAttribute("Speed", V.spd * S)
	model:SetAttribute("Accel", V.acc * S)
	model:SetAttribute("Turn", V.turn)
	model:SetAttribute("WheelR", r)
	model:SetAttribute("Mass", V.mass)
	model:SetAttribute("Ram", V.ram)
	model:SetAttribute("MaxHP", V.hp)
	model:SetAttribute("HP", V.hp)
	model:SetAttribute("Weapon", "")
	model:SetAttribute("Charges", 0)
	model:SetAttribute("Label", label)
	model:SetAttribute("Height", h + r)
	makeTag(model, chassis, label, h / 2 + 3)
	model:AddTag("AethraVehicle")
	return model
end

return Vehicles
