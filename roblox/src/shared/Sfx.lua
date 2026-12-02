-- Sonidos del juego (los mismos de la web): todos los efectos van en un solo audio ("sprite") y cada uno
-- se toca con su tramo (PlaybackRegion). La música va en audios aparte. Sirve en el servidor (3D para todos)
-- y en el cliente (motor, derrapes, interfaz).
local Debris = game:GetService("Debris")
local RunService = game:GetService("RunService")
local Sfx = {}
Sfx.SPRITE = "rbxassetid://103030670406697"
Sfx.MUSIC = { metal = { "rbxassetid://138132605031352", "rbxassetid://79808766171301", "rbxassetid://133277700316183" }, arena = "rbxassetid://85311682094026", chatarra = "rbxassetid://129255875431368", brisa = "rbxassetid://93160888297019", fuego = "rbxassetid://137923455305695", hielo = "rbxassetid://111288830917222" }
Sfx.R = {
	["arena/autocanon1"] = { 0.0, 0.9 },
	["arena/autocanon2"] = { 1.2, 2.1 },
	["arena/caja1"] = { 2.4, 3.16 },
	["arena/caja2"] = { 3.46, 4.2 },
	["arena/caja3"] = { 4.5, 5.22 },
	["arena/canon"] = { 5.52, 7.72 },
	["arena/choque"] = { 8.02, 9.1171 },
	["arena/choque2"] = { 9.4171, 10.6639 },
	["arena/cohete"] = { 10.9639, 12.6639 },
	["arena/dorada"] = { 12.9639, 14.3639 },
	["arena/especial"] = { 14.6639, 16.4639 },
	["arena/explosion"] = { 16.7639, 19.7639 },
	["arena/explosion2"] = { 20.0639, 23.0639 },
	["arena/fuego"] = { 23.3639, 26.2645 },
	["arena/fusil1"] = { 26.5645, 27.0645 },
	["arena/fusil2"] = { 27.3645, 27.8645 },
	["arena/fusil3"] = { 28.1645, 28.6645 },
	["arena/golpe"] = { 28.9645, 29.4645 },
	["arena/ko"] = { 29.7645, 34.2645 },
	["arena/lanzar"] = { 34.5645, 35.5645 },
	["arena/ligero1"] = { 35.8645, 36.2645 },
	["arena/ligero2"] = { 36.5645, 36.9645 },
	["arena/ligero3"] = { 37.2645, 37.6645 },
	["arena/mg1"] = { 37.9645, 38.4645 },
	["arena/mg2"] = { 38.7645, 39.2645 },
	["arena/mg3"] = { 39.5645, 40.0645 },
	["arena/nitro"] = { 40.3645, 41.7645 },
	["arena/onda"] = { 42.0645, 45.0645 },
	["arena/pesado1"] = { 45.3645, 45.9645 },
	["arena/pesado2"] = { 46.2645, 46.8645 },
	["arena/pesado3"] = { 47.1645, 47.7645 },
	["arena/plasma1"] = { 48.0645, 48.6645 },
	["arena/plasma2"] = { 48.9645, 49.5645 },
	["race/agua"] = { 49.8645, 51.1645 },
	["race/aterriza"] = { 51.4645, 51.9645 },
	["race/bomba_suelta"] = { 52.2645, 53.2645 },
	["race/burbuja_on"] = { 53.5645, 54.1845 },
	["race/burbuja_pop"] = { 54.4845, 55.0145 },
	["race/choque"] = { 55.3145, 56.4117 },
	["race/choque_corto"] = { 56.7117, 57.2117 },
	["race/derrape"] = { 57.5117, 58.1317 },
	["race/estrella_golpe"] = { 58.4317, 59.0517 },
	["race/estrella_on"] = { 59.3517, 60.6517 },
	["race/fw_boom1"] = { 60.9517, 64.1517 },
	["race/fw_boom2"] = { 64.4517, 67.6517 },
	["race/fw_chispas"] = { 67.9517, 68.9017 },
	["race/impulso"] = { 69.2017, 70.2317 },
	["race/miniturbo"] = { 70.5317, 71.1366 },
	["race/rayo"] = { 71.4366, 75.8199 },
	["race/reloj"] = { 76.1199, 77.9888 },
	["race/salto"] = { 78.2888, 78.7498 },
	["race/seto"] = { 79.0498, 80.0498 },
	["race/topeton"] = { 80.3498, 80.8498 },
	["race/trompo"] = { 81.1498, 82.3498 },
	["race/estrella_loop"] = { 82.6498, 85.0498 },
	["kart/apagon"] = { 85.3498, 86.7598 },
	["kart/luz_1"] = { 87.0598, 87.6698 },
	["kart/luz_2"] = { 87.9698, 88.5798 },
	["kart/luz_3"] = { 88.8798, 89.4898 },
	["kart/luz_4"] = { 89.7898, 90.3998 },
	["kart/luz_5"] = { 90.6998, 91.3098 },
	["kart/motor_0"] = { 91.6098, 94.4898 },
	["kart/motor_1"] = { 94.7898, 95.4831 },
	["kart/motor_2"] = { 95.7831, 96.4851 },
	["kart/motor_3"] = { 96.7851, 97.4951 },
	["kart/motor_4"] = { 97.7951, 98.5 },
	["ui/abrir"] = { 98.8, 99.4 },
	["ui/aceptar"] = { 99.7, 100.2 },
	["ui/atras"] = { 100.5, 100.92 },
	["ui/lado"] = { 101.22, 101.38 },
	["ui/mover"] = { 101.68, 101.74 },
}

local VOL = { ["arena/explosion"] = 1, ["arena/explosion2"] = 1, ["arena/ko"] = 0.9, ["ui/mover"] = 0.25, ["ui/lado"] = 0.35 }
local folder
local function holder(pos)
	if not folder or not folder.Parent then
		folder = workspace:FindFirstChild("Sonidos")
		if not folder then
			folder = Instance.new("Folder")
			folder.Name = "Sonidos"
			folder.Parent = workspace
		end
	end
	local p = Instance.new("Part")
	p.Name = "Sonido"
	p.Anchored, p.CanCollide, p.CanQuery, p.CanTouch = true, false, false, false
	p.Transparency = 1
	p.Size = Vector3.new(0.2, 0.2, 0.2)
	p.Position = pos
	p.Parent = folder
	return p
end

-- nombre con * → una variante al azar ("arena/mg*" → mg1, mg2 o mg3)
local variants = {}
function Sfx.pick(name)
	if not name:find("%*") then return name end
	local list = variants[name]
	if not list then
		list = {}
		local pre = name:gsub("%*", "")
		for k in pairs(Sfx.R) do
			if k:sub(1, #pre) == pre and k:sub(#pre + 1):match("^%d+$") then table.insert(list, k) end
		end
		variants[name] = list
	end
	return list[math.random(1, math.max(1, #list))] or name
end

-- crea un Sound para el tramo; where: BasePart / Attachment / Vector3 / nil (2D, en el cliente)
function Sfx.make(name, where, opts)
	name = Sfx.pick(name)
	local r = Sfx.R[name]
	if not r or Sfx.SPRITE == "rbxassetid://0" then return nil end
	opts = opts or {}
	local s = Instance.new("Sound")
	s.Name = name
	s.SoundId = Sfx.SPRITE
	s.PlaybackRegionsEnabled = true
	s.PlaybackRegion = NumberRange.new(r[1], r[2])
	s.Volume = (opts.volume or 0.7) * (VOL[name] or 1)
	s.PlaybackSpeed = (opts.pitch or 1) * (opts.jitter and (1 + (math.random() - 0.5) * opts.jitter) or 1)
	s.RollOffMode = Enum.RollOffMode.InverseTapered
	s.RollOffMinDistance = opts.min or 12
	s.RollOffMaxDistance = opts.max or 320
	if opts.loop then
		s.Looped = true
		s.LoopRegion = NumberRange.new(r[1], r[2])
	end
	local parent = where
	if typeof(where) == "Vector3" then parent = holder(where) end
	s.Parent = parent or game:GetService("SoundService")
	return s, r[2] - r[1], (typeof(where) == "Vector3") and parent or nil
end

function Sfx.play(name, where, opts)
	local s, len, tmp = Sfx.make(name, where, opts)
	if not s then return end
	s:Play()
	local life = len / math.max(s.PlaybackSpeed, 0.1) + 0.3
	Debris:AddItem(tmp or s, life)
	return s
end

return Sfx
