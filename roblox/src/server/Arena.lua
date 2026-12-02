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
local function container(root, cf, len, rng, bothSides)
	local h, d = 9, 8
	local col = CONT_COLS[rng:NextInteger(1, #CONT_COLS)]
	col = col:Lerp(Color3.fromRGB(70, 46, 32), rng:NextNumber(0, 0.2))
	local body = part(root, { Name = "Contenedor", Size = Vector3.new(len, h, d), CFrame = cf * CFrame.new(0, h / 2, 0), Color = col, Material = Enum.Material.Metal })
	-- nervaduras verticales (cara interior, la que mira a la arena = -Z local)
	local ribs = math.floor(len / 2.2)
	for k = 1, ribs - 1 do
		local x = -len / 2 + k * len / ribs
		for _, sz in ipairs(bothSides and { -1, 1 } or { -1 }) do
			part(root, { Name = "Nervio", Size = Vector3.new(0.35, h - 0.9, 0.3), CFrame = cf * CFrame.new(x, h / 2, sz * (d / 2 + 0.12)), Color = col:Lerp(Color3.new(0, 0, 0), 0.2), Material = Enum.Material.Metal, CanCollide = false, CastShadow = false })
		end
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
local function latticeCrane(root, base, rng, H)
	local Y = Color3.fromRGB(214, 164, 38)
	H = H or 44
	local W = 4.5
	local function P(x, y, z) return base:PointToWorldSpace(Vector3.new(x, y, z)) end
	local c = { { -W / 2, -W / 2 }, { W / 2, -W / 2 }, { W / 2, W / 2 }, { -W / 2, W / 2 } }
	for i = 1, 4 do beam(root, P(c[i][1], 0, c[i][2]), P(c[i][1], H, c[i][2]), 0.7, Y, true) end
	for y = 0, H - 5, 5 do
		for i = 1, 4 do
			local a, b = c[i], c[i % 4 + 1]
			beam(root, P(a[1], y, a[2]), P(b[1], y + 5, b[2]), 0.3, Y)
			beam(root, P(a[1], y + 5, a[2]), P(b[1], y + 5, b[2]), 0.35, Y)
		end
	end
	part(root, { Name = "Cabina", Size = Vector3.new(5.5, 4, 5), CFrame = base * CFrame.new(0, H + 2, 0), Color = Y, Material = Enum.Material.Metal })
	part(root, { Name = "Vidrio", Size = Vector3.new(5.6, 1.8, 3.8), CFrame = base * CFrame.new(0, H + 2.6, 0), Color = Color3.fromRGB(40, 60, 70), Material = Enum.Material.Glass, Transparency = 0.2, CanCollide = false })
	local L = 46
	for _, z in ipairs({ -1.2, 1.2 }) do
		beam(root, P(-12, H + 4.5, z), P(L - 12, H + 4.5, z), 0.5, Y)
		for x = 0, L - 4, 4 do
			beam(root, P(-12 + x, H + 4.5, z), P(-12 + x + 4, H + 6.7 - (x + 4) / L * 1.2, 0), 0.25, Y)
		end
	end
	beam(root, P(-12, H + 6.7, 0), P(L - 12, H + 5.5, 0), 0.4, Y)
	part(root, { Name = "Contrapeso", Size = Vector3.new(5, 3.5, 4), CFrame = base * CFrame.new(-11, H + 4, 0), Color = Color3.fromRGB(90, 90, 86), Material = Enum.Material.Concrete })
	local tip = P(L - 15, H + 4.5, 0)
	local hookY = base.Position.Y + H * 0.5
	beam(root, tip, Vector3.new(tip.X, hookY + 1.5, tip.Z), 0.15, Color3.fromRGB(30, 30, 30))
	part(root, { Name = "Electroiman", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.2, 7, 7), CFrame = CFrame.new(tip.X, hookY + 0.6, tip.Z) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(46, 46, 50), Material = Enum.Material.DiamondPlate, CanCollide = false })
	return Vector3.new(tip.X, hookY, tip.Z)
end

-- ===== modelos detallados de cada arena =====
local function wedge(root, props) return part(root, props, "WedgePart") end

-- barrera de hormigón tipo "New Jersey": base ancha, caras inclinadas y franjas pintadas
local function jersey(root, cf, len, striped)
	local C = Color3.fromRGB(196, 192, 182)
	part(root, { Name = "Barrera", Size = Vector3.new(len, 1.2, 2.6), CFrame = cf * CFrame.new(0, 0.6, 0), Color = C, Material = Enum.Material.Concrete })
	part(root, { Name = "Barrera", Size = Vector3.new(len, 2.6, 0.9), CFrame = cf * CFrame.new(0, 2.5, 0), Color = C, Material = Enum.Material.Concrete })
	for _, sz in ipairs({ -1, 1 }) do
		wedge(root, { Name = "BarreraTalud", Size = Vector3.new(len, 1.1, 0.85), CFrame = cf * CFrame.new(0, 1.75, sz * 0.87) * CFrame.Angles(0, sz < 0 and math.pi or 0, 0), Color = C, Material = Enum.Material.Concrete, CanCollide = false })
	end
	if striped then
		for k = -2, 2 do
			if k % 2 == 0 then part(root, { Name = "Franja", Size = Vector3.new(len / 5, 0.8, 0.95), CFrame = cf * CFrame.new(k * len / 5, 3.1, 0), Color = Color3.fromRGB(210, 50, 40), Material = Enum.Material.SmoothPlastic, CanCollide = false }) end
		end
	end
end

-- muro de sacos de arena: filas de sacos redondeados, intercalados
local function sandbags(root, cf, len, rows, rng)
	local cols = { Color3.fromRGB(168, 148, 104), Color3.fromRGB(150, 132, 92), Color3.fromRGB(176, 158, 116), Color3.fromRGB(138, 124, 88) }
	local bl = 3.6
	for r = 0, rows - 1 do
		local n = math.floor(len / bl)
		local off = (r % 2 == 1) and bl / 2 or 0
		for k = 0, n - 1 do
			local x = -len / 2 + bl / 2 + k * bl + off
			if x < len / 2 then
				-- saco: cuerpo acolchado (bloque con los bordes biselados por dos piezas más finas)
				local sc = cf * CFrame.new(x, 0.5 + r * 0.95, (r % 2) * 0.12) * CFrame.Angles(rng:NextNumber(-0.04, 0.04), rng:NextNumber(-0.07, 0.07), rng:NextNumber(-0.03, 0.03))
				local col2 = cols[rng:NextInteger(1, #cols)]
				part(root, { Name = "Saco", Size = Vector3.new(bl * 0.9, 0.8, 1.8), CFrame = sc, Color = col2, Material = Enum.Material.Fabric, CanCollide = false })
				part(root, { Name = "Saco", Size = Vector3.new(bl * 0.97, 0.55, 1.55), CFrame = sc, Color = col2, Material = Enum.Material.Fabric, CanCollide = false })
			end
		end
	end
	part(root, { Name = "SacosColision", Size = Vector3.new(len, rows * 1.0 + 0.2, 1.9), CFrame = cf * CFrame.new(0, (rows * 1.0 + 0.2) / 2, 0), Transparency = 1 })
end

-- cono de tránsito: base negra y tres tramos que se angostan, con franja reflectiva
local function cone(root, cf)
	part(root, { Name = "ConoBase", Size = Vector3.new(1.7, 0.25, 1.7), CFrame = cf * CFrame.new(0, 0.12, 0), Color = Color3.fromRGB(30, 30, 30), Material = Enum.Material.Rubber })
	local r = { 1.15, 0.85, 0.55 }
	for k = 1, 3 do
		part(root, { Name = "Cono", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.85, r[k], r[k]), CFrame = cf * CFrame.new(0, 0.25 + (k - 0.5) * 0.85, 0) * CFrame.Angles(0, 0, math.rad(90)), Color = k == 2 and Color3.new(1, 1, 1) or Color3.fromRGB(240, 100, 20), Material = k == 2 and Enum.Material.SmoothPlastic or Enum.Material.Plastic, CanCollide = k == 1 })
	end
end

-- autobús: carrocería, ventanillas, techo, paragolpes, ruedas y franja; puede estar volcado
local function bus(root, cf, rng)
	local m = Instance.new("Model")
	m.Name = "Autobus"
	local Y = Color3.fromRGB(214, 164, 30):Lerp(Color3.fromRGB(110, 80, 50), rng:NextNumber(0, 0.35))
	local L, W, H = 30, 8, 8
	part(m, { Name = "Carroceria", Size = Vector3.new(W, H - 1.5, L), CFrame = cf * CFrame.new(0, 2.6 + (H - 1.5) / 2, 0), Color = Y, Material = Enum.Material.Metal })
	part(m, { Name = "Techo", Size = Vector3.new(W - 0.4, 0.5, L - 0.6), CFrame = cf * CFrame.new(0, 2.6 + H - 1.2, 0), Color = Color3.fromRGB(230, 230, 224), Material = Enum.Material.Metal })
	part(m, { Name = "Bajo", Size = Vector3.new(W - 0.6, 1.4, L - 2), CFrame = cf * CFrame.new(0, 1.9, 0), Color = Color3.fromRGB(34, 34, 36), Material = Enum.Material.Metal })
	for _, sx in ipairs({ -1, 1 }) do
		part(m, { Name = "Ventanillas", Size = Vector3.new(0.15, 2.4, L - 6), CFrame = cf * CFrame.new(sx * (W / 2 + 0.05), 7.3, -1), Color = Color3.fromRGB(26, 34, 40), Material = Enum.Material.Glass, Reflectance = 0.2, CanCollide = false })
		for k = -5, 5 do
			part(m, { Name = "Parante", Size = Vector3.new(0.2, 2.5, 0.35), CFrame = cf * CFrame.new(sx * (W / 2 + 0.1), 7.3, -1 + k * (L - 6) / 11), Color = Y, Material = Enum.Material.Metal, CanCollide = false })
		end
		part(m, { Name = "Franja", Size = Vector3.new(0.12, 0.6, L - 0.4), CFrame = cf * CFrame.new(sx * (W / 2 + 0.06), 4.6, 0), Color = Color3.fromRGB(30, 30, 30), Material = Enum.Material.SmoothPlastic, CanCollide = false })
		for _, z in ipairs({ -L / 2 + 5, L / 2 - 6 }) do
			part(m, { Name = "Rueda", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.4, 3.6, 3.6), CFrame = cf * CFrame.new(sx * (W / 2 - 0.5), 1.8, z), Color = Color3.fromRGB(28, 28, 28), Material = Enum.Material.Rubber, CanCollide = false })
		end
	end
	part(m, { Name = "Parabrisas", Size = Vector3.new(W - 0.8, 3.2, 0.15), CFrame = cf * CFrame.new(0, 7, -L / 2 - 0.05), Color = Color3.fromRGB(26, 34, 40), Material = Enum.Material.Glass, Reflectance = 0.25, CanCollide = false })
	part(m, { Name = "Paragolpes", Size = Vector3.new(W + 0.2, 1, 0.6), CFrame = cf * CFrame.new(0, 2.4, -L / 2 - 0.2), Color = Color3.fromRGB(40, 40, 42), Material = Enum.Material.Metal, CanCollide = false })
	for _, sx in ipairs({ -1, 1 }) do
		part(m, { Name = "Faro", Size = Vector3.new(1.1, 0.7, 0.2), CFrame = cf * CFrame.new(sx * (W / 2 - 1.2), 3.6, -L / 2 - 0.1), Color = Color3.fromRGB(230, 230, 210), Material = Enum.Material.Glass, CanCollide = false })
	end
	m.Parent = root
	return m
end

-- edificio: ventanas en las cuatro caras con alféizar, franjas por piso, cornisa, azotea con equipos y planta baja
local function building2(root, cf, w, h, d, col, rng, broken)
	local m = Instance.new("Model")
	m.Name = "Edificio"
	part(m, { Name = "Cuerpo", Size = Vector3.new(w, h, d), CFrame = cf * CFrame.new(0, h / 2, 0), Color = col, Material = rng:NextNumber() < 0.5 and Enum.Material.Concrete or Enum.Material.Brick })
	local trim = col:Lerp(Color3.fromRGB(235, 230, 220), 0.45)
	part(m, { Name = "Cornisa", Size = Vector3.new(w + 1, 1.2, d + 1), CFrame = cf * CFrame.new(0, h + 0.6, 0), Color = trim, Material = Enum.Material.Concrete })
	part(m, { Name = "Zocalo", Size = Vector3.new(w + 0.4, 3, d + 0.4), CFrame = cf * CFrame.new(0, 1.5, 0), Color = col:Lerp(Color3.new(0, 0, 0), 0.35), Material = Enum.Material.Slate })
	local faces = { { CFrame.new(0, 0, -d / 2), w }, { CFrame.new(0, 0, d / 2) * CFrame.Angles(0, math.pi, 0), w }, { CFrame.new(-w / 2, 0, 0) * CFrame.Angles(0, -math.pi / 2, 0), d }, { CFrame.new(w / 2, 0, 0) * CFrame.Angles(0, math.pi / 2, 0), d } }
	for _, f in ipairs(faces) do
		local fc, fw = cf * f[1], f[2]
		for y = 7, h - 4, 7 do
			part(m, { Name = "Piso", Size = Vector3.new(fw, 0.5, 0.4), CFrame = fc * CFrame.new(0, y - 2.4, -0.15), Color = trim, Material = Enum.Material.Concrete, CanCollide = false })
			for x = -fw / 2 + 3.5, fw / 2 - 3.5, 5.5 do
				local lit = rng:NextNumber() < 0.12
				local broke = broken and rng:NextNumber() < 0.25
				part(m, { Name = "Ventana", Size = Vector3.new(2.8, 3.6, 0.3), CFrame = fc * CFrame.new(x, y, -0.12), Color = broke and Color3.fromRGB(12, 12, 14) or (lit and Color3.fromRGB(255, 210, 120) or Color3.fromRGB(36, 46, 56)), Material = lit and Enum.Material.Neon or (broke and Enum.Material.Slate or Enum.Material.Glass), Reflectance = (lit or broke) and 0 or 0.3, CanCollide = false })
				part(m, { Name = "Alfeizar", Size = Vector3.new(3.3, 0.3, 0.6), CFrame = fc * CFrame.new(x, y - 1.95, -0.3), Color = trim, Material = Enum.Material.Concrete, CanCollide = false })
			end
		end
	end
	-- azotea
	for _ = 1, rng:NextInteger(1, 3) do
		part(m, { Name = "Equipo", Size = Vector3.new(rng:NextNumber(2.5, 4), rng:NextNumber(1.5, 2.5), rng:NextNumber(2.5, 4)), CFrame = cf * CFrame.new(rng:NextNumber(-w / 3, w / 3), h + 2, rng:NextNumber(-d / 3, d / 3)), Color = Color3.fromRGB(170, 170, 166), Material = Enum.Material.Metal })
	end
	if rng:NextNumber() < 0.5 then
		part(m, { Name = "Tanque", Shape = Enum.PartType.Cylinder, Size = Vector3.new(4, 4, 4), CFrame = cf * CFrame.new(w / 4, h + 3.2, -d / 4) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(120, 90, 60), Material = Enum.Material.WoodPlanks })
	end
	if broken then
		for _ = 1, 7 do
			part(m, { Name = "Escombro", Size = Vector3.new(rng:NextNumber(2, 6), rng:NextNumber(1.5, 3.5), rng:NextNumber(2, 6)), CFrame = cf * CFrame.new(rng:NextNumber(-w, w) * 0.6, 1, -d / 2 - rng:NextNumber(2, 8)) * CFrame.Angles(rng:NextNumber(-0.5, 0.5), rng:NextNumber(0, 3), rng:NextNumber(-0.5, 0.5)), Color = col:Lerp(Color3.fromRGB(90, 86, 80), 0.4), Material = Enum.Material.Concrete })
		end
		for _ = 1, 4 do
			part(m, { Name = "Hierro", Size = Vector3.new(0.25, 0.25, rng:NextNumber(3, 6)), CFrame = cf * CFrame.new(rng:NextNumber(-w, w) * 0.5, 1.5, -d / 2 - rng:NextNumber(2, 6)) * CFrame.Angles(rng:NextNumber(-1, 1), rng:NextNumber(0, 3), 0), Color = Color3.fromRGB(90, 60, 45), Material = Enum.Material.CorrodedMetal, CanCollide = false })
		end
	end
	m.Parent = root
	return m
end

-- hangar abovedado: bóveda con costillas, fachada con portón y luces
local function hangar(root, cf, rng)
	local m = Instance.new("Model")
	m.Name = "Hangar"
	local L, Rr = 50, 17
	local C = Color3.fromRGB(104, 110, 92)
	part(m, { Name = "Boveda", Shape = Enum.PartType.Cylinder, Size = Vector3.new(L, Rr * 2, Rr * 2), CFrame = cf * CFrame.Angles(0, math.rad(90), 0), Color = C, Material = Enum.Material.Metal })
	for k = -4, 4 do
		part(m, { Name = "Costilla", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.8, Rr * 2 + 0.6, Rr * 2 + 0.6), CFrame = cf * CFrame.new(0, 0, k * L / 9) * CFrame.Angles(0, math.rad(90), 0), Color = C:Lerp(Color3.new(0, 0, 0), 0.25), Material = Enum.Material.Metal, CanCollide = false })
	end
	-- fachada: muro con portón oscuro y franjas de peligro
	part(m, { Name = "Fachada", Size = Vector3.new(Rr * 1.9, Rr * 0.95, 0.6), CFrame = cf * CFrame.new(0, Rr * 0.47, -L / 2 - 0.2), Color = Color3.fromRGB(140, 140, 132), Material = Enum.Material.Concrete })
	part(m, { Name = "Porton", Size = Vector3.new(Rr * 1.2, Rr * 0.75, 0.4), CFrame = cf * CFrame.new(0, Rr * 0.375, -L / 2 - 0.55), Color = Color3.fromRGB(46, 48, 44), Material = Enum.Material.DiamondPlate })
	for k = -3, 3 do
		part(m, { Name = "Peligro", Size = Vector3.new(1.4, 1, 0.3), CFrame = cf * CFrame.new(k * 2.6, Rr * 0.78, -L / 2 - 0.6) * CFrame.Angles(0, 0, math.rad(35)), Color = (k % 2 == 0) and Color3.fromRGB(230, 180, 30) or Color3.fromRGB(30, 30, 30), Material = Enum.Material.SmoothPlastic, CanCollide = false })
	end
	local lamp = part(m, { Name = "Luz", Size = Vector3.new(1.2, 0.6, 0.8), CFrame = cf * CFrame.new(0, Rr * 0.9, -L / 2 - 0.8), Color = Color3.fromRGB(255, 230, 170), Material = Enum.Material.Neon, CanCollide = false })
	local l = Instance.new("SpotLight")
	l.Face = Enum.NormalId.Bottom
	l.Range = 30
	l.Brightness = 2
	l.Angle = 70
	l.Parent = lamp
	m.Parent = root
	return m
end

-- barco encallado: casco con proa en cuña, cubierta, puente con ventanas, chimenea y contenedores en cubierta
local function ship(root, cf, rng, contFn)
	local m = Instance.new("Model")
	m.Name = "Barco"
	local L, W, H = 80, 26, 14
	local hull = Color3.fromRGB(34, 38, 46)
	part(m, { Name = "Casco", Size = Vector3.new(W, H, L * 0.8), CFrame = cf * CFrame.new(0, H / 2, L * 0.1), Color = hull, Material = Enum.Material.Metal })
	wedge(m, { Name = "Proa", Size = Vector3.new(W, H, L * 0.2), CFrame = cf * CFrame.new(0, H / 2, -L * 0.4) * CFrame.Angles(0, math.pi, 0), Color = hull, Material = Enum.Material.Metal })
	-- chorreaduras de óxido en los costados
	for _ = 1, 14 do
		local sx = rng:NextNumber() < 0.5 and -1 or 1
		part(m, { Name = "Oxido", Size = Vector3.new(0.1, rng:NextNumber(3, 9), rng:NextNumber(0.8, 2.5)), CFrame = cf * CFrame.new(sx * (W / 2 + 0.06), H - rng:NextNumber(3, 6), rng:NextNumber(-L * 0.25, L * 0.45)), Color = Color3.fromRGB(rng:NextInteger(110, 140), rng:NextInteger(54, 68), rng:NextInteger(28, 36)), Material = Enum.Material.CorrodedMetal, CanCollide = false, CastShadow = false })
	end
	part(m, { Name = "Linea", Size = Vector3.new(W + 0.2, 1.4, L * 0.8 + 0.2), CFrame = cf * CFrame.new(0, 3, L * 0.1), Color = Color3.fromRGB(150, 30, 28), Material = Enum.Material.Metal })
	part(m, { Name = "Cubierta", Size = Vector3.new(W - 1, 0.6, L * 0.8 - 1), CFrame = cf * CFrame.new(0, H + 0.3, L * 0.1), Color = Color3.fromRGB(80, 90, 84), Material = Enum.Material.DiamondPlate })
	-- puente de mando
	local bcf = cf * CFrame.new(0, H, L * 0.38)
	part(m, { Name = "Puente", Size = Vector3.new(W - 6, 14, 12), CFrame = bcf * CFrame.new(0, 7, 0), Color = Color3.fromRGB(226, 224, 216), Material = Enum.Material.Metal })
	for y = 4, 12, 4 do
		part(m, { Name = "Ventanas", Size = Vector3.new(W - 7, 1.4, 0.2), CFrame = bcf * CFrame.new(0, y, -6.05), Color = Color3.fromRGB(30, 40, 50), Material = Enum.Material.Glass, Reflectance = 0.3, CanCollide = false })
	end
	part(m, { Name = "Chimenea", Size = Vector3.new(5, 9, 6), CFrame = bcf * CFrame.new(0, 18.5, 3), Color = Color3.fromRGB(160, 40, 34), Material = Enum.Material.Metal })
	part(m, { Name = "ChimeneaBorde", Size = Vector3.new(5.2, 1.4, 6.2), CFrame = bcf * CFrame.new(0, 22.4, 3), Color = Color3.fromRGB(30, 30, 30), Material = Enum.Material.Metal, CanCollide = false })
	-- contenedores en cubierta
	for k = 0, 3 do
		for j = -1, 1, 2 do
			if rng:NextNumber() < 0.8 then
				contFn(m, cf * CFrame.new(j * 4.5, H + 0.6, -L * 0.25 + k * 10.5) * CFrame.Angles(0, math.pi / 2, 0), 8.5, rng, true)
			end
		end
	end
	m.Parent = root
	return m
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
	if A.id ~= "glaciar" and A.id ~= "navidad" then
		-- roca modelada de la biblioteca (en la caldera, oscurecida como roca volcánica) con choque invisible
		local m = Scenery.visual("roca", s * 1.15, true, cf * CFrame.new(0, -s * h * 0.35, 0) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0), nil, root)
		if m then
			local _, ext = m:GetBoundingBox()
			if h > 1.2 then
				m:ScaleTo(m:GetScale() * math.min(h, 2))
			end
			for _, d in ipairs(m:GetDescendants()) do
				if d:IsA("BasePart") then
					d.Anchored = true
					-- forma de la malla, pero con el material de roca de Roblox y el color de la arena (combina con el terreno)
					if d:IsA("MeshPart") then pcall(function() d.TextureID = "" end) end
					d.Material = A.id == "caldera" and Enum.Material.Basalt or Enum.Material.Rock
					d.Color = A.id == "caldera" and Color3.fromRGB(70, 56, 50) or A.rock
				elseif d:IsA("SurfaceAppearance") then
					-- el color de la textura se multiplica: oscuro para que la roca no quede clara
					pcall(function() d.Color = A.id == "caldera" and Color3.fromRGB(74, 58, 52) or A.rock:Lerp(Color3.fromRGB(120, 110, 100), 0.4) end)
				end
			end
			local c, size = m:GetBoundingBox()
			return part(root, { Name = "Roca", Shape = Enum.PartType.Ball, Size = Vector3.new(size.X * 0.85, size.Y * 0.9, size.Z * 0.85), CFrame = c, Transparency = 1 })
		end
	end
	if A.id == "glaciar" then
		-- bloque de glaciar: varios témpanos angulosos inclinados, de celeste a blanco, con nieve encima
		local base = cf * CFrame.new(0, -s * h * 0.45, 0)
		local main
		local ice = { Color3.fromRGB(170, 214, 240), Color3.fromRGB(140, 196, 232), Color3.fromRGB(200, 232, 248), Color3.fromRGB(120, 176, 220) }
		for k = 1, rng:NextInteger(3, 5) do
			local hh = s * h * rng:NextNumber(0.55, 1.1)
			local w = s * rng:NextNumber(0.3, 0.55)
			local c = base * CFrame.new(rng:NextNumber(-s * 0.35, s * 0.35), hh * 0.45, rng:NextNumber(-s * 0.3, s * 0.3)) * CFrame.Angles(rng:NextNumber(-0.35, 0.35), rng:NextNumber(0, 6.28), rng:NextNumber(-0.35, 0.35))
			local p = part(root, { Name = "Tempano", Size = Vector3.new(w, hh, w * rng:NextNumber(0.6, 1.1)), CFrame = c, Color = ice[rng:NextInteger(1, #ice)], Material = (k % 2 == 0) and Enum.Material.Glacier or Enum.Material.Ice, Reflectance = 0.08 })
			main = main or p
			part(root, { Name = "Nieve", Size = Vector3.new(w * 1.05, math.min(1.2, hh * 0.1), w * 1.05), CFrame = c * CFrame.new(0, hh / 2, 0), Color = Color3.fromRGB(246, 250, 255), Material = Enum.Material.Snow, CanCollide = false })
		end
		return main
	end
	return part(root, {
		Name = "Roca", Shape = Enum.PartType.Ball, Size = Vector3.new(s, s * h, s * rng:NextNumber(0.8, 1.2)),
		CFrame = cf * CFrame.Angles(rng:NextNumber(0, 3), rng:NextNumber(0, 3), 0),
		Color = A.rock, Material = A.id == "navidad" and Enum.Material.Snow or Enum.Material.Rock,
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
	-- rampa de acero: plancha antideslizante, laterales con franjas de peligro y vigas de apoyo
	part(root, { Name = "Rampa", Size = Vector3.new(16, 6, 22), CFrame = cf * CFrame.new(0, 3, 0), Color = col or Color3.fromRGB(118, 114, 108), Material = Enum.Material.DiamondPlate }, "WedgePart")
	for _, sx in ipairs({ -1, 1 }) do
		part(root, { Name = "RampaBorde", Size = Vector3.new(0.8, 6.3, 22.3), CFrame = cf * CFrame.new(sx * 8.3, 3.05, 0), Color = Color3.fromRGB(40, 40, 40), Material = Enum.Material.Metal, CanCollide = false }, "WedgePart")
		-- franjas amarillas y negras sobre el lateral
		for k = 0, 4 do
			local z = -9 + k * 4.5
			local y = 6 * (z + 11) / 22
			part(root, { Name = "Peligro", Size = Vector3.new(0.85, 0.9, 1.6), CFrame = cf * CFrame.new(sx * 8.3, math.max(0.5, y - 0.5), z) * CFrame.Angles(math.rad(35), 0, 0), Color = (k % 2 == 0) and Color3.fromRGB(240, 186, 30) or Color3.fromRGB(26, 26, 26), Material = Enum.Material.SmoothPlastic, CanCollide = false })
		end
	end
	-- borde superior reforzado
	part(root, { Name = "RampaLabio", Size = Vector3.new(16.4, 0.6, 1), CFrame = cf * CFrame.new(0, 6, 10.6), Color = Color3.fromRGB(240, 186, 30), Material = Enum.Material.Metal, CanCollide = false })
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
			jersey(root, cf, seg, i % 2 == 0)
			if i % 6 == 0 then cone(root, cf * CFrame.new(rng:NextNumber(-6, 6), 0, -3)) end
		elseif A.id == "puerto" then
			part(root, { Name = "Muelle", Size = Vector3.new(seg, 4, 5), CFrame = cf * CFrame.new(0, 2, 0), Color = Color3.fromRGB(106, 110, 114), Material = Enum.Material.Concrete })
			if i % 3 == 0 then part(root, { Name = "Bolardo", Shape = Enum.PartType.Cylinder, Size = Vector3.new(3, 2.4, 2.4), CFrame = cf * CFrame.new(0, 5.5, -1.5) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(42, 44, 48), Material = Enum.Material.Metal }) end
		elseif A.id == "base" then
			sandbags(root, cf, seg, 3, rng)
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
			latticeCrane(root, CFrame.new(math.cos(a) * d, 0, math.sin(a) * d) * CFrame.Angles(0, -a + math.pi, 0), rng, rng:NextNumber(60, 90))
		end
	end
	task.spawn(function()
		local ok, err = pcall(Scenery.buildArena, A, R, root)
		if not ok then
			warn("Paisaje arena:", err)
			return
		end
		-- el terreno ya cubre el piso: la placa queda invisible (sigue dando el choque) y sobran los parches
		if root.Parent then
			for _, c in ipairs(root:GetChildren()) do
				if c.Name == "Suelo" then
					c.Transparency = 1
				elseif c.Name == "Parche" then
					c:Destroy()
				end
			end
		end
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
		local bcols = { Color3.fromRGB(150, 140, 126), Color3.fromRGB(170, 120, 96), Color3.fromRGB(126, 132, 140), Color3.fromRGB(184, 170, 140), Color3.fromRGB(120, 84, 70) }
		for _ = 1, 10 do
			local base = spot(0.3, 0.85)
			building2(root, base, rng:NextNumber(20, 34), rng:NextNumber(18, 40), rng:NextNumber(16, 26), bcols[rng:NextInteger(1, #bcols)], rng, true)
		end
		for _ = 1, 6 do
			local base = spot(0.2, 0.8)
			-- algunos volcados de costado
			local tip = rng:NextNumber() < 0.45 and CFrame.Angles(0, 0, math.rad(90)) * CFrame.new(4, -4.5, 0) or CFrame.new()
			bus(root, base * tip, rng)
		end
		for _ = 1, 14 do
			local base = spot(0.15, 0.9)
			jersey(root, base, 12, rng:NextNumber() < 0.5)
			for k = 1, rng:NextInteger(0, 3) do cone(root, base * CFrame.new(rng:NextNumber(-8, 8), 0, rng:NextNumber(-6, -3))) end
		end
		-- asfalto gastado: parches reparados, grietas, alcantarillas y manchas de aceite
		for _ = 1, 40 do
			local a2, d2 = rng:NextNumber(0, 6.28), rng:NextNumber(0, R * 0.95)
			local w2, l2 = rng:NextNumber(6, 22), rng:NextNumber(6, 22)
			local g = rng:NextInteger(44, 70)
			part(root, { Name = "Bache", Size = Vector3.new(w2, 0.06, l2), CFrame = CFrame.new(math.cos(a2) * d2, 0.03, math.sin(a2) * d2) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0), Color = Color3.fromRGB(g, g, g + 2), Material = Enum.Material.Asphalt, CanCollide = false, CastShadow = false })
		end
		for _ = 1, 30 do
			local o = Vector3.new(rng:NextNumber(-R, R) * 0.9, 0.07, rng:NextNumber(-R, R) * 0.9)
			local ang = rng:NextNumber(0, 6.28)
			for k = 1, rng:NextInteger(2, 4) do
				local len = rng:NextNumber(3, 8)
				local dir = Vector3.new(math.cos(ang), 0, math.sin(ang))
				part(root, { Name = "Grieta", Size = Vector3.new(0.25, 0.04, len), CFrame = CFrame.lookAt(o + dir * len / 2, o + dir * len), Color = Color3.fromRGB(24, 24, 26), Material = Enum.Material.SmoothPlastic, CanCollide = false, CastShadow = false })
				o = o + dir * len
				ang += rng:NextNumber(-0.8, 0.8)
			end
		end
		for _ = 1, 10 do
			local c2 = Vector3.new(rng:NextNumber(-R, R) * 0.85, 0.06, rng:NextNumber(-R, R) * 0.85)
			part(root, { Name = "Alcantarilla", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.12, 3.4, 3.4), CFrame = CFrame.new(c2) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(58, 56, 52), Material = Enum.Material.DiamondPlate, CanCollide = false })
		end
		for _ = 1, 14 do
			local c2 = Vector3.new(rng:NextNumber(-R, R) * 0.85, 0.05, rng:NextNumber(-R, R) * 0.85)
			local sz2 = rng:NextNumber(3, 8)
			part(root, { Name = "Aceite", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.05, sz2, sz2 * rng:NextNumber(0.6, 1)), CFrame = CFrame.new(c2) * CFrame.Angles(0, rng:NextNumber(0, 6), math.rad(90)), Color = Color3.fromRGB(20, 20, 24), Material = Enum.Material.Glass, Reflectance = 0.15, Transparency = 0.25, CanCollide = false, CastShadow = false })
		end
		-- calles que se cruzan: líneas discontinuas y paso de cebra
		for _, rot in ipairs({ 0, math.pi / 2 }) do
			for x = -R + 20, R - 20, 22 do
				if math.abs(x) > 30 then part(root, { Name = "Linea", Size = Vector3.new(1, 0.08, 9), CFrame = CFrame.Angles(0, rot, 0) * CFrame.new(0, 0.05, x), Color = Color3.fromRGB(240, 230, 200), Material = Enum.Material.SmoothPlastic, CanCollide = false }) end
			end
			for k = -5, 5 do
				part(root, { Name = "Cebra", Size = Vector3.new(1.6, 0.08, 12), CFrame = CFrame.Angles(0, rot, 0) * CFrame.new(k * 3.2, 0.05, 26), Color = Color3.fromRGB(240, 240, 236), Material = Enum.Material.SmoothPlastic, CanCollide = false })
			end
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
		ship(root, CFrame.new(0, -2, 0) * CFrame.Angles(0, 0.4, math.rad(10)), rng, container)
		-- juntas de las losas de hormigón
		for k = -R, R, 24 do
			part(root, { Name = "Junta", Size = Vector3.new(0.3, 0.05, R * 2), CFrame = CFrame.new(k, 0.03, 0), Color = Color3.fromRGB(70, 72, 76), Material = Enum.Material.SmoothPlastic, CanCollide = false, CastShadow = false })
			part(root, { Name = "Junta", Size = Vector3.new(R * 2, 0.05, 0.3), CFrame = CFrame.new(0, 0.03, k), Color = Color3.fromRGB(70, 72, 76), Material = Enum.Material.SmoothPlastic, CanCollide = false, CastShadow = false })
		end
		-- muelle: franjas amarillas de carga, charcos y manchas de óxido
		for k = -6, 6 do
			for _, x in ipairs({ -R * 0.62, R * 0.62 }) do
				part(root, { Name = "Franja", Size = Vector3.new(0.9, 0.06, 14), CFrame = CFrame.new(x, 0.04, k * 34) * CFrame.Angles(0, 0, 0), Color = Color3.fromRGB(226, 182, 40), Material = Enum.Material.SmoothPlastic, CanCollide = false, CastShadow = false })
			end
		end
		for _ = 1, 22 do
			local c2 = Vector3.new(rng:NextNumber(-R, R) * 0.85, 0.05, rng:NextNumber(-R, R) * 0.85)
			local sz2 = rng:NextNumber(5, 14)
			part(root, { Name = "Charco", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.05, sz2, sz2 * rng:NextNumber(0.5, 1)), CFrame = CFrame.new(c2) * CFrame.Angles(0, rng:NextNumber(0, 6), math.rad(90)), Color = Color3.fromRGB(60, 72, 84), Material = Enum.Material.Glass, Reflectance = 0.35, Transparency = 0.2, CanCollide = false, CastShadow = false })
		end
		for _ = 1, 14 do
			local base = spot(0.3, 0.88)
			container(root, base * CFrame.Angles(0, math.pi / 2, 0), 20, rng, true)
			if rng:NextNumber() < 0.4 then container(root, base * CFrame.Angles(0, math.pi / 2 + rng:NextNumber(-0.25, 0.25), 0) * CFrame.new(rng:NextNumber(-1, 1), 9, 0), 20, rng, true) end
		end
	elseif A.id == "base" then
		part(root, { Name = "Pista", Size = Vector3.new(40, 0.3, R * 1.6), CFrame = CFrame.new(0, 0.1, 0) * CFrame.Angles(0, 0.6, 0), Color = Color3.fromRGB(70, 70, 72), Material = Enum.Material.Asphalt, CanCollide = false })
		for i = -6, 6 do
			part(root, { Size = Vector3.new(1.4, 0.35, 10), CFrame = CFrame.new(0, 0.15, 0) * CFrame.Angles(0, 0.6, 0) * CFrame.new(0, 0, i * 30), Color = Color3.new(1, 1, 1), Material = Enum.Material.SmoothPlastic, CanCollide = false })
		end
		for _ = 1, 3 do
			local base = spot(0.55, 0.8)
			hangar(root, base, rng)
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
			sandbags(root, base, 16, 4, rng)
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
