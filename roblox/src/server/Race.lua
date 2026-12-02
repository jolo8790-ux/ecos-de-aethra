-- Carreras de karts: las mismas pistas de la web (puntos de control → curva cerrada), 3 vueltas,
-- turbos, cajas de objetos, rampas, bots que siguen la pista, puestos, premios en Ecos.
-- La pista se arma lejos de la arena de Destrucción (Config.RACE.ORIGIN), así los dos modos conviven.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local HttpService = game:GetService("HttpService")
local Debris = game:GetService("Debris")

local Shared = ReplicatedStorage:WaitForChild("Aethra")
local Config = require(Shared.Config)
local Tracks = require(Shared.Tracks)
local Drive = require(Shared.Drive)
local Scenery = require(script.Parent.Scenery)
local Sfx = require(Shared.Sfx)

local Race = {}
local S = Config.S
local RC = Config.RACE
local ctx -- data, publish, save, remotes, Vehicles
local folder, fx
local track -- { T, pts, tan, N, W }
local trackIndex = 0
local racers = {} -- lista
local phase, phaseEnd = "idle", 0
local raceStart = 0
local finishCount = 0
local boxes = {}

local function now() return workspace:GetServerTimeNow() end

local function hexColor(h)
	return Color3.fromRGB(math.floor(h / 65536) % 256, math.floor(h / 256) % 256, h % 256)
end

local function part(parent, props, class)
	local p = Instance.new(class or "Part")
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for k, v in pairs(props) do p[k] = v end
	p.Parent = parent
	return p
end

-- ---------- la pista ----------
local function catmull(p0, p1, p2, p3, t)
	local t2, t3 = t * t, t * t * t
	return 0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3)
end

local ROAD = {
	planks = { Enum.Material.WoodPlanks, Color3.fromRGB(150, 104, 66) },
	forest = { Enum.Material.Wood, Color3.fromRGB(120, 84, 52) },
	ice = { Enum.Material.Ice, Color3.fromRGB(200, 230, 250) },
	sand = { Enum.Material.Sandstone, Color3.fromRGB(214, 160, 110) },
	basalt = { Enum.Material.Basalt, Color3.fromRGB(70, 56, 52) },
	glass = { Enum.Material.Glass, Color3.fromRGB(220, 200, 255) },
	marble = { Enum.Material.Marble, Color3.fromRGB(236, 236, 242) },
	metal = { Enum.Material.DiamondPlate, Color3.fromRGB(120, 116, 108) },
	circo = { Enum.Material.WoodPlanks, Color3.fromRGB(196, 70, 70) },
	sombra = { Enum.Material.Slate, Color3.fromRGB(60, 58, 70) },
	neon = { Enum.Material.Asphalt, Color3.fromRGB(40, 36, 60) },
}

local function buildTrack(T)
	if folder then folder:Destroy() end
	folder = Instance.new("Folder")
	folder.Name = "Pista"
	folder.Parent = workspace
	fx = Instance.new("Folder")
	fx.Name = "Efectos"
	fx.Parent = folder
	local O = RC.ORIGIN
	local P = {}
	for _, q in ipairs(T.p) do table.insert(P, O + Vector3.new(q[1] * S, q[3] * S + 20, q[2] * S)) end
	local n = #P
	local pts = {}
	local per = 28
	for i = 1, n do
		local p0, p1, p2, p3 = P[(i - 2) % n + 1], P[i], P[i % n + 1], P[(i + 1) % n + 1]
		for k = 0, per - 1 do table.insert(pts, catmull(p0, p1, p2, p3, k / per)) end
	end
	local N = #pts
	local tan = {}
	for i = 1, N do tan[i] = (pts[i % N + 1] - pts[(i - 2) % N + 1]).Unit end
	local W = T.w * S
	local roadKind = ROAD[T.road] or ROAD.planks
	local c1, c2 = hexColor(T.curb[1] or 0xffffff), hexColor(T.curb[2] or 0xe8483c)
	local rail, post = hexColor(T.rail), hexColor(T.post)
	for i = 1, N do
		local a, b = pts[i], pts[i % N + 1]
		local len = (b - a).Magnitude
		local cf = CFrame.lookAt((a + b) / 2, b)
		part(folder, { Name = "Camino", Size = Vector3.new(W, 1.2, len + 0.8), CFrame = cf * CFrame.new(0, -0.6, 0), Material = roadKind[1], Color = roadKind[2] })
		local col = (math.floor(i / 2) % 2 == 0) and c1 or c2
		for _, sx in ipairs({ -1, 1 }) do
			part(folder, { Name = "Borde", Size = Vector3.new(1.6, 0.4, len + 0.8), CFrame = cf * CFrame.new(sx * (W / 2 - 0.8), 0.1, 0), Material = Enum.Material.Concrete, Color = col, CanCollide = false })
			if i % 2 == 0 then
				part(folder, { Name = "Baranda", Size = Vector3.new(1, 3.4, len * 2 + 1), CFrame = cf * CFrame.new(sx * (W / 2 + 0.6), 1.6, -len / 2), Material = Enum.Material.WoodPlanks, Color = rail })
			end
			-- pared invisible: nadie se cae de la pista por los lados
			part(folder, { Name = "Limite", Size = Vector3.new(1, 16, len + 1), CFrame = cf * CFrame.new(sx * (W / 2 + 1.4), 7, 0), Transparency = 1 })
		end
		if i % 24 == 0 then
			local base = (T.water and T.water.y or -10) * S + RC.ORIGIN.Y
			local h = a.Y - base
			if h > 2 then
				for _, sx in ipairs({ -1, 1 }) do
					part(folder, { Name = "Pilar", Shape = Enum.PartType.Cylinder, Size = Vector3.new(h, 2.4, 2.4), CFrame = CFrame.new(a + cf.RightVector * sx * W * 0.4 - Vector3.new(0, h / 2 + 1, 0)) * CFrame.Angles(0, 0, math.rad(90)), Color = post, Material = Enum.Material.Wood })
				end
			end
		end
	end
	-- túneles: arcos con techo (de cristal en algunas pistas)
	local function range(f)
		local a, b = math.floor(f[1] * N) + 1, math.floor(f[2] * N) + 1
		return a, b
	end
	local tcol = T.tunnelColor and hexColor(T.tunnelColor) or hexColor(T.side):Lerp(Color3.new(0, 0, 0), 0.25)
	for _, f in ipairs(T.tunnels or {}) do
		local a, b = range(f)
		for i = a, b, 2 do
			local k = (i - 1) % N + 1
			local p1, p2 = pts[k], pts[k % N + 1]
			local cf = CFrame.lookAt(p1, p2)
			local len = (p2 - p1).Magnitude * 2 + 0.6
			for _, sx in ipairs({ -1, 1 }) do
				part(folder, { Name = "Tunel", Size = Vector3.new(2, 16, len), CFrame = cf * CFrame.new(sx * (W / 2 + 2.2), 8, -len / 4), Color = tcol, Material = T.glassTunnel and Enum.Material.Glass or Enum.Material.Rock, Transparency = T.glassTunnel and 0.45 or 0 })
			end
			part(folder, { Name = "Techo", Size = Vector3.new(W + 6.4, 2, len), CFrame = cf * CFrame.new(0, 17, -len / 4), Color = tcol, Material = T.glassTunnel and Enum.Material.Glass or Enum.Material.Rock, Transparency = T.glassTunnel and 0.45 or 0 })
			if i % 8 == 0 then
				local l = part(folder, { Name = "Farol", Size = Vector3.new(W * 0.5, 0.4, 0.8), CFrame = cf * CFrame.new(0, 15.8, 0), Color = Color3.fromRGB(255, 220, 140), Material = Enum.Material.Neon, CanCollide = false })
				local pl = Instance.new("PointLight")
				pl.Range = 26
				pl.Brightness = 2
				pl.Color = Color3.fromRGB(255, 210, 140)
				pl.Parent = l
			end
		end
	end
	-- puentes colgantes: torres y cables
	local ccol = T.cable and hexColor(T.cable) or Color3.fromRGB(60, 40, 30)
	for _, f in ipairs(T.bridges or {}) do
		local a, b = range(f)
		for i = a, b, 10 do
			local k = (i - 1) % N + 1
			local cf = CFrame.lookAt(pts[k], pts[k % N + 1])
			for _, sx in ipairs({ -1, 1 }) do
				part(folder, { Name = "Torre", Size = Vector3.new(1.6, 22, 1.6), CFrame = cf * CFrame.new(sx * (W / 2 + 2), 11, 0), Color = ccol, Material = Enum.Material.Wood })
			end
		end
		for i = a, b - 1 do
			local k = (i - 1) % N + 1
			local p1, p2 = pts[k], pts[k % N + 1]
			local cf = CFrame.lookAt(p1, p2)
			local tt = ((i - a) % 10) / 10
			local sag = 22 - math.sin(tt * math.pi) * 14
			for _, sx in ipairs({ -1, 1 }) do
				part(folder, { Name = "Cable", Size = Vector3.new(0.35, 0.35, (p2 - p1).Magnitude + 0.4), CFrame = cf * CFrame.new(sx * (W / 2 + 2), sag, -(p2 - p1).Magnitude / 2), Color = ccol, Material = Enum.Material.Fabric, CanCollide = false })
			end
		end
	end
	-- pista tubo: paredes curvas alrededor del camino
	if T.tube then
		for i = 1, N, 2 do
			local p1, p2 = pts[i], pts[i % N + 1]
			local cf = CFrame.lookAt(p1, p2)
			local len = (p2 - p1).Magnitude * 2 + 0.6
			local R2 = W * 0.75
			for k = 1, 7 do
				local ang = math.rad(-135 + (k - 1) * 45)
				local seg = (k >= 3 and k <= 5) and 0.5 or 0
				part(folder, { Name = "Tubo", Size = Vector3.new(R2 * 0.8, 1.2, len), CFrame = cf * CFrame.new(0, R2 * 0.55, -len / 4) * CFrame.Angles(0, 0, ang) * CFrame.new(0, R2, 0), Color = Color3.fromRGB(90, 110, 100), Material = Enum.Material.Concrete, Transparency = seg })
			end
		end
	end

	-- salida: franja a cuadros y arco
	local s0 = CFrame.lookAt(pts[1], pts[2])
	for k = 0, 9 do
		for r = 0, 1 do
			part(folder, { Name = "Meta", Size = Vector3.new(W / 10, 0.3, 1.6), CFrame = s0 * CFrame.new(-W / 2 + W / 20 + k * W / 10, 0.05, r * 1.6), Color = ((k + r) % 2 == 0) and Color3.new(1, 1, 1) or Color3.fromRGB(20, 20, 24), Material = Enum.Material.SmoothPlastic, CanCollide = false })
		end
	end
	-- arco de meta: torres de celosía y viga a cuadros (modelo); el cartel con el nombre va encima
	local archTop = 17
	local arch = Scenery.visual("arco_meta", W + 8, true, s0 * CFrame.new(0, -0.6, 0), nil, folder)
	if arch then
		local _, asz = arch:GetBoundingBox()
		archTop = asz.Y + 1.6
	else
		for _, sx in ipairs({ -1, 1 }) do
			part(folder, { Name = "Arco", Size = Vector3.new(1.6, 18, 1.6), CFrame = s0 * CFrame.new(sx * (W / 2 + 1.5), 9, 0), Color = Color3.fromRGB(240, 200, 70), Material = Enum.Material.Metal })
		end
	end
	local banner = part(folder, { Name = "Cartel", Size = Vector3.new(W * 0.8, 3.6, 0.6), CFrame = s0 * CFrame.new(0, archTop, 0), Color = Color3.fromRGB(30, 26, 46), Material = Enum.Material.Metal })
	for _, face in ipairs({ Enum.NormalId.Front, Enum.NormalId.Back }) do
		local sg = Instance.new("SurfaceGui")
		sg.Face = face
		sg.PixelsPerStud = 20
		local tl = Instance.new("TextLabel")
		tl.Size = UDim2.fromScale(1, 1)
		tl.BackgroundTransparency = 1
		tl.TextScaled = true
		tl.Font = Enum.Font.GothamBlack
		tl.TextColor3 = Color3.fromRGB(255, 210, 90)
		tl.Text = T.name
		tl.Parent = sg
		sg.Parent = banner
	end
	-- turbos
	local boostIdx = {}
	for _, f in ipairs(T.boosts) do
		local i = math.floor(f * N) % N + 1
		table.insert(boostIdx, i)
		local cf = CFrame.lookAt(pts[i], pts[i % N + 1])
		part(folder, { Name = "Turbo", Size = Vector3.new(W * 0.45, 0.25, 9), CFrame = cf * CFrame.new(0, 0.1, 0), Color = Color3.fromRGB(80, 220, 255), Material = Enum.Material.Neon, CanCollide = false })
		for k = 0, 2 do
			part(folder, { Name = "Flecha", Size = Vector3.new(W * 0.3, 0.3, 0.9), CFrame = cf * CFrame.new(0, 0.2, 3 - k * 3) * CFrame.Angles(0, 0, 0), Color = Color3.fromRGB(255, 255, 255), Material = Enum.Material.Neon, CanCollide = false })
		end
	end
	-- rampas
	for _, f in ipairs(T.ramps or {}) do
		local i = math.floor(f * N) % N + 1
		local cf = CFrame.lookAt(pts[i], pts[i % N + 1])
		-- rampa: tabla inclinada que sube hacia adelante (la parte de atrás queda al ras del camino)
		local L, ang = 16, math.rad(11)
		part(folder, { Name = "Rampa", Size = Vector3.new(W * 0.9, 0.8, L), CFrame = cf * CFrame.new(0, (L / 2) * math.sin(ang) - 0.3, 0) * CFrame.Angles(ang, 0, 0), Color = Color3.fromRGB(230, 180, 40), Material = Enum.Material.DiamondPlate })
	end
	track = { T = T, pts = pts, tan = tan, N = N, W = W, boosts = boostIdx }
	-- paisaje: terreno, agua, montañas y decoración
	do
		local function rng2(list)
			local out = {}
			for _, f in ipairs(list or {}) do
				local a, b = math.floor(f[1] * N) + 1, math.floor(f[2] * N) + 1
				table.insert(out, { a, b })
			end
			return out
		end
		local waterY = RC.ORIGIN.Y + (T.water and T.water.y or -10) * S
		local ok, err = pcall(function()
			local area = Scenery.build(T, pts, W, { origin = RC.ORIGIN, waterY = waterY, hasWater = T.water ~= nil and not T.lava, bridges = rng2(T.bridges), tunnels = rng2(T.tunnels) })
			-- lava: lago incandescente del tamaño del valle (las montañas del borde lo tapan)
			if T.lava then
				local lv = part(folder, { Name = "Lava", Size = Vector3.new(area.x1 - area.x0 - 80, 2, area.z1 - area.z0 - 80), CFrame = CFrame.new((area.x0 + area.x1) / 2, waterY, (area.z0 + area.z1) / 2), Color = Color3.fromRGB(255, 96, 20), Material = Enum.Material.Neon, CanCollide = false })
				lv.CastShadow = false
			end
			Scenery.decorate(T, area, W, folder)
			Scenery.trackside(T, pts, tan, W, folder)
			if T.decor == "faroles" or T.decor == "sombras" or T.decor == "ovni" then Scenery.nightLights(T, pts, W, folder) end
		end)
		if not ok then warn("Paisaje:", err) end
	end
	-- cajas de objetos
	table.clear(boxes)
	for _, f in ipairs(T.items) do
		local i = math.floor(f * N) % N + 1
		local cf = CFrame.lookAt(pts[i], pts[i % N + 1])
		for k = -1.5, 1.5 do
			local pos = (cf * CFrame.new(k * W * 0.2, 3, 0)).Position
			table.insert(boxes, { pos = pos, part = nil, back = 0 })
		end
	end
	Shared:SetAttribute("RaceTrack", T.id)
end

local function makeBox(b)
	local c = part(fx, { Name = "Caja", Size = Vector3.new(3.4, 3.4, 3.4), CFrame = CFrame.new(b.pos), Color = Color3.fromRGB(255, 190, 60), Material = Enum.Material.Neon, CanCollide = false, Transparency = 0.15 })
	-- caja de objetos de colores con marco blanco (si está el modelo)
	if Scenery.visual("caja_item", 3.6, true, CFrame.new(b.pos - Vector3.new(0, 1.8, 0)), c, c) then
		c.Transparency = 1
		c.Size = Vector3.new(3.66, 3.66, 3.66)
		local l = Instance.new("PointLight")
		l.Range = 12
		l.Brightness = 1.5
		l.Color = Color3.fromRGB(200, 160, 255)
		l.Parent = c
	end
	Scenery.paintSign(c, "?", Color3.new(1, 1, 1), { Enum.NormalId.Front, Enum.NormalId.Back, Enum.NormalId.Left, Enum.NormalId.Right, Enum.NormalId.Top, Enum.NormalId.Bottom })
	b.part = c
end

-- ---------- corredores ----------
local function nearestIdx(r, pos)
	local N = track.N
	local best, bd = r.idx, math.huge
	for k = -12, 40 do
		local i = (r.idx + k - 1) % N + 1
		local d = (track.pts[i] - pos).Magnitude
		if d < bd then best, bd = i, d end
	end
	return best, bd
end

local function kartSpec(K, skill, kparts)
	local st = Config.kartStats(K, kparts)
	return {
		id = K.id, model = K.model, folder = "AethraKarts", tag = "AethraKart", name = K.name,
		hp = 100, spd = RC.MAXV * (1 + 0.035 * st.vel) * (skill or 1), acc = RC.ACC * (1 + 0.07 * st.acc), turn = 2.05 * (1 + 0.07 * st.giro),
		mass = 0.9, ram = 0.6, wr = 0.5, color = Color3.fromRGB(90, 160, 255), fit = { W = 2.25, noWheels = true },
		special = { name = "", desc = "" },
	}
end

local function placeOnGrid(r, slot)
	local N = track.N
	local i = (N - math.floor(slot / 2) * 6 - 4 - 1) % N + 1
	local cf = CFrame.lookAt(track.pts[i], track.pts[i % N + 1])
	local x = (slot % 2 == 0) and -track.W * 0.22 or track.W * 0.22
	r.idx = i
	r.lap = 0
	r.half = false
	return cf * CFrame.new(x, 5, 0)
end

-- piloto con casco para los karts de los bots (los jugadores van con su propio avatar)
local SUITS = { Color3.fromRGB(200, 40, 40), Color3.fromRGB(30, 90, 200), Color3.fromRGB(240, 180, 30), Color3.fromRGB(30, 150, 70), Color3.fromRGB(150, 60, 190), Color3.fromRGB(240, 110, 30), Color3.fromRGB(235, 235, 235), Color3.fromRGB(30, 30, 34) }
local function addDriver(m, slot)
	local seat = m:FindFirstChild("Seat")
	if not seat then return end
	local suit = SUITS[(slot or 0) % #SUITS + 1]
	local g = Instance.new("Model")
	g.Name = "Piloto"
	local function pc(size, off, color, mat, shape)
		local q = Instance.new("Part")
		q.Size = size
		q.Shape = shape or Enum.PartType.Block
		q.Color = color
		q.Material = mat or Enum.Material.SmoothPlastic
		q.CanCollide = false
		q.CanTouch = false
		q.CanQuery = false
		q.Massless = true
		q.CFrame = seat.CFrame * off
		local w = Instance.new("WeldConstraint")
		w.Part0, w.Part1 = seat, q
		w.Parent = q
		q.Parent = g
		return q
	end
	local skin = Color3.fromRGB(230, 190, 150)
	pc(Vector3.new(1.9, 2.1, 1.1), CFrame.new(0, 1.3, 0.35) * CFrame.Angles(math.rad(-12), 0, 0), suit, Enum.Material.Fabric) -- torso
	pc(Vector3.new(1.95, 0.35, 1.15), CFrame.new(0, 1.0, 0.4) * CFrame.Angles(math.rad(-12), 0, 0), Color3.fromRGB(25, 25, 28), Enum.Material.Fabric) -- cinturón
	pc(Vector3.new(0.7, 0.5, 0.7), CFrame.new(0, 2.55, 0.15), skin, Enum.Material.SmoothPlastic, Enum.PartType.Cylinder).CFrame = seat.CFrame * CFrame.new(0, 2.55, 0.15) * CFrame.Angles(0, 0, math.rad(90))
	local helmet = pc(Vector3.new(1.75, 1.75, 1.75), CFrame.new(0, 3.35, 0.15), suit, Enum.Material.SmoothPlastic, Enum.PartType.Ball)
	helmet.Reflectance = 0.12
	pc(Vector3.new(1.35, 0.55, 0.5), CFrame.new(0, 3.4, -0.55), Color3.fromRGB(20, 22, 30), Enum.Material.Glass).Reflectance = 0.35 -- visera
	pc(Vector3.new(0.25, 0.25, 1.6), CFrame.new(0, 4.05, 0.3), Color3.new(1, 1, 1), Enum.Material.SmoothPlastic) -- raya del casco
	for side = -1, 1, 2 do
		pc(Vector3.new(0.5, 0.5, 1.7), CFrame.new(side * 1.05, 1.75, -0.35) * CFrame.Angles(math.rad(-25), side * math.rad(-12), 0), suit, Enum.Material.Fabric) -- brazos
		pc(Vector3.new(0.55, 0.55, 0.55), CFrame.new(side * 0.75, 1.45, -1.15), Color3.fromRGB(25, 25, 28), Enum.Material.Fabric, Enum.PartType.Ball) -- guantes
	end
	local wheel = pc(Vector3.new(0.2, 1.5, 1.5), CFrame.new(0, 1.55, -1.3) * CFrame.Angles(math.rad(-60), 0, math.rad(90)), Color3.fromRGB(30, 30, 32), Enum.Material.Rubber, Enum.PartType.Cylinder) -- volante
	wheel.Name = "Volante"
	g.Parent = m
end

local function spawnRacer(r, slot)
	if r.model then r.model:Destroy() end
	local K = Config.kartById(r.kart)
	local kparts = r.kparts
	local V = kartSpec(K, r.skill, kparts)
	local st, perk, look = Config.kartStats(K, kparts)
	local cf = placeOnGrid(r, slot)
	local m = ctx.Vehicles.build(V, cf, r.name, track.T.grip or 1)
	m:SetAttribute("OwnerId", r.plr and r.plr.UserId or 0)
	m:SetAttribute("Frozen", true)
	m:SetAttribute("TurboMul", 1 + 0.12 * st.turbo)
	m:SetAttribute("PadMul", perk.pad or 1)
	m:SetAttribute("Kick", perk.kick or 1)
	m:SetAttribute("MiniMul", perk.mini or 1)
	m:SetAttribute("HitMul", perk.hit or 1)
	m:SetAttribute("Spark", look.spark or 0x6ad0ff)
	m:SetAttribute("Flame", look.flame or 1)
	m:SetAttribute("Kart", true)
	-- sin fricción: el agarre y la velocidad los pone el manejo arcade (si no, las carrocerías bajas rozan y frenan)
	for _, p in ipairs(m:GetDescendants()) do
		if p:IsA("BasePart") and p.CanCollide then
			local cur = p.CurrentPhysicalProperties
			p.CustomPhysicalProperties = PhysicalProperties.new(cur.Density, 0, 0, 100, 100)
		end
	end
	m.Parent = folder
	r.model = m
	r.finished = false
	r.item, r.uses = nil, 0
	if r.plr then
		local char = r.plr.Character
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if hum then
			char:PivotTo(m.Seat.CFrame * CFrame.new(0, 3, 0))
			task.wait()
			m.Seat:Sit(hum)
			ctx.Vehicles.pilot(char, true)
		end
		for _, p in ipairs(m:GetDescendants()) do
			if p:IsA("BasePart") and not p.Anchored then pcall(function() p:SetNetworkOwner(r.plr) end) end
		end
	else
		addDriver(m, slot)
		for _, p in ipairs(m:GetDescendants()) do
			if p:IsA("BasePart") and not p.Anchored then pcall(function() p:SetNetworkOwner(nil) end) end
		end
	end
	-- frenado en la parrilla
	m.PrimaryPart.Anchored = true
end

local function respawnOnTrack(r)
	local m = r.model
	if not m or not m.PrimaryPart then return end
	local i = r.idx
	local cf = CFrame.lookAt(track.pts[i] + Vector3.new(0, 5, 0), track.pts[i % track.N + 1] + Vector3.new(0, 5, 0))
	m:PivotTo(cf)
	m.PrimaryPart.AssemblyLinearVelocity = Vector3.zero
	m.PrimaryPart.AssemblyAngularVelocity = Vector3.zero
	if r.plr then ctx.remotes.Notice:FireClient(r.plr, "¡De vuelta a la pista!") end
end

local function knock(r, impulse)
	local m = r.model
	if not m or not m.PrimaryPart then return end
	if r.plr then
		ctx.remotes.Knock:FireClient(r.plr, impulse)
	else
		m.PrimaryPart:ApplyImpulse(impulse * m.PrimaryPart.AssemblyMass)
	end
end

-- golpe de un objeto: el kart da un trompo y frena
local function hit(r, by)
	local m = r.model
	if not m then return end
	local t = now()
	if (m:GetAttribute("StarUntil") or 0) > t then return end
	if (m:GetAttribute("ShieldUntil") or 0) > t then
		m:SetAttribute("ShieldUntil", 0)
		Sfx.play("race/burbuja_pop", m.PrimaryPart, { volume = 0.8 })
		return
	end
	Sfx.play("race/trompo", m.PrimaryPart, { volume = 0.8 })
	m:SetAttribute("SlowUntil", t + 1.4 * (m:GetAttribute("HitMul") or 1))
	knock(r, Vector3.new(0, 26, 0))
	local ch = m.PrimaryPart
	if r.plr then
		ctx.remotes.Hit:FireClient(r.plr, 20, "carrera")
	else
		ch.AssemblyAngularVelocity = ch.CFrame.UpVector * 9
	end
	if by and by.plr and by ~= r then ctx.remotes.Notice:FireClient(by.plr, "¡Le diste a " .. r.name .. "!") end
end

local function order()
	local list = {}
	for _, r in ipairs(racers) do
		if r.model then table.insert(list, r) end
	end
	table.sort(list, function(a, b)
		if a.finished and b.finished then return a.place < b.place end
		if a.finished ~= b.finished then return a.finished end
		local pa, pb = a.lap * track.N + a.idx, b.lap * track.N + b.idx
		return pa > pb
	end)
	return list
end

-- ---------- objetos ----------
local projectiles = {}
local function projectile(r, kind)
	local m = r.model
	local ch = m.PrimaryPart
	local p = part(fx, { Name = "Proyectil", Size = kind == "bomba" and Vector3.new(2.4, 2.4, 2.4) or Vector3.new(1, 1, 3), Shape = kind == "bomba" and Enum.PartType.Ball or Enum.PartType.Block, Color = kind == "guiado" and Color3.fromRGB(220, 60, 50) or (kind == "bomba" and Color3.fromRGB(30, 30, 34) or Color3.fromRGB(230, 230, 235)), Material = Enum.Material.Metal, CanCollide = false, CanQuery = false, CanTouch = false })
	local f = Instance.new("Fire")
	f.Size = 3
	f.Parent = p
	local pr = { part = p, owner = r, kind = kind, born = os.clock(), idx = r.idx }
	if kind == "bomba" then
		pr.pos = (ch.CFrame * CFrame.new(0, 2, ch.Size.Z / 2 + 5)).Position
		pr.life = 25
		pr.static = true
	else
		pr.pos = (ch.CFrame * CFrame.new(0, 2, -ch.Size.Z / 2 - 3)).Position
		pr.life = 6
		if kind == "guiado" then
			local list = order()
			for k, o in ipairs(list) do
				if o == r and k > 1 then pr.target = list[k - 1] end
			end
		end
	end
	p.Position = pr.pos
	table.insert(projectiles, pr)
end

local function stepProjectiles(dt)
	for i = #projectiles, 1, -1 do
		local pr = projectiles[i]
		local done = os.clock() - pr.born > pr.life
		if not done and not pr.static then
			-- sigue la pista (o al objetivo si es guiado)
			local want
			if pr.target and pr.target.model and pr.target.model.PrimaryPart then
				want = pr.target.model.PrimaryPart.Position
			else
				pr.idx = pr.idx % track.N + 1
				local ahead = track.pts[(pr.idx + 6 - 1) % track.N + 1]
				want = ahead + Vector3.new(0, 2, 0)
			end
			local dir = (want - pr.pos)
			if dir.Magnitude > 0.1 then
				pr.pos += dir.Unit * math.min(dir.Magnitude, 170 * dt)
			end
			-- avanzar el índice cuando el proyectil pasa los puntos
			for _ = 1, 4 do
				local nxt = pr.idx % track.N + 1
				if (track.pts[nxt] - pr.pos).Magnitude < (track.pts[pr.idx] - pr.pos).Magnitude then pr.idx = nxt else break end
			end
			pr.part.CFrame = CFrame.lookAt(pr.pos, pr.pos + dir)
		end
		if not done then
			for _, o in ipairs(racers) do
				if o ~= pr.owner or pr.static and os.clock() - pr.born > 1.5 then
					local m = o.model
					if m and m.PrimaryPart and (m.PrimaryPart.Position - pr.pos).Magnitude < 7 then
						hit(o, pr.owner)
						done = true
						break
					end
				end
			end
		end
		if done then
			Sfx.play("arena/explosion", pr.pos, { volume = 0.9, jitter = 0.1, max = 400 })
			local e = Instance.new("Explosion")
			e.Position = pr.pos
			e.BlastRadius = 8
			e.BlastPressure = 0
			e.DestroyJointRadiusPercent = 0
			e.Parent = workspace
			pr.part:Destroy()
			table.remove(projectiles, i)
		end
	end
end

function Race.useItem(plr)
	for _, r in ipairs(racers) do
		if r.plr == plr then return Race.use(r) end
	end
end

function Race.use(r)
	if phase ~= "race" or not r.item or not r.model or r.finished then return end
	local m = r.model
	local t = now()
	local it = r.item
	local ISND = { nitro = "race/impulso", nitro3 = "race/impulso", bomba = "race/bomba_suelta", cohete = "arena/cohete", guiado = "arena/lanzar", escudo = "race/burbuja_on", rayo = "race/rayo", estrella = "race/estrella_on" }
	if ISND[it] then Sfx.play(ISND[it], m.PrimaryPart, { volume = 0.8 }) end
	if it == "nitro" or it == "nitro3" then
		m:SetAttribute("BoostUntil", t + 1.3 * (m:GetAttribute("TurboMul") or 1))
	elseif it == "bomba" or it == "cohete" or it == "guiado" then
		projectile(r, it)
	elseif it == "escudo" then
		m:SetAttribute("ShieldUntil", t + 8)
	elseif it == "rayo" then
		for _, o in ipairs(racers) do
			if o ~= r and o.model then hit(o, r) end
		end
		ctx.feed(r.name .. " lanzó un rayo")
	elseif it == "estrella" then
		m:SetAttribute("StarUntil", t + 6)
		m:SetAttribute("BoostUntil", t + 6)
	end
	r.uses -= 1
	if r.uses <= 0 then r.item = nil end
	if r.plr then
		r.plr:SetAttribute("RaceItem", r.item or "")
		r.plr:SetAttribute("RaceUses", r.uses)
	end
end

-- ---------- bots ----------
local BOT_NAMES = { "Tuerca", "Chispa", "Pistón", "Remache", "Turbina", "Bujía", "Biela", "Óxido" }
local function botThink(r, dt)
	local m = r.model
	local ch = m.PrimaryPart
	local N = track.N
	local look = 18 + math.floor(ch.AssemblyLinearVelocity.Magnitude / 8)
	local i = (r.idx + look - 1) % N + 1
	local cf = CFrame.lookAt(track.pts[i], track.pts[i % N + 1])
	local goal = (cf * CFrame.new((r.lane or 0) * track.W * 0.25, 0, 0)).Position
	local rel = ch.CFrame:PointToObjectSpace(goal)
	local ang = math.atan2(rel.X, -rel.Z)
	local steer = math.clamp(ang * 1.8, -1, 1)
	local throttle = 1
	if math.abs(ang) > 0.9 and ch.AssemblyLinearVelocity.Magnitude > RC.MAXV * S * 0.75 then throttle = 0.5 end
	-- atascado contra la baranda: marcha atrás un momento
	if ch.AssemblyLinearVelocity.Magnitude < 6 then r.stuck = (r.stuck or 0) + dt else r.stuck = 0 end
	if (r.stuck or 0) > 1.5 then
		r.rev = 1
		r.stuck = 0
	end
	if (r.rev or 0) > 0 then
		r.rev -= dt
		return -1, -steer
	end
	if r.item then
		r.itemT = (r.itemT or 0) + dt
		if r.itemT > 1.5 + math.random() * 3 then
			r.itemT = 0
			Race.use(r)
		end
	end
	return throttle, steer
end

-- ---------- fases ----------
local function setPhase(p, dur)
	phase = p
	phaseEnd = now() + (dur or 0)
	Shared:SetAttribute("RacePhase", p)
	Shared:SetAttribute("RaceEnd", phaseEnd)
end

local function humans()
	local n = 0
	for _, r in ipairs(racers) do
		if r.plr then n += 1 end
	end
	return n
end

local function startLobby()
	-- la próxima pista
	trackIndex = trackIndex % #Tracks + 1
	local T = Tracks[trackIndex]
	phase = "building"
	buildTrack(T)
	for _, b in ipairs(boxes) do makeBox(b) end
	setPhase("lobby", RC.LOBBY)
	Shared:SetAttribute("RaceResults", "")
end

local function startCountdown()
	-- completar con bots
	for i = #racers, 1, -1 do
		if not racers[i].plr then
			if racers[i].model then racers[i].model:Destroy() end
			table.remove(racers, i)
		end
	end
	local k = 0
	while #racers < RC.RACERS do
		k += 1
		local K = Config.KARTS[math.random(1, #Config.KARTS)]
		if K.event and not Config.eventActive(K.event) then K = Config.KARTS[1] end
		local kp = {}
		for _, c in ipairs(Config.PART_CATS) do
			local opts = {}
			for _, p in ipairs(Config.KART_PARTS) do
				if p.cat == c.id and p.cost <= 1500 then table.insert(opts, p.id) end
			end
			kp[c.id] = opts[math.random(1, #opts)]
		end
		table.insert(racers, { name = "Bot " .. BOT_NAMES[(k - 1) % #BOT_NAMES + 1], kart = K.id, kparts = kp, skill = 0.92 + math.random() * 0.07, lane = math.random() * 1.4 - 0.7 })
	end
	finishCount = 0
	for slot, r in ipairs(racers) do
		r.lane = r.lane or 0
		if r.plr then
			local d = ctx.data[r.plr]
			r.kart = d and d.kart or "velero"
			r.kparts = d and d.kparts or nil
		end
		task.spawn(spawnRacer, r, slot - 1)
	end
	setPhase("countdown", 4)
end

local function startRace()
	for _, r in ipairs(racers) do
		if r.model and r.model.PrimaryPart then
			r.model.PrimaryPart.Anchored = false
			r.model:SetAttribute("Frozen", false)
			if r.plr then
				for _, p in ipairs(r.model:GetDescendants()) do
					if p:IsA("BasePart") then pcall(function() p:SetNetworkOwner(r.plr) end) end
				end
			end
		end
	end
	raceStart = now()
	setPhase("race", 300)
end

local function finishRace()
	local list = order()
	local res = {}
	local n = #list
	for place, r in ipairs(list) do
		table.insert(res, { name = r.name, kart = Config.kartById(r.kart).name, place = place, time = r.time and string.format("%.1f", r.time) or "-" })
		if r.plr then
			local d = ctx.data[r.plr]
			if d then
				local reward = track.T.reward[place] or 6
				d.ecos += reward
				d.races = (d.races or 0) + 1
				if place == 1 then d.raceWins = (d.raceWins or 0) + 1 end
				if place <= 3 then d.podiums = (d.podiums or 0) + 1 end
				ctx.publish(r.plr)
				ctx.remotes.Notice:FireClient(r.plr, place .. "º de " .. n .. "  ·  +" .. reward .. " monedas")
				task.spawn(ctx.save, r.plr)
			end
		end
	end
	Shared:SetAttribute("RaceResults", HttpService:JSONEncode(res))
	setPhase("results", RC.RESULTS)
end

function Race.join(plr)
	for _, r in ipairs(racers) do
		if r.plr == plr then return end
	end
	local r = { plr = plr, name = plr.DisplayName, lane = 0 }
	table.insert(racers, r)
	plr:SetAttribute("RaceItem", "")
	if phase == "idle" then startLobby() end
	if track and plr.Character then
		local i = (track.N - 30 - 1) % track.N + 1
		plr.Character:PivotTo(CFrame.lookAt(track.pts[i] + Vector3.new(0, 4, 0), track.pts[1] + Vector3.new(0, 4, 0)))
	end
	if phase == "race" or phase == "countdown" or phase == "results" then
		ctx.remotes.Notice:FireClient(plr, "Entras en la próxima carrera")
	end
end

function Race.leave(plr)
	for i, r in ipairs(racers) do
		if r.plr == plr then
			ctx.Vehicles.pilot(plr.Character, false)
			if r.model then r.model:Destroy() end
			table.remove(racers, i)
			break
		end
	end
end

function Race.init(c)
	ctx = c
	-- prueba en Studio: ir directo a una pista (ServerScriptService.Aethra.PistaPrueba:Fire("bosque"))
	if game:GetService("RunService"):IsStudio() then
		local be = Instance.new("BindableEvent")
		be.Name = "PistaPrueba"
		be.Parent = script.Parent
		be.Event:Connect(function(id)
			for i, T in ipairs(Tracks) do
				if T.id == id then trackIndex = i - 1 end
			end
			for _, r in ipairs(racers) do
				if r.plr then ctx.Vehicles.pilot(r.plr.Character, false) end
				if r.model then r.model:Destroy() end
				r.model = nil
			end
			startLobby()
		end)
	end
end

function Race.step(dt)
	local t = now()
	if phase == "idle" or phase == "building" then return end
	if humans() == 0 and phase ~= "idle" then
		for _, r in ipairs(racers) do
			if r.model then r.model:Destroy() end
		end
		table.clear(racers)
		if folder then folder:Destroy() end
		folder = nil
		setPhase("idle")
		return
	end
	if phase == "lobby" and t >= phaseEnd then
		startCountdown()
	elseif phase == "countdown" and t >= phaseEnd then
		startRace()
	elseif phase == "results" and t >= phaseEnd then
		for _, r in ipairs(racers) do
			if r.plr then ctx.Vehicles.pilot(r.plr.Character, false) end
			if r.model then r.model:Destroy() end
			r.model = nil
		end
		startLobby()
		return
	end
	if phase ~= "race" and phase ~= "countdown" then return end
	stepProjectiles(dt)
	-- cajas
	for _, b in ipairs(boxes) do
		if not b.part and t > b.back then makeBox(b) end
		if b.part then b.part.CFrame = CFrame.new(b.pos) * CFrame.Angles(t * 1.4, t * 1.9, 0) end
	end
	local list = order()
	local n = #list
	local bestHuman
	for _, h in ipairs(racers) do
		if h.plr and h.model and not h.finished then
			local pr = h.lap * track.N + h.idx
			if not bestHuman or pr > bestHuman then bestHuman = pr end
		end
	end
	for place, r in ipairs(list) do
		local m = r.model
		if m and m.PrimaryPart and not r.finished and phase == "race" then
			local ch = m.PrimaryPart
			local pos = ch.Position
			local idx, d = nearestIdx(r, pos)
			-- vueltas: hay que pasar por la mitad de la pista antes de cruzar la meta
			if idx > track.N * 0.4 and idx < track.N * 0.6 then r.half = true end
			if r.idx > track.N * 0.8 and idx < track.N * 0.2 and r.half then
				r.lap += 1
				r.half = false
				if r.lap >= RC.LAPS then
					r.finished = true
					finishCount += 1
					r.place = finishCount
					r.time = t - raceStart
					ctx.feed(r.name .. " llegó " .. finishCount .. "º")
					m:SetAttribute("Frozen", false)
				elseif r.plr then
					ctx.remotes.Notice:FireClient(r.plr, r.lap + 1 == RC.LAPS and "¡Última vuelta!" or ("Vuelta " .. (r.lap + 1)))
				end
			end
			r.idx = idx
			-- fuera de pista: de vuelta al camino
			if d > track.W * 0.75 + 12 or pos.Y < track.pts[idx].Y - 18 then
				r.off = (r.off or 0) + dt
				if r.off > 1.2 then
					r.off = 0
					respawnOnTrack(r)
				end
			else
				r.off = 0
			end
			-- turbos del suelo
			for _, bi in ipairs(track.boosts) do
				local dd = (idx - bi) % track.N
				if dd <= 3 then
					local lat = math.abs(ch.CFrame:PointToObjectSpace(track.pts[bi]).X)
					if lat < track.W * 0.3 and (m:GetAttribute("BoostUntil") or 0) < t + 0.5 then
						m:SetAttribute("BoostUntil", t + 1.1 * (m:GetAttribute("TurboMul") or 1) * (m:GetAttribute("PadMul") or 1))
					end
				end
			end
			-- cajas
			-- cajas: se rompen siempre al pasar; si no llevas nada, te dan un objeto
			for _, b in ipairs(boxes) do
				if b.part and (b.pos - pos).Magnitude < 8.5 then
					Sfx.play("arena/caja*", b.pos, { volume = 0.7 })
					b.part:Destroy()
					b.part = nil
					b.back = t + 2.5
					if ctx.remotes.Fx then ctx.remotes.Fx:FireAllClients("boxbreak", b.pos) end
					if not r.item then
						local it = Config.rollRaceItem(place, n)
						r.item = it
						r.uses = Config.RACE_ITEMS[it].uses or 1
						if r.plr then
							r.plr:SetAttribute("RaceItem", it)
							r.plr:SetAttribute("RaceUses", r.uses)
						end
					end
				end
			end
			-- estrella: atropella a quien toca
			if (m:GetAttribute("StarUntil") or 0) > t then
				for _, o in ipairs(racers) do
					if o ~= r and o.model and o.model.PrimaryPart and (o.model.PrimaryPart.Position - pos).Magnitude < 8 then hit(o, r) end
				end
			end
			if not r.plr then
				local th, st = botThink(r, dt)
				-- equilibrio: si un bot le saca mucha ventaja al mejor jugador, afloja; si queda muy atrás, aprieta
				if bestHuman and th > 0 then
					local gap = (r.lap * track.N + r.idx) - bestHuman
					if gap > track.N * 0.12 then
						th *= math.clamp(1 - (gap / track.N - 0.12) * 1.2, 0.72, 1)
					end
				end
				Drive.apply(m, th, st, dt)
			elseif RunService:IsStudio() and r.plr:GetAttribute("PruebaAuto") then
				-- prueba en Studio: el piloto automático de los bots maneja el kart del jugador
				local th, st = botThink(r, dt)
				r.plr:SetAttribute("AutoTh", th)
				r.plr:SetAttribute("AutoSt", st)
			end
		elseif m and m.PrimaryPart and r.finished and not r.plr then
			-- después de la meta los bots siguen dando la vuelta despacio
			local th, st = botThink(r, dt)
			Drive.apply(m, th * 0.5, st, dt)
		end
		if r.plr then
			r.plr:SetAttribute("RacePos", place)
			r.plr:SetAttribute("RaceN", n)
			r.plr:SetAttribute("RaceLap", math.min(r.lap + 1, RC.LAPS))
		end
	end
	-- fin: todos los jugadores llegaron, o 30 s después del primero, o 5 minutos
	local allHumans = true
	for _, r in ipairs(racers) do
		if r.plr and not r.finished then allHumans = false end
	end
	if phase == "race" and ((allHumans and humans() > 0) or t >= phaseEnd or (finishCount > 0 and t - raceStart > (list[1] and list[1].time or 0) + 30)) then
		finishRace()
	end
end

-- el piloto se baja del kart: lo vuelve a sentar
function Race.reseat(plr)
	for _, r in ipairs(racers) do
		if r.plr == plr and r.model and r.model:FindFirstChild("Seat") then
			local hum = plr.Character and plr.Character:FindFirstChildOfClass("Humanoid")
			if hum and not r.model.Seat.Occupant then
				plr.Character:PivotTo(r.model.Seat.CFrame * CFrame.new(0, 3, 0))
				r.model.Seat:Sit(hum)
				ctx.Vehicles.pilot(plr.Character, true)
			end
		end
	end
end

function Race.inRace(plr)
	for _, r in ipairs(racers) do
		if r.plr == plr then return r end
	end
	return nil
end

return Race
