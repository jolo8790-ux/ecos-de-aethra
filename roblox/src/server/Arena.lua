-- La Chatarrería: arena circular de desierto con muros de chatarra, rampas, montañas de
-- autos destrozados, neumáticos y barriles. Devuelve los puntos de aparición, cajas y barriles.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Lighting = game:GetService("Lighting")
local Config = require(ReplicatedStorage.Aethra.Config)
local S = Config.S
local A = Config.ARENA

local Arena = {}

local function part(parent, props, class)
	local p = Instance.new(class or "Part")
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for k, v in pairs(props) do
		p[k] = v
	end
	p.Parent = parent
	return p
end

local function setupLighting()
	Lighting.ClockTime = 17.4
	Lighting.Brightness = 2.4
	Lighting.Ambient = Color3.fromRGB(110, 84, 70)
	Lighting.OutdoorAmbient = Color3.fromRGB(170, 130, 100)
	Lighting.EnvironmentDiffuseScale = 0.6
	Lighting.EnvironmentSpecularScale = 0.6
	Lighting.GlobalShadows = true
	for _, c in ipairs(Lighting:GetChildren()) do
		if c:IsA("Atmosphere") or c:IsA("Sky") or c:IsA("ColorCorrectionEffect") or c:IsA("BloomEffect") or c:IsA("SunRaysEffect") then
			c:Destroy()
		end
	end
	local atm = Instance.new("Atmosphere")
	atm.Density = 0.32
	atm.Offset = 0.1
	atm.Color = Color3.fromRGB(240, 176, 120)
	atm.Decay = Color3.fromRGB(150, 90, 80)
	atm.Glare = 0.4
	atm.Haze = 1.6
	atm.Parent = Lighting
	local cc = Instance.new("ColorCorrectionEffect")
	cc.Saturation = 0.12
	cc.Contrast = 0.08
	cc.TintColor = Color3.fromRGB(255, 240, 225)
	cc.Parent = Lighting
	local bloom = Instance.new("BloomEffect")
	bloom.Intensity = 0.6
	bloom.Size = 30
	bloom.Threshold = 1.6
	bloom.Parent = Lighting
	local rays = Instance.new("SunRaysEffect")
	rays.Intensity = 0.06
	rays.Parent = Lighting
end

-- auto destrozado (montones de chatarra)
local function wreck(parent, cf, rng)
	local colors = { A.rust, Color3.fromRGB(70, 90, 110), Color3.fromRGB(120, 40, 36), Color3.fromRGB(90, 96, 70), A.metal }
	local col = colors[rng:NextInteger(1, #colors)]
	local m = Instance.new("Model")
	m.Name = "Chatarra"
	part(m, { Size = Vector3.new(7, 2.6, 13), CFrame = cf * CFrame.new(0, 1.3, 0), Color = col, Material = Enum.Material.CorrodedMetal })
	part(m, { Size = Vector3.new(6.2, 2.2, 6), CFrame = cf * CFrame.new(0, 3.7, 0.8) * CFrame.Angles(0, 0, math.rad(rng:NextNumber(-8, 8))), Color = col:Lerp(Color3.new(0, 0, 0), 0.2), Material = Enum.Material.CorrodedMetal })
	for _, sx in ipairs({ -1, 1 }) do
		for _, sz in ipairs({ -1, 1 }) do
			if rng:NextNumber() < 0.6 then
				part(m, { Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.4, 3.4, 3.4), CFrame = cf * CFrame.new(sx * 3.6, 1.2, sz * 4.2), Color = Color3.fromRGB(30, 30, 30), Material = Enum.Material.Rubber })
			end
		end
	end
	m.Parent = parent
	return m
end

local function tireStack(parent, cf, n)
	for i = 0, n - 1 do
		part(parent, {
			Name = "Neumatico",
			Shape = Enum.PartType.Cylinder,
			Size = Vector3.new(1.6, 4.6, 4.6),
			CFrame = cf * CFrame.new(0, 0.8 + i * 1.6, 0) * CFrame.Angles(0, 0, math.rad(90)),
			Color = Color3.fromRGB(32, 30, 30),
			Material = Enum.Material.Rubber,
		})
	end
end

function Arena.build()
	local old = workspace:FindFirstChild("Arena")
	if old then old:Destroy() end
	local root = Instance.new("Folder")
	root.Name = "Arena"
	root.Parent = workspace
	local rng = Random.new(1234567)
	local R = Config.ARENA_R

	setupLighting()

	-- suelo de arena (con parches más oscuros)
	part(root, { Name = "Suelo", Size = Vector3.new(R * 2 + 400, 8, R * 2 + 400), CFrame = CFrame.new(0, -4, 0), Color = A.sand, Material = Enum.Material.Sand })
	for i = 1, 26 do
		local a, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(0, R * 0.95)
		local s = rng:NextNumber(30, 80)
		part(root, {
			Name = "Parche", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.2, s, s * rng:NextNumber(0.6, 1)),
			CFrame = CFrame.new(math.cos(a) * d, 0.02, math.sin(a) * d) * CFrame.Angles(0, rng:NextNumber(0, 6), math.rad(90)),
			Color = A.sandDark, Material = Enum.Material.Sand, CanCollide = false,
		})
	end

	-- muro circular de chatarra
	local N = 56
	for i = 0, N - 1 do
		local a = i / N * math.pi * 2
		local seg = 2 * math.pi * (R + 6) / N + 1
		local cf = CFrame.new(math.cos(a) * (R + 6), 8, math.sin(a) * (R + 6)) * CFrame.Angles(0, -a + math.pi / 2, 0)
		part(root, {
			Name = "Muro", Size = Vector3.new(seg, 16, 5), CFrame = cf,
			Color = (i % 3 == 0) and A.rust or A.metal, Material = (i % 2 == 0) and Enum.Material.CorrodedMetal or Enum.Material.DiamondPlate,
		})
		if i % 4 == 0 then
			tireStack(root, CFrame.new(math.cos(a) * (R - 1), 0, math.sin(a) * (R - 1)), 3)
		end
		-- barandas rojas y blancas arriba del muro
		part(root, {
			Name = "Borde", Size = Vector3.new(seg, 1.2, 5.4), CFrame = cf * CFrame.new(0, 8.6, 0),
			Color = (i % 2 == 0) and Color3.fromRGB(200, 50, 40) or Color3.fromRGB(235, 230, 220), Material = Enum.Material.SmoothPlastic,
		})
	end
	-- dunas fuera del muro
	for i = 1, 30 do
		local a = i / 30 * math.pi * 2 + rng:NextNumber(-0.1, 0.1)
		local d = R + rng:NextNumber(40, 140)
		local s = rng:NextNumber(60, 130)
		part(root, {
			Name = "Duna", Shape = Enum.PartType.Ball, Size = Vector3.new(s, s, s),
			CFrame = CFrame.new(math.cos(a) * d, -s * 0.3, math.sin(a) * d), Color = A.sand:Lerp(A.sandDark, rng:NextNumber()), Material = Enum.Material.Sand,
		})
	end

	-- rampas para saltar (en anillo, de lado)
	for i = 0, 5 do
		local a = i / 6 * math.pi * 2 + 0.3
		local d = R * 0.55
		local cf = CFrame.new(math.cos(a) * d, 0, math.sin(a) * d) * CFrame.Angles(0, -a, 0)
		part(root, {
			Name = "Rampa", Size = Vector3.new(16, 6, 22), CFrame = cf * CFrame.new(0, 3, 0),
			Color = A.metal, Material = Enum.Material.DiamondPlate,
		}, "WedgePart")
		part(root, { Name = "RampaBorde", Size = Vector3.new(1, 6.4, 22.4), CFrame = cf * CFrame.new(-8.4, 3, 0), Color = Color3.fromRGB(230, 180, 40), Material = Enum.Material.SmoothPlastic, CanCollide = false }, "WedgePart")
		part(root, { Name = "RampaBorde", Size = Vector3.new(1, 6.4, 22.4), CFrame = cf * CFrame.new(8.4, 3, 0), Color = Color3.fromRGB(230, 180, 40), Material = Enum.Material.SmoothPlastic, CanCollide = false }, "WedgePart")
	end

	-- montaña central de chatarra con plataforma
	part(root, { Name = "Centro", Shape = Enum.PartType.Cylinder, Size = Vector3.new(3, 46, 46), CFrame = CFrame.new(0, 1.5, 0) * CFrame.Angles(0, 0, math.rad(90)), Color = A.metal, Material = Enum.Material.DiamondPlate })
	for i = 0, 3 do
		local a = i / 4 * math.pi * 2
		part(root, { Name = "RampaCentro", Size = Vector3.new(12, 3, 12), CFrame = CFrame.new(math.cos(a) * 28, 1.5, math.sin(a) * 28) * CFrame.Angles(0, -a + math.pi / 2, 0), Color = A.rust, Material = Enum.Material.CorrodedMetal }, "WedgePart")
	end
	local crane = Instance.new("Model")
	crane.Name = "Grua"
	part(crane, { Size = Vector3.new(3, 40, 3), CFrame = CFrame.new(0, 23, 0), Color = Color3.fromRGB(220, 170, 40), Material = Enum.Material.Metal })
	part(crane, { Size = Vector3.new(44, 2.4, 2.4), CFrame = CFrame.new(12, 42, 0), Color = Color3.fromRGB(220, 170, 40), Material = Enum.Material.Metal })
	part(crane, { Size = Vector3.new(0.4, 14, 0.4), CFrame = CFrame.new(30, 34, 0), Color = Color3.fromRGB(50, 50, 50), Material = Enum.Material.Metal })
	part(crane, { Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.5, 7, 7), CFrame = CFrame.new(30, 26.5, 0) * CFrame.Angles(0, math.rad(90), 0), Color = Color3.fromRGB(80, 80, 85), Material = Enum.Material.Metal })
	crane.Parent = root

	-- montones de autos destrozados y neumáticos
	for i = 1, 16 do
		local a = rng:NextNumber(0, math.pi * 2)
		local d = rng:NextNumber(R * 0.28, R * 0.86)
		local base = CFrame.new(math.cos(a) * d, 0, math.sin(a) * d) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0)
		wreck(root, base, rng)
		if rng:NextNumber() < 0.5 then
			wreck(root, base * CFrame.new(rng:NextNumber(-2, 2), 5.2, rng:NextNumber(-2, 2)) * CFrame.Angles(0, rng:NextNumber(-0.6, 0.6), math.rad(rng:NextNumber(-12, 12))), rng)
		end
		tireStack(root, base * CFrame.new(9, 0, 0), rng:NextInteger(1, 4))
	end

	-- puntos de aparición, cajas y barriles
	local spawns, crates, barrels = {}, {}, {}
	for i = 0, 11 do
		local a = i / 12 * math.pi * 2
		local p = Vector3.new(math.cos(a) * R * 0.78, 6, math.sin(a) * R * 0.78)
		table.insert(spawns, CFrame.lookAt(p, Vector3.new(0, 6, 0)))
	end
	for i = 0, 17 do
		local a = i / 18 * math.pi * 2 + 0.17
		local d = (i % 3 == 0) and R * 0.18 or ((i % 3 == 1) and R * 0.45 or R * 0.7)
		table.insert(crates, Vector3.new(math.cos(a) * d, 2.5, math.sin(a) * d))
	end
	for i = 0, 13 do
		local a = i / 14 * math.pi * 2 + 0.05
		local d = rng:NextNumber(R * 0.3, R * 0.9)
		table.insert(barrels, Vector3.new(math.cos(a) * d, 2.6, math.sin(a) * d))
	end
	return { spawns = spawns, crates = crates, barrels = barrels, root = root }
end

return Arena
