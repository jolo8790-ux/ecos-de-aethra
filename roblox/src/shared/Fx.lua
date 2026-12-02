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
	local tint = (kind == "pulso" or kind == "plasma") and Color3.fromRGB(120, 200, 255) or nil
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
	-- humo negro que sube
	emitter(a, {
		Texture = TEX.esmoke, Color = cs(Color3.fromRGB(70, 62, 56), Color3.fromRGB(34, 32, 32)), Rotation = NumberRange.new(0, 360),
		RotSpeed = NumberRange.new(-30, 30), Size = ns(radius * 0.4, radius * 1.1, radius * 1.6), Transparency = ns(0.15, 0.45, 1),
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

-- ---------- rayos eléctricos ----------
function Fx.bolt(a, b, color)
	color = color or Color3.fromRGB(160, 215, 255)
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
			local segs = math.clamp(math.floor((b - a).Magnitude / 6), 4, 14)
			for i = 1, segs do
				local p2 = a:Lerp(b, i / segs)
				if i < segs then p2 += Vector3.new(math.random() - 0.5, math.random() - 0.5, math.random() - 0.5) * 3.5 end
				for w = 1, 2 do
					local s = Instance.new("Part")
					s.Anchored = true
					s.CanCollide = false
					s.CanQuery = false
					s.CanTouch = false
					s.CastShadow = false
					s.Material = Enum.Material.Neon
					s.Color = w == 1 and Color3.new(1, 1, 1) or color
					s.Transparency = w == 1 and 0 or 0.55
					local th = w == 1 and 0.18 or 0.55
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
