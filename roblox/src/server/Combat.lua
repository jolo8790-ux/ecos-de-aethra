-- Combate de Destrucción: daño, explosiones, armas de las cajas, poderes especiales,
-- embestidas, cajas de armas y barriles explosivos.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Players = game:GetService("Players")
local Debris = game:GetService("Debris")
local CollectionService = game:GetService("CollectionService")
local Config = require(ReplicatedStorage.Aethra.Config)
local Scenery = require(script.Parent.Scenery)
local Sfx = require(ReplicatedStorage.Aethra.Sfx)
local hitSnd = setmetatable({}, { __mode = "k" })
local burnFx = setmetatable({}, { __mode = "k" })
local chunkFx = setmetatable({}, { __mode = "k" })
local S = Config.S

local Combat = {}
local ctx -- funciones que pone Main: kill(model, killer), remotes
local projectiles = {}
local mines = {}
local fxFolder

local function fxAll(...)
	if ctx and ctx.remotes.Fx then ctx.remotes.Fx:FireAllClients(...) end
end

local function now()
	return workspace:GetServerTimeNow()
end

local function vehicleOf(inst)
	while inst and inst ~= workspace do
		if inst:IsA("Model") and CollectionService:HasTag(inst, "AethraVehicle") then return inst end
		inst = inst.Parent
	end
	return nil
end
Combat.vehicleOf = vehicleOf

local function alive(m)
	return m and m.Parent and m.PrimaryPart and not m:GetAttribute("Dead")
end
Combat.alive = alive

local function ownerPlayer(m)
	local id = m:GetAttribute("OwnerId") or 0
	if id == 0 then return nil end
	return Players:GetPlayerByUserId(id)
end
Combat.ownerPlayer = ownerPlayer

local function allVehicles()
	local t = {}
	for _, m in ipairs(CollectionService:GetTagged("AethraVehicle")) do
		if alive(m) then table.insert(t, m) end
	end
	return t
end
Combat.allVehicles = allVehicles

-- empujón: los vehículos de jugador los mueve su propio cliente
function Combat.knock(m, impulse)
	if not alive(m) then return end
	if Config.vehicleById(m:GetAttribute("VehicleId")).heavy then impulse *= 0.2 end
	local plr = ownerPlayer(m)
	local ch = m.PrimaryPart
	if plr then
		ctx.remotes.Knock:FireClient(plr, impulse)
	else
		ch:ApplyImpulse(impulse * ch.AssemblyMass)
	end
end

function Combat.notice(m, text)
	local plr = ownerPlayer(m)
	if plr then ctx.remotes.Notice:FireClient(plr, text) end
end

-- daño (con escudo o inmunidad no pasa nada)
function Combat.damage(m, amount, attacker, cause)
	if not alive(m) or amount <= 0 then return end
	local t = now()
	if (m:GetAttribute("ShieldUntil") or 0) > t or (m:GetAttribute("ImmuneUntil") or 0) > t then return end
	if (m:GetAttribute("SpawnGuard") or 0) > t then return end
	local V = Config.vehicleById(m:GetAttribute("VehicleId"))
	if V.fireProof and (cause == "fuego" or cause == "lava" or cause == "llamas") then return end
	if V.armored then amount *= 0.85 end
	local hp = (m:GetAttribute("HP") or 0) - amount
	m:SetAttribute("HP", math.max(0, hp))
	if attacker and attacker ~= m then
		m:SetAttribute("LastHitBy", attacker:GetAttribute("Label"))
		m:SetAttribute("LastHitAt", t)
		ctx.lastAttacker[m] = attacker
		ctx.addDamage(attacker, amount)
	end
	ctx.updateTag(m)
	-- golpes fuertes arrancan pedazos de chapa
	if amount >= 10 and os.clock() - (chunkFx[m] or 0) > 0.3 then
		chunkFx[m] = os.clock()
		fxAll("chunks", m, amount)
	end
	if (cause == "fuego" or cause == "llamas" or cause == "lava") and os.clock() - (burnFx[m] or 0) > 0.9 then
		burnFx[m] = os.clock()
		fxAll("burn", m)
	end
	-- golpe que se escucha (sin saturar: uno cada tanto por vehículo)
	if cause ~= "lava" and cause ~= "llamas" and cause ~= "fuego" and os.clock() - (hitSnd[m] or 0) > 0.12 then
		hitSnd[m] = os.clock()
		Sfx.play((amount >= 12) and "arena/pesado*" or "arena/ligero*", m.PrimaryPart, { volume = 0.55, jitter = 0.15 })
	end
	local plr = ownerPlayer(m)
	if plr then ctx.remotes.Hit:FireClient(plr, amount, cause) end
	local aplr = attacker and attacker ~= m and ownerPlayer(attacker)
	if aplr and ctx.remotes.Fx then ctx.remotes.Fx:FireClient(aplr, "dealt", m.PrimaryPart.Position, amount, hp <= 0, m) end
	if hp <= 0 then
		local killer = attacker
		if not killer or killer == m then
			local la = ctx.lastAttacker[m]
			if la and t - (m:GetAttribute("LastHitAt") or 0) < 8 then killer = la end
		end
		Sfx.play("arena/ko", m.PrimaryPart.Position, { volume = 0.9, max = 420 })
		ctx.kill(m, killer ~= m and killer or nil, cause)
	end
end

-- efecto de explosión (solo visual) y daño con caída por distancia
function Combat.explode(pos, radius, dmg, attacker, exempt, cause)
	Sfx.play(radius >= 14 and "arena/explosion2" or "arena/explosion", pos, { volume = 1, jitter = 0.12, max = 520, min = 20 })
	ctx.remotes.Boom:FireAllClients(pos, radius, cause)
	for _, m in ipairs(allVehicles()) do
		if m ~= exempt then
			local d = (m.PrimaryPart.Position - pos).Magnitude
			if d < radius then
				local k = 1 - (d / radius) * 0.6
				Combat.damage(m, dmg * k, attacker, cause or "explosion")
				local dir = (m.PrimaryPart.Position - pos + Vector3.new(0, 4, 0)).Unit
				Combat.knock(m, dir * 55 * k)
			end
		end
	end
	-- reacción en cadena de barriles
	for _, b in ipairs(CollectionService:GetTagged("AethraBarrel")) do
		if b.Parent and (b.Position - pos).Magnitude < radius * 0.9 and not b:GetAttribute("Gone") then
			task.delay(0.12, function()
				Combat.barrelBoom(b, attacker)
			end)
		end
	end
end

-- ---------- proyectiles ----------
local function muzzle(m, side)
	local ch = m.PrimaryPart
	local mount = ch:FindFirstChild("ArmaPunto")
	if mount and not side then
		return ch.CFrame * mount.CFrame * CFrame.new(0, 1.2, -3)
	end
	local sz = ch.Size
	return ch.CFrame * CFrame.new((side or 0) * sz.X * 0.35, sz.Y / 2 + 1.2, -sz.Z / 2 - 2)
end

local function tracer(from, to, color)
	local d = (to - from)
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Material = Enum.Material.Neon
	p.Color = color or Color3.fromRGB(255, 220, 120)
	p.Size = Vector3.new(0.25, 0.25, d.Magnitude)
	p.CFrame = CFrame.lookAt(from + d / 2, to)
	p.Parent = fxFolder
	Debris:AddItem(p, 0.06)
end

local function rayParams(m)
	local rp = RaycastParams.new()
	rp.FilterType = Enum.RaycastFilterType.Exclude
	rp.FilterDescendantsInstances = { m, fxFolder }
	return rp
end

-- objetivo para la ayuda de puntería: el más cercano dentro de un cono al frente
local function aimTarget(m, from, fwd, maxD, coneDot)
	local best, bs = nil, math.huge
	for _, o in ipairs(allVehicles()) do
		if o ~= m then
			local d = o.PrimaryPart.Position - from
			local dist = d.Magnitude
			if dist < maxD and dist > 1 then
				local dot = fwd:Dot(d.Unit)
				if dot > coneDot then
					local sc = dist * (1 + (1 - dot) * 8)
					if sc < bs then best, bs = o, sc end
				end
			end
		end
	end
	return best
end

-- punto a donde apuntar para darle a algo que se mueve
local function lead(from, target, speed)
	local tp = target.PrimaryPart.Position
	local tv = target.PrimaryPart.AssemblyLinearVelocity
	local tt = (tp - from).Magnitude / speed
	return tp + tv * tt
end

local function bullet(m, side, dmg, spread)
	if not alive(m) then return end
	local cf = muzzle(m, side)
	local fwd = cf.LookVector
	local aimDir = fwd
	local tgt = aimTarget(m, cf.Position, Vector3.new(fwd.X, 0, fwd.Z).Unit, 260, 0.86)
	if tgt then aimDir = (lead(cf.Position, tgt, 1100) - cf.Position).Unit end
	local dir = (aimDir + Vector3.new((math.random() - 0.5) * spread, (math.random() - 0.5) * spread * 0.4, (math.random() - 0.5) * spread)).Unit
	local range = 260
	local rp = rayParams(m)
	local res = workspace:Spherecast(cf.Position, 1.4, dir * range, rp) or workspace:Raycast(cf.Position, dir * range, rp)
	local hitPos = res and res.Position or (cf.Position + dir * range)
	local v = res and vehicleOf(res.Instance)
	fxAll("mg", cf, hitPos, res and res.Normal or nil, v ~= nil, res ~= nil)
	if res then
		if v then
			Combat.damage(v, dmg, m, "metralla")
			Combat.knock(v, dir * 2.5)
		elseif CollectionService:HasTag(res.Instance, "AethraBarrel") then
			Combat.barrelBoom(res.Instance, m)
		end
	end
end

local function nearestTarget(m, pos, maxD, coneDot)
	local best, bd = nil, maxD
	local fwd = m.PrimaryPart.CFrame.LookVector
	for _, o in ipairs(allVehicles()) do
		if o ~= m then
			local d = o.PrimaryPart.Position - pos
			if d.Magnitude < bd and (not coneDot or fwd:Dot(d.Unit) > coneDot) then
				best, bd = o, d.Magnitude
			end
		end
	end
	return best
end
Combat.nearestTarget = nearestTarget

local function spawnProjectile(m, kind, dirOverride)
	local cf = muzzle(m, 0)
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Size = kind == "bomba" and Vector3.new(2.2, 2.2, 2.2) or Vector3.new(0.9, 0.9, 3.2)
	p.Shape = kind == "bomba" and Enum.PartType.Ball or Enum.PartType.Block
	p.Material = Enum.Material.Metal
	p.Color = (kind == "misil" or kind == "aguijon") and Color3.fromRGB(150, 110, 210) or (kind == "bomba" and Color3.fromRGB(30, 30, 34) or Color3.fromRGB(225, 225, 230))
	p.CFrame = cf
	p:SetAttribute("Proj", kind == "aguijon" and "misil" or kind)
	local vel = m.PrimaryPart.AssemblyLinearVelocity
	-- ayuda de puntería de los cohetes: si hay alguien casi al frente, sale hacia él
	if (kind == "cohete" or kind == "canon") and not dirOverride then
		local f = cf.LookVector
		local tg = aimTarget(m, cf.Position, Vector3.new(f.X, 0, f.Z).Unit, 280, 0.93)
		if tg then
			local aim = (lead(cf.Position, tg, 170) - cf.Position)
			dirOverride = Vector3.new(aim.X, aim.Y * 0.5, aim.Z).Unit
		end
	end
	local pr = {
		part = p, owner = m, kind = kind, born = os.clock(),
		pos = cf.Position, vel = cf.LookVector * 170 + vel,
		life = 3, radius = 16, dmg = 32, rp = rayParams(m),
	}
	if kind == "misil" then
		pr.vel = (cf.LookVector + Vector3.new(0, 0.35, 0)).Unit * 95 + vel * 0.5
		pr.life, pr.dmg, pr.radius = 7, 48, 18
		local f = cf.LookVector
		pr.target = aimTarget(m, cf.Position, Vector3.new(f.X, 0, f.Z).Unit, 480, -0.2) or nearestTarget(m, cf.Position, 480)
	elseif kind == "aguijon" then
		pr.vel = (cf.LookVector + Vector3.new((math.random() - 0.5) * 0.6, 0.25, 0)).Unit * 120 + vel * 0.5
		pr.life, pr.dmg, pr.radius = 6, 30, 13
		pr.target = nearestTarget(m, cf.Position, 420)
		pr.kind = "misil"
	elseif kind == "bomba" then
		pr.vel = cf.LookVector * 95 + Vector3.new(0, 55, 0) + vel
		pr.life, pr.dmg, pr.radius, pr.gravity = 5, 42, 22, true
	elseif kind == "canon" then
		pr.vel = cf.LookVector * 190 + vel
		pr.life, pr.dmg, pr.radius = 3, 26, 14
	elseif kind == "pulso" then
		pr.vel = cf.LookVector * 110 + Vector3.new(0, 30, 0) + vel
		pr.life, pr.dmg, pr.radius, pr.gravity = 4, 20, 26, true
		p.Color = Color3.fromRGB(120, 200, 255)
		p.Material = Enum.Material.Neon
	end
	if dirOverride then
		pr.vel = dirOverride * pr.vel.Magnitude
		p.CFrame = CFrame.lookAt(pr.pos, pr.pos + dirOverride)
	end
	if pr.target then
		local o = Instance.new("ObjectValue")
		o.Name = "Objetivo"
		o.Value = pr.target.PrimaryPart
		o.Parent = p
	end
	p.Parent = fxFolder
	table.insert(projectiles, pr)
end

local function stepProjectiles(dt)
	for i = #projectiles, 1, -1 do
		local pr = projectiles[i]
		local done = false
		if os.clock() - pr.born > pr.life then done = true end
		if not done then
			if pr.kind == "misil" and pr.target and alive(pr.target) then
				local want = (pr.target.PrimaryPart.Position - pr.pos).Unit
				local speed = pr.vel.Magnitude
				local cur = pr.vel.Unit
				local age = os.clock() - pr.born
				local k = age < 0.25 and 1.2 or 4.2
				local turned = cur:Lerp(want, math.clamp(dt * k, 0, 1)).Unit
				pr.vel = turned * math.min(speed + dt * 90, 200)
			end
			if pr.gravity then pr.vel += Vector3.new(0, -workspace.Gravity * 0.55 * dt, 0) end
			local step = pr.vel * dt
			local res = workspace:Raycast(pr.pos, step, pr.rp)
			if res then
				pr.pos = res.Position
				done = true
			else
				pr.pos += step
				pr.part.CFrame = CFrame.lookAt(pr.pos, pr.pos + pr.vel)
				-- espoleta de proximidad
				for _, m in ipairs(allVehicles()) do
					local reach = math.max(6, m.PrimaryPart.Size.Magnitude * 0.55)
					if m ~= pr.owner and (m.PrimaryPart.Position - pr.pos).Magnitude < reach then
						done = true
						break
					end
				end
			end
		end
		if done then
			pr.part:Destroy()
			table.remove(projectiles, i)
			Combat.explode(pr.pos, pr.radius, pr.dmg, alive(pr.owner) and pr.owner or nil, pr.owner, pr.kind)
			if pr.kind == "pulso" then
				for _, o in ipairs(allVehicles()) do
					if o ~= pr.owner and (o.PrimaryPart.Position - pr.pos).Magnitude < pr.radius then
						o:SetAttribute("SlowUntil", now() + 3)
						Combat.knock(o, ((o.PrimaryPart.Position - pr.pos).Unit + Vector3.new(0, 0.8, 0)) * 70)
					end
				end
			end
		end
	end
	-- minas
	local t = os.clock()
	for i = #mines, 1, -1 do
		local mn = mines[i]
		local boom = false
		if t - mn.born > 45 or not mn.part.Parent then
			mn.part:Destroy()
			table.remove(mines, i)
		elseif t - mn.born > 0.35 then
			local on = math.floor(t * 4) % 2 == 0
			if mn.dome then
				mn.dome.Color = on and Color3.fromRGB(255, 60, 40) or Color3.fromRGB(90, 20, 20)
				mn.light.Brightness = on and 4 or 0.5
			end
			for _, m in ipairs(allVehicles()) do
				if (m ~= mn.owner or t - mn.born > 3) and (m.PrimaryPart.Position - mn.part.Position).Magnitude < math.max(10, m.PrimaryPart.Size.Magnitude * 0.55) then
					boom = true
					break
				end
			end
			if boom then
				local pos = mn.part.Position
				mn.part:Destroy()
				table.remove(mines, i)
				Combat.explode(pos, 15, 32, alive(mn.owner) and mn.owner or nil, nil, "minas")
			end
		end
	end
end

local function dropMine(m)
	local ch = m.PrimaryPart
	-- mina: disco de metal oscuro con cúpula roja que parpadea y luz
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.Shape = Enum.PartType.Cylinder
	p.Size = Vector3.new(0.9, 4, 4)
	p.Material = Enum.Material.DiamondPlate
	p.Color = Color3.fromRGB(52, 54, 58)
	local back = ch.CFrame * CFrame.new(0, 0, ch.Size.Z / 2 + 4)
	local res = workspace:Raycast(back.Position + Vector3.new(0, 4, 0), Vector3.new(0, -30, 0), rayParams(m))
	local y = res and res.Position.Y or 0
	p.CFrame = CFrame.new(back.Position.X, y + 0.45, back.Position.Z) * CFrame.Angles(0, 0, math.rad(90))
	local dome = Instance.new("Part")
	dome.Shape = Enum.PartType.Ball
	dome.Size = Vector3.new(1.3, 1.3, 1.3)
	dome.Material = Enum.Material.Neon
	dome.Color = Color3.fromRGB(255, 60, 40)
	dome.Anchored = true
	dome.CanCollide = false
	dome.CanTouch = false
	dome.CanQuery = false
	dome.CFrame = CFrame.new(back.Position.X, y + 1, back.Position.Z)
	dome.Parent = p
	local ring = Instance.new("Part")
	ring.Shape = Enum.PartType.Cylinder
	ring.Size = Vector3.new(0.1, 10, 10)
	ring.Material = Enum.Material.Neon
	ring.Color = Color3.fromRGB(255, 60, 40)
	ring.Transparency = 0.75
	ring.Anchored = true
	ring.CanCollide = false
	ring.CanTouch = false
	ring.CanQuery = false
	ring.CastShadow = false
	ring.CFrame = CFrame.new(back.Position.X, y + 0.1, back.Position.Z) * CFrame.Angles(0, 0, math.rad(90))
	ring.Parent = p
	local l = Instance.new("PointLight")
	l.Color = Color3.fromRGB(255, 60, 40)
	l.Range = 12
	l.Brightness = 3
	l.Parent = dome
	p.Parent = fxFolder
	table.insert(mines, { part = p, owner = m, born = os.clock(), dome = dome, light = l })
end

local function flame(m, dur)
	local ch = m.PrimaryPart
	local emitter = Instance.new("ParticleEmitter")
	emitter.Texture = "rbxasset://textures/particles/fire_main.dds"
	emitter.Color = ColorSequence.new({ ColorSequenceKeypoint.new(0, Color3.fromRGB(255, 230, 120)), ColorSequenceKeypoint.new(0.4, Color3.fromRGB(255, 120, 20)), ColorSequenceKeypoint.new(1, Color3.fromRGB(200, 40, 10)) })
	emitter.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 2), NumberSequenceKeypoint.new(1, 9) })
	emitter.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(0.6, 0.2), NumberSequenceKeypoint.new(1, 1) })
	emitter.Lifetime = NumberRange.new(0.4, 0.55)
	emitter.Speed = NumberRange.new(80, 95)
	emitter.SpreadAngle = Vector2.new(12, 12)
	emitter.Rate = 260
	emitter.LightEmission = 0.35
	emitter.LightInfluence = 0
	-- sale del frente del modelo visible (la caja de física es más chica)
	local ok, ext = pcall(function() return m:GetExtentsSize() end)
	local fz = (ok and ext) and math.max(ext.Z, ch.Size.Z) or ch.Size.Z
	local a = Instance.new("Attachment")
	a.CFrame = CFrame.new(0, ch.Size.Y / 2 + 0.8, -fz / 2 - 0.5)
	a.Parent = ch
	emitter.EmissionDirection = Enum.NormalId.Front
	emitter.Rotation = NumberRange.new(0, 360)
	emitter.RotSpeed = NumberRange.new(-120, 120)
	emitter.Drag = 1.5
	emitter.Parent = a
	-- núcleo azulado en la boquilla, humo negro al final y luz que parpadea
	local core = Instance.new("ParticleEmitter")
	core.Texture = "rbxasset://textures/particles/fire_main.dds"
	core.Color = ColorSequence.new(Color3.fromRGB(150, 200, 255), Color3.fromRGB(255, 230, 150))
	core.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.6), NumberSequenceKeypoint.new(1, 2) })
	core.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(1, 1) })
	core.Lifetime = NumberRange.new(0.08, 0.12)
	core.Speed = NumberRange.new(50, 60)
	core.SpreadAngle = Vector2.new(4, 4)
	core.Rate = 120
	core.LightEmission = 1
	core.EmissionDirection = Enum.NormalId.Front
	core.Parent = a
	local smoke = Instance.new("ParticleEmitter")
	smoke.Texture = "rbxasset://textures/particles/smoke_main.dds"
	smoke.Color = ColorSequence.new(Color3.fromRGB(60, 52, 46))
	smoke.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 3), NumberSequenceKeypoint.new(1, 10) })
	smoke.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.7), NumberSequenceKeypoint.new(0.4, 0.5), NumberSequenceKeypoint.new(1, 1) })
	smoke.Lifetime = NumberRange.new(0.8, 1.3)
	smoke.Speed = NumberRange.new(45, 60)
	smoke.SpreadAngle = Vector2.new(14, 14)
	smoke.Acceleration = Vector3.new(0, 8, 0)
	smoke.Drag = 2.5
	smoke.Rate = 40
	smoke.EmissionDirection = Enum.NormalId.Front
	smoke.Parent = a
	local light = Instance.new("PointLight")
	light.Color = Color3.fromRGB(255, 150, 60)
	light.Brightness = 5
	light.Range = 26
	light.Parent = a
	task.spawn(function()
		local t0 = os.clock()
		while os.clock() - t0 < dur and alive(m) do
			local cf = ch.CFrame
			for _, o in ipairs(allVehicles()) do
				if o ~= m then
					local d = o.PrimaryPart.Position - cf.Position
					if d.Magnitude < 46 and cf.LookVector:Dot(d.Unit) > 0.78 then
						Combat.damage(o, 3.2, m, "fuego")
					end
				end
			end
			light.Brightness = 4 + math.random() * 3
			task.wait(0.1)
		end
		a:Destroy()
	end)
end

-- largo del modelo visible (la caja de física es más chica que la carrocería)
local function visLen(m)
	local ok, ext = pcall(function() return m:GetExtentsSize() end)
	local z = m.PrimaryPart.Size.Z
	if ok and ext then z = math.clamp(math.max(ext.Z, ext.X), z, 26) end
	return z
end

local function shieldFx(m, dur, color)
	local ch = m.PrimaryPart
	local b = Instance.new("Part")
	b.Shape = Enum.PartType.Ball
	b.Size = Vector3.one * (visLen(m) + 5)
	b.Material = Enum.Material.ForceField
	b.Color = color or Color3.fromRGB(120, 200, 255)
	b.CanCollide = false
	b.CanQuery = false
	b.CanTouch = false
	b.Massless = true
	b.CFrame = ch.CFrame
	local w = Instance.new("WeldConstraint")
	w.Part0 = ch
	w.Part1 = b
	w.Parent = b
	b.Parent = m
	Debris:AddItem(b, dur)
end

-- aura dañina alrededor (o al frente) durante un rato
local function aura(m, dur, radius, dmg, cause, frontOnly, color)
	local ch = m.PrimaryPart
	local half = visLen(m) / 2
	local ring = Instance.new("Part")
	ring.Shape = Enum.PartType.Cylinder
	ring.Size = Vector3.new(0.4, radius * 2, radius * 2)
	ring.Material = Enum.Material.Neon
	ring.Color = color or Color3.fromRGB(255, 120, 40)
	ring.Transparency = 0.55
	ring.CanCollide = false
	ring.CanQuery = false
	ring.CanTouch = false
	ring.Massless = true
	ring.CFrame = ch.CFrame * CFrame.new(0, -ch.Size.Y / 2, frontOnly and -half - radius * 0.3 or 0) * CFrame.Angles(0, 0, math.rad(90))
	local w = Instance.new("WeldConstraint")
	w.Part0 = ch
	w.Part1 = ring
	w.Parent = ring
	ring.Parent = m
	if not frontOnly then
		local f = Instance.new("Fire")
		f.Size = 10
		f.Color = color or Color3.fromRGB(255, 120, 40)
		f.Parent = ch
		Debris:AddItem(f, dur)
	end
	Debris:AddItem(ring, dur)
	task.spawn(function()
		local t0 = os.clock()
		while os.clock() - t0 < dur and alive(m) do
			local c = frontOnly and (ch.CFrame * CFrame.new(0, 0, -half - radius * 0.3)).Position or ch.Position
			for _, o in ipairs(allVehicles()) do
				if o ~= m and (o.PrimaryPart.Position - c).Magnitude < radius + 4 then
					Combat.damage(o, dmg, m, cause)
				end
			end
			task.wait(0.15)
		end
	end)
end

-- rayo eléctrico (lo dibuja cada cliente)
local function bolt(a, b, color)
	fxAll("bolt", a, b, color)
end
Combat.bolt = bolt

-- onda alrededor: daño, empujón y efecto (lento)
local function wave(m, radius, dmg, cause, slow, color)
	local ch = m.PrimaryPart
	local pos = ch.Position
	local ring = Instance.new("Part")
	ring.Shape = Enum.PartType.Cylinder
	ring.Anchored = true
	ring.CanCollide = false
	ring.CanQuery = false
	ring.CanTouch = false
	ring.Material = Enum.Material.Neon
	ring.Color = color or Color3.fromRGB(255, 200, 120)
	ring.Size = Vector3.new(0.6, 4, 4)
	ring.CFrame = CFrame.new(pos - Vector3.new(0, 2, 0)) * CFrame.Angles(0, 0, math.rad(90))
	ring.Parent = fxFolder
	task.spawn(function()
		for i = 1, 12 do
			ring.Size = Vector3.new(0.6, radius * 2 * i / 12, radius * 2 * i / 12)
			ring.Transparency = i / 12
			task.wait(0.025)
		end
		ring:Destroy()
	end)
	ctx.remotes.Boom:FireAllClients(pos, radius, cause)
	for _, o in ipairs(allVehicles()) do
		if o ~= m then
			local d = (o.PrimaryPart.Position - pos)
			if d.Magnitude < radius then
				Combat.damage(o, dmg * (1 - d.Magnitude / radius * 0.5), m, cause)
				Combat.knock(o, (d.Unit + Vector3.new(0, 0.7, 0)) * 50)
				if slow then o:SetAttribute("SlowUntil", now() + slow) end
			end
		end
	end
end

local function cannonShot(m, yaw)
	local ch = m.PrimaryPart
	local dir = (ch.CFrame * CFrame.Angles(0, yaw or 0, 0)).LookVector
	spawnProjectile(m, "canon", dir)
end

-- dispara el arma que lleva el vehículo
function Combat.fire(m)
	if not alive(m) then return end
	local t = now()
	if (m:GetAttribute("NextFire") or 0) > t then return end
	local V = Config.vehicleById(m:GetAttribute("VehicleId"))
	local w = m:GetAttribute("Weapon") or ""
	local n = m:GetAttribute("Charges") or 0
	if (w == "" or n <= 0) then
		-- el tanque tiene cañón propio
		if V.cannon then
			Sfx.play("arena/canon", m.PrimaryPart, { volume = 1, max = 480 })
			cannonShot(m, 0)
			m:SetAttribute("NextFire", t + 3)
		end
		return
	end
	local cd = 0.45
	local WSND = { metralla = "arena/mg*", cohete = "arena/cohete", misil = "arena/lanzar", minas = "race/bomba_suelta", bomba = "arena/lanzar", fuego = "arena/fuego", reparar = "arena/caja2",
		escudo = "race/burbuja_on", nitro = "arena/nitro", sierra = "arena/especial", iman = "arena/onda", rayos = "race/rayo", pulso = "arena/plasma*", especial = "arena/especial" }
	if WSND[w] then Sfx.play(WSND[w], m.PrimaryPart, { volume = 0.8, jitter = 0.08 }) end
	if w == "metralla" then
		task.spawn(function()
			for i = 1, 7 do
				if i % 2 == 1 and i > 1 and m.PrimaryPart then Sfx.play("arena/mg*", m.PrimaryPart, { volume = 0.6, jitter = 0.1 }) end
				bullet(m, nil, 6, 0.035)
				task.wait(0.07)
			end
		end)
	elseif w == "cohete" then
		spawnProjectile(m, "cohete")
		cd = 0.6
	elseif w == "misil" then
		spawnProjectile(m, "misil")
	elseif w == "minas" then
		dropMine(m)
	elseif w == "bomba" then
		spawnProjectile(m, "bomba")
		cd = 0.8
	elseif w == "fuego" then
		flame(m, V.boom and 2.4 or 1.6)
		cd = 1.7
	elseif w == "reparar" then
		local mx = m:GetAttribute("MaxHP")
		m:SetAttribute("HP", math.min(mx, (m:GetAttribute("HP") or 0) + mx * 0.45))
		fxAll("repair", m, mx * 0.45)
		ctx.updateTag(m)
		Combat.notice(m, "Reparado")
	elseif w == "escudo" then
		m:SetAttribute("ShieldUntil", t + 6)
		shieldFx(m, 6)
	elseif w == "nitro" then
		local d = V.turbo and 4.2 or 2.6
		m:SetAttribute("BoostUntil", t + d)
		cd = d
	elseif w == "sierra" then
		aura(m, 5, 9, 3.2, "sierra", true, Color3.fromRGB(220, 220, 230))
		fxAll("saw", m, 5)
		m:SetAttribute("RamUntil", t + 5)
		cd = 5
	elseif w == "iman" then
		local target = nearestTarget(m, m.PrimaryPart.Position, 140)
		if target then
			task.spawn(function()
				local t0 = os.clock()
				target:SetAttribute("ImanUntil", now() + 3)
				while os.clock() - t0 < 3 and alive(m) and alive(target) do
					local a, b = m.PrimaryPart.Position, target.PrimaryPart.Position
					bolt(a + Vector3.new(0, 3, 0), b + Vector3.new(0, 2, 0), Color3.fromRGB(255, 90, 200))
					Combat.knock(target, (a - b).Unit * 14)
					Combat.damage(target, 2.5, m, "iman")
					task.wait(0.2)
				end
			end)
		end
		cd = 3
	elseif w == "rayos" then
		local pos = m.PrimaryPart.Position
		local list = {}
		for _, o in ipairs(allVehicles()) do
			if o ~= m and (o.PrimaryPart.Position - pos).Magnitude < 90 then table.insert(list, o) end
		end
		table.sort(list, function(x, y) return (x.PrimaryPart.Position - pos).Magnitude < (y.PrimaryPart.Position - pos).Magnitude end)
		for i = 1, math.min(3, #list) do
			bolt(pos + Vector3.new(0, 4, 0), list[i].PrimaryPart.Position, nil)
			Combat.damage(list[i], 24, m, "rayos")
			list[i]:SetAttribute("SlowUntil", t + 1.5)
		end
	elseif w == "pulso" then
		spawnProjectile(m, "pulso")
		cd = 0.8
	elseif w == "especial" then
		Combat.special(m)
		cd = 1
	end
	n -= 1
	m:SetAttribute("Charges", n)
	if n <= 0 then m:SetAttribute("Weapon", "") end
	m:SetAttribute("NextFire", t + cd)
end

-- poderes especiales de cada vehículo
function Combat.special(m)
	local id = m:GetAttribute("VehicleId")
	local t = now()
	if id == "chatarra" then
		task.spawn(function()
			local t0 = os.clock()
			local i = 0
			while os.clock() - t0 < 4 and alive(m) do
				i += 1
				bullet(m, (i % 2 == 0) and 1 or -1, 4, 0.05)
				task.wait(0.08)
			end
		end)
	elseif id == "monstruo" then
		-- Aplastamonstruo: salta alto hacia el rival más cercano al frente y cae en picada; al tocar el suelo, onda que lanza todo
		local ch = m.PrimaryPart
		local pos = ch.Position
		local f = ch.CFrame.LookVector
		local tgt = aimTarget(m, pos, Vector3.new(f.X, 0, f.Z).Unit, 110, 0.2)
		local hor = Vector3.new(f.X, 0, f.Z).Unit * 25
		if tgt then
			local d = tgt.PrimaryPart.Position - pos
			hor = Vector3.new(d.X, 0, d.Z) / 0.85
			if hor.Magnitude > 110 then hor = hor.Unit * 110 end
		end
		m:SetAttribute("ImmuneUntil", t + 1.6)
		fxAll("jump", pos - Vector3.new(0, ch.Size.Y / 2, 0))
		Sfx.play("arena/especial", ch, { volume = 1 })
		Combat.knock(m, Vector3.new(0, 115, 0) + hor)
		task.spawn(function()
			task.wait(0.55)
			if not alive(m) then return end
			Combat.knock(m, Vector3.new(0, -170, 0))
			local t0 = os.clock()
			local rp = rayParams(m)
			while os.clock() - t0 < 2 and alive(m) do
				local hit = workspace:Raycast(ch.Position, Vector3.new(0, -(ch.Size.Y / 2 + 7), 0), rp)
				if hit and not vehicleOf(hit.Instance) then break end
				task.wait()
			end
			if not alive(m) then return end
			local p = ch.Position
			Combat.explode(p, 32, 46, m, m, "aplastamonstruo")
			-- los que estaban cerca vuelan por el aire
			for _, o in ipairs(allVehicles()) do
				if o ~= m then
					local d = o.PrimaryPart.Position - p
					if d.Magnitude < 32 then
						local k = 1 - d.Magnitude / 32
						Combat.knock(o, (Vector3.new(d.X, 0, d.Z).Unit * 40 + Vector3.new(0, 75, 0)) * (0.4 + k))
						o:SetAttribute("SlowUntil", now() + 1.5)
					end
				end
			end
		end)
	elseif id == "ariete" then
		m:SetAttribute("ImmuneUntil", t + 5)
		m:SetAttribute("RamUntil", t + 5)
		m:SetAttribute("BoostUntil", t + 3)
		shieldFx(m, 5, Color3.fromRGB(255, 170, 60))
	elseif id == "pincho" then
		task.spawn(function()
			for _ = 1, 4 do
				if not alive(m) then break end
				spawnProjectile(m, "aguijon")
				task.wait(0.18)
			end
		end)
	elseif id == "excavadora" then
		wave(m, 34, 36, "terremoto", nil, Color3.fromRGB(200, 160, 90))
	elseif id == "cisterna" then
		aura(m, 4, 16, 2.6, "llamas", false, Color3.fromRGB(255, 110, 30))
	elseif id == "tanque" then
		task.spawn(function()
			for i = -2, 2 do
				if not alive(m) then break end
				cannonShot(m, i * 0.18)
				task.wait(0.12)
			end
		end)
	elseif id == "buggy" then
		local pos = m.PrimaryPart.Position
		local list = {}
		for _, o in ipairs(allVehicles()) do
			if o ~= m then table.insert(list, o) end
		end
		table.sort(list, function(x, y) return (x.PrimaryPart.Position - pos).Magnitude < (y.PrimaryPart.Position - pos).Magnitude end)
		for i = 1, math.min(3, #list) do
			local p = list[i].PrimaryPart.Position
			bolt(p + Vector3.new(0, 80, 0), p, Color3.fromRGB(200, 230, 255))
			Combat.explode(p, 10, 30, m, m, "rayos")
		end
	elseif id == "bolido" then
		m:SetAttribute("BoostUntil", t + 4)
		m:SetAttribute("RamUntil", t + 4)
		aura(m, 4, 8, 2.4, "llamas", false, Color3.fromRGB(255, 90, 30))
	elseif id == "quitanieves" then
		wave(m, 32, 26, "ventisca", 4, Color3.fromRGB(180, 230, 255))
	elseif id == "autobus" then
		task.spawn(function()
			for i = -3, 2 do
				if not alive(m) then break end
				local dir = (m.PrimaryPart.CFrame * CFrame.Angles(0.12, (i + 0.5) * 0.14, 0)).LookVector
				spawnProjectile(m, "cohete", dir)
				task.wait(0.1)
			end
		end)
	elseif id == "lava" then
		wave(m, 30, 34, "erupcion", nil, Color3.fromRGB(255, 90, 20))
		aura(m, 4, 10, 2.2, "llamas", false, Color3.fromRGB(255, 90, 20))
	elseif id == "escarcha" then
		wave(m, 40, 28, "glaciazo", 5, Color3.fromRGB(150, 220, 255))
	elseif id == "cosechadora" then
		m:SetAttribute("BoostUntil", t + 6)
		m:SetAttribute("RamUntil", t + 6)
		aura(m, 6, 10, 4, "cuchillas", true, Color3.fromRGB(230, 230, 235))
		fxAll("saw", m, 6)
	elseif id == "corsario" then
		task.spawn(function()
			for k = 1, 4 do
				if not alive(m) then break end
				for _, side in ipairs({ -1, 1 }) do
					cannonShot(m, side * math.pi / 2 + (k - 2.5) * 0.08)
				end
				task.wait(0.2)
			end
		end)
	elseif id == "jengibre" then
		local pos = m.PrimaryPart.Position
		for i = 1, 5 do
			local a = i / 5 * math.pi * 2
			local gp = pos + Vector3.new(math.cos(a) * 16, 0, math.sin(a) * 16)
			local g = Instance.new("Part")
			g.Size = Vector3.new(3, 3, 3)
			g.Anchored = true
			g.CanCollide = false
			g.CanQuery = false
			g.CanTouch = false
			g.Color = (i % 2 == 0) and Color3.fromRGB(200, 40, 40) or Color3.fromRGB(40, 150, 70)
			g.Material = Enum.Material.SmoothPlastic
			g.Position = gp
			g.Parent = fxFolder
			task.delay(2, function()
				g:Destroy()
				Combat.explode(gp, 15, 30, alive(m) and m or nil, m, "regalo")
			end)
		end
	end
end

-- ---------- embestidas ----------
local ramDebounce = setmetatable({}, { __mode = "k" })
local function onTouch(m, other)
	if not alive(m) then return end
	local o = vehicleOf(other)
	if not o or o == m or not alive(o) then return end
	local t = os.clock()
	local row = ramDebounce[m]
	if not row then
		row = setmetatable({}, { __mode = "k" })
		ramDebounce[m] = row
	end
	if row[o] and t - row[o] < 0.7 then return end
	local a, b = m.PrimaryPart, o.PrimaryPart
	local dir = (b.Position - a.Position).Unit
	local sA = a.AssemblyLinearVelocity:Dot(dir) - b.AssemblyLinearVelocity:Dot(dir)
	if sA < 14 then return end
	row[o] = t
	local ram = m:GetAttribute("Ram") or 1
	if (m:GetAttribute("RamUntil") or 0) > now() then ram *= 2.3 end
	local VA = Config.vehicleById(m:GetAttribute("VehicleId"))
	if VA.sawRam then ram *= 1.3 end
	if VA.freezeRam then o:SetAttribute("SlowUntil", now() + 2.5) end
	local massA, massB = m:GetAttribute("Mass") or 1, o:GetAttribute("Mass") or 1
	local dmg = math.clamp((sA / S - 3) * 1.6 * ram * math.sqrt(massA / math.max(massB, 0.6)), 2, 55)
	Sfx.play(dmg > 20 and "arena/choque2" or "arena/choque", (a.Position + b.Position) / 2, { volume = math.clamp(dmg / 30, 0.45, 1), jitter = 0.1 })
	Combat.damage(o, dmg, m, "embestida")
	Combat.knock(o, dir * math.min(sA * 0.5, 60) * math.sqrt(massA / massB) + Vector3.new(0, 10, 0))
end

function Combat.hookVehicle(m)
	local ch = m.PrimaryPart
	ch.Touched:Connect(function(other)
		onTouch(m, other)
		-- barril embestido: explota
		if CollectionService:HasTag(other, "AethraBarrel") and ch.AssemblyLinearVelocity.Magnitude > 6 then
			Combat.barrelBoom(other, m)
		end
	end)
end

-- ---------- barriles ----------
function Combat.barrelBoom(b, attacker)
	if not b.Parent or b:GetAttribute("Gone") then return end
	b:SetAttribute("Gone", true)
	local pos = b.Position
	b:Destroy()
	Combat.explode(pos, 18, 30, attacker, nil, "barril")
end

local function spawnBarrel(pos)
	local b = Instance.new("Part")
	b.Name = "Barril"
	b.Shape = Enum.PartType.Cylinder
	b.Size = Vector3.new(4.4, 3.2, 3.2)
	b.CFrame = CFrame.new(pos) * CFrame.Angles(0, 0, math.rad(90))
	b.Color = Color3.fromRGB(200, 40, 30)
	b.Material = Enum.Material.Metal
	b.Anchored = false
	b.CustomPhysicalProperties = PhysicalProperties.new(0.6, 0.5, 0.2, 1, 1)
	-- tambor de aceite de verdad (modelo); si no está, una franja amarilla
	b.Transparency = 1
	if not Scenery.visual("barril_explosivo", 4.4, false, CFrame.new(pos - Vector3.new(0, 2.2, 0)) * CFrame.Angles(0, math.random() * 6, 0), b, b) then
		b.Transparency = 0
	end
	b:AddTag("AethraBarrel")
	-- explota apenas lo toca cualquier parte de un vehículo (ruedas, carrocería) que vaya andando
	b.Touched:Connect(function(other)
		local v = vehicleOf(other)
		if v and alive(v) and v.PrimaryPart and v.PrimaryPart.AssemblyLinearVelocity.Magnitude > 4 then
			Combat.barrelBoom(b, v)
		end
	end)
	b.Parent = workspace.Arena
	b.Destroying:Connect(function()
		task.delay(20, function()
			if workspace:FindFirstChild("Arena") then spawnBarrel(pos) end
		end)
	end)
end

-- ---------- cajas de armas ----------
local function spawnCrate(pos)
	local golden = math.random() < 1 / 6
	local c = Instance.new("Part")
	c.Name = golden and "CajaDorada" or "Caja"
	c.Size = Vector3.new(3.6, 3.6, 3.6)
	c.Anchored = true
	c.CanCollide = false
	c.Material = golden and Enum.Material.Neon or Enum.Material.WoodPlanks
	c.Color = golden and Color3.fromRGB(255, 200, 60) or Color3.fromRGB(176, 120, 60)
	local rot = CFrame.Angles(0, math.random() * 6, 0)
	c.CFrame = CFrame.new(pos) * rot
	-- caja de madera con esquinas de metal (o dorada con gemas); el signo va pintado en sus caras
	if Scenery.visual(golden and "caja_dorada" or "caja_arma", 3.8, true, CFrame.new(pos - Vector3.new(0, 1.9, 0)) * rot, nil, c) then
		c.Transparency = 1
		c.Size = Vector3.new(4.04, 4.04, 4.04)
		Scenery.paintSign(c, golden and "!" or "?", golden and Color3.fromRGB(255, 250, 235) or Color3.fromRGB(255, 208, 70))
	else
		Scenery.paintSign(c, golden and "!" or "?", Color3.new(1, 1, 1))
	end
	local light = Instance.new("PointLight")
	light.Color = golden and Color3.fromRGB(255, 210, 90) or Color3.fromRGB(255, 200, 140)
	light.Range = 10
	light.Brightness = golden and 2 or 0.8
	light.Parent = c
	c:SetAttribute("Golden", golden)
	c:AddTag("AethraCrate")
	c.Parent = workspace.Arena
	local taken = false
	c.Touched:Connect(function(other)
		if taken then return end
		local m = vehicleOf(other)
		if not alive(m) then return end
		taken = true
		local hpF = (m:GetAttribute("HP") or 0) / (m:GetAttribute("MaxHP") or 1)
		local w = golden and "especial" or Config.rollWeapon(hpF)
		m:SetAttribute("Weapon", w)
		m:SetAttribute("Charges", Config.WEAPONS[w].n)
		local label = Config.WEAPONS[w].name
		local tip = Config.WEAPONS[w].tip
		if w == "especial" then
			local V = Config.vehicleById(m:GetAttribute("VehicleId"))
			label = V.special.name
			tip = V.special.desc
		end
		Combat.notice(m, label)
		Sfx.play(golden and "arena/dorada" or "arena/caja*", c.Position, { volume = 0.75 })
		c:Destroy()
		task.delay(9, function()
			if workspace:FindFirstChild("Arena") then spawnCrate(pos) end
		end)
	end)
end

function Combat.populate(arenaInfo)
	for _, p in ipairs(arenaInfo.crates) do spawnCrate(p) end
	for _, p in ipairs(arenaInfo.barrels) do spawnBarrel(p) end
end

-- cajas giran (solo visual)
local spinT = 0
local function spinCrates(dt)
	spinT += dt
	for _, c in ipairs(CollectionService:GetTagged("AethraCrate")) do
		local p = c.Position
		c.CFrame = CFrame.new(p) * CFrame.Angles(0, spinT * 1.6, 0) * CFrame.Angles(math.rad(20), 0, math.rad(20))
	end
end

function Combat.clearProjectiles()
	for _, pr in ipairs(projectiles) do pr.part:Destroy() end
	table.clear(projectiles)
	for _, mn in ipairs(mines) do mn.part:Destroy() end
	table.clear(mines)
end

function Combat.init(c)
	ctx = c
	fxFolder = Instance.new("Folder")
	fxFolder.Name = "AethraFX"
	fxFolder.Parent = workspace
	RunService.Heartbeat:Connect(function(dt)
		stepProjectiles(dt)
		spinCrates(dt)
	end)
end

return Combat
