-- Efectos visuales de combate (se dibujan en cada cliente, el servidor solo avisa qué pasó y dónde):
-- fogonazos, trazadoras, chispas de impacto, casquillos, explosiones con bola de fuego, humo y restos,
-- estelas de cohetes y misiles, rayos eléctricos y marcador de impacto.
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")

local Fx = {}

local TEX = {
	spark = "rbxasset://textures/particles/sparkles_main.dds",
	fire = "rbxasset://textures/particles/fire_main.dds",
	smoke = "rbxasset://textures/particles/smoke_main.dds",
	core = "rbxasset://textures/particles/explosion01_core_main.dds",
	esmoke = "rbxasset://textures/particles/explosion01_smoke_main.dds",
	wave = "rbxasset://textures/particles/explosion01_shockwave_main.dds",
}
Fx.TEX = TEX

local folder
local function root()
	if not folder or not folder.Parent then
		folder = Instance.new("Folder")
		folder.Name = "FxLocal"
		folder.Parent = workspace
	end
	return folder
end

local function ns(...)
	local a = { ... }
	if #a == 1 then return NumberSequence.new(a[1]) end
	local k = {}
	for i, v in ipairs(a) do k[i] = NumberSequenceKeypoint.new((i - 1) / (#a - 1), v) end
	return NumberSequence.new(k)
end
local function cs(...)
	local a = { ... }
	if #a == 1 then return ColorSequence.new(a[1]) end
	local k = {}
	for i, v in ipairs(a) do k[i] = ColorSequenceKeypoint.new((i - 1) / (#a - 1), v) end
	return ColorSequence.new(k)
end
Fx.ns, Fx.cs = ns, cs

-- punto invisible donde nacen las partículas
local function anchorAt(cf, life)
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Transparency = 1
	p.Size = Vector3.new(0.2, 0.2, 0.2)
	p.CFrame = typeof(cf) == "Vector3" and CFrame.new(cf) or cf
	p.Parent = root()
	local a = Instance.new("Attachment")
	a.Parent = p
	Debris:AddItem(p, life or 3)
	return p, a
end

local function emitter(parent, props)
	local e = Instance.new("ParticleEmitter")
	e.Enabled = false
	e.LightInfluence = 0
	for k, v in pairs(props) do
		if k ~= "count" then e[k] = v end
	end
	e.Parent = parent
	if props.count then e:Emit(props.count) end
	return e
end
Fx.emitter = emitter

local function flashLight(parent, color, brightness, range, dur)
	local l = Instance.new("PointLight")
	l.Color = color
	l.Brightness = brightness
	l.Range = range
	l.Shadows = false
	l.Parent = parent
	TweenService:Create(l, TweenInfo.new(dur, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Brightness = 0 }):Play()
	Debris:AddItem(l, dur + 0.05)
	return l
end

local ORANGE = Color3.fromRGB(255, 170, 60)
local YELLOW = Color3.fromRGB(255, 236, 150)

-- ---------- ametralladora ----------
function Fx.muzzle(cf)
	local _, a = anchorAt(cf, 0.6)
	emitter(a, {
		Texture = TEX.core, Color = cs(Color3.new(1, 1, 0.85), ORANGE), LightEmission = 1,
		Size = ns(1.6, 2.6), Transparency = ns(0, 1), Lifetime = NumberRange.new(0.05, 0.07),
		Speed = NumberRange.new(0), Rotation = NumberRange.new(0, 360), count = 2,
	})
	emitter(a, { -- cono de fuego hacia delante
		Texture = TEX.fire, Color = cs(YELLOW, ORANGE), LightEmission = 1, EmissionDirection = Enum.NormalId.Front,
		Size = ns(0.9, 0.2), Transparency = ns(0, 1), Lifetime = NumberRange.new(0.05, 0.08),
		Speed = NumberRange.new(30, 50), SpreadAngle = Vector2.new(8, 8), count = 5,
	})
	emitter(a, { -- humito del cañón
		Texture = TEX.smoke, Color = cs(Color3.fromRGB(200, 196, 190)), Size = ns(0.6, 2.2), Transparency = ns(0.6, 1),
		Lifetime = NumberRange.new(0.4, 0.7), Speed = NumberRange.new(2, 5), Acceleration = Vector3.new(0, 3, 0),
		EmissionDirection = Enum.NormalId.Front, SpreadAngle = Vector2.new(25, 25), count = 1,
	})
	flashLight(a, Color3.fromRGB(255, 200, 110), 7, 16, 0.07)
end

-- trazadora: un trazo brillante que viaja del cañón al impacto
function Fx.tracer(from, to, color)
	local d = to - from
	local dist = d.Magnitude
	if dist < 0.5 then return end
	local len = math.min(9, dist)
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Material = Enum.Material.Neon
	p.Color = color or Color3.fromRGB(255, 214, 120)
	p.Size = Vector3.new(0.16, 0.16, len)
	p.Parent = root()
	local dir = d.Unit
	local speed = 1100
	local t0 = os.clock()
	local con
	con = RunService.RenderStepped:Connect(function()
		local t = (os.clock() - t0) * speed
		local head = math.min(dist, t + len)
		local tail = math.max(0, head - len)
		if tail >= dist - 0.1 or not p.Parent then
			con:Disconnect()
			p:Destroy()
			return
		end
		local a, b = from + dir * tail, from + dir * head
		p.Size = Vector3.new(0.16, 0.16, math.max(0.2, (b - a).Magnitude))
		p.CFrame = CFrame.lookAt((a + b) / 2, b)
	end)
	Debris:AddItem(p, 1)
end

-- impacto: chispas (en metal) o polvo y astillas (en el suelo)
function Fx.impact(pos, normal, onVehicle)
	normal = (normal and normal.Magnitude > 0.1) and normal.Unit or Vector3.yAxis
	local _, a = anchorAt(CFrame.lookAt(pos, pos + normal), 2)
	emitter(a, {
		Texture = TEX.spark, Color = cs(Color3.new(1, 1, 0.9), ORANGE, Color3.fromRGB(255, 90, 30)), LightEmission = 1,
		Size = ns(0.35, 0.05), Lifetime = NumberRange.new(0.15, 0.45), Speed = NumberRange.new(18, 45),
		SpreadAngle = Vector2.new(55, 55), EmissionDirection = Enum.NormalId.Front, Acceleration = Vector3.new(0, -60, 0),
		Drag = 2, count = onVehicle and 16 or 7,
	})
	emitter(a, {
		Texture = TEX.core, Color = cs(Color3.new(1, 1, 0.9), ORANGE), LightEmission = 1,
		Size = ns(onVehicle and 1.6 or 0.9, 0.2), Transparency = ns(0, 1), Lifetime = NumberRange.new(0.06, 0.1),
		Speed = NumberRange.new(0), count = 1,
	})
	if not onVehicle then
		emitter(a, {
			Texture = TEX.smoke, Color = cs(Color3.fromRGB(150, 132, 108)), Size = ns(0.8, 3), Transparency = ns(0.35, 1),
			Lifetime = NumberRange.new(0.5, 0.9), Speed = NumberRange.new(4, 9), SpreadAngle = Vector2.new(30, 30),
			EmissionDirection = Enum.NormalId.Front, Acceleration = Vector3.new(0, -4, 0), Drag = 3, count = 3,
		})
	else
		flashLight(a, Color3.fromRGB(255, 170, 80), 4, 9, 0.08)
	end
end

-- casquillo de bala que salta al costado
function Fx.casing(cf)
	local p = Instance.new("Part")
	p.Size = Vector3.new(0.22, 0.22, 0.6)
	p.Material = Enum.Material.Metal
	p.Color = Color3.fromRGB(214, 168, 70)
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.CFrame = cf * CFrame.Angles(math.random() * 6, math.random() * 6, 0)
	p.Parent = root()
	p.AssemblyLinearVelocity = cf.RightVector * (10 + math.random() * 8) + Vector3.new(0, 14 + math.random() * 6, 0)
	p.AssemblyAngularVelocity = Vector3.new(math.random() - 0.5, math.random() - 0.5, math.random() - 0.5) * 40
	Debris:AddItem(p, 1.6)
end

-- ---------- explosiones ----------
function Fx.explosion(pos, radius, kind)
	radius = math.max(radius or 12, 6)
	local s = radius / 14
	local p, a = anchorAt(pos, 7)
	local tint = (kind == "pulso" or kind == "plasma" or kind == "rayos") and Color3.fromRGB(120, 200, 255)
		or ((kind == "ventisca" or kind == "glaciazo") and Color3.fromRGB(200, 240, 255)) or nil
	-- destello
	flashLight(a, tint or Color3.fromRGB(255, 180, 90), 14, radius * 3.2, 0.55)
	emitter(a, {
		Texture = TEX.core, Color = cs(Color3.new(1, 1, 0.9), tint or Color3.fromRGB(255, 190, 80)), LightEmission = 1,
		Size = ns(radius * 0.8, radius * 1.4), Transparency = ns(0, 1), Lifetime = NumberRange.new(0.1, 0.16),
		Speed = NumberRange.new(0), count = 2,
	})
	-- bola de fuego que crece y se apaga
	emitter(a, {
		Texture = TEX.core, LightEmission = 0.9, Rotation = NumberRange.new(0, 360), RotSpeed = NumberRange.new(-90, 90),
		Color = tint and cs(Color3.new(1, 1, 1), tint, Color3.fromRGB(40, 60, 90)) or cs(Color3.fromRGB(255, 240, 180), Color3.fromRGB(255, 140, 40), Color3.fromRGB(180, 50, 20), Color3.fromRGB(40, 30, 26)),
		Size = ns(radius * 0.35, radius * 0.8, radius * 0.95), Transparency = ns(0, 0.1, 1),
		Lifetime = NumberRange.new(0.45, 0.8), Speed = NumberRange.new(radius * 0.5, radius * 1.1), SpreadAngle = Vector2.new(180, 180),
		Drag = 5, Acceleration = Vector3.new(0, radius * 0.6, 0), count = math.floor(16 * math.clamp(s, 0.7, 1.6)),
	})
	emitter(a, {
		Texture = TEX.fire, LightEmission = 1, Color = cs(YELLOW, Color3.fromRGB(255, 110, 30)),
		Size = ns(radius * 0.25, radius * 0.05), Transparency = ns(0, 1), Lifetime = NumberRange.new(0.3, 0.55),
		Speed = NumberRange.new(radius * 1.4, radius * 2.4), SpreadAngle = Vector2.new(180, 180), Drag = 6, count = 22,
	})
	-- brasas y chispas que caen
	emitter(a, {
		Texture = TEX.spark, LightEmission = 1, Color = cs(Color3.new(1, 1, 0.8), ORANGE, Color3.fromRGB(200, 60, 20)),
		Size = ns(0.6 * s + 0.2, 0.05), Lifetime = NumberRange.new(0.6, 1.5), Speed = NumberRange.new(radius * 1.8, radius * 3.6),
		SpreadAngle = Vector2.new(180, 180), Acceleration = Vector3.new(0, -70, 0), Drag = 1.2, count = math.floor(40 * math.clamp(s, 0.7, 1.6)),
	})
	-- humo que sube (más liviano si la cámara está encima, para no tapar la pantalla)
	local camD = (workspace.CurrentCamera.CFrame.Position - pos).Magnitude
	local near = math.clamp(camD / (radius * 3), 0.35, 1)
	emitter(a, {
		Texture = TEX.esmoke, Color = cs(Color3.fromRGB(96, 88, 80), Color3.fromRGB(58, 54, 52)), Rotation = NumberRange.new(0, 360),
		RotSpeed = NumberRange.new(-30, 30), Size = ns(radius * 0.4 * near, radius * 1.0 * near, radius * 1.4 * near), Transparency = ns(0.35, 0.6, 1),
		Lifetime = NumberRange.new(2.2, 3.6), Speed = NumberRange.new(radius * 0.25, radius * 0.6), SpreadAngle = Vector2.new(70, 70),
		EmissionDirection = Enum.NormalId.Top, Acceleration = Vector3.new(0, radius * 0.35, 0), Drag = 1.5,
		count = math.floor(12 * math.clamp(s, 0.7, 1.5)),
	})
	-- onda expansiva a ras del suelo
	local ring = Instance.new("Part")
	ring.Shape = Enum.PartType.Cylinder
	ring.Anchored = true
	ring.CanCollide = false
	ring.CanQuery = false
	ring.CanTouch = false
	ring.CastShadow = false
	ring.Material = Enum.Material.Neon
	ring.Color = tint or Color3.fromRGB(255, 200, 140)
	ring.Transparency = 0.35
	ring.Size = Vector3.new(0.3, 2, 2)
	ring.CFrame = CFrame.new(pos) * CFrame.Angles(0, 0, math.rad(90))
	ring.Parent = root()
	TweenService:Create(ring, TweenInfo.new(0.45, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Size = Vector3.new(0.3, radius * 2.6, radius * 2.6), Transparency = 1 }):Play()
	Debris:AddItem(ring, 0.5)
	-- restos de metal que vuelan echando humo
	local rp = RaycastParams.new()
	rp.FilterType = Enum.RaycastFilterType.Exclude
	rp.FilterDescendantsInstances = { root() }
	for i = 1, math.floor(7 * math.clamp(s, 0.6, 1.5)) do
		local d = Instance.new("Part")
		local sz = 0.3 + math.random() * 0.9 * s
		d.Size = Vector3.new(sz, sz * (0.3 + math.random() * 0.5), sz * (0.6 + math.random()))
		d.Material = (i % 3 == 0) and Enum.Material.CorrodedMetal or Enum.Material.Metal
		d.Color = (i % 2 == 0) and Color3.fromRGB(46, 42, 40) or Color3.fromRGB(96, 80, 66)
		d.CanQuery = false
		d.CanTouch = false
		d.CFrame = CFrame.new(pos + Vector3.new(0, 1, 0)) * CFrame.Angles(math.random() * 6, math.random() * 6, math.random() * 6)
		d.Parent = root()
		local dir = Vector3.new(math.random() - 0.5, 0.6 + math.random() * 0.8, math.random() - 0.5).Unit
		d.AssemblyLinearVelocity = dir * (radius * (1.6 + math.random() * 1.6))
		d.AssemblyAngularVelocity = Vector3.new(math.random() - 0.5, math.random() - 0.5, math.random() - 0.5) * 30
		local att = Instance.new("Attachment")
		att.Parent = d
		local tr = emitter(att, {
			Texture = TEX.smoke, Color = cs(Color3.fromRGB(60, 56, 52)), Size = ns(0.5, 2.2), Transparency = ns(0.3, 1),
			Lifetime = NumberRange.new(0.5, 0.9), Speed = NumberRange.new(0.5), Rate = 40,
		})
		tr.Enabled = true
		if i % 2 == 1 then
			local f = emitter(att, {
				Texture = TEX.fire, LightEmission = 1, Color = cs(YELLOW, ORANGE), Size = ns(0.8, 0.1), Transparency = ns(0.1, 1),
				Lifetime = NumberRange.new(0.15, 0.25), Speed = NumberRange.new(0.5), Rate = 40,
			})
			f.Enabled = true
			task.delay(1.2, function() f.Enabled = false end)
		end
		task.delay(1.8, function() tr.Enabled = false end)
		Debris:AddItem(d, 3.5)
	end
	-- mancha quemada en el suelo
	local hit = workspace:Raycast(pos + Vector3.new(0, 3, 0), Vector3.new(0, -radius - 6, 0), rp)
	if hit and hit.Normal.Y > 0.75 and (hit.Instance:IsA("Terrain") or (hit.Instance.Anchored and hit.Instance.Size.Magnitude > 20)) then
		local sc = Instance.new("Part")
		sc.Shape = Enum.PartType.Cylinder
		sc.Anchored = true
		sc.CanCollide = false
		sc.CanQuery = false
		sc.CanTouch = false
		sc.CastShadow = false
		sc.Material = Enum.Material.Slate
		sc.Color = Color3.fromRGB(38, 32, 28)
		sc.Transparency = 0.5
		sc.Size = Vector3.new(0.08, radius * 0.7, radius * 0.7)
		sc.CFrame = CFrame.lookAt(hit.Position + hit.Normal * 0.05, hit.Position + hit.Normal * 2) * CFrame.Angles(0, math.rad(90), 0)
		sc.Parent = root()
		TweenService:Create(sc, TweenInfo.new(8, Enum.EasingStyle.Linear), { Transparency = 1 }):Play()
		Debris:AddItem(sc, 8.2)
	end
end

-- caja de objetos que estalla en pedazos de colores
local BOXCOLS = { Color3.fromRGB(255, 80, 80), Color3.fromRGB(80, 170, 255), Color3.fromRGB(255, 210, 60), Color3.fromRGB(110, 230, 110), Color3.fromRGB(220, 110, 255) }
function Fx.boxBreak(pos)
	local _, a = anchorAt(pos, 2)
	flashLight(a, Color3.fromRGB(255, 230, 180), 6, 20, 0.3)
	emitter(a, {
		Texture = TEX.spark, LightEmission = 1, Color = cs(Color3.new(1, 1, 1), Color3.fromRGB(255, 220, 120)), Size = ns(1, 0.1),
		Lifetime = NumberRange.new(0.3, 0.6), Speed = NumberRange.new(15, 35), SpreadAngle = Vector2.new(180, 180), Drag = 3, count = 30,
	})
	emitter(a, {
		Texture = TEX.core, LightEmission = 1, Color = cs(Color3.new(1, 1, 1)), Size = ns(3, 7), Transparency = ns(0.2, 1),
		Lifetime = NumberRange.new(0.15, 0.2), Speed = NumberRange.new(0), count = 1,
	})
	for i = 1, 10 do
		local d = Instance.new("Part")
		d.Size = Vector3.new(0.9, 0.9, 0.15) * (0.7 + math.random() * 0.6)
		d.Material = Enum.Material.Glass
		d.Transparency = 0.2
		d.Color = BOXCOLS[i % #BOXCOLS + 1]
		d.CanQuery = false
		d.CanTouch = false
		d.CanCollide = false
		d.CFrame = CFrame.new(pos) * CFrame.Angles(math.random() * 6, math.random() * 6, 0)
		d.Parent = root()
		d.AssemblyLinearVelocity = Vector3.new(math.random() - 0.5, 0.5 + math.random(), math.random() - 0.5).Unit * (18 + math.random() * 14)
		d.AssemblyAngularVelocity = Vector3.new(math.random() - 0.5, math.random() - 0.5, math.random() - 0.5) * 25
		TweenService:Create(d, TweenInfo.new(0.9), { Transparency = 1 }):Play()
		Debris:AddItem(d, 0.95)
	end
end

-- ---------- estados de cada vehículo (se dibujan solos según sus atributos) ----------
local states = setmetatable({}, { __mode = "k" })
local function att(ch, pos, name)
	local a = Instance.new("Attachment")
	a.Name = name or "FxEstado"
	a.Position = pos
	a.Parent = ch
	return a
end
-- medidas del modelo visible (la caja de física es más chica que la carrocería)
local function dims(m)
	local ch = m.PrimaryPart
	local ok, cf, size = pcall(function()
		local c, _ = m:GetBoundingBox()
		return c, m:GetExtentsSize()
	end)
	if not ok or not size then return ch.Size, Vector3.zero end
	local center = ch.CFrame:PointToObjectSpace(cf.Position)
	size = Vector3.new(math.clamp(size.X, ch.Size.X, 18), math.clamp(size.Y, ch.Size.Y, 14), math.clamp(size.Z, ch.Size.Z, 24))
	return size, Vector3.new(0, center.Y, center.Z)
end
Fx.dims = dims

local function buildStates(m)
	local ch = m.PrimaryPart
	local sz, c0 = dims(m)
	local S = {}
	local scale = math.clamp(sz.X / 7, 0.6, 1.8)
	-- nitro: dos chorros de fuego atrás, estelas y luz
	S.jets = {}
	for sx = -1, 1, 2 do
		local a = att(ch, c0 + Vector3.new(sx * sz.X * 0.28, 0.2, sz.Z / 2 + 0.3))
		local core = emitter(a, {
			Texture = TEX.fire, LightEmission = 0.35, Color = cs(Color3.fromRGB(120, 190, 255), Color3.fromRGB(255, 170, 40), Color3.fromRGB(230, 60, 20)),
			EmissionDirection = Enum.NormalId.Back, Size = ns(2.6 * scale, 0.6), Transparency = ns(0, 0.2, 1), Lifetime = NumberRange.new(0.16, 0.26),
			Speed = NumberRange.new(30, 44), SpreadAngle = Vector2.new(5, 5), Rate = 200,
		})
		local smoke = emitter(a, {
			Texture = TEX.smoke, Color = cs(Color3.fromRGB(120, 116, 112)), EmissionDirection = Enum.NormalId.Back, Size = ns(1 * scale, 4 * scale),
			Transparency = ns(0.5, 1), Lifetime = NumberRange.new(0.5, 0.8), Speed = NumberRange.new(10, 16), Rate = 30,
		})
		table.insert(S.jets, core)
		table.insert(S.jets, smoke)
	end
	S.jetLight = Instance.new("PointLight")
	S.jetLight.Color = Color3.fromRGB(255, 170, 80)
	S.jetLight.Range = 18
	S.jetLight.Brightness = 0
	S.jetLight.Parent = att(ch, c0 + Vector3.new(0, 0.2, sz.Z / 2 + 1))
	S.trails = {}
	for sx = -1, 1, 2 do
		local a0 = att(ch, c0 + Vector3.new(sx * sz.X * 0.5, sz.Y * 0.4, sz.Z / 2))
		local a1 = att(ch, c0 + Vector3.new(sx * sz.X * 0.5, sz.Y * 0.4 + 0.5, sz.Z / 2))
		local tr = Instance.new("Trail")
		tr.Attachment0, tr.Attachment1 = a0, a1
		tr.LightEmission = 1
		tr.Color = cs(Color3.fromRGB(255, 210, 120), Color3.fromRGB(255, 120, 40))
		tr.Transparency = ns(0.2, 1)
		tr.Lifetime = 0.35
		tr.Enabled = false
		tr.Parent = ch
		table.insert(S.trails, tr)
	end
	-- lento / electrocutado: chispas azules y una luz que parpadea
	local ca = att(ch, c0 + Vector3.new(0, sz.Y * 0.6, 0))
	S.shock = emitter(ca, {
		Texture = TEX.spark, LightEmission = 0.5, Color = cs(Color3.new(1, 1, 1), Color3.fromRGB(60, 150, 255)), Size = ns(1.1 * scale, 0.1),
		Lifetime = NumberRange.new(0.1, 0.3), Speed = NumberRange.new(8, 22), SpreadAngle = Vector2.new(180, 180), Rate = 50,
	})
	S.shockLight = Instance.new("PointLight")
	S.shockLight.Color = Color3.fromRGB(130, 200, 255)
	S.shockLight.Range = 14
	S.shockLight.Brightness = 0
	S.shockLight.Parent = ca
	-- embestida / invulnerable: chispas doradas al frente y brillo
	local fa = att(ch, c0 + Vector3.new(0, 0, -sz.Z / 2 - 0.5))
	S.ram = emitter(fa, {
		Texture = TEX.spark, LightEmission = 0.5, Color = cs(Color3.new(1, 1, 0.8), Color3.fromRGB(255, 130, 20)), Size = ns(1.1 * scale, 0.1),
		Lifetime = NumberRange.new(0.2, 0.4), Speed = NumberRange.new(10, 25), SpreadAngle = Vector2.new(70, 70), EmissionDirection = Enum.NormalId.Front,
		Acceleration = Vector3.new(0, -40, 0), Rate = 60,
	})
	S.ramLight = Instance.new("PointLight")
	S.ramLight.Color = Color3.fromRGB(255, 170, 70)
	S.ramLight.Range = 16
	S.ramLight.Brightness = 0
	S.ramLight.Parent = fa
	-- daño: humo gris, después negro y fuego
	local da = att(ch, c0 + Vector3.new(0, sz.Y * 0.5, -sz.Z * 0.2))
	S.smoke = emitter(da, {
		Texture = TEX.smoke, Rotation = NumberRange.new(0, 360), Color = cs(Color3.fromRGB(110, 106, 102)), Size = ns(1.2 * scale, 5 * scale),
		Transparency = ns(0.35, 1), Lifetime = NumberRange.new(1.2, 2), Speed = NumberRange.new(2, 5), Acceleration = Vector3.new(0, 6, 0), Rate = 0,
	})
	S.smoke.Enabled = true
	S.fire = emitter(da, {
		Texture = TEX.fire, LightEmission = 0.4, Color = cs(Color3.fromRGB(255, 210, 80), Color3.fromRGB(240, 80, 20)), Size = ns(2.4 * scale, 0.5), Transparency = ns(0, 1),
		Lifetime = NumberRange.new(0.35, 0.6), Speed = NumberRange.new(3, 7), Acceleration = Vector3.new(0, 10, 0), Rate = 60,
	})
	-- atraído por un imán: brillo morado
	S.iman = emitter(ca, {
		Texture = TEX.spark, LightEmission = 0.5, Color = cs(Color3.new(1, 1, 1), Color3.fromRGB(255, 70, 200)), Size = ns(1.2 * scale, 0.1),
		Lifetime = NumberRange.new(0.3, 0.6), Speed = NumberRange.new(4, 10), SpreadAngle = Vector2.new(180, 180), Rate = 50,
	})
	S.imanLight = Instance.new("PointLight")
	S.imanLight.Color = Color3.fromRGB(255, 80, 210)
	S.imanLight.Range = 18
	S.imanLight.Brightness = 0
	S.imanLight.Parent = ca
	-- escudo: brillo celeste que titila
	S.shield = emitter(ca, {
		Texture = TEX.spark, LightEmission = 0.6, Color = cs(Color3.new(1, 1, 1), Color3.fromRGB(110, 200, 255)), Size = ns(0.9 * scale, 0.1),
		Lifetime = NumberRange.new(0.4, 0.8), Speed = NumberRange.new(1, 3), SpreadAngle = Vector2.new(180, 180), Rate = 40,
	})
	-- humo de escape suave y faros delanteros
	local ea = att(ch, c0 + Vector3.new(sz.X * 0.3, -sz.Y * 0.2, sz.Z / 2))
	S.exhaust = emitter(ea, {
		Texture = TEX.smoke, Rotation = NumberRange.new(0, 360), Color = cs(Color3.fromRGB(120, 118, 114)), Size = ns(0.6 * scale, 3 * scale),
		Transparency = ns(0.6, 1), Lifetime = NumberRange.new(0.8, 1.4), Speed = NumberRange.new(2, 4), EmissionDirection = Enum.NormalId.Back,
		SpreadAngle = Vector2.new(15, 15), Acceleration = Vector3.new(0, 3, 0), Rate = 6,
	})
	S.exhaust.Enabled = true
	local ha = att(ch, c0 + Vector3.new(0, 0, -sz.Z / 2 - 0.3))
	local hl = Instance.new("SpotLight")
	hl.Face = Enum.NormalId.Front
	hl.Angle = 60
	hl.Range = 40
	hl.Brightness = 1.6
	hl.Color = Color3.fromRGB(255, 240, 210)
	hl.Shadows = false
	hl.Parent = ha
	S.headlight = hl
	S.size, S.c0, S.lastArc = sz, c0, 0
	S.scale = scale
	return S
end

local function setJets(S, on)
	for _, e in ipairs(S.jets) do e.Enabled = on end
	for _, t in ipairs(S.trails) do t.Enabled = on end
	S.jetLight.Brightness = on and (4 + math.random() * 2) or 0
end

-- llamar cada cuadro para los vehículos de combate cercanos
function Fx.vehicleState(m, t)
	local ch = m.PrimaryPart
	if not ch then return end
	local S = states[m]
	if S == nil then
		local ok, res = pcall(buildStates, m)
		S = ok and res or false
		states[m] = S
	end
	if not S then return end
	local dead = m:GetAttribute("Dead")
	setJets(S, not dead and (m:GetAttribute("BoostUntil") or 0) > t)
	local slow = not dead and (m:GetAttribute("SlowUntil") or 0) > t
	S.shock.Enabled = slow
	S.shockLight.Brightness = slow and (math.random() < 0.5 and 5 or 1) or 0
	if slow and os.clock() - S.lastArc > 0.18 then
		-- arcos eléctricos cortos que saltan sobre la carrocería
		S.lastArc = os.clock()
		local h = S.size / 2
		local function rp() return ch.CFrame:PointToWorldSpace(S.c0 + Vector3.new((math.random() * 2 - 1) * h.X, (math.random() * 0.6 + 0.2) * h.Y * 2 - h.Y, (math.random() * 2 - 1) * h.Z)) end
		local a0, b0 = rp(), rp()
		local mid = (a0 + b0) / 2 + Vector3.new(0, 1.5, 0) + Vector3.new(math.random() - 0.5, 0, math.random() - 0.5) * 2
		for _, sg in ipairs({ { a0, mid }, { mid, b0 } }) do
			local p = Instance.new("Part")
			p.Anchored = true
			p.CanCollide = false
			p.CanQuery = false
			p.CanTouch = false
			p.CastShadow = false
			p.Material = Enum.Material.Neon
			p.Color = Color3.fromRGB(170, 220, 255)
			p.Size = Vector3.new(0.18, 0.18, (sg[2] - sg[1]).Magnitude)
			p.CFrame = CFrame.lookAt((sg[1] + sg[2]) / 2, sg[2])
			p.Parent = root()
			Debris:AddItem(p, 0.08)
		end
	end
	local iman = not dead and (m:GetAttribute("ImanUntil") or 0) > t
	S.iman.Enabled = iman
	S.imanLight.Brightness = iman and 4 or 0
	S.shield.Enabled = not dead and (m:GetAttribute("ShieldUntil") or 0) > t
	local ram = not dead and ((m:GetAttribute("RamUntil") or 0) > t or (m:GetAttribute("ImmuneUntil") or 0) > t)
	S.ram.Enabled = ram
	S.ramLight.Brightness = ram and 3 or 0
	S.exhaust.Enabled = not dead
	S.headlight.Enabled = not dead
	local mx = m:GetAttribute("MaxHP") or 100
	local f = (m:GetAttribute("HP") or mx) / mx
	S.smoke.Rate = (f < 0.55 and not dead) and (f < 0.3 and 30 or 12) or 0
	S.smoke.Color = cs(f < 0.3 and Color3.fromRGB(40, 36, 34) or Color3.fromRGB(120, 116, 112))
	S.fire.Enabled = f < 0.28 and not dead
end

-- reparación: destellos verdes que suben, un aro y "+vida"
function Fx.repair(m, amount)
	local ch = m and m.PrimaryPart
	if not ch then return end
	local sz = dims(m)
	local a = att(ch, Vector3.new(0, 0, 0), "FxReparar")
	emitter(a, {
		Texture = TEX.spark, LightEmission = 0.5, Color = cs(Color3.new(1, 1, 1), Color3.fromRGB(40, 230, 90)), Size = ns(1.2, 0.15),
		Lifetime = NumberRange.new(0.8, 1.3), Speed = NumberRange.new(4, 9), SpreadAngle = Vector2.new(60, 60), EmissionDirection = Enum.NormalId.Top,
		Acceleration = Vector3.new(0, 10, 0), count = 60,
	})
	local e = emitter(a, {
		Texture = TEX.spark, LightEmission = 1, Color = cs(Color3.fromRGB(150, 255, 170)), Size = ns(0.5, 0.05),
		Lifetime = NumberRange.new(0.6, 1), Speed = NumberRange.new(2, 4), SpreadAngle = Vector2.new(180, 180), Rate = 60,
	})
	e.Enabled = true
	task.delay(1.2, function() e.Enabled = false end)
	flashLight(a, Color3.fromRGB(100, 255, 140), 6, 22, 1.2)
	Debris:AddItem(a, 2.5)
	local ring = Instance.new("Part")
	ring.Shape = Enum.PartType.Cylinder
	ring.Anchored = true
	ring.CanCollide = false
	ring.CanQuery = false
	ring.CanTouch = false
	ring.CastShadow = false
	ring.Material = Enum.Material.Neon
	ring.Color = Color3.fromRGB(90, 255, 130)
	ring.Transparency = 0.3
	ring.Size = Vector3.new(0.3, sz.Z, sz.Z)
	ring.CFrame = CFrame.new(ch.Position - Vector3.new(0, sz.Y / 2, 0)) * CFrame.Angles(0, 0, math.rad(90))
	ring.Parent = root()
	TweenService:Create(ring, TweenInfo.new(0.8, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Size = Vector3.new(0.3, sz.Z * 2.4, sz.Z * 2.4), CFrame = ring.CFrame + Vector3.new(0, sz.Y * 1.5, 0), Transparency = 1 }):Play()
	Debris:AddItem(ring, 0.85)
	if amount then
		local g = Instance.new("BillboardGui")
		g.Size = UDim2.fromOffset(120, 40)
		g.AlwaysOnTop = true
		g.StudsOffset = Vector3.new(0, sz.Y + 3, 0)
		g.Adornee = ch
		local l = Instance.new("TextLabel")
		l.Size = UDim2.fromScale(1, 1)
		l.BackgroundTransparency = 1
		l.Font = Enum.Font.GothamBlack
		l.TextScaled = true
		l.Text = "+" .. math.floor(amount) .. " vida"
		l.TextColor3 = Color3.fromRGB(110, 255, 150)
		l.TextStrokeTransparency = 0.2
		l.Parent = g
		g.Parent = root()
		TweenService:Create(g, TweenInfo.new(1.2), { StudsOffset = Vector3.new(0, sz.Y + 9, 0) }):Play()
		TweenService:Create(l, TweenInfo.new(1.2, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { TextTransparency = 1, TextStrokeTransparency = 1 }):Play()
		Debris:AddItem(g, 1.25)
	end
end

-- quemadura: el vehículo alcanzado arde un momento
function Fx.burn(m)
	local ch = m and m.PrimaryPart
	if not ch then return end
	local sz = dims(m)
	local a = att(ch, Vector3.new(0, sz.Y * 0.4, 0), "FxQuema")
	local e = emitter(a, {
		Texture = TEX.fire, LightEmission = 0.4, Color = cs(Color3.fromRGB(255, 210, 80), Color3.fromRGB(240, 70, 20)), Size = ns(3.2, 0.6), Transparency = ns(0, 1),
		Lifetime = NumberRange.new(0.35, 0.6), Speed = NumberRange.new(3, 7), SpreadAngle = Vector2.new(50, 50), EmissionDirection = Enum.NormalId.Top,
		Acceleration = Vector3.new(0, 10, 0), Rate = 70,
	})
	e.Enabled = true
	flashLight(a, Color3.fromRGB(255, 130, 50), 4, 16, 1.2)
	task.delay(1.1, function() e.Enabled = false end)
	Debris:AddItem(a, 2)
end

-- sierras: dos discos dentados girando al frente, con chispas
function Fx.saws(m, dur)
	local ch = m and m.PrimaryPart
	if not ch then return end
	local sz, c0 = dims(m)
	local blades = {}
	local r = math.clamp(sz.X * 0.22, 1.8, 3.6)
	for sx = -1, 1, 2 do
		local disc = Instance.new("Part")
		disc.Shape = Enum.PartType.Cylinder
		disc.Size = Vector3.new(0.25, r * 2, r * 2)
		disc.Material = Enum.Material.DiamondPlate
		disc.Color = Color3.fromRGB(200, 204, 210)
		disc.Reflectance = 0.25
		disc.Anchored = true
		disc.CanCollide = false
		disc.CanQuery = false
		disc.CanTouch = false
		disc.Parent = root()
		local edge = Instance.new("Part")
		edge.Shape = Enum.PartType.Cylinder
		edge.Size = Vector3.new(0.18, r * 2.25, r * 2.25)
		edge.Material = Enum.Material.Neon
		edge.Color = Color3.fromRGB(255, 120, 60)
		edge.Transparency = 0.45
		edge.Anchored = true
		edge.CanCollide = false
		edge.CanQuery = false
		edge.CanTouch = false
		edge.Parent = root()
		table.insert(blades, { disc = disc, edge = edge, x = sx * (sz.X / 2 - r * 0.2) })
	end
	local fa = att(ch, c0 + Vector3.new(0, -sz.Y * 0.3, -sz.Z / 2 - r * 0.8), "FxSierra")
	local sp = emitter(fa, {
		Texture = TEX.spark, LightEmission = 0.5, Color = cs(Color3.new(1, 1, 0.8), Color3.fromRGB(255, 130, 20)), Size = ns(0.9, 0.1), Lifetime = NumberRange.new(0.2, 0.45),
		Speed = NumberRange.new(20, 40), SpreadAngle = Vector2.new(40, 40), EmissionDirection = Enum.NormalId.Top, Acceleration = Vector3.new(0, -60, 0), Rate = 90,
	})
	sp.Enabled = true
	local t0 = os.clock()
	local con
	con = RunService.RenderStepped:Connect(function()
		local alive = ch.Parent and not m:GetAttribute("Dead") and os.clock() - t0 < dur
		if not alive then
			con:Disconnect()
			for _, b in ipairs(blades) do b.disc:Destroy() b.edge:Destroy() end
			fa:Destroy()
			return
		end
		local ang = (os.clock() - t0) * 40
		for _, b in ipairs(blades) do
			local cf = ch.CFrame * CFrame.new(b.x, c0.Y - sz.Y / 2 + r + 0.2, c0.Z - sz.Z / 2 - r * 0.55) * CFrame.Angles(ang, 0, 0)
			b.disc.CFrame = cf
			b.edge.CFrame = cf
		end
	end)
end

-- golpe contra el suelo (Aplastamonstruo, Terremoto): polvo en anillo, rocas, grietas y onda
function Fx.slam(pos, radius, color)
	radius = radius or 28
	color = color or Color3.fromRGB(150, 120, 90)
	local _, a = anchorAt(pos + Vector3.new(0, 1, 0), 6)
	flashLight(a, Color3.fromRGB(255, 220, 170), 8, radius * 2, 0.5)
	emitter(a, {
		Texture = TEX.smoke, Rotation = NumberRange.new(0, 360), Color = cs(color:Lerp(Color3.new(1, 1, 1), 0.25), color),
		Size = ns(radius * 0.25, radius * 0.6), Transparency = ns(0.15, 1), Lifetime = NumberRange.new(1.2, 2.2),
		Speed = NumberRange.new(radius * 1.6, radius * 2.4), SpreadAngle = Vector2.new(85, 85), EmissionDirection = Enum.NormalId.Top,
		Drag = 3.5, Acceleration = Vector3.new(0, -2, 0), count = 60,
	})
	emitter(a, {
		Texture = TEX.smoke, Rotation = NumberRange.new(0, 360), Color = cs(color), Size = ns(radius * 0.3, radius * 0.7), Transparency = ns(0.3, 1),
		Lifetime = NumberRange.new(1.5, 2.5), Speed = NumberRange.new(radius * 0.3, radius * 0.6), EmissionDirection = Enum.NormalId.Top,
		SpreadAngle = Vector2.new(20, 20), Drag = 1, count = 10,
	})
	-- onda gruesa
	for i = 1, 2 do
		local ring = Instance.new("Part")
		ring.Shape = Enum.PartType.Cylinder
		ring.Anchored = true
		ring.CanCollide = false
		ring.CanQuery = false
		ring.CanTouch = false
		ring.CastShadow = false
		ring.Material = i == 1 and Enum.Material.Neon or Enum.Material.SmoothPlastic
		ring.Color = i == 1 and Color3.fromRGB(255, 230, 190) or color
		ring.Transparency = i == 1 and 0.4 or 0.2
		ring.Size = Vector3.new(i == 1 and 0.4 or 1.6, 4, 4)
		ring.CFrame = CFrame.new(pos + Vector3.new(0, 0.3, 0)) * CFrame.Angles(0, 0, math.rad(90))
		ring.Parent = root()
		TweenService:Create(ring, TweenInfo.new(0.55 + i * 0.1, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Size = Vector3.new(ring.Size.X, radius * 2.2, radius * 2.2), Transparency = 1 }):Play()
		Debris:AddItem(ring, 0.8)
	end
	-- rocas que saltan
	for i = 1, 12 do
		local d = Instance.new("Part")
		local sz = 0.6 + math.random() * 1.6
		d.Size = Vector3.new(sz, sz * 0.8, sz * 1.1)
		d.Material = Enum.Material.Rock
		d.Color = color:Lerp(Color3.fromRGB(70, 60, 50), math.random() * 0.6)
		d.CanQuery = false
		d.CanTouch = false
		local ang = i / 12 * math.pi * 2
		d.CFrame = CFrame.new(pos + Vector3.new(math.cos(ang) * 3, 1.5, math.sin(ang) * 3)) * CFrame.Angles(math.random() * 6, math.random() * 6, 0)
		d.Parent = root()
		d.AssemblyLinearVelocity = Vector3.new(math.cos(ang), 1.4 + math.random(), math.sin(ang)).Unit * (radius * (1 + math.random()))
		d.AssemblyAngularVelocity = Vector3.new(math.random() - 0.5, math.random() - 0.5, math.random() - 0.5) * 20
		Debris:AddItem(d, 2.5)
	end
	-- grietas en el suelo
	for i = 1, 8 do
		local ang = i / 8 * math.pi * 2 + math.random() * 0.4
		local len = radius * (0.35 + math.random() * 0.35)
		local c = Instance.new("Part")
		c.Anchored = true
		c.CanCollide = false
		c.CanQuery = false
		c.CanTouch = false
		c.CastShadow = false
		c.Material = Enum.Material.Slate
		c.Color = Color3.fromRGB(30, 26, 22)
		c.Transparency = 0.2
		c.Size = Vector3.new(0.6 + math.random() * 0.6, 0.1, len)
		local dir = Vector3.new(math.cos(ang), 0, math.sin(ang))
		c.CFrame = CFrame.lookAt(pos + dir * len / 2 + Vector3.new(0, 0.12, 0), pos + dir * len + Vector3.new(0, 0.12, 0))
		c.Parent = root()
		TweenService:Create(c, TweenInfo.new(5, Enum.EasingStyle.Linear), { Transparency = 1 }):Play()
		Debris:AddItem(c, 5.1)
	end
end

-- polvo al despegar (salto del Monstruo)
function Fx.jump(pos)
	local _, a = anchorAt(pos, 3)
	emitter(a, {
		Texture = TEX.smoke, Rotation = NumberRange.new(0, 360), Color = cs(Color3.fromRGB(170, 150, 120)), Size = ns(3, 9), Transparency = ns(0.3, 1),
		Lifetime = NumberRange.new(0.8, 1.4), Speed = NumberRange.new(20, 35), SpreadAngle = Vector2.new(80, 80), EmissionDirection = Enum.NormalId.Top,
		Drag = 4, count = 24,
	})
end

-- ---------- guía de alcance del arma que llevas (aro o cono en el suelo y mira sobre los rivales que alcanzarías) ----------
local guide = { lines = {}, marks = {} }
local function gp(color, transp, shape)
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Material = Enum.Material.Neon
	p.Color = color
	p.Transparency = transp
	if shape then p.Shape = shape end
	p.Parent = root()
	return p
end
local function mark(i)
	local g = guide.marks[i]
	if g and g.Parent then return g end
	g = Instance.new("BillboardGui")
	g.Size = UDim2.fromOffset(46, 46)
	g.AlwaysOnTop = true
	g.LightInfluence = 0
	local f = Instance.new("Frame")
	f.Size = UDim2.fromScale(1, 1)
	f.BackgroundTransparency = 1
	f.Parent = g
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(1, 0)
	c.Parent = f
	local st = Instance.new("UIStroke")
	st.Color = Color3.fromRGB(255, 70, 50)
	st.Thickness = 3
	st.Parent = f
	local dot = Instance.new("Frame")
	dot.AnchorPoint = Vector2.new(0.5, 0.5)
	dot.Position = UDim2.fromScale(0.5, 0.5)
	dot.Size = UDim2.fromOffset(6, 6)
	dot.BackgroundColor3 = Color3.fromRGB(255, 70, 50)
	dot.BorderSizePixel = 0
	dot.Parent = f
	g.Parent = root()
	guide.marks[i] = g
	return g
end
local GCOL = { fuego = Color3.fromRGB(255, 120, 40), rayos = Color3.fromRGB(110, 190, 255), sierra = Color3.fromRGB(240, 240, 240), iman = Color3.fromRGB(255, 90, 200) }

function Fx.rangeGuide(m, w, W, others)
	local ch = m and m.PrimaryPart
	local targets = {}
	local show = ch and W and W.range and not m:GetAttribute("Dead")
	-- rivales que alcanzaría
	if show then
		local pos = ch.Position
		local f = ch.CFrame.LookVector
		local fwd = Vector3.new(f.X, 0, f.Z)
		fwd = fwd.Magnitude > 0.01 and fwd.Unit or Vector3.new(0, 0, -1)
		local list = {}
		for _, o in ipairs(others) do
			if o ~= m and o.PrimaryPart and not o:GetAttribute("Dead") then
				local d = o.PrimaryPart.Position - pos
				local dist = d.Magnitude
				if dist < W.range + 4 then
					local dot = fwd:Dot(Vector3.new(d.X, 0, d.Z).Unit)
					if not W.dot or dot > W.dot then
						table.insert(list, { o = o, dist = dist, score = dist * (1 + (1 - dot) * 8) })
					end
				end
			end
		end
		local n = (w == "rayos") and 3 or ((w == "fuego" or w == "sierra") and 6 or 1)
		table.sort(list, function(a, b) return (W.dot and a.score or a.dist) < (W.dot and b.score or b.dist) end)
		for i = 1, math.min(n, #list) do targets[i] = list[i].o end
		-- aro (armas de área) o cono (armas al frente); las de largo alcance solo marcan al objetivo
		local gy = pos.Y - ch.Size.Y / 2 + 0.3
		local col = GCOL[w] or Color3.fromRGB(255, 220, 90)
		guide.ringSegs = guide.ringSegs or {}
		if W.shape == "ring" and W.range <= 100 then
			-- contorno fino (un disco relleno teñiría todo el suelo)
			local N = 40
			local R = W.range
			if W.front then
				-- zona de daño delante del vehículo
				local sz = dims(m)
				local c = Vector3.new(pos.X, 0, pos.Z) + fwd * (sz.Z / 2 + R * 0.25)
				pos = Vector3.new(c.X, pos.Y, c.Z)
			end
			for i = 1, N do
				local a0, a1 = (i - 1) / N * math.pi * 2, i / N * math.pi * 2
				local p0 = Vector3.new(pos.X + math.cos(a0) * R, gy, pos.Z + math.sin(a0) * R)
				local p1 = Vector3.new(pos.X + math.cos(a1) * R, gy, pos.Z + math.sin(a1) * R)
				local l = guide.ringSegs[i] or gp(col, 0.35)
				guide.ringSegs[i] = l
				l.Color = col
				l.Size = Vector3.new(0.5, 0.15, (p1 - p0).Magnitude + 0.2)
				l.CFrame = CFrame.lookAt((p0 + p1) / 2, p1)
			end
		else
			for _, l in ipairs(guide.ringSegs) do l:Destroy() end
			table.clear(guide.ringSegs)
		end
		if W.shape == "cone" and W.range <= 60 then
			local half = math.acos(W.dot or 0.8)
			local L = W.range
			local pts = {}
			for i = 0, 6 do
				local a = -half + (2 * half) * i / 6
				table.insert(pts, Vector3.new(pos.X, gy, pos.Z) + (CFrame.Angles(0, a, 0):VectorToWorldSpace(fwd)) * L)
			end
			local o = Vector3.new(pos.X, gy, pos.Z)
			local segs = { { o, pts[1] }, { o, pts[7] } }
			for i = 1, 6 do table.insert(segs, { pts[i], pts[i + 1] }) end
			for i, sg in ipairs(segs) do
				local l = guide.lines[i] or gp(col, 0.45)
				guide.lines[i] = l
				l.Color = col
				l.Size = Vector3.new(0.35, 0.12, (sg[2] - sg[1]).Magnitude)
				l.CFrame = CFrame.lookAt((sg[1] + sg[2]) / 2, sg[2])
			end
		else
			for _, l in ipairs(guide.lines) do l:Destroy() end
			table.clear(guide.lines)
		end
	else
		for _, l in ipairs(guide.ringSegs or {}) do l:Destroy() end
		if guide.ringSegs then table.clear(guide.ringSegs) end
		for _, l in ipairs(guide.lines) do l:Destroy() end
		table.clear(guide.lines)
	end
	for i = 1, 6 do
		local o = targets[i]
		if o then
			local g = mark(i)
			g.Adornee = o.PrimaryPart
			g.Enabled = true
		elseif guide.marks[i] then
			guide.marks[i].Enabled = false
		end
	end
end

-- pedazos de chapa que salen volando con un golpe fuerte
local CHUNK_COLS = { Color3.fromRGB(70, 72, 74), Color3.fromRGB(110, 100, 90), Color3.fromRGB(150, 70, 40), Color3.fromRGB(40, 40, 42) }
function Fx.chunks(m, amount)
	local ch = m and m.PrimaryPart
	if not ch then return end
	local sz, c0 = dims(m)
	local pos = ch.CFrame:PointToWorldSpace(c0 + Vector3.new((math.random() - 0.5) * sz.X * 0.6, sz.Y * 0.2, (math.random() - 0.5) * sz.Z * 0.6))
	local n = math.clamp(math.floor(amount / 6), 2, 9)
	local _, a = anchorAt(pos, 2)
	emitter(a, {
		Texture = TEX.spark, LightEmission = 0.6, Color = cs(Color3.new(1, 1, 0.85), ORANGE), Size = ns(0.7, 0.05),
		Lifetime = NumberRange.new(0.2, 0.5), Speed = NumberRange.new(20, 45), SpreadAngle = Vector2.new(180, 180), Acceleration = Vector3.new(0, -60, 0), count = n * 4,
	})
	for i = 1, n do
		local d = Instance.new("Part")
		local w = 0.4 + math.random() * 1.2
		d.Size = Vector3.new(w, 0.12, w * (0.6 + math.random() * 0.8))
		d.Material = (i % 3 == 0) and Enum.Material.CorrodedMetal or Enum.Material.Metal
		d.Color = CHUNK_COLS[math.random(1, #CHUNK_COLS)]
		d.CanQuery = false
		d.CanTouch = false
		d.CFrame = CFrame.new(pos) * CFrame.Angles(math.random() * 6, math.random() * 6, math.random() * 6)
		d.Parent = root()
		d.AssemblyLinearVelocity = Vector3.new(math.random() - 0.5, 0.6 + math.random(), math.random() - 0.5).Unit * (25 + math.random() * 25)
		d.AssemblyAngularVelocity = Vector3.new(math.random() - 0.5, math.random() - 0.5, math.random() - 0.5) * 35
		Debris:AddItem(d, 2.5)
	end
end

-- restos de un vehículo destruido: llamas, brasas y columna de humo negro mientras quedan en el suelo
function Fx.wreck(m)
	if not m then return end
	local parts = {}
	for _, p in ipairs(m:GetDescendants()) do
		if p:IsA("BasePart") and p.Transparency < 1 and p.Size.Magnitude > 2 then table.insert(parts, p) end
	end
	table.sort(parts, function(a, b) return a.Size.Magnitude > b.Size.Magnitude end)
	for i = 1, math.min(3, #parts) do
		local p = parts[i]
		local a = Instance.new("Attachment")
		a.Name = "FxRestos"
		a.Parent = p
		local scale = math.clamp(p.Size.Magnitude / 8, 0.6, 2)
		emitter(a, {
			Texture = TEX.fire, LightEmission = 0.4, Color = cs(Color3.fromRGB(255, 210, 90), Color3.fromRGB(240, 80, 20), Color3.fromRGB(120, 40, 20)),
			Size = ns(3 * scale, 5 * scale, 1), Transparency = ns(0, 0.2, 1), Lifetime = NumberRange.new(0.5, 0.9), Speed = NumberRange.new(4, 9),
			SpreadAngle = Vector2.new(25, 25), EmissionDirection = Enum.NormalId.Top, Acceleration = Vector3.new(0, 12, 0), Rate = 50,
		}).Enabled = true
		emitter(a, {
			Texture = TEX.smoke, Rotation = NumberRange.new(0, 360), Color = cs(Color3.fromRGB(40, 36, 34), Color3.fromRGB(70, 66, 62)),
			Size = ns(3 * scale, 12 * scale), Transparency = ns(0.15, 1), Lifetime = NumberRange.new(2.5, 4), Speed = NumberRange.new(6, 12),
			SpreadAngle = Vector2.new(15, 15), EmissionDirection = Enum.NormalId.Top, Acceleration = Vector3.new(2, 4, 0), Rate = i == 1 and 14 or 6,
		}).Enabled = true
		emitter(a, {
			Texture = TEX.spark, LightEmission = 0.7, Color = cs(Color3.fromRGB(255, 200, 90), Color3.fromRGB(255, 90, 20)), Size = ns(0.35, 0.05),
			Lifetime = NumberRange.new(0.8, 1.6), Speed = NumberRange.new(5, 14), SpreadAngle = Vector2.new(60, 60), EmissionDirection = Enum.NormalId.Top,
			Acceleration = Vector3.new(0, 4, 0), Rate = 20,
		}).Enabled = true
		if i == 1 then
			local l = Instance.new("PointLight")
			l.Color = Color3.fromRGB(255, 130, 50)
			l.Range = 22
			l.Brightness = 3
			l.Parent = a
		end
	end
end

-- ---------- rayos eléctricos ----------
function Fx.bolt(a, b, color)
	color = color or Color3.fromRGB(80, 160, 255)
	local parts = {}
	local _, at = anchorAt(b, 1)
	flashLight(at, color, 6, 18, 0.25)
	emitter(at, {
		Texture = TEX.spark, LightEmission = 1, Color = cs(Color3.new(1, 1, 1), color), Size = ns(0.5, 0.05),
		Lifetime = NumberRange.new(0.15, 0.35), Speed = NumberRange.new(15, 35), SpreadAngle = Vector2.new(180, 180), count = 14,
	})
	for flick = 1, 3 do
		task.delay((flick - 1) * 0.07, function()
			for _, p in ipairs(parts) do p:Destroy() end
			table.clear(parts)
			local prev = a
			local segs = math.clamp(math.floor((b - a).Magnitude / 4), 5, 22)
			for i = 1, segs do
				local p2 = a:Lerp(b, i / segs)
				if i < segs then
					local arc = math.sin(math.pi * i / segs) * math.min((b - a).Magnitude * 0.15, 14)
					p2 += Vector3.new(math.random() - 0.5, math.random() - 0.5, math.random() - 0.5) * 6 + Vector3.new(0, arc, 0)
				end
				for w = 1, 2 do
					local s = Instance.new("Part")
					s.Anchored = true
					s.CanCollide = false
					s.CanQuery = false
					s.CanTouch = false
					s.CastShadow = false
					s.Material = Enum.Material.Neon
					s.Color = w == 1 and Color3.fromRGB(235, 245, 255) or color
					s.Transparency = w == 1 and 0 or 0.6
					local th = w == 1 and 0.14 or 0.7
					s.Size = Vector3.new(th, th, (p2 - prev).Magnitude)
					s.CFrame = CFrame.lookAt((prev + p2) / 2, p2)
					s.Parent = root()
					table.insert(parts, s)
				end
				prev = p2
			end
		end)
	end
	task.delay(0.26, function()
		for _, p in ipairs(parts) do p:Destroy() end
	end)
end

-- ---------- cohetes y misiles (el servidor mueve la pieza, aquí se viste) ----------
function Fx.dressProjectile(p)
	local kind = p:GetAttribute("Proj")
	if not kind then return end
	for _, c in ipairs(p:GetChildren()) do
		if c:IsA("Fire") or c:IsA("PointLight") then c:Destroy() end
	end
	local isBomb = kind == "bomba" or kind == "pulso"
	local col = kind == "misil" and Color3.fromRGB(176, 112, 255) or (kind == "pulso" and Color3.fromRGB(120, 200, 255) or Color3.fromRGB(255, 150, 60))
	local back = Instance.new("Attachment")
	back.Position = Vector3.new(0, 0, isBomb and 0 or p.Size.Z / 2)
	back.Parent = p
	local l = Instance.new("PointLight")
	l.Color = col
	l.Brightness = 4
	l.Range = 14
	l.Parent = back
	if isBomb then
		emitter(back, {
			Texture = TEX.spark, LightEmission = 1, Color = cs(Color3.new(1, 1, 1), col), Size = ns(0.6, 0.1),
			Lifetime = NumberRange.new(0.2, 0.4), Speed = NumberRange.new(2, 6), SpreadAngle = Vector2.new(180, 180), Rate = 40,
		}).Enabled = true
		return
	end
	-- llama del motor
	emitter(back, {
		Texture = TEX.fire, LightEmission = 1, Color = cs(Color3.new(1, 1, 0.9), col), EmissionDirection = Enum.NormalId.Back,
		Size = ns(1.1, 0.2), Transparency = ns(0, 1), Lifetime = NumberRange.new(0.06, 0.12), Speed = NumberRange.new(20, 30),
		SpreadAngle = Vector2.new(6, 6), Rate = 160,
	}).Enabled = true
	-- estela de humo que se queda en el aire (se ve la curva del misil)
	emitter(back, {
		Texture = TEX.smoke, Color = cs(Color3.fromRGB(235, 232, 228), Color3.fromRGB(150, 146, 142)), Rotation = NumberRange.new(0, 360),
		Size = ns(0.8, 2.6, 4.2), Transparency = ns(0.15, 0.55, 1), Lifetime = NumberRange.new(1.4, 2.2),
		Speed = NumberRange.new(0.5, 2), SpreadAngle = Vector2.new(180, 180), Acceleration = Vector3.new(0, 1.5, 0), Rate = 90,
	}).Enabled = true
	local front = Instance.new("Attachment")
	front.Position = Vector3.new(0, 0, p.Size.Z / 2 - 0.4)
	front.Parent = p
	local back2 = Instance.new("Attachment")
	back2.Position = Vector3.new(0, 0, p.Size.Z / 2 + 0.4)
	back2.Parent = p
	local tr = Instance.new("Trail")
	tr.Attachment0 = front
	tr.Attachment1 = back2
	tr.FaceCamera = true
	tr.LightEmission = 1
	tr.Color = cs(col)
	tr.Transparency = ns(0.1, 1)
	tr.WidthScale = ns(1, 0.2)
	tr.Lifetime = 0.25
	tr.Parent = p
	-- forma de cohete: punta y aletas
	local nose = Instance.new("Part")
	nose.Shape = Enum.PartType.Ball
	nose.Size = Vector3.new(p.Size.X, p.Size.X, p.Size.X)
	nose.Material = Enum.Material.Metal
	nose.Color = kind == "misil" and Color3.fromRGB(90, 60, 140) or Color3.fromRGB(190, 50, 40)
	nose.CanCollide = false
	nose.CanQuery = false
	nose.CanTouch = false
	nose.Massless = true
	nose.CFrame = p.CFrame * CFrame.new(0, 0, -p.Size.Z / 2)
	local w = Instance.new("WeldConstraint")
	w.Part0, w.Part1 = p, nose
	w.Parent = nose
	nose.Anchored = false
	nose.Parent = p
	for i = 0, 1 do
		local fin = Instance.new("Part")
		fin.Size = i == 0 and Vector3.new(p.Size.X * 2.4, 0.1, 0.8) or Vector3.new(0.1, p.Size.X * 2.4, 0.8)
		fin.Material = Enum.Material.Metal
		fin.Color = Color3.fromRGB(60, 60, 66)
		fin.CanCollide = false
		fin.CanQuery = false
		fin.CanTouch = false
		fin.Massless = true
		fin.CFrame = p.CFrame * CFrame.new(0, 0, p.Size.Z / 2 - 0.4)
		local fw = Instance.new("WeldConstraint")
		fw.Part0, fw.Part1 = p, fin
		fw.Parent = fin
		fin.Parent = p
	end
end

-- mira roja sobre el objetivo de un misil
function Fx.lockOn(part, dur)
	if not part then return end
	local g = Instance.new("BillboardGui")
	g.Size = UDim2.fromOffset(70, 70)
	g.AlwaysOnTop = true
	g.LightInfluence = 0
	g.Adornee = part
	local f = Instance.new("Frame")
	f.AnchorPoint = Vector2.new(0.5, 0.5)
	f.Position = UDim2.fromScale(0.5, 0.5)
	f.Size = UDim2.fromScale(1, 1)
	f.BackgroundTransparency = 1
	f.Parent = g
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(1, 0)
	c.Parent = f
	local s = Instance.new("UIStroke")
	s.Color = Color3.fromRGB(255, 50, 40)
	s.Thickness = 3
	s.Parent = f
	for i = 0, 3 do
		local tick = Instance.new("Frame")
		tick.BackgroundColor3 = Color3.fromRGB(255, 50, 40)
		tick.BorderSizePixel = 0
		tick.AnchorPoint = Vector2.new(0.5, 0.5)
		tick.Size = (i % 2 == 0) and UDim2.fromOffset(3, 16) or UDim2.fromOffset(16, 3)
		tick.Position = UDim2.fromScale(0.5 + (i == 1 and 0.5 or (i == 3 and -0.5 or 0)), 0.5 + (i == 0 and -0.5 or (i == 2 and 0.5 or 0)))
		tick.Parent = f
	end
	g.Parent = root()
	TweenService:Create(f, TweenInfo.new(0.35, Enum.EasingStyle.Quad, Enum.EasingDirection.InOut, -1, true), { Size = UDim2.fromScale(0.6, 0.6), Rotation = 45 }):Play()
	Debris:AddItem(g, dur or 5)
	return g
end

return Fx
