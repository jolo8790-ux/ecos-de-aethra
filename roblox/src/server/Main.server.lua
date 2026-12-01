-- Ecos de Aethra · Destrucción: servidor principal.
-- Arma la arena, da un vehículo a cada jugador, completa con bots, maneja rondas, puntos y destrozos.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Debris = game:GetService("Debris")

local Shared = ReplicatedStorage:WaitForChild("Aethra")
local Config = require(Shared.Config)
local Drive = require(Shared.Drive)
local here = script.Parent
local Arena = require(here.Arena)
local Vehicles = require(here.Vehicles)
local Combat = require(here.Combat)
local Bots = require(here.Bots)

-- comunicación con los clientes
local remotes = {}
local rf = Shared:FindFirstChild("Remotes") or Instance.new("Folder")
rf.Name = "Remotes"
rf.Parent = Shared
for _, n in ipairs({ "Fire", "Choose", "Knock", "Notice", "Hit", "Boom", "Round", "Feed" }) do
	local r = rf:FindFirstChild(n) or Instance.new("RemoteEvent")
	r.Name = n
	r.Parent = rf
	remotes[n] = r
end

local arena = Arena.build()
local vehiclesFolder = Instance.new("Folder")
vehiclesFolder.Name = "Vehiculos"
vehiclesFolder.Parent = workspace

local state = {
	phase = "play",
	roundEnd = 0,
	players = {}, -- [player] = { model, choice, respawnAt }
	bots = {}, -- lista de { model, V, name, respawnAt, brain }
	damage = {},
}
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
		if plr and plr:FindFirstChild("leaderstats") then
			plr.leaderstats.Puntos.Value += n
		end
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

-- destrozo: explota, vuela en pedazos y suma puntos al que lo destrozó
local function kill(model, killer, cause)
	if model:GetAttribute("Dead") then return end
	model:SetAttribute("Dead", true)
	model:SetAttribute("HP", 0)
	local ch = model.PrimaryPart
	local pos = ch.Position
	local seat = model:FindFirstChild("Seat")
	if seat and seat.Occupant then
		local hum = seat.Occupant
		local sw = seat:FindFirstChild("SeatWeld")
		if sw then sw:Destroy() end
		hum.Sit = false
	end
	Combat.explode(pos, 20, 18, killer, model, "destrozo")
	setOwner(model, nil)
	for _, d in ipairs(model:GetDescendants()) do
		if d:IsA("WeldConstraint") or d:IsA("HingeConstraint") then
			d:Destroy()
		end
	end
	for _, p in ipairs(model:GetDescendants()) do
		if p:IsA("BasePart") then
			p.CanCollide = true
			p.Massless = false
			if p.Name ~= "Ballast" and p.Name ~= "Seat" then
				p.Color = p.Color:Lerp(Color3.fromRGB(30, 26, 24), 0.55)
				p:ApplyImpulse((Vector3.new(math.random() - 0.5, 0.9, math.random() - 0.5)).Unit * p.AssemblyMass * math.random(40, 90))
			end
		end
	end
	local fire = Instance.new("Fire")
	fire.Size = 8
	fire.Parent = ch
	local smoke = Instance.new("Smoke")
	smoke.RiseVelocity = 10
	smoke.Color = Color3.fromRGB(40, 40, 40)
	smoke.Parent = ch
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
			end
		else
			for _, b in ipairs(state.bots) do
				if b.model == killer then b.kills = (b.kills or 0) + 1 end
			end
		end
		remotes.Feed:FireAllClients(killer:GetAttribute("Label") .. "  destrozó a  " .. victim)
	else
		remotes.Feed:FireAllClients(victim .. " quedó hecho chatarra")
	end
	-- vuelve a aparecer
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

local function spawnFor(plr)
	local info = state.players[plr]
	if not info then return end
	local char = plr.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not hum or hum.Health <= 0 then return end
	if info.model and info.model.Parent then info.model:Destroy() end
	local V = Config.vehicleById(info.choice)
	local model = Vehicles.build(V, freeSpawn(), plr.DisplayName)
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
	setOwner(model, plr)
	hum.UseJumpPower = true
	hum.JumpPower = 0
	seat:GetPropertyChangedSignal("Occupant"):Connect(function()
		-- si se baja del vehículo (no debería), lo vuelve a sentar
		if not seat.Occupant and not model:GetAttribute("Dead") and model.Parent then
			task.wait(0.3)
			if hum.Parent and hum.Health > 0 and not seat.Occupant and not model:GetAttribute("Dead") then
				char:PivotTo(seat.CFrame * CFrame.new(0, 3, 0))
				seat:Sit(hum)
			end
		end
	end)
end

local BOT_NAMES = { "Tuerca", "Óxido", "Chispa", "Pistón", "Remache", "Turbina", "Bujía", "Biela" }
local function spawnBot(b)
	local model = Vehicles.build(b.V, freeSpawn(), b.name)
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
	for _ in pairs(state.players) do humans += 1 end
	local want = math.max(0, Config.TOTAL_VEHICLES - humans)
	while #state.bots < want do
		local i = #state.bots + 1
		local V = Config.VEHICLES[((i - 1) % #Config.VEHICLES) + 1]
		table.insert(state.bots, { V = V, name = "Bot " .. BOT_NAMES[((i - 1) % #BOT_NAMES) + 1], respawnAt = os.clock() + 1 })
	end
	while #state.bots > want do
		local b = table.remove(state.bots)
		if b.model then b.model:Destroy() end
	end
end

Players.PlayerAdded:Connect(function(plr)
	leaderstats(plr)
	state.players[plr] = { choice = "monstruo", respawnAt = os.clock() + 1 }
	plr.CharacterAdded:Connect(function()
		state.players[plr].respawnAt = os.clock() + 1.5
	end)
	balanceBots()
end)

Players.PlayerRemoving:Connect(function(plr)
	local info = state.players[plr]
	if info and info.model then info.model:Destroy() end
	state.players[plr] = nil
	balanceBots()
end)

remotes.Fire.OnServerEvent:Connect(function(plr)
	local info = state.players[plr]
	if info and info.model and state.phase == "play" then Combat.fire(info.model) end
end)

remotes.Choose.OnServerEvent:Connect(function(plr, id, now)
	local info = state.players[plr]
	if not info or typeof(id) ~= "string" then return end
	info.choice = Config.vehicleById(id).id
	if now == true and info.model and not info.model:GetAttribute("Dead") then
		info.model:Destroy()
		info.model = nil
		info.respawnAt = os.clock() + 0.5
	end
end)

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
	for _, b in ipairs(state.bots) do
		b.kills, b.points = 0, 0
	end
	Shared:SetAttribute("Phase", "play")
	Shared:SetAttribute("RoundEnd", state.roundEnd)
	remotes.Round:FireAllClients("play", state.roundEnd)
end

local function endRound()
	state.phase = "pause"
	-- ganador: más destrozos, y si empatan, más puntos
	local best, bk, bp = nil, -1, -1
	for plr in pairs(state.players) do
		local ls = plr:FindFirstChild("leaderstats")
		if ls then
			local k, p = ls.Destrozos.Value, ls.Puntos.Value
			if k > bk or (k == bk and p > bp) then best, bk, bp = plr.DisplayName, k, p end
		end
	end
	for _, b in ipairs(state.bots) do
		local k, p = b.kills or 0, b.points or 0
		if k > bk or (k == bk and p > bp) then best, bk, bp = b.name, k, p end
	end
	state.roundEnd = workspace:GetServerTimeNow() + Config.ROUND_PAUSE
	Shared:SetAttribute("Phase", "pause")
	Shared:SetAttribute("RoundEnd", state.roundEnd)
	Shared:SetAttribute("Winner", (best or "-") .. "|" .. tostring(math.max(bk, 0)))
	remotes.Round:FireAllClients("pause", state.roundEnd, best or "-", bk)
	Combat.clearProjectiles()
end

startRound()

RunService.Heartbeat:Connect(function(dt)
	local t = workspace:GetServerTimeNow()
	if state.phase == "play" and t >= state.roundEnd then
		endRound()
	elseif state.phase == "pause" and t >= state.roundEnd then
		-- todos vuelven a aparecer con vida completa
		for plr, info in pairs(state.players) do
			if info.model then info.model:Destroy() end
			info.model = nil
			info.respawnAt = os.clock() + 0.2
		end
		for _, b in ipairs(state.bots) do
			if b.model then b.model:Destroy() end
			b.model = nil
			b.respawnAt = os.clock() + 0.5
		end
		startRound()
	end
	local c = os.clock()
	for plr, info in pairs(state.players) do
		if (not info.model or not info.model.Parent) and info.respawnAt and c >= info.respawnAt then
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
	-- caer fuera del mapa = destrozo
	for _, m in ipairs(Combat.allVehicles()) do
		if m.PrimaryPart.Position.Y < -40 then kill(m, nil, "caida") end
	end
end)
