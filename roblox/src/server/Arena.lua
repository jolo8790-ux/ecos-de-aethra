-- Las arenas de Destrucción: campo circular con borde, rampas, obstáculos propios de cada tema,
-- clima (luz, niebla, partículas) y zonas especiales (lava que quema, agua que frena).
-- Devuelve los puntos de aparición, cajas y barriles, y las zonas.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Lighting = game:GetService("Lighting")
local Scenery = require(script.Parent.Scenery)
local Config = require(ReplicatedStorage.Aethra.Config)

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

local function mat(name)
	local ok, m = pcall(function() return Enum.Material[name] end)
	return ok and m or Enum.Material.Ground
end

-- contenedor marítimo oxidado: cuerpo, nervaduras en la cara que se ve, marcos, puertas y manchas de óxido
local CONT_COLS = { Color3.fromRGB(122, 40, 24), Color3.fromRGB(26, 58, 98), Color3.fromRGB(34, 78, 46), Color3.fromRGB(196, 96, 20), Color3.fromRGB(80, 82, 80), Color3.fromRGB(92, 26, 28), Color3.fromRGB(20, 90, 100) }
local function container(root, cf, len, rng)
	local h, d = 9, 8
	local col = CONT_COLS[rng:NextInteger(1, #CONT_COLS)]
	col = col:Lerp(Color3.fromRGB(70, 46, 32), rng:NextNumber(0, 0.2))
	local body = part(root, { Name = "Contenedor", Size = Vector3.new(len, h, d), CFrame = cf * CFrame.new(0, h / 2, 0), Color = col, Material = Enum.Material.Metal })
	-- nervaduras verticales (cara interior, la que mira a la arena = -Z local)
	local ribs = math.floor(len / 2.2)
	for k = 1, ribs - 1 do
		local x = -len / 2 + k * len / ribs
		part(root, { Name = "Nervio", Size = Vector3.new(0.35, h - 0.9, 0.3), CFrame = cf * CFrame.new(x, h / 2, -d / 2 - 0.12), Color = col:Lerp(Color3.new(0, 0, 0), 0.2), Material = Enum.Material.Metal, CanCollide = false, CastShadow = false })
	end
	-- marcos superior e inferior y esquineros
	for _, y in ipairs({ 0.25, h - 0.25 }) do
		part(root, { Name = "Marco", Size = Vector3.new(len + 0.2, 0.5, d + 0.2), CFrame = cf * CFrame.new(0, y, 0), Color = col:Lerp(Color3.fromRGB(40, 36, 34), 0.35), Material = Enum.Material.Metal, CanCollide = false })
	end
	for _, x in ipairs({ -len / 2, len / 2 }) do
		part(root, { Name = "Esquina", Size = Vector3.new(0.6, h, d + 0.25), CFrame = cf * CFrame.new(x, h / 2, 0), Color = col:Lerp(Color3.fromRGB(40, 36, 34), 0.35), Material = Enum.Material.Metal, CanCollide = false })
	end
	-- manchas de óxido
	for _ = 1, rng:NextInteger(1, 3) do
		local w = rng:NextNumber(1.5, 4)
		part(root, { Name = "Oxido", Size = Vector3.new(w, rng:NextNumber(1.5, 5), 0.1), CFrame = cf * CFrame.new(rng:NextNumber(-len / 2 + w, len / 2 - w), rng:NextNumber(2, h - 2), -d / 2 - 0.3), Color = Color3.fromRGB(rng:NextInteger(110, 140), rng:NextInteger(58, 72), rng:NextInteger(30, 40)), Material = Enum.Material.CorrodedMetal, CanCollide = false, CastShadow = false })
	end
	return body
end

-- cubo de auto compactado: bloque de chatarra con capas de colores y pedazos que sobresalen
local function crushedCar(root, cf, rng)
	local s = rng:NextNumber(5.5, 7)
	local col = CONT_COLS[rng:NextInteger(1, #CONT_COLS)]
	local c = cf * CFrame.new(0, s / 2, 0) * CFrame.Angles(0, rng:NextNumber(-0.3, 0.3), rng:NextNumber(-0.05, 0.05))
	part(root, { Name = "Compactado", Size = Vector3.new(s * 1.3, s, s), CFrame = c, Color = col:Lerp(Color3.fromRGB(80, 70, 60), 0.4), Material = Enum.Material.CorrodedMetal })
	for k = 1, 4 do
		local y = -s / 2 + k * s / 5
		part(root, { Name = "Capa", Size = Vector3.new(s * 1.32, rng:NextNumber(0.35, 0.8), s * 1.02), CFrame = c * CFrame.new(0, y, 0) * CFrame.Angles(0, 0, rng:NextNumber(-0.04, 0.04)), Color = CONT_COLS[rng:NextInteger(1, #CONT_COLS)]:Lerp(Color3.fromRGB(70, 66, 60), 0.3), Material = (k % 2 == 0) and Enum.Material.Metal or Enum.Material.CorrodedMetal, CanCollide = false })
	end
	for _ = 1, 3 do
		part(root, { Name = "Pedazo", Size = Vector3.new(rng:NextNumber(0.2, 0.5), rng:NextNumber(1, 2.5), rng:NextNumber(1, 2.5)), CFrame = c * CFrame.new(rng:NextNumber(-s * 0.6, s * 0.6), rng:NextNumber(-s * 0.4, s * 0.4), -s / 2) * CFrame.Angles(rng:NextNumber(-1, 1), rng:NextNumber(-1, 1), 0), Color = Color3.fromRGB(150, 150, 155), Material = Enum.Material.Metal, CanCollide = false })
	end
end

-- grúa de celosía: torre de 4 patas con diagonales, cabina, pluma, cable y electroimán con un auto colgando
local function beam(root, a, b, th, color, coll)
	return part(root, { Name = "Viga", Size = Vector3.new(th, th, (b - a).Magnitude), CFrame = CFrame.lookAt((a + b) / 2, b), Color = color, Material = Enum.Material.Metal, CanCollide = coll or false })
end
local function latticeCrane(root, base, rng)
	local Y = Color3.fromRGB(214, 164, 38)
	local H, W = 44, 4.5
	local o = base.Position
	local c = { Vector3.new(-W / 2, 0, -W / 2), Vector3.new(W / 2, 0, -W / 2), Vector3.new(W / 2, 0, W / 2), Vector3.new(-W / 2, 0, W / 2) }
	for i = 1, 4 do beam(root, o + c[i], o + c[i] + Vector3.new(0, H, 0), 0.7, Y, true) end
	for y = 0, H - 5, 5 do
		for i = 1, 4 do
			local a, b = c[i], c[i % 4 + 1]
			beam(root, o + a + Vector3.new(0, y, 0), o + b + Vector3.new(0, y + 5, 0), 0.3, Y)
			beam(root, o + a + Vector3.new(0, y + 5, 0), o + b + Vector3.new(0, y + 5, 0), 0.35, Y)
		end
	end
	-- cabina y contrapeso
	part(root, { Name = "Cabina", Size = Vector3.new(5.5, 4, 5), CFrame = CFrame.new(o + Vector3.new(0, H + 2, 0)), Color = Y, Material = Enum.Material.Metal })
	part(root, { Name = "Vidrio", Size = Vector3.new(5.6, 1.8, 3.8), CFrame = CFrame.new(o + Vector3.new(0, H + 2.6, 0)), Color = Color3.fromRGB(40, 60, 70), Material = Enum.Material.Glass, Transparency = 0.2, CanCollide = false })
	-- pluma de celosía (dos cordones y diagonales)
	local L = 46
	local j0 = o + Vector3.new(-12, H + 4.5, 0)
	local j1 = o + Vector3.new(L - 12, H + 4.5, 0)
	for _, z in ipairs({ -1.2, 1.2 }) do
		beam(root, j0 + Vector3.new(0, 0, z), j1 + Vector3.new(0, 0, z), 0.5, Y)
		beam(root, j0 + Vector3.new(0, 2.2, 0), j1 + Vector3.new(0, 1, 0), 0.4, Y)
		for x = 0, L - 4, 4 do
			beam(root, j0 + Vector3.new(x, 0, z), j0 + Vector3.new(x + 4, 2.2 - (x + 4) / L * 1.2, 0), 0.25, Y)
		end
	end
	part(root, { Name = "Contrapeso", Size = Vector3.new(5, 3.5, 4), CFrame = CFrame.new(j0 + Vector3.new(1, -0.5, 0)), Color = Color3.fromRGB(90, 90, 86), Material = Enum.Material.Concrete })
	-- cable, electroimán y auto colgando
	local tip = j1 + Vector3.new(-3, 0, 0)
	local hookY = 22
	beam(root, tip, Vector3.new(tip.X, hookY + 1.5, tip.Z), 0.15, Color3.fromRGB(30, 30, 30))
	part(root, { Name = "Electroiman", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.2, 7, 7), CFrame = CFrame.new(tip.X, hookY + 0.6, tip.Z) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(46, 46, 50), Material = Enum.Material.DiamondPlate, CanCollide = false })
	return Vector3.new(tip.X, hookY, tip.Z)
end

local function setupLighting(A)
	local s = A.sky
	Lighting.ClockTime = s.clock
	Lighting.Brightness = s.bright or 2.4
	Lighting.Ambient = s.amb
	Lighting.OutdoorAmbient = s.out
	Lighting.EnvironmentDiffuseScale = 0.7
	Lighting.EnvironmentSpecularScale = 0.8
	Lighting.GlobalShadows = true
	pcall(function() Lighting.Technology = Enum.Technology.Future end)
	for _, c in ipairs(Lighting:GetChildren()) do
		if c:IsA("Atmosphere") or c:IsA("ColorCorrectionEffect") or c:IsA("BloomEffect") or c:IsA("SunRaysEffect") or c:IsA("DepthOfFieldEffect") then
			c:Destroy()
		end
	end
	local atm = Instance.new("Atmosphere")
	atm.Density = s.density
	atm.Offset = 0.1
	atm.Color = s.atm
	atm.Decay = s.decay
	atm.Glare = 0.4
	atm.Haze = s.haze
	atm.Parent = Lighting
	local cc = Instance.new("ColorCorrectionEffect")
	cc.Saturation = 0.14
	cc.Contrast = 0.1
	cc.TintColor = s.tint
	cc.Parent = Lighting
	local bloom = Instance.new("BloomEffect")
	bloom.Intensity = 0.7
	bloom.Size = 30
	bloom.Threshold = 1.4
	bloom.Parent = Lighting
	local rays = Instance.new("SunRaysEffect")
	rays.Intensity = 0.06
	rays.Parent = Lighting
end

-- partículas del clima que siguen a la cámara las pone el cliente; aquí, emisores grandes sobre el campo
local function weather(root, A, R)
	local kinds = {
		dust = { tex = "rbxasset://textures/particles/smoke_main.dds", col = Color3.fromRGB(220, 180, 130), size = 18, speed = 12, rate = 18, life = 6, tr = 0.82, dir = Vector3.new(1, 0, 0.3) },
		snow = { tex = "rbxasset://textures/particles/sparkles_main.dds", col = Color3.fromRGB(255, 255, 255), size = 1.2, speed = 10, rate = 220, life = 8, tr = 0.1, dir = Vector3.new(0.2, -1, 0) },
		ember = { tex = "rbxasset://textures/particles/sparkles_main.dds", col = Color3.fromRGB(255, 130, 40), size = 0.9, speed = 8, rate = 90, life = 6, tr = 0, dir = Vector3.new(0, 1, 0), glow = true },
		ash = { tex = "rbxasset://textures/particles/smoke_main.dds", col = Color3.fromRGB(110, 106, 100), size = 1.4, speed = 5, rate = 120, life = 9, tr = 0.3, dir = Vector3.new(0.3, -1, 0) },
		rain = { tex = "rbxasset://textures/particles/sparkles_main.dds", col = Color3.fromRGB(190, 210, 240), size = 0.5, speed = 120, rate = 500, life = 1.2, tr = 0.3, dir = Vector3.new(0.1, -1, 0), streak = true },
	}
	local k = kinds[A.pfx]
	if not k then return end
	for i = 0, 3 do
		local a = i / 4 * math.pi * 2
		local src = part(root, { Name = "Clima", Size = Vector3.new(R, 1, R), CFrame = CFrame.new(math.cos(a) * R * 0.45, k.dir.Y < 0 and 90 or 2, math.sin(a) * R * 0.45), Transparency = 1, CanCollide = false, CanQuery = false, CanTouch = false })
		local pe = Instance.new("ParticleEmitter")
		pe.Texture = k.tex
		pe.Color = ColorSequence.new(k.col)
		pe.Size = NumberSequence.new(k.size)
		pe.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(0.15, k.tr), NumberSequenceKeypoint.new(0.85, k.tr), NumberSequenceKeypoint.new(1, 1) })
		pe.Lifetime = NumberRange.new(k.life * 0.8, k.life)
		pe.Speed = NumberRange.new(k.speed * 0.8, k.speed)
		pe.Rate = k.rate
		pe.SpreadAngle = Vector2.new(12, 12)
		pe.EmissionDirection = k.dir.Y < 0 and Enum.NormalId.Bottom or Enum.NormalId.Top
		pe.Acceleration = Vector3.new(k.dir.X, 0, k.dir.Z) * 6
		pe.LightEmission = k.glow and 1 or 0
		if k.streak then pe.Orientation = Enum.ParticleOrientation.VelocityParallel; pe.Squash = NumberSequence.new(-2) end
		pe.Parent = src
	end
end

local function rock(root, A, cf, s, h, rng)
	return part(root, {
		Name = "Roca", Shape = Enum.PartType.Ball, Size = Vector3.new(s, s * h, s * rng:NextNumber(0.8, 1.2)),
		CFrame = cf * CFrame.Angles(rng:NextNumber(0, 3), rng:NextNumber(0, 3), 0),
		Color = A.rock, Material = A.id == "glaciar" and Enum.Material.Ice or (A.id == "navidad" and Enum.Material.Snow or Enum.Material.Rock),
	})
end

-- chatarra: un vehículo de verdad (los modelos 3D del juego) oxidado y ladeado, con su caja de choque invisible
local WRECKS = { "chatarra", "monstruo", "ariete", "pincho", "cisterna", "buggy", "bolido", "quitanieves", "autobus", "excavadora" }
local function wreck(root, cf, rng, colors)
	local lib = game:GetService("ServerStorage"):FindFirstChild("AethraModelos")
	local src = lib and lib:FindFirstChild(WRECKS[rng:NextInteger(1, #WRECKS)])
	local hull = part(root, { Name = "Chatarra", Size = Vector3.new(7, 4.4, 13), CFrame = cf * CFrame.new(0, 2.2, 0), Transparency = 1 })
	if not src then
		hull.Transparency = 0
		hull.Color = colors[rng:NextInteger(1, #colors)]
		hull.Material = Enum.Material.CorrodedMetal
		return hull
	end
	local m = src:Clone()
	local _, ext = m:GetBoundingBox()
	m:ScaleTo(m:GetScale() * (15 / math.max(ext.Z, ext.X, 0.01)))
	local c2, size = m:GetBoundingBox()
	local tilt = CFrame.Angles(math.rad(rng:NextNumber(-6, 6)), rng:NextNumber(0, 6.28), math.rad(rng:NextNumber(-14, 14)))
	m:PivotTo(cf * CFrame.new(0, size.Y / 2 - 0.6, 0) * tilt * c2:ToObjectSpace(m:GetPivot()))
	for _, p in ipairs(m:GetDescendants()) do
		if p:IsA("BasePart") then
			p.Anchored = true
			p.CanCollide, p.CanTouch, p.CanQuery = false, false, false
			p.Color = p.Color:Lerp(Color3.fromRGB(110, 70, 45), 0.55)
		elseif p:IsA("SurfaceAppearance") then
			pcall(function() p.Color = Color3.fromRGB(150, 110, 90) end)
		end
	end
	m.Name = "ChatarraModelo"
	m.Parent = root
	if rng:NextNumber() < 0.3 then
		local smoke = Instance.new("ParticleEmitter")
		smoke.Texture = "rbxasset://textures/particles/smoke_main.dds"
		smoke.Color = ColorSequence.new(Color3.fromRGB(60, 56, 52))
		smoke.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 2), NumberSequenceKeypoint.new(1, 8) })
		smoke.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.5), NumberSequenceKeypoint.new(1, 1) })
		smoke.Lifetime = NumberRange.new(3, 5)
		smoke.Rate = 4
		smoke.Speed = NumberRange.new(2, 4)
		smoke.SpreadAngle = Vector2.new(12, 12)
		smoke.Parent = hull
	end
	return hull
end

local function tireStack(root, cf, n)
	local ok = Scenery.visual("neumaticos_" .. ((n % 2) + 1), 4.8, true, cf * CFrame.Angles(0, n, 0), nil, root)
	-- choque invisible
	part(root, { Name = "Neumatico", Shape = Enum.PartType.Cylinder, Size = Vector3.new(ok and 4.4 or 1.6 * n, 4.6, 4.6), CFrame = cf * CFrame.new(0, ok and 2.2 or 0.8 * n, 0) * CFrame.Angles(0, 0, math.rad(90)), Transparency = ok and 1 or 0, Color = Color3.fromRGB(32, 30, 30), Material = Enum.Material.Rubber })
end

local function building(root, cf, w, h, d, col, rng, broken)
	local m = Instance.new("Model")
	m.Name = "Edificio"
	part(m, { Size = Vector3.new(w, h, d), CFrame = cf * CFrame.new(0, h / 2, 0), Color = col, Material = Enum.Material.Concrete })
	-- ventanas
	for y = 6, h - 4, 7 do
		for x = -w / 2 + 4, w / 2 - 4, 6 do
			local lit = rng:NextNumber() < 0.15
			part(m, { Size = Vector3.new(3, 3.6, 0.3), CFrame = cf * CFrame.new(x, y, -d / 2 - 0.1), Color = lit and Color3.fromRGB(255, 210, 120) or Color3.fromRGB(30, 34, 40), Material = lit and Enum.Material.Neon or Enum.Material.Glass, CanCollide = false })
		end
	end
	if broken then
		for i = 1, 5 do
			part(m, { Size = Vector3.new(rng:NextNumber(3, 7), rng:NextNumber(2, 4), rng:NextNumber(3, 7)), CFrame = cf * CFrame.new(rng:NextNumber(-w, w) * 0.7, 1.5, -d / 2 - rng:NextNumber(3, 9)) * CFrame.Angles(rng:NextNumber(-0.5, 0.5), rng:NextNumber(0, 3), rng:NextNumber(-0.5, 0.5)), Color = col:Lerp(Color3.new(0, 0, 0), 0.2), Material = Enum.Material.Concrete })
		end
	end
	m.Parent = root
	return m
end

local function pine(root, cf, h, lights, rng)
	local m = Instance.new("Model")
	m.Name = "Pino"
	part(m, { Shape = Enum.PartType.Cylinder, Size = Vector3.new(h * 0.18, h * 0.12, h * 0.12), CFrame = cf * CFrame.new(0, h * 0.09, 0) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(90, 60, 40), Material = Enum.Material.Wood })
	for i = 0, 3 do
		local s = h * (0.62 - i * 0.12)
		part(m, { Size = Vector3.new(s, h * 0.26, s), CFrame = cf * CFrame.new(0, h * (0.28 + i * 0.18), 0) * CFrame.Angles(0, i * 0.4, 0), Color = Color3.fromRGB(30, 90 + i * 10, 50), Material = Enum.Material.Grass }, "Part").Shape = Enum.PartType.Block
	end
	if lights then
		local cols = { Color3.fromRGB(255, 60, 60), Color3.fromRGB(255, 220, 80), Color3.fromRGB(80, 160, 255), Color3.fromRGB(120, 255, 120) }
		for i = 1, 14 do
			local a = rng:NextNumber(0, 6.28)
			local y = rng:NextNumber(0.25, 0.85)
			local rr = h * (0.62 - (y - 0.25) * 0.7) * 0.5
			part(m, { Shape = Enum.PartType.Ball, Size = Vector3.one * 1.1, CFrame = cf * CFrame.new(math.cos(a) * rr, h * y, math.sin(a) * rr), Color = cols[(i % 4) + 1], Material = Enum.Material.Neon, CanCollide = false })
		end
		part(m, { Size = Vector3.new(2.4, 2.4, 0.6), CFrame = cf * CFrame.new(0, h * 1.02, 0) * CFrame.Angles(0, 0, math.rad(45)), Color = Color3.fromRGB(255, 215, 80), Material = Enum.Material.Neon, CanCollide = false })
	end
	m.Parent = root
	return m
end

local function gift(root, cf, s, rng)
	local cols = { Color3.fromRGB(200, 40, 40), Color3.fromRGB(40, 120, 200), Color3.fromRGB(60, 160, 70), Color3.fromRGB(220, 180, 40) }
	local c = cols[rng:NextInteger(1, 4)]
	part(root, { Name = "Regalo", Size = Vector3.new(s, s, s), CFrame = cf * CFrame.new(0, s / 2, 0), Color = c, Material = Enum.Material.SmoothPlastic })
	part(root, { Size = Vector3.new(s * 1.02, s * 1.02, s * 0.18), CFrame = cf * CFrame.new(0, s / 2, 0), Color = Color3.fromRGB(250, 240, 220), Material = Enum.Material.SmoothPlastic, CanCollide = false })
	part(root, { Size = Vector3.new(s * 0.18, s * 1.02, s * 1.02), CFrame = cf * CFrame.new(0, s / 2, 0), Color = Color3.fromRGB(250, 240, 220), Material = Enum.Material.SmoothPlastic, CanCollide = false })
end

local function ramp(root, cf, col)
	part(root, { Name = "Rampa", Size = Vector3.new(16, 6, 22), CFrame = cf * CFrame.new(0, 3, 0), Color = col or Color3.fromRGB(110, 104, 98), Material = Enum.Material.DiamondPlate }, "WedgePart")
	for _, sx in ipairs({ -1, 1 }) do
		part(root, { Name = "RampaBorde", Size = Vector3.new(1, 6.4, 22.4), CFrame = cf * CFrame.new(sx * 8.4, 3, 0), Color = Color3.fromRGB(230, 180, 40), Material = Enum.Material.SmoothPlastic, CanCollide = false }, "WedgePart")
	end
end

-- construye la arena A
function Arena.build(A)
	A = A or Config.ARENAS[1]
	local old = workspace:FindFirstChild("Arena")
	if old then old:Destroy() end
	local root = Instance.new("Folder")
	root.Name = "Arena"
	root.Parent = workspace
	local rng = Random.new(#A.id * 7919 + 1234)
	local R = Config.ARENA_R
	local zones = {} -- { kind = "lava"/"agua", pos, radius }
	setupLighting(A)

	-- suelo
	part(root, { Name = "Suelo", Size = Vector3.new(R * 2 + 90, 8, R * 2 + 90), CFrame = CFrame.new(0, -4, 0), Color = A.ground, Material = mat(A.groundMat) })
	for _ = 1, 26 do
		local a, d = rng:NextNumber(0, math.pi * 2), rng:NextNumber(0, R * 0.95)
		local s = rng:NextNumber(30, 80)
		part(root, { Name = "Parche", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.2, s, s * rng:NextNumber(0.6, 1)), CFrame = CFrame.new(math.cos(a) * d, 0.02, math.sin(a) * d) * CFrame.Angles(0, rng:NextNumber(0, 6), math.rad(90)), Color = A.ground2, Material = mat(A.groundMat), CanCollide = false })
	end

	-- borde
	local N = 56
	for i = 0, N - 1 do
		local a = i / N * math.pi * 2
		local seg = 2 * math.pi * (R + 6) / N + 1
		local cf = CFrame.new(math.cos(a) * (R + 6), 0, math.sin(a) * (R + 6)) * CFrame.Angles(0, -a + math.pi / 2, 0)
		if A.id == "glaciar" or A.id == "caldera" then
			rock(root, A, cf * CFrame.new(0, 6, 0), rng:NextNumber(14, 22), rng:NextNumber(1, A.id == "glaciar" and 2.2 or 1.6), rng)
		elseif A.id == "navidad" then
			part(root, { Name = "Muro", Size = Vector3.new(seg, 10, 4), CFrame = cf * CFrame.new(0, 5, 0), Color = (i % 2 == 0) and Color3.fromRGB(200, 40, 40) or Color3.fromRGB(245, 245, 245), Material = Enum.Material.SmoothPlastic })
			part(root, { Name = "Nieve", Size = Vector3.new(seg, 1.4, 4.6), CFrame = cf * CFrame.new(0, 10.6, 0), Color = Color3.new(1, 1, 1), Material = Enum.Material.Snow })
			if i % 7 == 0 then pine(root, cf * CFrame.new(0, 0, 12), rng:NextNumber(30, 44), true, rng) end
		elseif A.id == "ciudad" then
			part(root, { Name = "Barrera", Size = Vector3.new(seg, 5, 3), CFrame = cf * CFrame.new(0, 2.5, 0), Color = Color3.fromRGB(184, 178, 168), Material = Enum.Material.Concrete })
			if i % 2 == 0 then part(root, { Size = Vector3.new(seg * 0.4, 0.8, 3.1), CFrame = cf * CFrame.new(0, 4, 0), Color = Color3.fromRGB(220, 60, 40), Material = Enum.Material.SmoothPlastic }) end
		elseif A.id == "puerto" then
			part(root, { Name = "Muelle", Size = Vector3.new(seg, 4, 5), CFrame = cf * CFrame.new(0, 2, 0), Color = Color3.fromRGB(106, 110, 114), Material = Enum.Material.Concrete })
			if i % 3 == 0 then part(root, { Name = "Bolardo", Shape = Enum.PartType.Cylinder, Size = Vector3.new(3, 2.4, 2.4), CFrame = cf * CFrame.new(0, 5.5, -1.5) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(42, 44, 48), Material = Enum.Material.Metal }) end
		elseif A.id == "base" then
			part(root, { Name = "Sacos", Size = Vector3.new(seg, 5, 4), CFrame = cf * CFrame.new(0, 2.5, 0), Color = Color3.fromRGB(150, 130, 90), Material = Enum.Material.Fabric })
			part(root, { Name = "Poste", Size = Vector3.new(0.5, 12, 0.5), CFrame = cf * CFrame.new(0, 6, 1.5), Color = Color3.fromRGB(74, 74, 64), Material = Enum.Material.Metal })
			for _, y in ipairs({ 7, 9, 11 }) do part(root, { Size = Vector3.new(seg, 0.15, 0.15), CFrame = cf * CFrame.new(0, y, 1.5), Color = Color3.fromRGB(58, 58, 52), Material = Enum.Material.Metal, CanCollide = false }) end
		else
			-- muro de chatarra: contenedores apilados (cara con nervaduras hacia la arena) y cubos de autos compactados
			local face = cf * CFrame.new(0, 0, 1.5)
			container(root, face * CFrame.new(rng:NextNumber(-0.6, 0.6), 0, 0) * CFrame.Angles(0, rng:NextNumber(-0.03, 0.03), 0), seg + 0.4, rng)
			if i % 3 ~= 1 then
				container(root, face * CFrame.new(rng:NextNumber(-2, 2), 9, rng:NextNumber(0, 1.2)) * CFrame.Angles(0, rng:NextNumber(-0.06, 0.06), 0), seg * rng:NextNumber(0.75, 1), rng)
			end
			if i % 5 == 0 then
				crushedCar(root, face * CFrame.new(rng:NextNumber(-4, 4), 0, -8), rng)
				if rng:NextNumber() < 0.5 then crushedCar(root, face * CFrame.new(rng:NextNumber(-3, 3), 6, -8.5), rng) end
			elseif i % 4 == 0 then
				tireStack(root, CFrame.new(math.cos(a) * (R - 1), 0, math.sin(a) * (R - 1)), 3)
			end
		end
		-- pared invisible para que nadie se escape
		part(root, { Name = "Limite", Size = Vector3.new(seg, 60, 4), CFrame = cf * CFrame.new(0, 30, 4), Transparency = 1 })
	end

	-- paisaje lejano: terreno de verdad con decorado (en la ciudad, además, edificios)
	if A.id == "ciudad" then
		for i = 1, 36 do
			local a = i / 36 * math.pi * 2 + rng:NextNumber(-0.08, 0.08)
			local d = R + rng:NextNumber(70, 220)
			building(root, CFrame.new(math.cos(a) * d, 0, math.sin(a) * d) * CFrame.lookAt(Vector3.zero, Vector3.new(-math.cos(a), 0, -math.sin(a))).Rotation, rng:NextNumber(30, 60), rng:NextNumber(60, 200), rng:NextNumber(30, 60), Color3.fromRGB(rng:NextInteger(110, 150), rng:NextInteger(106, 140), rng:NextInteger(100, 130)), rng, false)
		end
	elseif A.id == "puerto" then
		for i = 1, 8 do
			local a = i / 8 * math.pi * 2 + 0.2
			local d = R + 60
			part(root, { Name = "Grua", Size = Vector3.new(6, rng:NextNumber(80, 140), 6), CFrame = CFrame.new(math.cos(a) * d, 50, math.sin(a) * d), Color = Color3.fromRGB(200, 120, 40), Material = Enum.Material.Metal })
		end
	end
	task.spawn(function()
		local ok, err = pcall(Scenery.buildArena, A, R, root)
		if not ok then warn("Paisaje arena:", err) end
	end)

	-- rampas en anillo
	for i = 0, 5 do
		local a = i / 6 * math.pi * 2 + 0.3
		local d = R * 0.55
		ramp(root, CFrame.new(math.cos(a) * d, 0, math.sin(a) * d) * CFrame.Angles(0, -a, 0), A.id == "navidad" and Color3.fromRGB(240, 240, 250) or nil)
	end

	-- obstáculos de cada tema
	local colors = { Color3.fromRGB(150, 78, 42), Color3.fromRGB(70, 90, 110), Color3.fromRGB(120, 40, 36), Color3.fromRGB(90, 96, 70), Color3.fromRGB(110, 104, 98) }
	local function spot(minF, maxF)
		local a = rng:NextNumber(0, math.pi * 2)
		local d = rng:NextNumber(R * minF, R * maxF)
		return CFrame.new(math.cos(a) * d, 0, math.sin(a) * d) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0), a, d
	end
	if A.id == "chatarreria" then
		part(root, { Name = "Centro", Shape = Enum.PartType.Cylinder, Size = Vector3.new(3, 46, 46), CFrame = CFrame.new(0, 1.5, 0) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(110, 104, 98), Material = Enum.Material.DiamondPlate })
		local hook = latticeCrane(root, CFrame.new(0, 3, 0), rng)
		-- auto colgando del electroimán (solo visual, sin choque)
		local carM = Instance.new("Folder")
		carM.Name = "AutoColgado"
		carM.Parent = root
		wreck(carM, CFrame.new(hook.X, hook.Y - 5, hook.Z) * CFrame.Angles(0, 0.6, math.rad(8)), rng, colors)
		for _, d in ipairs(carM:GetDescendants()) do
			if d:IsA("BasePart") then d.CanCollide = false d.Anchored = true end
		end
		for _ = 1, 16 do
			local base = spot(0.28, 0.86)
			wreck(root, base, rng, colors)
			if rng:NextNumber() < 0.5 then wreck(root, base * CFrame.new(rng:NextNumber(-2, 2), 5.2, rng:NextNumber(-2, 2)) * CFrame.Angles(0, rng:NextNumber(-0.6, 0.6), math.rad(rng:NextNumber(-12, 12))), rng, colors) end
			tireStack(root, base * CFrame.new(9, 0, 0), rng:NextInteger(1, 4))
		end
	elseif A.id == "glaciar" or A.id == "navidad" then
		local xmas = A.id == "navidad"
		part(root, { Name = "Lago", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.4, 90, 90), CFrame = CFrame.new(0, 0.1, 0) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(150, 200, 235), Material = Enum.Material.Ice, Reflectance = 0.15 })
		for _ = 1, 18 do
			local base = spot(0.3, 0.88)
			if xmas then
				if rng:NextNumber() < 0.5 then pine(root, base, rng:NextNumber(26, 40), true, rng) else gift(root, base, rng:NextNumber(6, 11), rng) end
			else
				-- picos de cristal
				for k = 1, 3 do
					local h = rng:NextNumber(10, 26)
					part(root, { Name = "Cristal", Size = Vector3.new(h * 0.3, h, h * 0.3), CFrame = base * CFrame.new(rng:NextNumber(-5, 5), h * 0.4, rng:NextNumber(-5, 5)) * CFrame.Angles(rng:NextNumber(-0.3, 0.3), k, rng:NextNumber(-0.3, 0.3)), Color = Color3.fromRGB(180, 225, 250), Material = Enum.Material.Glass, Transparency = 0.25 })
				end
			end
		end
		if xmas then
			-- muñecos de nieve y bastones de caramelo
			for _ = 1, 8 do
				local base = spot(0.2, 0.8)
				part(root, { Shape = Enum.PartType.Ball, Size = Vector3.one * 9, CFrame = base * CFrame.new(0, 4, 0), Color = Color3.new(1, 1, 1), Material = Enum.Material.Snow })
				part(root, { Shape = Enum.PartType.Ball, Size = Vector3.one * 6.5, CFrame = base * CFrame.new(0, 10.5, 0), Color = Color3.new(1, 1, 1), Material = Enum.Material.Snow })
				part(root, { Shape = Enum.PartType.Ball, Size = Vector3.one * 4.5, CFrame = base * CFrame.new(0, 15.2, 0), Color = Color3.new(1, 1, 1), Material = Enum.Material.Snow })
				part(root, { Size = Vector3.new(0.6, 0.6, 2.2), CFrame = base * CFrame.new(0, 15.2, -2.8), Color = Color3.fromRGB(255, 130, 30), Material = Enum.Material.SmoothPlastic })
				local cane = spot(0.25, 0.85)
				for k = 0, 5 do
					part(root, { Size = Vector3.new(1.6, 3, 1.6), CFrame = cane * CFrame.new(0, 1.5 + k * 3, 0), Color = (k % 2 == 0) and Color3.fromRGB(220, 30, 40) or Color3.new(1, 1, 1), Material = Enum.Material.SmoothPlastic })
				end
			end
			part(root, { Name = "PinoCentral", Size = Vector3.new(1, 1, 1), CFrame = CFrame.new(0, -10, 0), Transparency = 1, CanCollide = false })
			pine(root, CFrame.new(0, 0, 0), 60, true, rng)
		end
	elseif A.id == "caldera" then
		for i = 1, 9 do
			local base, a, d = spot(0.25, 0.85)
			local s = rng:NextNumber(26, 44)
			part(root, { Name = "Lava", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.6, s, s), CFrame = CFrame.new(base.Position + Vector3.new(0, 0.2, 0)) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(255, 100, 20), Material = Enum.Material.Neon, CanCollide = false })
			local l = Instance.new("PointLight")
			l.Color = Color3.fromRGB(255, 120, 40)
			l.Range = s * 0.8
			l.Brightness = 3
			l.Parent = root:GetChildren()[#root:GetChildren()]
			table.insert(zones, { kind = "lava", pos = base.Position, radius = s / 2 })
			rock(root, A, base * CFrame.new(s * 0.7, 4, 0), rng:NextNumber(8, 14), 1.3, rng)
		end
		for _ = 1, 10 do rock(root, A, spot(0.2, 0.9) * CFrame.new(0, 4, 0), rng:NextNumber(10, 18), rng:NextNumber(0.8, 1.6), rng) end
	elseif A.id == "ciudad" then
		for _ = 1, 10 do
			local base = spot(0.3, 0.85)
			building(root, base, rng:NextNumber(20, 34), rng:NextNumber(18, 40), rng:NextNumber(16, 26), Color3.fromRGB(rng:NextInteger(120, 160), rng:NextInteger(116, 150), rng:NextInteger(108, 140)), rng, true)
		end
		for _ = 1, 6 do
			local base = spot(0.2, 0.8)
			local bus = Instance.new("Model")
			bus.Name = "Autobus"
			part(bus, { Size = Vector3.new(8, 8, 30), CFrame = base * CFrame.new(0, 5, 0) * CFrame.Angles(0, 0, math.rad(rng:NextNumber(-10, 80))), Color = Color3.fromRGB(216, 168, 32), Material = Enum.Material.Metal })
			bus.Parent = root
		end
		for _ = 1, 14 do
			local base = spot(0.15, 0.9)
			part(root, { Name = "Barrera", Size = Vector3.new(12, 4, 2.4), CFrame = base * CFrame.new(0, 2, 0), Color = Color3.fromRGB(200, 196, 186), Material = Enum.Material.Concrete })
		end
	elseif A.id == "puerto" then
		-- canales de agua que frenan
		for i = 0, 2 do
			local a = i / 3 * math.pi * 2 + 0.5
			local c = CFrame.new(math.cos(a) * R * 0.45, 0.15, math.sin(a) * R * 0.45) * CFrame.Angles(0, -a, 0)
			part(root, { Name = "Canal", Size = Vector3.new(26, 0.4, R * 0.7), CFrame = c, Color = Color3.fromRGB(40, 70, 95), Material = Enum.Material.Glass, Transparency = 0.1, CanCollide = false })
			for t = -3, 3 do
				table.insert(zones, { kind = "agua", pos = (c * CFrame.new(0, 0, t * R * 0.1)).Position, radius = 14 })
			end
		end
		-- barco encallado y contenedores
		local ship = Instance.new("Model")
		ship.Name = "Barco"
		part(ship, { Size = Vector3.new(26, 16, 80), CFrame = CFrame.new(0, 6, 0) * CFrame.Angles(0, 0.4, math.rad(12)), Color = Color3.fromRGB(60, 40, 36), Material = Enum.Material.CorrodedMetal })
		part(ship, { Size = Vector3.new(18, 12, 20), CFrame = CFrame.new(0, 18, 0) * CFrame.Angles(0, 0.4, math.rad(12)) * CFrame.new(0, 0, 18), Color = Color3.fromRGB(230, 230, 225), Material = Enum.Material.Metal })
		ship.Parent = root
		local cc = { Color3.fromRGB(180, 50, 40), Color3.fromRGB(40, 90, 160), Color3.fromRGB(60, 140, 70), Color3.fromRGB(210, 150, 40) }
		for _ = 1, 14 do
			local base = spot(0.3, 0.88)
			part(root, { Name = "Contenedor", Size = Vector3.new(8, 8, 20), CFrame = base * CFrame.new(0, 4, 0), Color = cc[rng:NextInteger(1, 4)], Material = Enum.Material.CorrodedMetal })
			if rng:NextNumber() < 0.4 then part(root, { Name = "Contenedor", Size = Vector3.new(8, 8, 20), CFrame = base * CFrame.new(0, 12, 0) * CFrame.Angles(0, 0.2, 0), Color = cc[rng:NextInteger(1, 4)], Material = Enum.Material.CorrodedMetal }) end
		end
	elseif A.id == "base" then
		part(root, { Name = "Pista", Size = Vector3.new(40, 0.3, R * 1.6), CFrame = CFrame.new(0, 0.1, 0) * CFrame.Angles(0, 0.6, 0), Color = Color3.fromRGB(70, 70, 72), Material = Enum.Material.Asphalt, CanCollide = false })
		for i = -6, 6 do
			part(root, { Size = Vector3.new(1.4, 0.35, 10), CFrame = CFrame.new(0, 0.15, 0) * CFrame.Angles(0, 0.6, 0) * CFrame.new(0, 0, i * 30), Color = Color3.new(1, 1, 1), Material = Enum.Material.SmoothPlastic, CanCollide = false })
		end
		for _ = 1, 3 do
			local base = spot(0.55, 0.8)
			local h = Instance.new("Model")
			h.Name = "Hangar"
			part(h, { Shape = Enum.PartType.Cylinder, Size = Vector3.new(50, 34, 34), CFrame = base * CFrame.new(0, 0, 0) * CFrame.Angles(0, math.rad(90), 0), Color = Color3.fromRGB(110, 116, 100), Material = Enum.Material.Metal })
			h.Parent = root
		end
		for _ = 1, 16 do
			local base = spot(0.2, 0.9)
			-- erizo antitanque
			for k = 0, 2 do
				part(root, { Name = "Erizo", Size = Vector3.new(1, 1, 9), CFrame = base * CFrame.new(0, 3, 0) * CFrame.Angles(k * 1.05, k * 1.05, 0.6), Color = Color3.fromRGB(60, 60, 58), Material = Enum.Material.Metal })
			end
		end
		for _ = 1, 8 do
			local base = spot(0.3, 0.85)
			part(root, { Name = "Sacos", Size = Vector3.new(16, 4, 3), CFrame = base * CFrame.new(0, 2, 0), Color = Color3.fromRGB(150, 130, 90), Material = Enum.Material.Fabric })
		end
	end

	weather(root, A, R)

	-- puntos de aparición, cajas y barriles
	local spawns, crates, barrels = {}, {}, {}
	for i = 0, 11 do
		local a = i / 12 * math.pi * 2
		local p = Vector3.new(math.cos(a) * R * 0.78, 8, math.sin(a) * R * 0.78)
		table.insert(spawns, CFrame.lookAt(p, Vector3.new(0, 8, 0)))
	end
	for i = 0, 17 do
		local a = i / 18 * math.pi * 2 + 0.17
		local d = (i % 3 == 0) and R * 0.2 or ((i % 3 == 1) and R * 0.45 or R * 0.7)
		table.insert(crates, Vector3.new(math.cos(a) * d, 2.5, math.sin(a) * d))
	end
	local nb = (A.id == "chatarreria") and 16 or 8
	for i = 0, nb - 1 do
		local a = i / nb * math.pi * 2 + 0.05
		local d = rng:NextNumber(R * 0.3, R * 0.9)
		table.insert(barrels, Vector3.new(math.cos(a) * d, 2.6, math.sin(a) * d))
	end
	return { spawns = spawns, crates = crates, barrels = barrels, zones = zones, root = root, arena = A }
end

return Arena
