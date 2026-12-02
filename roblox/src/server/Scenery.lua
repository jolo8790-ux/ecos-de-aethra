-- Paisaje de verdad alrededor de las pistas: terreno de Roblox (pasto, playas, rocas, nieve, agua),
-- montañas que cierran el horizonte, túneles que atraviesan cerros y decoración con modelos 3D.
-- Se genera por trozos (sin congelar el servidor) cada vez que cambia la pista.
local ServerStorage = game:GetService("ServerStorage")

local Scenery = {}
local Terrain = workspace.Terrain
local M = Enum.Material
local AIR, WATER = M.Air, M.Water
local RES = 4

-- temas: materiales, cuánta tierra hay, alto de cerros, si el camino va sobre tierra (embank) o en pilares
local THEMES = {
	puerto = { top = M.Grass, alt = M.LeafyGrass, beach = M.Sand, rock = M.Rock, deep = M.Ground, shoulder = M.Ground, land = 0.5, amp = 60, hills = 150, emb = 0.45, water = Color3.fromRGB(40, 110, 130), props = { palmera = 10, arbol_redondo = 10, arbusto = 10, flores = 8, casa = 4, puesto = 3, barril = 4, caja = 4, torre_alta = 2, roca = 6, valla = 4 } },
	bosque = { top = M.LeafyGrass, alt = M.Grass, beach = M.Mud, rock = M.Rock, deep = M.Ground, shoulder = M.Ground, land = 0.85, amp = 80, hills = 230, emb = 0.85, water = Color3.fromRGB(50, 90, 70), props = { arbol_redondo = 30, arbol_alto = 14, pino_1 = 10, arbusto = 16, hongo = 10, seta = 4, flores = 8, roca = 8 } },
	glaciar = { top = M.Snow, alt = M.Glacier, beach = M.Glacier, rock = M.Slate, deep = M.Slate, shoulder = M.Snow, land = 0.5, amp = 70, hills = 200, emb = 0.5, water = Color3.fromRGB(90, 150, 190), snowAll = true, props = { pino_2 = 26, pino_nevado = 8, roca = 10, cristales = 4, casa = 2 } },
	ruinas = { noSnow = true, top = M.Sand, alt = M.Sandstone, beach = M.Sand, rock = M.Sandstone, deep = M.Sandstone, shoulder = M.Sand, land = 0.7, amp = 90, hills = 240, emb = 0.65, terrace = 18, water = Color3.fromRGB(70, 120, 110), props = { columna_alta = 10, arco_ancho = 5, obelisco = 3, pena = 12, cactus = 10, roca = 8, arbol_seco = 4 } },
	cloaca = { noSnow = true, top = M.Mud, alt = M.Ground, beach = M.Mud, rock = M.Slate, deep = M.Slate, shoulder = M.Mud, land = 0.3, amp = 40, hills = 160, emb = 0.2, water = Color3.fromRGB(40, 60, 45), props = { barril = 8, caja = 8, engranaje_plano = 3, roca = 6 } },
	volcan = { noSnow = true, top = M.Basalt, alt = M.Rock, beach = M.CrackedLava, rock = M.Basalt, deep = M.Basalt, shoulder = M.Basalt, land = 0.55, amp = 70, hills = 260, emb = 0.55, lava = true, volcanoes = 5, props = { arbol_seco = 12, roca = 16, pena = 8, obelisco = 3 } },
	cristales = { noSnow = true, top = M.Limestone, alt = M.Sand, beach = M.Sand, rock = M.Limestone, deep = M.Limestone, shoulder = M.Salt, land = 0.5, amp = 60, hills = 200, emb = 0.5, water = Color3.fromRGB(170, 120, 190), props = { cristales = 24, obelisco = 6, pena = 6, roca = 6 } },
	engranajes = { noSnow = true, top = M.Ground, alt = M.Pavement, beach = M.Mud, rock = M.Slate, deep = M.Slate, shoulder = M.Pavement, land = 0.7, amp = 50, hills = 200, emb = 0.7, water = Color3.fromRGB(70, 80, 70), props = { engranaje_plano = 14, torre_alta = 6, barril = 6, caja = 6, columna_alta = 3, farola = 10, roca = 4 } },
	faroles = { top = M.Grass, alt = M.LeafyGrass, beach = M.Sand, rock = M.Rock, deep = M.Ground, shoulder = M.Ground, land = 0.55, amp = 50, hills = 180, emb = 0.55, water = Color3.fromRGB(20, 40, 70), props = { arbol_redondo = 14, arbol_otono = 8, farola = 16, casa = 6, puesto = 4, carpa = 3, arbusto = 8, flores = 6, valla = 6 } },
	nubes = { top = M.Snow, alt = M.Rock, beach = M.Rock, rock = M.Rock, deep = M.Rock, shoulder = M.Rock, land = 0.32, amp = 150, hills = 120, emb = 0, peaks = true, water = Color3.fromRGB(150, 190, 220), props = { columna_alta = 8, arco_ancho = 4, pino_2 = 12, pena = 6 } },
	circo = { noSnow = true, top = M.Grass, alt = M.LeafyGrass, beach = M.Sand, rock = M.Rock, deep = M.Ground, shoulder = M.Sand, land = 0.75, amp = 40, hills = 170, emb = 0.85, water = Color3.fromRGB(60, 140, 160), props = { carpa = 8, puesto = 8, arbol_redondo = 12, arbol_otono = 6, barril = 6, caja = 4, flores = 10, arbusto = 8, valla = 6 } },
	sombras = { noSnow = true, top = M.Ground, alt = M.Mud, beach = M.Mud, rock = M.Slate, deep = M.Slate, shoulder = M.Mud, land = 0.55, amp = 60, hills = 220, emb = 0.5, water = Color3.fromRGB(20, 25, 40), props = { arbol_seco = 18, roca = 10, obelisco = 5, hongo = 6, farola = 6 } },
	ovni = { noSnow = true, top = M.Salt, alt = M.Basalt, beach = M.Basalt, rock = M.Basalt, deep = M.Basalt, shoulder = M.Basalt, land = 0.5, amp = 60, hills = 220, emb = 0.5, water = Color3.fromRGB(20, 40, 80), props = { cristales = 14, obelisco = 8, roca = 8, espora = 6, hongo = 4 } },
}
Scenery.THEMES = THEMES

-- colores de los materiales del terreno (más cálidos y naturales que los de fábrica)
pcall(function()
	Terrain:SetMaterialColor(M.Grass, Color3.fromRGB(106, 154, 62))
	Terrain:SetMaterialColor(M.LeafyGrass, Color3.fromRGB(84, 132, 52))
	Terrain:SetMaterialColor(M.Rock, Color3.fromRGB(128, 120, 108))
	Terrain:SetMaterialColor(M.Ground, Color3.fromRGB(116, 92, 66))
	Terrain:SetMaterialColor(M.Sand, Color3.fromRGB(226, 206, 156))
	Terrain:SetMaterialColor(M.Mud, Color3.fromRGB(92, 74, 56))
	Terrain:SetMaterialColor(M.Sandstone, Color3.fromRGB(196, 132, 86))
	Terrain:SetMaterialColor(M.Limestone, Color3.fromRGB(206, 186, 196))
	Terrain:SetMaterialColor(M.Salt, Color3.fromRGB(200, 196, 204))
	Terrain:SetMaterialColor(M.CrackedLava, Color3.fromRGB(232, 96, 28))
	Terrain:SetMaterialColor(M.Basalt, Color3.fromRGB(64, 58, 56))
end)
local regions = {} -- clave ("race"/"arena") → { x0, z0, x1, z1, y0, y1 }
local decorFolders = {}

local function smooth(t)
	t = math.clamp(t, 0, 1)
	return t * t * (3 - 2 * t)
end

local function fbm(x, z, seed)
	-- suma de octavas con pesos 1, .5, .25, .125
	local v, amp, fr = 0, 1, 1
	for o = 1, 4 do
		v += math.noise(x * fr, z * fr, seed + o * 3.7) * amp
		amp *= 0.5
		fr *= 2.03
	end
	return v -- aprox. -1..1
end

-- borra el terreno anterior de esa zona (por trozos)
function Scenery.clear(key, box)
	key = key or "race"
	if decorFolders[key] then decorFolders[key]:Destroy() decorFolders[key] = nil end
	-- se borra lo último que se escribió y, además, la caja fija de la zona (por si quedó terreno de antes)
	local R = regions[key]
	regions[key] = nil
	local list = {}
	if R then table.insert(list, R) end
	if box then table.insert(list, box) end
	local step = 256
	for _, B in ipairs(list) do
		for x = B.x0, B.x1, step do
			for z = B.z0, B.z1, step do
				local reg = Region3.new(Vector3.new(x, B.y0, z), Vector3.new(math.min(x + step, B.x1 + RES), B.y1, math.min(z + step, B.z1 + RES))):ExpandToGrid(RES)
				Terrain:FillRegion(reg, RES, AIR)
			end
			task.wait()
		end
	end
end

-- escribe el terreno por trozos de 32×32 columnas: height(x,z) → alto, distancia, hueco0, hueco1; surfaceMat(x,z,h,d,pendiente)
local function writeTerrain(x0, z0, x1, z1, height, surfaceMat, th, waterY, hasWater)
	local nx, nz = (x1 - x0) / RES, (z1 - z0) / RES
	local CH = 32
	local yLow = math.floor((waterY - 60) / RES) * RES
	local maxY = yLow
	for ci = 0, nx - 1, CH do
		for cj = 0, nz - 1, CH do
			local w, dpt = math.min(CH, nx - ci), math.min(CH, nz - cj)
			local hs, ds, g0s, g1s = {}, {}, {}, {}
			local top = waterY
			for i = 1, w + 2 do
				hs[i], ds[i], g0s[i], g1s[i] = {}, {}, {}, {}
				for j = 1, dpt + 2 do
					local x = x0 + (ci + i - 2) * RES + RES / 2
					local z = z0 + (cj + j - 2) * RES + RES / 2
					local h, d, a, b = height(x, z)
					hs[i][j], ds[i][j], g0s[i][j], g1s[i][j] = h, d, a, b
					if h > top then top = h end
				end
			end
			local yHigh = math.ceil((top + 8) / RES) * RES
			if yHigh > maxY then maxY = yHigh end
			local ny = (yHigh - yLow) / RES
			local mats, occs = table.create(w), table.create(w)
			for i = 1, w do
				local mi, oi = table.create(ny), table.create(ny)
				for y = 1, ny do
					mi[y] = table.create(dpt, AIR)
					oi[y] = table.create(dpt, 0)
				end
				mats[i], occs[i] = mi, oi
				for j = 1, dpt do
					local h = hs[i + 1][j + 1]
					local d = ds[i + 1][j + 1]
					local sx = (hs[i + 2][j + 1] - hs[i][j + 1]) / (2 * RES)
					local sz = (hs[i + 1][j + 2] - hs[i + 1][j]) / (2 * RES)
					local slope = math.sqrt(sx * sx + sz * sz)
					local x = x0 + (ci + i - 1) * RES + RES / 2
					local z = z0 + (cj + j - 1) * RES + RES / 2
					local sm = surfaceMat(x, z, h, d, slope)
					local g0, g1 = g0s[i + 1][j + 1], g1s[i + 1][j + 1]
					for y = 1, ny do
						local vb = yLow + (y - 1) * RES -- base del vóxel
						local occ = math.clamp((h - vb) / RES, 0, 1)
						if g0 and vb + RES > g0 and vb < g1 then occ = 0 end
						if occ > 0 then
							local depth = h - (vb + RES)
							mi[y][j] = depth > 10 and th.deep or (depth > 5 and (slope > 0.9 and th.rock or th.deep) or sm)
							oi[y][j] = occ
						elseif not th.lava and hasWater and vb + RES / 2 < waterY and not g0 then
							mi[y][j] = WATER
							oi[y][j] = 1
						end
					end
				end
			end
			local reg = Region3.new(Vector3.new(x0 + ci * RES, yLow, z0 + cj * RES), Vector3.new(x0 + (ci + w) * RES, yHigh, z0 + (cj + dpt) * RES))
			Terrain:WriteVoxels(reg, RES, mats, occs)
			task.wait()
		end
	end
	return yLow, maxY + RES
end

-- genera el terreno: pts = puntos del camino (studs), W ancho, info = { waterY, bridges = {{a,b}}, tunnels = {{a,b}} } en índices
function Scenery.build(T, pts, W, info)
	local O = info.origin or Vector3.new(6000, 0, 0)
	Scenery.clear("race", { x0 = O.X - 900, x1 = O.X + 900, z0 = O.Z - 1150, z1 = O.Z + 500, y0 = O.Y - 220, y1 = O.Y + 520 })
	local th = THEMES[T.decor] or THEMES.puerto
	local N = #pts
	local seed = (#T.id * 7.31) % 50
	local waterY = info.waterY
	-- caja de la pista
	local bx0, bx1, bz0, bz1 = math.huge, -math.huge, math.huge, -math.huge
	for _, p in ipairs(pts) do
		bx0, bx1 = math.min(bx0, p.X), math.max(bx1, p.X)
		bz0, bz1 = math.min(bz0, p.Z), math.max(bz1, p.Z)
	end
	local MARGIN = 360
	local x0 = math.floor((bx0 - MARGIN) / RES) * RES
	local x1 = math.ceil((bx1 + MARGIN) / RES) * RES
	local z0 = math.floor((bz0 - MARGIN) / RES) * RES
	local z1 = math.ceil((bz1 + MARGIN) / RES) * RES

	-- qué tramos van sobre tierra (1), sobre pilares (0) o dentro de un cerro (2 = túnel)
	local emb = table.create(N, 0)
	for k = 1, N do
		local v = math.noise(k * 0.012, seed, 4.2) * 1.6 + (th.emb - 0.5) * 2.2
		emb[k] = smooth((v + 0.25) / 0.5)
	end
	for _, r in ipairs(info.bridges or {}) do
		for k = r[1] - 10, r[2] + 10 do emb[(k - 1) % N + 1] = 0 end
	end
	local tun = table.create(N, false)
	for _, r in ipairs(T.glassTunnel and {} or info.tunnels or {}) do
		for k = r[1], r[2] do tun[(k - 1) % N + 1] = true end
	end

	-- campo de distancia al camino (celdas de 8 studs): distancia, altura del camino, tramo
	local C = 8
	local cx, cz = math.ceil((x1 - x0) / C) + 1, math.ceil((z1 - z0) / C) + 1
	local BIG = 1e6
	local dist = table.create(cx * cz, BIG)
	local ry = table.create(cx * cz, 0)
	local ek = table.create(cx * cz, 1)
	local reach = W / 2 + 120
	local rc = math.ceil(reach / C)
	for k = 1, N, 2 do
		local p = pts[k]
		local ci, cj = math.floor((p.X - x0) / C), math.floor((p.Z - z0) / C)
		for i = math.max(0, ci - rc), math.min(cx - 1, ci + rc) do
			local wx = x0 + i * C
			for j = math.max(0, cj - rc), math.min(cz - 1, cj + rc) do
				local wz = z0 + j * C
				local d = math.sqrt((wx - p.X) ^ 2 + (wz - p.Z) ^ 2)
				local id = i + j * cx + 1
				if d < dist[id] then
					dist[id] = d
					ry[id] = p.Y
					ek[id] = k
				end
			end
		end
		if k % 120 == 1 then task.wait() end
	end
	local function field(x, z)
		local i = math.clamp(math.floor((x - x0) / C + 0.5), 0, cx - 1)
		local j = math.clamp(math.floor((z - z0) / C + 0.5), 0, cz - 1)
		local id = i + j * cx + 1
		return dist[id], ry[id], ek[id]
	end

	-- volcanes (tema lava): conos con cráter, lejos del camino
	local volcs = {}
	if th.volcanoes then
		local rng = Random.new(77)
		for _ = 1, 200 do
			if #volcs >= th.volcanoes then break end
			local x, z = rng:NextNumber(x0 + 120, x1 - 120), rng:NextNumber(z0 + 120, z1 - 120)
			if field(x, z) > W / 2 + 150 then table.insert(volcs, { x = x, z = z, r = rng:NextNumber(90, 150), h = rng:NextNumber(140, 230) }) end
		end
	end

	-- altura del suelo (y si hay túnel, el hueco por donde pasa el camino)
	local half = W / 2
	local function height(x, z)
		local n = fbm(x / 520, z / 520, seed) -- -1..1
		local detail = math.noise(x / 90, z / 90, seed + 9) * 0.25
		local landN = n + (th.land - 0.5) * 1.4 + detail
		local h = waterY + landN * th.amp
		if th.peaks then
			local pk = math.max(0, math.noise(x / 260, z / 260, seed + 30)) ^ 1.5
			h = waterY - 20 + pk * th.amp * 3.2
		end
		if th.terrace then
			local t = th.terrace
			local q = math.floor(h / t) * t
			h = q + smooth((h - q) / t * 3 - 2) * t -- mesetas con escalones
		end
		-- montañas que cierran el horizonte
		local e = math.min(x - x0, x1 - x, z - z0, z1 - z)
		local rim = smooth(1 - e / 280)
		h += rim * rim * th.hills * (0.7 + 0.6 * math.noise(x / 200, z / 200, seed + 50) + 0.3)
		for _, v in ipairs(volcs) do
			local d = math.sqrt((x - v.x) ^ 2 + (z - v.z) ^ 2)
			if d < v.r then
				local t = 1 - d / v.r
				local cone = waterY + v.h * t
				if d < v.r * 0.16 then cone = waterY + v.h * (1 - 0.16) - (v.r * 0.16 - d) * 1.2 end
				h = math.max(h, cone)
			end
		end
		-- cerca del camino
		local d, roadY, k = field(x, z)
		local gap0, gap1
		if d < half + 120 then
			local e1 = emb[k] or 0
			local up = roadY - 2.6 -- terraplén justo bajo el camino
			local t1 = smooth((d - half - 4) / 70)
			local hUp = up + (h - up) * t1
			local t2 = smooth((d - half - 10) / 40)
			local lim = roadY - 14 + t2 * 1e4
			local hDown = math.min(h, lim)
			h = hDown + (hUp - hDown) * e1
			if tun[k] then
				-- el cerro cubre el túnel y deja el hueco del camino
				local t3 = smooth((d - half - 30) / 60)
				h = math.max(h, roadY + 30 - t3 * 40 + (h - roadY) * 0)
				if d < half + 4 then gap0, gap1 = roadY - 2.6, roadY + 19 end
			end
			if d < half + 1 and not tun[k] then
				h = math.min(h, roadY - 2.6)
			end
		end
		return h, d, gap0, gap1
	end

	local function surfaceMat(x, z, h, d, slope)
		if th.lava and h < waterY + 2 then return th.beach end
		if h < waterY + 4 then return th.beach end
		if d < half + 10 then return th.shoulder end
		if slope > 1.5 then return th.rock end
		if slope > 0.95 then return th.alt end
		if th.snowAll then return (slope > 0.6) and th.alt or th.top end
		if not th.noSnow and h > waterY + 170 then return M.Snow end
		if math.noise(x / 60, z / 60, seed + 70) > 0.22 then return th.alt end
		return th.top
	end

	local y0, y1 = writeTerrain(x0, z0, x1, z1, height, surfaceMat, th, waterY, info.hasWater)
	regions.race = { x0 = x0, z0 = z0, x1 = x1, z1 = z1, y0 = y0, y1 = y1 }
	local clouds = Terrain:FindFirstChildOfClass("Clouds") or Instance.new("Clouds")
	clouds.Cover = th.peaks and 0.75 or 0.55
	clouds.Density = 0.6
	clouds.Color = Color3.fromRGB(255, 255, 255)
	clouds.Parent = Terrain
	if th.water then
		Terrain.WaterColor = th.water
		Terrain.WaterTransparency = 0.35
		Terrain.WaterReflectance = 0.35
		Terrain.WaterWaveSize = 0.12
		Terrain.WaterWaveSpeed = 8
	end
	return { x0 = x0, z0 = z0, x1 = x1, z1 = z1, height = height, field = field, theme = th }
end

-- pieza visual de la librería pegada a otra parte (barriles, cajas, armas): size = alto (o ancho si byWidth)
function Scenery.visual(name, size, byWidth, cf, weldTo, parent)
	local lib = ServerStorage:FindFirstChild("AethraDecor")
	local src = lib and lib:FindFirstChild(name)
	if not src then return nil end
	local m = src:Clone()
	local _, ext = m:GetBoundingBox()
	m:ScaleTo(m:GetScale() * (size / math.max(byWidth and ext.X or ext.Y, 0.01)))
	m:PivotTo(cf)
	for _, p in ipairs(m:GetDescendants()) do
		if p:IsA("BasePart") then
			p.CanCollide, p.CanTouch, p.CanQuery = false, false, false
			if weldTo then
				p.Anchored = false
				p.Massless = true
				local w = Instance.new("WeldConstraint")
				w.Part0, w.Part1 = weldTo, p
				w.Parent = p
			end
		end
	end
	m.Parent = parent or weldTo
	return m
end

-- signo pintado en las caras de una caja (en vez de flotar encima)
function Scenery.paintSign(part, text, color, faces)
	for _, face in ipairs(faces or { Enum.NormalId.Front, Enum.NormalId.Back, Enum.NormalId.Left, Enum.NormalId.Right, Enum.NormalId.Top }) do
		local sg = Instance.new("SurfaceGui")
		sg.Face = face
		sg.LightInfluence = 1
		sg.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		sg.PixelsPerStud = 60
		sg.MaxDistance = 220
		local t = Instance.new("TextLabel")
		t.AnchorPoint = Vector2.new(0.5, 0.5)
		t.Position = UDim2.fromScale(0.5, 0.52)
		t.Size = UDim2.fromScale(0.7, 0.7)
		t.BackgroundTransparency = 1
		t.Text = text
		t.TextScaled = true
		t.Font = Enum.Font.FredokaOne
		t.TextColor3 = color
		t.TextStrokeColor3 = Color3.fromRGB(40, 26, 14)
		t.TextStrokeTransparency = 0.35
		t.Rotation = (face == Enum.NormalId.Top) and 0 or 0
		t.Parent = sg
		sg.Parent = part
	end
end

-- luz cálida en lo alto de una farola
function Scenery.lampLight(m)
	local top, best = nil, -math.huge
	for _, p in ipairs(m:GetDescendants()) do
		if p:IsA("BasePart") and p.Position.Y > best then top, best = p, p.Position.Y end
	end
	if top then
		local cf, size = m:GetBoundingBox()
		local a = Instance.new("Attachment")
		a.WorldPosition = cf.Position + Vector3.new(0, size.Y * 0.4, 0)
		a.Parent = top
		local l = Instance.new("PointLight")
		l.Range = 42
		l.Brightness = 2.2
		l.Color = Color3.fromRGB(255, 200, 130)
		l.Shadows = false
		l.Parent = a
	end
end

-- farolas a los lados del camino (pistas de noche) y faroles de papel flotando
function Scenery.nightLights(T, pts, W, parent)
	local lib = ServerStorage:FindFirstChild("AethraDecor")
	local src = lib and lib:FindFirstChild("farola")
	local N = #pts
	if src then
		for i = 1, N, 30 do
			local a, b = pts[i], pts[i % N + 1]
			local cf = CFrame.lookAt(a, b)
			local side = (math.floor(i / 30) % 2 == 0) and 1 or -1
			local m = src:Clone()
			local _, ext = m:GetBoundingBox()
			m:ScaleTo(m:GetScale() * (17 / math.max(ext.Y, 0.01)))
			m:PivotTo(cf * CFrame.new(side * (W / 2 + 3.5), -0.5, 0) * CFrame.Angles(0, side > 0 and math.pi or 0, 0))
			Scenery.lampLight(m)
			m.Parent = parent
		end
	end
	if T.decor == "faroles" then
		local rng = Random.new(31)
		for k = 1, 60 do
			local p = pts[rng:NextInteger(1, N)]
			local pos = p + Vector3.new(rng:NextNumber(-140, 140), rng:NextNumber(18, 90), rng:NextNumber(-140, 140))
			local f = Instance.new("Part")
			f.Name = "FarolPapel"
			f.Anchored, f.CanCollide, f.CanTouch, f.CanQuery = true, false, false, false
			f.Size = Vector3.new(2.6, 3.4, 2.6)
			f.Shape = Enum.PartType.Block
			f.Material = Enum.Material.Neon
			f.Color = (k % 3 == 0) and Color3.fromRGB(255, 150, 70) or Color3.fromRGB(255, 196, 110)
			f.CFrame = CFrame.new(pos) * CFrame.Angles(0, rng:NextNumber(0, 6), 0)
			f.CastShadow = false
			if k % 4 == 0 then
				local l = Instance.new("PointLight")
				l.Range = 24
				l.Brightness = 1.4
				l.Color = Color3.fromRGB(255, 180, 110)
				l.Parent = f
			end
			f.Parent = parent
		end
	end
end

-- ambiente de carrera: tribunas y banderas en la salida, muros de neumáticos en las curvas, globos en el cielo
function Scenery.trackside(T, pts, tan, W, parent)
	local lib = ServerStorage:FindFirstChild("AethraDecor")
	if not lib then return end
	local N = #pts
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { Terrain }
	local function put(name, cf, size, byWidth)
		local src = lib:FindFirstChild(name)
		if not src then return end
		local m = src:Clone()
		local _, ext = m:GetBoundingBox()
		local k = size / math.max(byWidth and ext.X or ext.Y, 0.01)
		m:ScaleTo(m:GetScale() * k)
		m:PivotTo(cf)
		m.Parent = parent
		return m
	end
	local function ground(p, maxDrop)
		local hit = workspace:Raycast(p + Vector3.new(0, 4, 0), Vector3.new(0, -(maxDrop + 4), 0), params)
		return hit and hit.Material ~= M.Water and hit.Position
	end
	local rng = Random.new(#T.id * 41)
	-- salida: tribunas mirando al camino y banderas
	for _, info in ipairs({ { N - 10, 1 }, { 14, -1 }, { N - 10, -1 }, { 14, 1 } }) do
		local i = (info[1] - 1) % N + 1
		local cf = CFrame.lookAt(pts[i], pts[i % N + 1])
		local spot = (cf * CFrame.new(info[2] * (W / 2 + 18), 0, 0)).Position
		local g = ground(spot, 30)
		if g then
			put("tribuna_" .. ((i % 2) + 1), CFrame.lookAt(g, Vector3.new(pts[i].X, g.Y, pts[i].Z)) * CFrame.Angles(0, math.pi, 0), 40, true)
		end
	end
	for k = -3, 3 do
		local i = (k * 3 - 1) % N + 1
		local cf = CFrame.lookAt(pts[i], pts[i % N + 1])
		for _, sx in ipairs({ -1, 1 }) do
			put("bandera_" .. rng:NextInteger(1, 3), cf * CFrame.new(sx * (W / 2 + 3), -0.6, 0) * CFrame.Angles(0, rng:NextNumber(0, 6), 0), 15)
		end
	end
	-- curvas: muro de neumáticos (o fardos de paja en pistas de campo) por fuera
	local soft = (T.decor == "circo" or T.decor == "bosque" or T.decor == "faroles" or T.decor == "puerto")
	local i = 1
	while i <= N do
		local a, b = tan[i], tan[(i + 6 - 1) % N + 1]
		local turn = a:Cross(b).Y
		if math.abs(turn) > 0.32 then
			local outer = turn > 0 and 1 or -1
			for k = 0, 4 do
				local j = (i + k * 2 - 1) % N + 1
				local cf = CFrame.lookAt(pts[j], pts[j % N + 1])
				local p = cf * CFrame.new(outer * (W / 2 + 4.5), -0.6, 0)
				if soft then put("fardo", p * CFrame.Angles(0, math.pi / 2, 0), 7, true) else put("neumaticos_" .. ((k % 2) + 1), p, 4.2) end
			end
			i += 14
		else
			i += 2
		end
	end
	-- globos aerostáticos en los cielos de día
	if T.decor == "puerto" or T.decor == "circo" or T.decor == "nubes" or T.decor == "ruinas" or T.decor == "bosque" or T.decor == "glaciar" or T.decor == "cristales" then
		for k = 1, 7 do
			local p = pts[rng:NextInteger(1, N)]
			put("globo_" .. ((k % 3) + 1), CFrame.new(p + Vector3.new(rng:NextNumber(-260, 260), rng:NextNumber(60, 150), rng:NextNumber(-260, 260))) * CFrame.Angles(0, rng:NextNumber(0, 6), 0), rng:NextNumber(30, 44))
		end
	end
end

-- decoración: modelos 3D (ServerStorage.AethraDecor) sobre el terreno, lejos del camino
function Scenery.decorate(T, area, W, parent, key)
	key = key or "race"
	local lib = ServerStorage:FindFirstChild("AethraDecor")
	if not lib then return 0 end
	local decorFolder = Instance.new("Folder")
	decorFolders[key] = decorFolder
	decorFolder.Name = "Decorado"
	decorFolder.Parent = parent
	local th = area.theme
	local rng = Random.new(#T.id * 977)
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { Terrain }
	local count = 0
	local SIZES = { arbol = { 26, 46 }, pino_nevado = { 30, 54 }, casa = { 26, 34 }, puesto = { 14, 18 }, carpa = { 22, 34 }, barril = { 5, 7 }, caja = { 5, 7 }, torre_alta = { 46, 62 }, roca = { 8, 24 }, seta = { 10, 24 }, espora = { 10, 18 }, cristales = { 14, 34 }, obelisco = { 22, 40 }, columna_alta = { 24, 40 }, arco_ancho = { 26, 36 }, engranaje_plano = { 20, 40 },
		palmera = { 30, 44 }, arbol_redondo = { 26, 44 }, arbol_alto = { 30, 46 }, arbol_otono = { 24, 38 }, pino = { 28, 52 }, pino_1 = { 28, 52 }, pino_2 = { 28, 52 }, arbusto = { 6, 10 }, flores = { 3, 5 }, hongo = { 6, 14 }, pena = { 20, 40 }, arbol_seco = { 20, 34 }, farola = { 16, 18 }, valla = { 5, 6 }, cactus = { 12, 20 } }
	local WIDE = { roca = true, cristales = true, carpa = true, casa = true, puesto = true, valla = true, arbusto = true, flores = true }
	local NEAR = { barril = 90, caja = 90, puesto = 90, carpa = 110, flores = 90, arbusto = 120, valla = 60, farola = 34 }
	local placedPts = {}
	for name, n in pairs(th.props) do
		local srcs = {}
		for _, c in ipairs(lib:GetChildren()) do
			if c.Name == name or c.Name:match("^" .. name .. "_%d+$") then table.insert(srcs, c) end
		end
		if #srcs > 0 and n > 0 then
			local placed, tries = 0, 0
			while placed < n * 3 and tries < n * 30 do -- ×3: el mapa es grande
				tries += 1
				local x = rng:NextNumber(area.x0 + 60, area.x1 - 60)
				local z = rng:NextNumber(area.z0 + 60, area.z1 - 60)
				local d = area.field(x, z)
				local near = NEAR[name] or 260
				if d > W / 2 + 16 and d < W / 2 + near then
					local hit = workspace:Raycast(Vector3.new(x, 2000, z), Vector3.new(0, -4000, 0), params)
					if hit and hit.Material ~= WATER and hit.Material ~= M.CrackedLava and hit.Normal.Y > 0.8 then
						local ok = true
						local gapMin = (NEAR[name] and 6 or 14)
						for _, q in ipairs(placedPts) do
							if (q - hit.Position).Magnitude < gapMin then ok = false break end
						end
						if ok then
							local m = srcs[rng:NextInteger(1, #srcs)]:Clone()
							local sz = SIZES[name] or { 10, 20 }
							local target = rng:NextNumber(sz[1], sz[2])
							local _, ext = m:GetBoundingBox()
							local k = target / math.max(ext.Y, 0.01)
							if WIDE[name] then
								k = target / math.max(ext.X, ext.Z, 0.01)
							end
							m:ScaleTo(m:GetScale() * k)
							local cf, size = m:GetBoundingBox()
							local pivot = m:GetPivot()
							local bottomOff = (cf.Position.Y - size.Y / 2) - pivot.Position.Y
							m:PivotTo(CFrame.new(hit.Position - Vector3.new(0, bottomOff + 0.8, 0)) * CFrame.Angles(0, rng:NextNumber(0, math.pi * 2), 0))
							if name == "farola" then Scenery.lampLight(m) end
							m.Parent = decorFolder
							table.insert(placedPts, hit.Position)
							placed += 1
							count += 1
						end
					end
				end
				if tries % 40 == 0 then task.wait() end
			end
		end
	end
	return count
end

-- paisaje alrededor de las arenas de Destrucción (el campo de juego sigue siendo el suelo de la arena)
local ARENA_THEMES = {
	chatarreria = { floor = { M.Sand, M.Ground, M.Mud }, noSnow = true, top = M.Sand, alt = M.Sandstone, beach = M.Sand, rock = M.Sandstone, deep = M.Sandstone, shoulder = M.Sand, amp = 30, hills = 170, terrace = 16, props = { pena = 10, cactus = 14, roca = 10, arbol_seco = 6, barril = 4 } },
	glaciar = { floor = { M.Snow, M.Glacier, M.Ice }, top = M.Snow, alt = M.Glacier, beach = M.Glacier, rock = M.Slate, deep = M.Slate, shoulder = M.Snow, amp = 40, hills = 260, snowAll = true, props = { pino_2 = 30, roca = 10, cristales = 6 } },
	caldera = { floor = { M.Basalt, M.CrackedLava, M.Rock }, noSnow = true, top = M.Basalt, alt = M.Rock, beach = M.CrackedLava, rock = M.Basalt, deep = M.Basalt, shoulder = M.CrackedLava, amp = 40, hills = 240, volcanoes = 4, props = { arbol_seco = 12, roca = 14, pena = 6 } },
	ciudad = { floor = { M.Asphalt, M.Pavement, M.Concrete }, noSnow = true, top = M.Grass, alt = M.Pavement, beach = M.Concrete, rock = M.Concrete, deep = M.Concrete, shoulder = M.Pavement, amp = 20, hills = 120, start = 250, props = { farola = 10, arbusto = 10, arbol_redondo = 8 } },
	puerto = { floor = { M.Concrete, M.Pavement, M.Asphalt }, top = M.Grass, alt = M.Rock, beach = M.Sand, rock = M.Rock, deep = M.Rock, shoulder = M.Concrete, amp = 50, hills = 200, water = Color3.fromRGB(40, 70, 90), waterY = -6, props = { palmera = 6, casa = 4, torre_alta = 3, roca = 8, barril = 4, caja = 4 } },
	base = { floor = { M.Ground, M.Sand, M.Grass }, top = M.Grass, alt = M.Ground, beach = M.Mud, rock = M.Rock, deep = M.Ground, shoulder = M.Ground, amp = 35, hills = 190, props = { pino_1 = 16, arbusto = 14, roca = 10, arbol_redondo = 8, valla = 8 } },
	navidad = { floor = { M.Snow, M.Glacier, M.Snow }, top = M.Snow, alt = M.Snow, beach = M.Snow, rock = M.Slate, deep = M.Slate, shoulder = M.Snow, amp = 35, hills = 220, snowAll = true, props = { pino_2 = 30, casa = 6, farola = 8 } },
}

function Scenery.buildArena(A, R, parent)
	Scenery.clear("arena", { x0 = -(R + 540), x1 = R + 540, z0 = -(R + 540), z1 = R + 540, y0 = -120, y1 = 420 })
	local th = ARENA_THEMES[A.id] or ARENA_THEMES.chatarreria
	local seed = (#A.id * 5.17) % 50
	local E = R + 520
	local x0, z0, x1, z1 = -math.ceil(E / RES) * RES, -math.ceil(E / RES) * RES, math.ceil(E / RES) * RES, math.ceil(E / RES) * RES
	local waterY = th.waterY or -30
	local start = th.start or 30
	local volcs = {}
	if th.volcanoes then
		for i = 1, th.volcanoes do
			local a = i / th.volcanoes * math.pi * 2 + 0.4
			table.insert(volcs, { x = math.cos(a) * (R + 380), z = math.sin(a) * (R + 380), r = 150, h = 220 })
		end
	end
	local function height(x, z)
		local r = math.sqrt(x * x + z * z)
		local t = r - R - start
		-- dentro de la arena: piso de terreno plano a la altura del suelo (y = 0)
		if t < 0 then return 0, r - R end
		local n = fbm(x / 400, z / 400, seed)
		local rise = smooth(t / 300)
		local h = -1.5 + rise * th.hills * (0.75 + 0.5 * n) + math.noise(x / 80, z / 80, seed + 3) * th.amp * smooth(t / 50)
		if th.waterY then
			h = waterY - 8 + smooth((t - 60) / 260) * (th.hills + 20) * (0.7 + 0.6 * n)
		end
		if th.terrace then
			local q = math.floor(h / th.terrace) * th.terrace
			h = q + smooth((h - q) / th.terrace * 3 - 2) * th.terrace
		end
		for _, v in ipairs(volcs) do
			local d = math.sqrt((x - v.x) ^ 2 + (z - v.z) ^ 2)
			if d < v.r then
				local cone = v.h * (1 - d / v.r)
				if d < v.r * 0.16 then cone = v.h * 0.84 - (v.r * 0.16 - d) * 1.2 end
				h = math.max(h, cone)
			end
		end
		return h, r - R
	end
	local function surfaceMat(x, z, h, d, slope)
		if d < start and th.floor then
			-- piso de la arena: material principal con manchas de los otros dos, mezclados por ruido
			local n1 = math.noise(x / 46, z / 46, seed + 11)
			local n2 = math.noise(x / 23, z / 23, seed + 29)
			if n1 > 0.28 then return th.floor[2] end
			if n2 < -0.38 then return th.floor[3] end
			return th.floor[1]
		end
		if th.waterY and h < waterY + 3 then return th.beach end
		if d < start + 25 then return th.shoulder end
		if slope > 1.5 then return th.rock end
		if slope > 0.95 then return th.alt end
		if th.snowAll then return slope > 0.6 and th.alt or th.top end
		if not th.noSnow and h > 190 then return M.Snow end
		if math.noise(x / 60, z / 60, seed + 70) > 0.22 then return th.alt end
		return th.top
	end
	local y0, y1 = writeTerrain(x0, z0, x1, z1, height, surfaceMat, th, waterY, th.waterY ~= nil)
	regions.arena = { x0 = x0, z0 = z0, x1 = x1, z1 = z1, y0 = y0, y1 = y1 }
	if th.water then Terrain.WaterColor = th.water end
	local area = { x0 = x0, z0 = z0, x1 = x1, z1 = z1, theme = th, field = function(x, z) return math.sqrt(x * x + z * z) - R - start end }
	return Scenery.decorate({ id = A.id }, area, 0, parent, "arena")
end

return Scenery
