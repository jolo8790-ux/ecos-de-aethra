-- Peligros de cada arena (como en la web): tornado, carámbanos, lluvia de lava, misiles,
-- rayos y bombardeos, siempre avisados con círculos o líneas rojas antes de golpear.
-- También las zonas: charcos de lava que queman y canales de agua que frenan.
local Debris = game:GetService("Debris")

local Hazards = {}
local Combat, remotes
local info -- datos de la arena actual
local fx
local nextEvent = 0
local tornado
local zoneTick = 0
local tornadoTick = 0

local function now()
	return workspace:GetServerTimeNow()
end

local function marker(pos, radius, dur, color)
	local p = Instance.new("Part")
	p.Shape = Enum.PartType.Cylinder
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Material = Enum.Material.Neon
	p.Color = color or Color3.fromRGB(255, 50, 40)
	p.Transparency = 0.45
	p.Size = Vector3.new(0.3, radius * 2, radius * 2)
	p.CFrame = CFrame.new(pos.X, 0.35, pos.Z) * CFrame.Angles(0, 0, math.rad(90))
	p.Parent = fx
	task.spawn(function()
		local t0 = os.clock()
		while os.clock() - t0 < dur and p.Parent do
			p.Transparency = 0.3 + 0.35 * (0.5 + 0.5 * math.sin((os.clock() - t0) * 14))
			task.wait(0.05)
		end
		p:Destroy()
	end)
	return p
end

local function falling(pos, color, material, size)
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Size = size or Vector3.new(3, 9, 3)
	p.Color = color
	p.Material = material
	p.CFrame = CFrame.new(pos + Vector3.new(0, 120, 0))
	p.Parent = fx
	task.spawn(function()
		for i = 1, 10 do
			p.CFrame = CFrame.new(pos + Vector3.new(0, 120 - i * 12, 0))
			task.wait(0.03)
		end
		p:Destroy()
	end)
end

local function randomTargets(n)
	local list = Combat.allVehicles()
	local out = {}
	for i = 1, n do
		if #list > 0 and math.random() < 0.75 then
			local m = list[math.random(1, #list)]
			local p = m.PrimaryPart.Position + m.PrimaryPart.AssemblyLinearVelocity * 1.2
			table.insert(out, Vector3.new(p.X, 0, p.Z))
		else
			local a, d = math.random() * math.pi * 2, math.random() * 280
			table.insert(out, Vector3.new(math.cos(a) * d, 0, math.sin(a) * d))
		end
	end
	return out
end

local function strike(kind)
	local A = info.arena
	if kind == "hielo" or kind == "lava" or kind == "rayo" or kind == "misil" then
		local pts = randomTargets(kind == "misil" and 2 or 4)
		local radius = kind == "rayo" and 13 or 15
		for _, p in ipairs(pts) do marker(p, radius, 2) end
		task.delay(2, function()
			for _, p in ipairs(pts) do
				if kind == "hielo" then
					falling(p, Color3.fromRGB(200, 235, 255), Enum.Material.Ice)
				elseif kind == "lava" then
					falling(p, Color3.fromRGB(255, 110, 30), Enum.Material.Neon, Vector3.new(5, 5, 5))
				elseif kind == "rayo" then
					Combat.bolt(p + Vector3.new(0, 140, 0), p, Color3.fromRGB(210, 230, 255))
				else
					falling(p, Color3.fromRGB(200, 60, 50), Enum.Material.Metal, Vector3.new(2, 2, 8))
				end
			end
			task.wait(0.3)
			for _, p in ipairs(pts) do
				Combat.explode(p + Vector3.new(0, 1, 0), radius + 2, kind == "rayo" and 26 or 24, nil, nil, kind == "lava" and "lava" or kind)
			end
		end)
	elseif kind == "bombardeo" then
		local a = math.random() * math.pi * 2
		local dir = Vector3.new(math.cos(a), 0, math.sin(a))
		local side = Vector3.new(-dir.Z, 0, dir.X)
		local off = side * (math.random() - 0.5) * 300
		local pts = {}
		for i = -4, 4 do table.insert(pts, off + dir * i * 60) end
		for _, p in ipairs(pts) do marker(p, 16, 2.4, Color3.fromRGB(255, 120, 30)) end
		task.delay(2.4, function()
			for _, p in ipairs(pts) do
				falling(p, Color3.fromRGB(40, 40, 44), Enum.Material.Metal, Vector3.new(2.5, 2.5, 5))
				task.wait(0.08)
				Combat.explode(p + Vector3.new(0, 1, 0), 18, 28, nil, nil, "bombardeo")
			end
		end)
	end
	if A.hazardName and feed then feed(A.hazardName) end
end

-- tornado que recorre la arena: daña y arrastra
local function makeTornado()
	local p = Instance.new("Part")
	p.Name = "Tornado"
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Transparency = 1
	p.Size = Vector3.new(4, 60, 4)
	p.Position = Vector3.new(0, 30, 0)
	p.Parent = fx
	local pe = Instance.new("ParticleEmitter")
	pe.Texture = "rbxasset://textures/particles/smoke_main.dds"
	pe.Color = ColorSequence.new(Color3.fromRGB(200, 160, 110))
	pe.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 8), NumberSequenceKeypoint.new(1, 22) })
	pe.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.4), NumberSequenceKeypoint.new(1, 1) })
	pe.Lifetime = NumberRange.new(1.5, 2.2)
	pe.Rate = 120
	pe.Speed = NumberRange.new(20, 30)
	pe.RotSpeed = NumberRange.new(200, 300)
	pe.SpreadAngle = Vector2.new(15, 15)
	pe.EmissionDirection = Enum.NormalId.Top
	pe.Parent = p
	return { part = p, t = math.random() * 10 }
end

function Hazards.start(arenaInfo)
	info = arenaInfo
	if fx then fx:Destroy() end
	fx = Instance.new("Folder")
	fx.Name = "Peligros"
	fx.Parent = workspace
	tornado = nil
	nextEvent = now() + 20
	if info.arena.hazard == "tornado" then tornado = makeTornado() end
end

local feed
function Hazards.init(combat, rem, feedFn)
	Combat, remotes, feed = combat, rem, feedFn
end

function Hazards.step(dt, playing)
	if not info or not playing then return end
	local t = now()
	if tornado then
		tornado.t += dt * 0.12
		local R = 230
		local pos = Vector3.new(math.cos(tornado.t) * R * math.sin(tornado.t * 0.7), 30, math.sin(tornado.t * 1.3) * R * 0.8)
		tornado.part.Position = pos
		tornadoTick += dt
		if tornadoTick > 0.3 then
			tornadoTick = 0
			for _, m in ipairs(Combat.allVehicles()) do
				local d = m.PrimaryPart.Position - Vector3.new(pos.X, m.PrimaryPart.Position.Y, pos.Z)
				if d.Magnitude < 26 then
					Combat.damage(m, 4, nil, "tornado")
					local swirl = Vector3.new(-d.Z, 0, d.X).Unit
					Combat.knock(m, (swirl * 30 - d.Unit * 10 + Vector3.new(0, 18, 0)))
				end
			end
		end
	elseif info.arena.hazard and t > nextEvent then
		nextEvent = t + (info.arena.hazard == "bombardeo" and 14 or 9)
		strike(info.arena.hazard)
	end
	-- zonas de lava y agua
	zoneTick += dt
	if zoneTick > 0.5 then
		zoneTick = 0
		for _, m in ipairs(Combat.allVehicles()) do
			local p = m.PrimaryPart.Position
			for _, z in ipairs(info.zones) do
				if (Vector3.new(p.X, 0, p.Z) - Vector3.new(z.pos.X, 0, z.pos.Z)).Magnitude < z.radius then
					if z.kind == "lava" then
						Combat.damage(m, 6, nil, "lava")
					elseif z.kind == "agua" then
						m:SetAttribute("SlowUntil", t + 1)
					end
				end
			end
		end
	end
end

function Hazards.stop()
	if fx then fx:Destroy() end
	fx = nil
	info = nil
end

return Hazards
