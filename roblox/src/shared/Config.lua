-- Ecos de Aethra · Destrucción (Roblox)
-- Datos del modo: vehículos, armas y la arena. Mismos números que la versión web (js/derby.js),
-- pasados a studs con la escala S (1 metro del juego web ≈ S studs).
local Config = {}

Config.S = 3 -- studs por metro
Config.ROUND = 180 -- segundos por ronda
Config.ROUND_PAUSE = 10 -- pausa entre rondas (se muestra el ganador)
Config.RESPAWN = 3 -- segundos para volver tras ser destrozado
Config.TOTAL_VEHICLES = 6 -- se completa con bots hasta este número
Config.ARENA_R = 110 * Config.S -- radio del campo de juego

-- vehículos de inicio (libres). hp, spd (m/s), acc, turn, mass, ram, wr (radio de rueda en m)
Config.VEHICLES = {
	{
		id = "chatarra", name = "Rata de Chatarra", desc = "Buggy de chatarra liviano y ágil. Poca armadura.",
		hp = 95, spd = 30, acc = 21, turn = 2.3, mass = 1, ram = 1, wr = 0.78,
		color = Color3.fromRGB(200, 99, 42), size = Vector3.new(2.4, 0.7, 4.0),
		special = { name = "Ametralladora doble", desc = "4 s de ráfaga continua con dos cañones" },
	},
	{
		id = "monstruo", name = "Monstruo del Desierto", desc = "Ruedas gigantes que aplastan y saltan más alto.",
		hp = 130, spd = 27, acc = 17, turn = 1.95, mass = 1.5, ram = 1.35, wr = 1.2,
		color = Color3.fromRGB(74, 138, 58), size = Vector3.new(2.8, 0.9, 4.4),
		special = { name = "Aplastamonstruo", desc = "Salta muy alto y aplasta todo al caer" },
	},
	{
		id = "ariete", name = "Ariete Blindado", desc = "Pala de acero al frente: sus embestidas destrozan.",
		hp = 165, spd = 24.5, acc = 15, turn = 1.75, mass = 1.9, ram = 1.9, wr = 0.88,
		color = Color3.fromRGB(106, 118, 132), size = Vector3.new(2.9, 1.0, 4.6),
		special = { name = "Embestida imparable", desc = "5 s sin recibir daño y con embestidas brutales" },
	},
	{
		id = "pincho", name = "Escorpión de Púas", desc = "Bólido con púas en las ruedas. El más rápido y el más frágil.",
		hp = 80, spd = 33, acc = 24, turn = 2.5, mass = 0.9, ram = 1.25, wr = 0.74,
		color = Color3.fromRGB(216, 168, 32), size = Vector3.new(2.3, 0.6, 4.2),
		special = { name = "Enjambre de aguijones", desc = "4 misiles teledirigidos" },
	},
}

function Config.vehicleById(id)
	for _, v in ipairs(Config.VEHICLES) do
		if v.id == id then return v end
	end
	return Config.VEHICLES[1]
end

-- armas de las cajas: n = usos, w = probabilidad
Config.WEAPONS = {
	metralla = { name = "Metralleta", n = 6, w = 3, icon = "///" },
	cohete = { name = "Cohetes", n = 3, w = 3, icon = "»" },
	misil = { name = "Misil teledirigido", n = 1, w = 1.6, icon = "(+)" },
	minas = { name = "Minas", n = 3, w = 2, icon = "×" },
	bomba = { name = "Bombas", n = 2, w = 2.2, icon = "•" },
	fuego = { name = "Lanzallamas", n = 2, w = 2, icon = "^^" },
	reparar = { name = "Reparación", n = 1, w = 1.4, icon = "+" },
	escudo = { name = "Escudo", n = 1, w = 1, icon = "( )" },
	nitro = { name = "Nitro", n = 2, w = 1.5, icon = "»»" },
	especial = { name = "Poder especial", n = 1, w = 0, icon = "*" },
}

-- sorteo de arma (la reparación sale más cuando tienes poca vida)
function Config.rollWeapon(hpFrac)
	local total, weights = 0, {}
	for k, W in pairs(Config.WEAPONS) do
		local w = W.w
		if k == "reparar" then w = w * (hpFrac < 0.5 and 3 or 0.4) end
		weights[k] = w
		total += w
	end
	local r = math.random() * total
	for k, w in pairs(weights) do
		r -= w
		if r <= 0 then return k end
	end
	return "cohete"
end

-- colores de la arena La Chatarrería
Config.ARENA = {
	name = "La Chatarrería",
	sub = "Desierto de chatarra con barriles explosivos",
	sand = Color3.fromRGB(214, 170, 112),
	sandDark = Color3.fromRGB(176, 128, 82),
	rust = Color3.fromRGB(150, 78, 42),
	metal = Color3.fromRGB(110, 104, 98),
}

return Config
