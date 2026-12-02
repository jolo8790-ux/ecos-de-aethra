-- Junkyard: servidor principal.
-- Arenas que rotan cada ronda, vehículos de jugadores y bots, rondas, puntos, Ecos, desbloqueos
-- y progreso guardado (DataStore).
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Debris = game:GetService("Debris")
local HttpService = game:GetService("HttpService")
local DataStoreService = game:GetService("DataStoreService")

local Shared = ReplicatedStorage:WaitForChild("Aethra")
local Config = require(Shared.Config)
local Drive = require(Shared.Drive)
local here = script.Parent
local Arena = require(here.Arena)
local Vehicles = require(here.Vehicles)
local Combat = require(here.Combat)
local Bots = require(here.Bots)
local Hazards = require(here.Hazards)
local Race = require(here.Race)

-- comunicación con los clientes
local remotes = {}
local rf = Shared:FindFirstChild("Remotes") or Instance.new("Folder")
rf.Name = "Remotes"
rf.Parent = Shared
for _, n in ipairs({ "Fire", "Choose", "Buy", "Knock", "Notice", "Hit", "Boom", "Fx", "Round", "Feed", "Mode", "KartChoose", "KartBuy", "Upgrade", "PartBuy", "PartEquip" }) do
	local r = rf:FindFirstChild(n) or Instance.new("RemoteEvent")
	r.Name = n
	r.Parent = rf
	remotes[n] = r
end

-- avisos solo para los jugadores de un modo
local function feedMode(mode, text)
	for _, p in ipairs(Players:GetPlayers()) do
		if (p:GetAttribute("Mode") == "race") == (mode == "race") then remotes.Feed:FireClient(p, text) end
	end
end

-- ---------- progreso guardado ----------
local store
pcall(function() store = DataStoreService:GetDataStore("AethraDestruccion_v1") end)
local data = {} -- [player] = { kills, wins, games, ecos, owned = {}, choice }

local function publish(plr)
	local d = data[plr]
	if not d then return end
	plr:SetAttribute("Ecos", d.ecos)
	plr:SetAttribute("Kills", d.kills)
	plr:SetAttribute("Wins", d.wins)
	plr:SetAttribute("Games", d.games)
	plr:SetAttribute("Owned", HttpService:JSONEncode(d.owned))
	plr:SetAttribute("Choice", d.choice)
	plr:SetAttribute("Karts", HttpService:JSONEncode(d.karts))
	plr:SetAttribute("Kart", d.kart)
	plr:SetAttribute("Races", d.races)
	plr:SetAttribute("RaceWins", d.raceWins)
	plr:SetAttribute("Podiums", d.podiums)
	plr:SetAttribute("Up", HttpService:JSONEncode(d.up))
	plr:SetAttribute("KParts", HttpService:JSONEncode(d.kparts))
	plr:SetAttribute("KPOwned", HttpService:JSONEncode(d.kpOwned))
end

local function load(plr)
	local d
	if store then
		local ok, res = pcall(function() return store:GetAsync("p" .. plr.UserId) end)
		if ok and type(res) == "table" then d = res end
	end
	d = d or {}
	d.kills, d.wins, d.games, d.ecos = d.kills or 0, d.wins or 0, d.games or 0, d.ecos or 300
	d.owned = type(d.owned) == "table" and d.owned or {}
	d.choice = d.choice or "monstruo"
	d.karts = type(d.karts) == "table" and d.karts or {}
	d.kart = d.kart or "velero"
	d.races, d.raceWins = d.races or 0, d.raceWins or 0
	d.podiums = d.podiums or 0
	d.up = type(d.up) == "table" and d.up or {}
	d.kparts = type(d.kparts) == "table" and d.kparts or {}
	d.kpOwned = type(d.kpOwned) == "table" and d.kpOwned or {}
	if not Config.vehicleOk(d, Config.vehicleById(d.choice)) then d.choice = "monstruo" end
	data[plr] = d
	publish(plr)
end

local function save(plr)
	local d = data[plr]
	if not d or not store then return end
	pcall(function() store:SetAsync("p" .. plr.UserId, d) end)
end

-- ---------- estado ----------
local arenaList = Config.arenasOn()
local arenaIndex = 1
local arena = Arena.build(arenaList[arenaIndex])
local vehiclesFolder = Instance.new("Folder")
vehiclesFolder.Name = "Vehiculos"
vehiclesFolder.Parent = workspace

local state = { phase = "play", roundEnd = 0, players = {}, bots = {} }
local lastAttacker = setmetatable({}, { __mode = "k" })

local function leaderstats(plr)
	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	local k = Instance.new("IntValue")
	k.Name = "Destrozos"
	k.Parent = ls
	local p = Instance.new("IntValue")
	p.Name = "Puntos"
	p.Parent = ls
	ls.Parent = plr
end

local function addPoints(model, n)
	local id = model and model:GetAttribute("OwnerId") or 0
	if id ~= 0 then
		local plr = Players:GetPlayerByUserId(id)
		if plr and plr:FindFirstChild("leaderstats") then plr.leaderstats.Puntos.Value += n end
	else
		for _, b in ipairs(state.bots) do
			if b.model == model then b.points = (b.points or 0) + n end
		end
	end
end

local function freeSpawn()
	local best, bestD = arena.spawns[1], -1
	for _, cf in ipairs(arena.spawns) do
		local dmin = math.huge
		for _, m in ipairs(Combat.allVehicles()) do
			dmin = math.min(dmin, (m.PrimaryPart.Position - cf.Position).Magnitude)
		end
		dmin += math.random() * 20
		if dmin > bestD then best, bestD = cf, dmin end
	end
	return best
end

local function setOwner(model, plr)
	for _, p in ipairs(model:GetDescendants()) do
		if p:IsA("BasePart") and not p.Anchored then
			pcall(function() p:SetNetworkOwner(plr) end)
		end
	end
end

local function gripFor(V)
	local g = arena.arena.grip or 1
	if V.iceGrip then g = math.max(g, 1) end
	return g
end

-- destrozo: explota, vuela en pedazos y suma puntos al que lo destrozó
local function kill(model, killer, cause)
	if model:GetAttribute("Dead") then return end
	model:SetAttribute("Dead", true)
	model:SetAttribute("HP", 0)
	local ch = model.PrimaryPart
	local pos = ch.Position
	local V = Config.vehicleById(model:GetAttribute("VehicleId"))
	local seat = model:FindFirstChild("Seat")
	if seat and seat.Occupant then
		local hum = seat.Occupant
		local sw = seat:FindFirstChild("SeatWeld")
		if sw then sw:Destroy() end
		hum.Sit = false
		Vehicles.pilot(hum.Parent, false)
	end
	-- la cisterna estalla con su tanque de fuego
	if V.boom then
		Combat.explode(pos, 30, 40, model, model, "llamas")
	else
		Combat.explode(pos, 20, 18, killer, model, "destrozo")
	end
	setOwner(model, nil)
	for _, d in ipairs(model:GetDescendants()) do
		if d:IsA("WeldConstraint") or d:IsA("HingeConstraint") then d:Destroy() end
	end
	for _, p in ipairs(model:GetDescendants()) do
		if p:IsA("BasePart") then
			p.CanCollide = p.Transparency < 1
			p.Massless = false
			if p.Name ~= "Ballast" and p.Name ~= "Seat" then
				if not p:IsA("MeshPart") then p.Color = p.Color:Lerp(Color3.fromRGB(30, 26, 24), 0.55) end
				p:ApplyImpulse((Vector3.new(math.random() - 0.5, 0.9, math.random() - 0.5)).Unit * p.AssemblyMass * math.random(40, 90))
			end
		end
	end
	-- carrocería carbonizada (también las de textura realista) y restos ardiendo (los dibuja cada cliente)
	for _, d in ipairs(model:GetDescendants()) do
		if d:IsA("SurfaceAppearance") then
			pcall(function() d.Color = Color3.fromRGB(70, 60, 54) end)
		elseif d:IsA("MeshPart") then
			d.Color = d.Color:Lerp(Color3.fromRGB(30, 26, 24), 0.6)
		end
	end
	remotes.Fx:FireAllClients("wreck", model)
	model:RemoveTag("AethraVehicle")
	Debris:AddItem(model, 7)

	local victim = model:GetAttribute("Label")
	if killer and killer ~= model then
		addPoints(killer, 100)
		local kid = killer:GetAttribute("OwnerId") or 0
		if kid ~= 0 then
			local plr = Players:GetPlayerByUserId(kid)
			if plr and plr:FindFirstChild("leaderstats") then
				plr.leaderstats.Destrozos.Value += 1
				if data[plr] then
					data[plr].kills += 1
					publish(plr)
				end
			end
		else
			for _, b in ipairs(state.bots) do
				if b.model == killer then b.kills = (b.kills or 0) + 1 end
			end
		end
		feedMode("derby", killer:GetAttribute("Label") .. "  destrozó a  " .. victim)
	else
		feedMode("derby", victim .. " quedó hecho chatarra")
	end
	local id = model:GetAttribute("OwnerId") or 0
	if id ~= 0 then
		local plr = Players:GetPlayerByUserId(id)
		if plr and state.players[plr] then
			state.players[plr].respawnAt = os.clock() + Config.RESPAWN
			state.players[plr].model = nil
		end
	else
		for _, b in ipairs(state.bots) do
			if b.model == model then
				b.model = nil
				b.respawnAt = os.clock() + Config.RESPAWN + 1
			end
		end
	end
end

Combat.init({
	remotes = remotes,
	kill = kill,
	updateTag = Vehicles.updateTag,
	lastAttacker = lastAttacker,
	addDamage = function(attacker, amount)
		addPoints(attacker, math.floor(amount + 0.5))
	end,
})
Combat.populate(arena)
Hazards.init(Combat, remotes, function(text) feedMode("derby", text) end)
Hazards.start(arena)
Shared:SetAttribute("Arena", arena.arena.id)

local function spawnFor(plr)
	local info = state.players[plr]
	if not info then return end
	local char = plr.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not hum or hum.Health <= 0 then return end
	if info.model and info.model.Parent then info.model:Destroy() end
	local d = data[plr]
	local V = Config.vehicleById(d and d.choice or "monstruo")
	if d and not Config.vehicleOk(d, V) then V = Config.vehicleById("monstruo") end
	-- el vehículo de evento queda para siempre si lo usaste durante el evento
	if d and V.event and Config.eventActive(V.event) and not d.owned[V.id] then
		d.owned[V.id] = true
		publish(plr)
	end
	if d then V = Config.withUpgrades(V, d.up[V.id]) end
	local model = Vehicles.build(V, freeSpawn(), plr.DisplayName, gripFor(V))
	model:SetAttribute("OwnerId", plr.UserId)
	model:SetAttribute("SpawnGuard", workspace:GetServerTimeNow() + 3)
	model.Parent = vehiclesFolder
	Combat.hookVehicle(model)
	info.model = model
	info.respawnAt = nil
	local seat = model.Seat
	char:PivotTo(seat.CFrame * CFrame.new(0, 3, 0))
	task.wait()
	seat:Sit(hum)
	Vehicles.pilot(char, true)
	setOwner(model, plr)
	hum.UseJumpPower = true
	hum.JumpPower = 0
	seat:GetPropertyChangedSignal("Occupant"):Connect(function()
		if not seat.Occupant and not model:GetAttribute("Dead") and model.Parent then
			task.wait(0.3)
			if hum.Parent and hum.Health > 0 and not seat.Occupant and not model:GetAttribute("Dead") and model.Parent then
				char:PivotTo(seat.CFrame * CFrame.new(0, 3, 0))
				seat:Sit(hum)
			end
		end
	end)
end

local BOT_NAMES = { "Tuerca", "Óxido", "Chispa", "Pistón", "Remache", "Turbina", "Bujía", "Biela" }
local function spawnBot(b)
	-- los bots usan cualquier vehículo (también los que se ganan), para que se vean todos
	local V = Config.VEHICLES[math.random(1, #Config.VEHICLES)]
	if V.event and not Config.eventActive(V.event) then V = Config.VEHICLES[2] end
	V = Config.withUpgrades(V, { blindaje = math.random(0, 2), motor = math.random(0, 2), embestida = math.random(0, 2) })
	local model = Vehicles.build(V, freeSpawn(), b.name, gripFor(V))
	model:SetAttribute("OwnerId", 0)
	model:SetAttribute("SpawnGuard", workspace:GetServerTimeNow() + 3)
	model.Parent = vehiclesFolder
	Combat.hookVehicle(model)
	setOwner(model, nil)
	b.model = model
	b.respawnAt = nil
	b.brain = Bots.newBrain()
end

local function balanceBots()
	local humans = 0
	for plr in pairs(state.players) do
		if plr:GetAttribute("Mode") ~= "race" then humans += 1 end
	end
	local want = math.max(0, Config.TOTAL_VEHICLES - humans)
	while #state.bots < want do
		local i = #state.bots + 1
		table.insert(state.bots, { name = "Bot " .. BOT_NAMES[((i - 1) % #BOT_NAMES) + 1], respawnAt = os.clock() + 1 })
	end
	while #state.bots > want do
		local b = table.remove(state.bots)
		if b.model then b.model:Destroy() end
	end
end

Players.PlayerAdded:Connect(function(plr)
	leaderstats(plr)
	state.players[plr] = { respawnAt = os.clock() + 1 }
	plr:SetAttribute("Mode", "derby")
	load(plr)
	plr.CharacterAdded:Connect(function()
		if state.players[plr] then state.players[plr].respawnAt = os.clock() + 1.5 end
		if plr:GetAttribute("Mode") == "race" then
			task.delay(1, function() Race.reseat(plr) end)
		end
	end)
	balanceBots()
end)

Players.PlayerRemoving:Connect(function(plr)
	Race.leave(plr)
	local info = state.players[plr]
	if info and info.model then info.model:Destroy() end
	state.players[plr] = nil
	save(plr)
	data[plr] = nil
	balanceBots()
end)

game:BindToClose(function()
	for plr in pairs(data) do save(plr) end
end)

remotes.Fire.OnServerEvent:Connect(function(plr)
	if plr:GetAttribute("Mode") == "race" then
		Race.useItem(plr)
		return
	end
	local info = state.players[plr]
	if info and info.model and state.phase == "play" then Combat.fire(info.model) end
end)

remotes.Choose.OnServerEvent:Connect(function(plr, id, now)
	local info, d = state.players[plr], data[plr]
	if not info or not d or typeof(id) ~= "string" then return end
	local V = Config.vehicleById(id)
	if not Config.vehicleOk(d, V) then
		remotes.Notice:FireClient(plr, "Todavía no tienes ese vehículo")
		return
	end
	d.choice = V.id
	publish(plr)
	if now == true and info.model and not info.model:GetAttribute("Dead") then
		info.model:Destroy()
		info.model = nil
		info.respawnAt = os.clock() + 0.5
	end
end)

remotes.Buy.OnServerEvent:Connect(function(plr, id)
	local d = data[plr]
	if not d or typeof(id) ~= "string" then return end
	local V = Config.vehicleById(id)
	if not V.price or d.owned[V.id] then return end
	if d.ecos < V.price then
		remotes.Notice:FireClient(plr, "Te faltan " .. (V.price - d.ecos) .. " monedas")
		return
	end
	d.ecos -= V.price
	d.owned[V.id] = true
	publish(plr)
	save(plr)
	remotes.Notice:FireClient(plr, "¡" .. V.name .. " es tuyo!")
end)

-- ---------- modo de juego: Destrucción o Carreras ----------
local function setMode(plr, mode)
	if mode ~= "race" and mode ~= "derby" then return end
	if plr:GetAttribute("Mode") == mode then return end
	local info = state.players[plr]
	plr:SetAttribute("Mode", mode)
	Vehicles.pilot(plr.Character, false)
	if mode == "race" then
		if info and info.model then
			info.model:Destroy()
			info.model = nil
		end
		if info then info.respawnAt = nil end
		local hum = plr.Character and plr.Character:FindFirstChildOfClass("Humanoid")
		if hum then hum.Sit = false end
		Race.join(plr)
	else
		Race.leave(plr)
		if info then info.respawnAt = os.clock() + 0.5 end
	end
	balanceBots()
end
remotes.Mode.OnServerEvent:Connect(setMode)

remotes.KartChoose.OnServerEvent:Connect(function(plr, id)
	local d = data[plr]
	if not d or typeof(id) ~= "string" then return end
	local K = Config.kartById(id)
	if not Config.kartOk(d, K) then
		remotes.Notice:FireClient(plr, "Todavía no tienes ese kart")
		return
	end
	if K.event and Config.eventActive(K.event) then d.karts[K.id] = true end
	d.kart = K.id
	publish(plr)
	remotes.Notice:FireClient(plr, "Kart: " .. K.name .. " (en la próxima carrera)")
end)

remotes.KartBuy.OnServerEvent:Connect(function(plr, id)
	local d = data[plr]
	if not d or typeof(id) ~= "string" then return end
	local K = Config.kartById(id)
	if not K.price or d.karts[K.id] then return end
	if not Config.kartUnlocked(d, K) then
		remotes.Notice:FireClient(plr, "Primero: " .. K.lock.text)
		return
	end
	if d.ecos < K.price then
		remotes.Notice:FireClient(plr, "Te faltan " .. (K.price - d.ecos) .. " monedas")
		return
	end
	d.ecos -= K.price
	d.karts[K.id] = true
	d.kart = K.id
	publish(plr)
	save(plr)
	remotes.Notice:FireClient(plr, "¡" .. K.name .. " es tuyo!")
end)

remotes.Upgrade.OnServerEvent:Connect(function(plr, vid, uid)
	local d = data[plr]
	if not d or typeof(vid) ~= "string" or typeof(uid) ~= "string" then return end
	local V = Config.vehicleById(vid)
	if not Config.vehicleOk(d, V) then return end
	local U
	for _, u in ipairs(Config.UPGRADES) do
		if u.id == uid then U = u end
	end
	if not U then return end
	d.up[V.id] = d.up[V.id] or {}
	local lvl = d.up[V.id][U.id] or 0
	if lvl >= 3 then return end
	local cost = U.cost[lvl + 1]
	if d.ecos < cost then
		remotes.Notice:FireClient(plr, "Te faltan " .. (cost - d.ecos) .. " monedas")
		return
	end
	d.ecos -= cost
	d.up[V.id][U.id] = lvl + 1
	publish(plr)
	save(plr)
	remotes.Notice:FireClient(plr, U.name .. " nivel " .. (lvl + 1) .. " (en tu próxima vida)")
end)

remotes.PartBuy.OnServerEvent:Connect(function(plr, cat, id)
	local d = data[plr]
	if not d or typeof(cat) ~= "string" or typeof(id) ~= "string" then return end
	local p = Config.partById(cat, id)
	if not p or p.id ~= id then return end
	local key = cat .. ":" .. id
	if p.cost == 0 or d.kpOwned[key] then
		d.kparts[cat] = id
	else
		if not Config.partUnlocked(d, p) then
			remotes.Notice:FireClient(plr, "Primero: " .. Config.PART_LOCKS[p.lock].text)
			return
		end
		if d.ecos < p.cost then
			remotes.Notice:FireClient(plr, "Te faltan " .. (p.cost - d.ecos) .. " monedas")
			return
		end
		d.ecos -= p.cost
		d.kpOwned[key] = true
		d.kparts[cat] = id
		remotes.Notice:FireClient(plr, "¡" .. p.name .. " instalado!")
	end
	publish(plr)
	save(plr)
end)

Race.init({ data = data, publish = publish, save = save, remotes = remotes, Vehicles = Vehicles, feed = function(text) feedMode("race", text) end })

-- ---------- rondas ----------
local function startRound()
	state.phase = "play"
	state.roundEnd = workspace:GetServerTimeNow() + Config.ROUND
	for plr in pairs(state.players) do
		if plr:FindFirstChild("leaderstats") then
			plr.leaderstats.Destrozos.Value = 0
			plr.leaderstats.Puntos.Value = 0
		end
	end
	for _, b in ipairs(state.bots) do b.kills, b.points = 0, 0 end
	Shared:SetAttribute("Phase", "play")
	Shared:SetAttribute("RoundEnd", state.roundEnd)
	remotes.Round:FireAllClients("play", state.roundEnd)
end

local function endRound()
	state.phase = "pause"
	local best, bk, bp, bestPlr = nil, -1, -1, nil
	for plr in pairs(state.players) do
		local ls = plr:FindFirstChild("leaderstats")
		if ls then
			local k, p = ls.Destrozos.Value, ls.Puntos.Value
			if k > bk or (k == bk and p > bp) then best, bk, bp, bestPlr = plr.DisplayName, k, p, plr end
		end
	end
	for _, b in ipairs(state.bots) do
		local k, p = b.kills or 0, b.points or 0
		if k > bk or (k == bk and p > bp) then best, bk, bp, bestPlr = b.name, k, p, nil end
	end
	-- premios en Ecos
	for plr in pairs(state.players) do
		local d, ls = data[plr], plr:FindFirstChild("leaderstats")
		if d and ls and plr:GetAttribute("Mode") ~= "race" then
			local k, p = ls.Destrozos.Value, ls.Puntos.Value
			local gain = Config.ECOS.play + k * Config.ECOS.kill + math.floor(p * Config.ECOS.perPoints)
			d.games += 1
			if plr == bestPlr then
				gain += Config.ECOS.win
				d.wins += 1
			end
			d.ecos += gain
			publish(plr)
			remotes.Notice:FireClient(plr, "+" .. gain .. " monedas")
			task.spawn(save, plr)
		end
	end
	arenaList = Config.arenasOn()
	local nextA = arenaList[(arenaIndex % #arenaList) + 1]
	state.roundEnd = workspace:GetServerTimeNow() + Config.ROUND_PAUSE
	Shared:SetAttribute("Phase", "pause")
	Shared:SetAttribute("RoundEnd", state.roundEnd)
	Shared:SetAttribute("Winner", (best or "-") .. "|" .. tostring(math.max(bk, 0)))
	Shared:SetAttribute("NextArena", nextA.name)
	remotes.Round:FireAllClients("pause", state.roundEnd, best or "-", bk)
	Combat.clearProjectiles()
end

local function changeArena()
	arenaList = Config.arenasOn()
	arenaIndex = (arenaIndex % #arenaList) + 1
	for _, info in pairs(state.players) do
		if info.model then info.model:Destroy() end
		info.model = nil
		info.respawnAt = os.clock() + 0.6
	end
	for _, b in ipairs(state.bots) do
		if b.model then b.model:Destroy() end
		b.model = nil
		b.respawnAt = os.clock() + 0.8
	end
	Hazards.stop()
	arena = Arena.build(arenaList[arenaIndex])
	Combat.populate(arena)
	Hazards.start(arena)
	Shared:SetAttribute("Arena", arena.arena.id)
end

startRound()

-- solo en Studio: terminar la ronda ya (para probar el cambio de arena)
if RunService:IsStudio() then
	local skip = Instance.new("BindableEvent")
	skip.Name = "SaltarRonda"
	skip.Parent = script
	local force = Instance.new("BindableEvent")
	force.Name = "ForzarModo"
	force.Parent = script
	force.Event:Connect(function(mode)
		for _, p in ipairs(Players:GetPlayers()) do setMode(p, mode) end
	end)
	skip.Event:Connect(function(arenaId)
		-- con un id, la próxima arena será esa
		if type(arenaId) == "string" then
			for i, A in ipairs(Config.arenasOn()) do
				if A.id == arenaId then arenaIndex = (i - 2) % #Config.arenasOn() + 1 end
			end
		end
		state.roundEnd = workspace:GetServerTimeNow()
	end)
end

RunService.Heartbeat:Connect(function(dt)
	local t = workspace:GetServerTimeNow()
	if state.phase == "play" and t >= state.roundEnd then
		endRound()
	elseif state.phase == "pause" and t >= state.roundEnd then
		local ok, err = pcall(changeArena)
		if not ok then warn("Aethra: error al armar la arena: " .. tostring(err)) end
		startRound()
	end
	Hazards.step(dt, state.phase == "play")
	Race.step(dt)
	local c = os.clock()
	for plr, info in pairs(state.players) do
		if plr:GetAttribute("Mode") ~= "race" and (not info.model or not info.model.Parent) and info.respawnAt and c >= info.respawnAt then
			info.respawnAt = nil
			task.spawn(spawnFor, plr)
		end
	end
	for _, b in ipairs(state.bots) do
		if (not b.model or not b.model.Parent) and b.respawnAt and c >= b.respawnAt then
			spawnBot(b)
		elseif b.model and b.model.Parent and not b.model:GetAttribute("Dead") then
			local th, st, fire = Bots.think(b, dt, Combat, state.phase == "play")
			Drive.apply(b.model, th, st, dt)
			if fire then Combat.fire(b.model) end
		end
	end
	for _, m in ipairs(Combat.allVehicles()) do
		if m.PrimaryPart.Position.Y < -40 then kill(m, nil, "caida") end
	end
end)
