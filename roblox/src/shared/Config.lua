-- Junkyard (Roblox)
-- Datos del modo: vehículos, armas y arenas. Mismos números que la versión web (js/derby.js),
-- pasados a studs con la escala S (1 metro del juego web = S studs).
local Config = {}

Config.S = 3 -- studs por metro
Config.ROUND = 180 -- segundos por ronda
Config.ROUND_PAUSE = 12 -- pausa entre rondas (ganador y cambio de arena)
Config.RESPAWN = 3 -- segundos para volver tras ser destrozado
Config.TOTAL_VEHICLES = 6 -- se completa con bots hasta este número
Config.ARENA_R = 110 * Config.S -- radio del campo de juego

-- premios en Ecos (la moneda del juego) al terminar cada ronda
Config.ECOS = { kill = 25, win = 120, play = 30, perPoints = 0.1 }

local function rgb(hex)
	return Color3.fromRGB(math.floor(hex / 65536) % 256, math.floor(hex / 256) % 256, hex % 256)
end

-- vehículos. hp, spd (m/s), acc, turn, mass, ram, wr (radio de rueda en m).
-- fit: medidas del modelo 3D (largo L en m; ruedas: zf/zr adelante/atrás con el frente en +z, wy, out)
-- lock: se gana jugando; price: se compra con Ecos; event: solo durante ese evento
Config.VEHICLES = {
	{ id = "chatarra", name = "Rata de Chatarra", desc = "Buggy de chatarra liviano y ágil. Poca armadura.",
		hp = 95, spd = 30, acc = 21, turn = 2.3, mass = 1, ram = 1, wr = 0.78, color = rgb(0xc8632a), size = Vector3.new(2.4, 0.7, 4.0),
		fit = { L = 4.4, zf = 1.02, zr = -1.35, wr = 0.6, wy = 0.16, out = 0.02 , seat = { 0.42, -0.55 }, gun = { 1.3, -0.4 } },
		special = { name = "Ametralladora doble", desc = "4 s de ráfaga continua con dos cañones" } },
	{ id = "monstruo", name = "Monstruo del Desierto", desc = "Ruedas gigantes que aplastan y saltan más alto.",
		hp = 130, spd = 27, acc = 17, turn = 1.95, mass = 1.5, ram = 1.35, wr = 1.2, color = rgb(0x4a8a3a), size = Vector3.new(2.8, 0.9, 4.4),
		fit = { L = 5.0, zf = 1.5, zr = -1.27, wr = 1.02, wy = 0.0, out = 0.3 , seat = { 0.66, 0.35 }, gun = { 1.45, -0.85 } },
		special = { name = "Aplastamonstruo", desc = "Salta muy alto y aplasta todo al caer" } },
	{ id = "ariete", name = "Ariete Blindado", desc = "Pala de acero al frente: sus embestidas destrozan.",
		hp = 165, spd = 24.5, acc = 15, turn = 1.75, mass = 1.9, ram = 1.9, wr = 0.88, color = rgb(0x6a7684), size = Vector3.new(2.9, 1.0, 4.6),
		fit = { L = 4.6, zf = 0.82, zr = -1.5, wr = 0.66, wy = 0.14, out = 0.02 , seat = { 0.95, -0.05 }, gun = { 1.6, -0.95 } },
		special = { name = "Embestida imparable", desc = "5 s sin recibir daño y con embestidas brutales" } },
	{ id = "pincho", name = "Escorpión de Púas", desc = "Bólido con púas en las ruedas. El más rápido y el más frágil.",
		hp = 80, spd = 33, acc = 24, turn = 2.5, mass = 0.9, ram = 1.25, wr = 0.74, color = rgb(0xd8a820), size = Vector3.new(2.3, 0.6, 4.2),
		fit = { L = 4.4, zf = 1.24, zr = -1.1, wr = 0.58, wy = 0.14, out = 0.05 , seat = { 0.32, 0.12 }, gun = { 0.95, -0.15 } },
		special = { name = "Enjambre de aguijones", desc = "4 misiles teledirigidos" } },
	-- se ganan jugando
	{ id = "excavadora", name = "Excavadora Demoledora", desc = "Orugas y pala de púas: arrasa con todo y ni los choques ni las explosiones la mueven.",
		hp = 195, spd = 21.5, acc = 13, turn = 1.6, mass = 2.6, ram = 2.3, wr = 0.6, color = rgb(0xd8a020), heavy = true,
		fit = { L = 5.0, tracks = true , seat = { 1.6, -0.6 }, gun = { 2.8, -0.9 } }, perk = "Inamovible",
		lock = { text = "Destroza 15 vehículos", stat = "kills", n = 15 },
		special = { name = "Terremoto", desc = "Una onda que sacude y daña todo alrededor" } },
	{ id = "cisterna", name = "Cisterna de Fuego", desc = "Lanzallamas más largos y, al estallar, su tanque explota y quema a todos alrededor.",
		hp = 150, spd = 26, acc = 16, turn = 1.85, mass = 2.0, ram = 1.5, wr = 0.66, color = rgb(0xc03020), boom = true,
		fit = { L = 5.2, zf = 1.51, zr = -1.47, wr = 0.66, wy = 0.15, out = 0.04 , seat = { 1.0, 1.2 }, gun = { 2.15, 1.1 } }, perk = "Tanque explosivo",
		lock = { text = "Gana 3 partidas", stat = "wins", n = 3 },
		special = { name = "Mar de fuego", desc = "4 s rodeada de llamas que queman a todos cerca" } },
	{ id = "tanque", name = "Tanque de Chatarra", desc = "Cañón propio: sin arma de caja, Usar dispara un cañonazo cada 3 segundos.",
		hp = 180, spd = 22, acc = 14, turn = 1.75, mass = 2.2, ram = 1.6, wr = 0.6, color = rgb(0x6a6a3a), cannon = true,
		fit = { L = 4.6, tracks = true , seat = { 2.0, -0.6 }, gun = { 2.4, 2.0 }, noGun = true }, perk = "Cañón",
		lock = { text = "Destroza 40 vehículos", stat = "kills", n = 40 },
		special = { name = "Bombardeo", desc = "5 cañonazos en abanico" } },
	{ id = "buggy", name = "Buggy Relámpago", desc = "Jaula de tubos y antena de rayos: el más rápido y el que más alto salta, pero frágil.",
		hp = 85, spd = 34.5, acc = 25, turn = 2.6, mass = 0.85, ram = 1, wr = 0.6, color = rgb(0x2a8ad8), jumper = true,
		fit = { L = 4.2, noWheels = true , seat = { 1.12, -0.36 }, gun = { 2.3, -0.15 } }, perk = "Saltarín",
		lock = { text = "Juega 5 partidas", stat = "games", n = 5 },
		special = { name = "Tormenta de rayos", desc = "Rayos sobre los 3 rivales más cercanos" } },
	{ id = "bolido", name = "Bólido Infernal", desc = "Muscle car con motor gigante: su nitro dura mucho más y su especial lo envuelve en llamas.",
		hp = 105, spd = 33, acc = 23, turn = 2.2, mass = 1.15, ram = 1.4, wr = 0.6, color = rgb(0xb02a1a), turbo = true,
		fit = { L = 4.8, noWheels = true , seat = { 0.62, -0.6 }, gun = { 1.85, -0.6 } }, perk = "Turbo",
		lock = { text = "Destroza 25 vehículos", stat = "kills", n = 25 },
		special = { name = "Cometa de fuego", desc = "4 s de turbo envuelto en llamas que queman a quien toques" } },
	{ id = "quitanieves", name = "Quitanieves Glacial", desc = "Pala gigante y tanques de frío: no resbala en el hielo y su ventisca congela a los rivales.",
		hp = 170, spd = 24.5, acc = 15, turn = 1.8, mass = 2.1, ram = 2.0, wr = 0.6, color = rgb(0x6aa8d0), iceGrip = true,
		fit = { L = 5.3, noWheels = true , seat = { 1.22, 0.4 }, gun = { 2.75, 0.1 } }, perk = "Agarre en hielo",
		lock = { text = "Gana 6 partidas", stat = "wins", n = 6 },
		special = { name = "Ventisca", desc = "Onda helada que daña y deja lentos a los rivales cercanos" } },
	{ id = "autobus", name = "Autobús de Guerra", desc = "Seis ruedas, blindaje en las ventanas y lanzacohetes en el techo. El que más aguanta.",
		hp = 225, spd = 22.5, acc = 13, turn = 1.6, mass = 2.6, ram = 2.1, wr = 0.6, color = rgb(0xd8a820), armored = true,
		fit = { L = 5.9, noWheels = true , seat = { 1.95, 0.85 }, gun = { 3.65, -0.15 }, noGun = true }, perk = "Blindado",
		lock = { text = "Juega 20 partidas", stat = "games", n = 20 },
		special = { name = "Salva de cohetes", desc = "6 cohetes desde el techo en abanico" } },
	-- se compran con Ecos
	{ id = "lava", name = "Gigante de Lava", desc = "Monstruo de roca volcánica con grietas de lava: el fuego no lo quema y su especial hace erupción.",
		hp = 190, spd = 25, acc = 15, turn = 1.8, mass = 2.2, ram = 2.0, wr = 0.6, color = rgb(0x5a2a1a), fireProof = true,
		fit = { L = 5.0, noWheels = true , seat = { 2.2, -0.2 }, gun = { 3.4, -0.9 } }, perk = "A prueba de fuego", price = 4400,
		special = { name = "Erupción", desc = "Onda de lava que daña alrededor y 4 s rodeado de fuego" } },
	{ id = "escarcha", name = "Mamut de Escarcha", desc = "Camión monstruo de hielo con púas de cristal: no resbala y sus embestidas congelan.",
		hp = 175, spd = 26, acc = 16, turn = 1.9, mass = 2.0, ram = 1.9, wr = 0.6, color = rgb(0x4a8ad8), iceGrip = true, freezeRam = true,
		fit = { L = 5.0, noWheels = true , seat = { 2.2, -0.2 }, gun = { 3.0, -1.2 } }, perk = "Embestida helada", price = 4000,
		special = { name = "Glaciazo", desc = "Onda helada enorme que congela y frena a todos cerca" } },
	{ id = "cosechadora", name = "Cosechadora Salvaje", desc = "Rodillo de cuchillas al frente: arrasa con lo que se le cruza. Lenta pero brutal.",
		hp = 200, spd = 23, acc = 14, turn = 1.7, mass = 2.4, ram = 2.4, wr = 0.6, color = rgb(0x4a7a3a), sawRam = true,
		fit = { L = 5.6, noWheels = true , seat = { 2.1, -0.4 }, gun = { 3.4, -0.9 } }, perk = "Cuchillas", price = 4800,
		special = { name = "Trituradora", desc = "6 s con el rodillo de cuchillas girando a tope, más turbo" } },
	{ id = "corsario", name = "Corsario Rodante", desc = "Un barco pirata sobre ruedas gigantes, con cañones a los costados. Su especial es una andanada.",
		hp = 170, spd = 27, acc = 17, turn = 2.0, mass = 1.8, ram = 1.6, wr = 0.6, color = rgb(0x8a5a32),
		fit = { L = 5.2, noWheels = true , seat = { 2.0, -0.9 }, gun = { 2.4, 1.2 } }, perk = "Andanada", price = 4200,
		special = { name = "Andanada", desc = "4 cañonazos por cada costado" } },
	-- de evento: libre mientras dura la Navidad, y queda para siempre si lo usaste en el evento
	{ id = "jengibre", name = "Monstruo de Jengibre", desc = "Galleta de jengibre con glaseado, gomitas y un pino en la caja. Regalo del evento de Navidad.",
		hp = 185, spd = 27, acc = 17, turn = 2.0, mass = 2.0, ram = 1.8, wr = 0.6, color = rgb(0xb06a32),
		fit = { L = 5.0, noWheels = true , seat = { 2.2, -0.2 }, gun = { 3.2, -0.6 } }, perk = "Lluvia de regalos", event = "navidad",
		special = { name = "Lluvia de regalos", desc = "Suelta 5 regalos-bomba alrededor que explotan a los 2 segundos" } },
}

function Config.vehicleById(id)
	for _, v in ipairs(Config.VEHICLES) do
		if v.id == id then return v end
	end
	return Config.VEHICLES[1]
end

-- eventos con fecha (mismo calendario que la web): Navidad del 9 de diciembre al 6 de enero
function Config.eventActive(name, t)
	local d = os.date("!*t", t or os.time())
	if name == "navidad" then
		return (d.month == 12 and d.day >= 9) or (d.month == 1 and d.day <= 6)
	end
	return false
end

-- ¿puede usar este vehículo? (data = progreso guardado del jugador)
function Config.vehicleOk(data, V)
	data = data or {}
	local owned = data.owned or {}
	if owned[V.id] then return true end
	if V.event then return Config.eventActive(V.event) end
	if V.price then return false end
	if V.lock then return (data[V.lock.stat] or 0) >= V.lock.n end
	return true
end

-- armas de las cajas: n = usos, w = probabilidad
Config.WEAPONS = {
	metralla = { name = "Metralleta", n = 6, w = 3, icon = "///", tip = "Ráfaga de 7 balas que apunta sola al rival de enfrente", range = 260, shape = "cone", dot = 0.86 },
	cohete = { name = "Cohetes", n = 3, w = 3, icon = "»", tip = "Cohete recto que explota al impactar; se orienta al rival de enfrente", range = 280, shape = "cone", dot = 0.93 },
	misil = { name = "Misil teledirigido", n = 1, w = 1.6, icon = "(+)", tip = "Sube y persigue al rival más cercano hasta alcanzarlo", range = 480 },
	minas = { name = "Minas", n = 3, w = 2, icon = "×", tip = "Suelta una mina detrás: explota cuando un rival pasa encima" },
	bomba = { name = "Bombas", n = 2, w = 2.2, icon = "•", tip = "Bomba que sale en arco y explota al caer: área grande" },
	fuego = { name = "Lanzallamas", n = 2, w = 2, icon = "^^", tip = "Chorro de fuego al frente que quema a todos en el cono", range = 46, shape = "cone", dot = 0.78 },
	reparar = { name = "Reparación", n = 1, w = 1.4, icon = "+", tip = "Recupera casi la mitad de la vida al instante" },
	escudo = { name = "Escudo", n = 1, w = 1, icon = "( )", tip = "Burbuja de 6 s que bloquea todo el daño" },
	nitro = { name = "Nitro", n = 2, w = 1.5, icon = "»»", tip = "Turbo de velocidad: ideal para escapar o embestir" },
	sierra = { name = "Sierras giratorias", n = 1, w = 1.6, icon = "<O>", tip = "5 s de sierras al frente: tritura a quien toques", range = 13, shape = "ring", front = true },
	iman = { name = "Imán gigante", n = 1, w = 1.2, icon = "U", tip = "Atrae al rival más cercano y le quita vida durante 3 s", range = 140, shape = "ring" },
	rayos = { name = "Bobina de rayos", n = 1, w = 1.3, icon = "/\\/", tip = "Rayos sobre los 3 rivales más cercanos: daño y los deja lentos", range = 90, shape = "ring" },
	pulso = { name = "Granada de pulso", n = 2, w = 1.5, icon = "(o)", tip = "Granada eléctrica: daña y frena a todos en el área" },
	especial = { name = "Poder especial", n = 1, w = 0, icon = "*", tip = "El poder propio de tu vehículo" },
}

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

-- arenas: todas del mismo tamaño, cada una con su clima, obstáculos y un peligro propio
Config.ARENAS = {
	{ id = "chatarreria", name = "La Chatarrería", sub = "Barriles explosivos y un tornado de arena",
		ground = rgb(0xd6aa70), ground2 = rgb(0xb08052), groundMat = "Sand", wall = rgb(0x964e2a), rock = rgb(0x9a6a44),
		sky = { clock = 17.4, atm = rgb(0xf0b078), decay = rgb(0x966050), density = 0.32, haze = 1.6, amb = rgb(0x6e5446), out = rgb(0xaa8264), tint = rgb(0xfff0e1) },
		grip = 1, pfx = "dust", hazard = "tornado", hazardName = "¡Cuidado con el tornado!" },
	{ id = "glaciar", name = "Glaciar Roto", sub = "Hielo resbaloso y carámbanos que caen",
		ground = rgb(0xcfe6f6), ground2 = rgb(0x9cc6e4), groundMat = "Glacier", wall = rgb(0xbfe2fa), rock = rgb(0xbfe2fa),
		sky = { clock = 13.5, atm = rgb(0xc4daf0), decay = rgb(0x6a8aa8), density = 0.3, haze = 1.2, amb = rgb(0x6a7e96), out = rgb(0xb4c8e0), tint = rgb(0xeef6ff) },
		grip = 0.38, pfx = "snow", hazard = "hielo", hazardName = "¡Caen carámbanos! Esquiva las sombras" },
	{ id = "caldera", name = "Caldera de Lava", sub = "Charcos de lava que queman y lluvia de rocas",
		ground = rgb(0x6a4c40), ground2 = rgb(0x4e3a32), groundMat = "Basalt", wall = rgb(0x5a4840), rock = rgb(0x5a4840),
		sky = { clock = 14.8, bright = 3.2, exposure = 0.35, atm = rgb(0xc07050), decay = rgb(0xd06a3a), density = 0.24, haze = 1.1, amb = rgb(0xb07a5c), out = rgb(0xe0a888), tint = rgb(0xfff0e4) },
		grip = 1, pfx = "ember", hazard = "lava", hazardName = "¡Lluvia de lava! Esquiva los círculos" },
	{ id = "ciudad", name = "Ciudad en Ruinas", sub = "Edificios caídos, autobuses y misiles",
		ground = rgb(0x6e6c68), ground2 = rgb(0x55534f), groundMat = "Asphalt", wall = rgb(0xb8b2a8), rock = rgb(0x8a8680),
		sky = { clock = 15.6, bright = 2.7, exposure = 0.15, atm = rgb(0xa49c8a), decay = rgb(0x5a5850), density = 0.28, haze = 1.3, amb = rgb(0x7a7874), out = rgb(0xbab4a8), tint = rgb(0xfaf2e6) },
		grip = 1, pfx = "ash", hazard = "misil", hazardName = "¡Misiles! No te quedes quieto" },
	{ id = "puerto", name = "Puerto Naufragio", sub = "Muelles en la tormenta, canales que frenan y rayos",
		ground = rgb(0x5a5e62), ground2 = rgb(0x44484c), groundMat = "Concrete", wall = rgb(0x6a6e72), rock = rgb(0x4e565e),
		sky = { clock = 15.2, bright = 2.9, exposure = 0.25, atm = rgb(0x9aa8bc), decay = rgb(0x5a6a82), density = 0.28, haze = 1.4, amb = rgb(0x8c98aa), out = rgb(0xc4d0e0), tint = rgb(0xf0f4fa) },
		grip = 0.8, pfx = "rain", hazard = "rayo", hazardName = "¡Tormenta! Esquiva los círculos" },
	{ id = "base", name = "Base Militar", sub = "Hangares, trincheras y bombardeos en línea",
		ground = rgb(0xc8b088), ground2 = rgb(0xa89068), groundMat = "Ground", wall = rgb(0x4a4a40), rock = rgb(0xb48c5c),
		sky = { clock = 12.5, atm = rgb(0xd6c69c), decay = rgb(0x7a6a48), density = 0.28, haze = 1.4, amb = rgb(0x7a6a48), out = rgb(0xc8b894), tint = rgb(0xfff4e0) },
		grip = 1, pfx = "dust", hazard = "bombardeo", hazardName = "¡Bombardeo! Sal de la línea" },
	{ id = "navidad", name = "Aldea Navideña", sub = "Pinos con luces, regalos gigantes y carámbanos", season = "navidad",
		ground = rgb(0xf2f6ff), ground2 = rgb(0xd8e4f4), groundMat = "Snow", wall = rgb(0xc03030), rock = rgb(0xe8f0ff),
		sky = { clock = 17.9, bright = 2.0, atm = rgb(0x8a9ac8), decay = rgb(0x3a4a78), density = 0.3, haze = 1.4, amb = rgb(0x7a8ab0), out = rgb(0xb8c4e8), tint = rgb(0xf4f0ff) },
		grip = 0.7, pfx = "snow", hazard = "hielo", hazardName = "¡Caen carámbanos! Esquiva las sombras" },
}

function Config.arenasOn()
	local t = {}
	for _, A in ipairs(Config.ARENAS) do
		if not A.season or Config.eventActive(A.season) then table.insert(t, A) end
	end
	return t
end

function Config.arenaById(id)
	for _, A in ipairs(Config.ARENAS) do
		if A.id == id then return A end
	end
	return Config.ARENAS[1]
end

-- Karts de carreras (mismos que la web: js/garage.js). stats de -2 a 3: vel, acc, giro, turbo.
Config.KARTS = {
	{ id = "velero", name = "Velero del Puerto", model = "kart", desc = "El kart del puerto: madera azul, timón y vela. Equilibrado en todo.", vel = 0, acc = 0, giro = 0, turbo = 0 },
	{ id = "raiz", name = "Raíz Veloz", model = "kart_bosque", desc = "Tallado en madera viva del Bosque Colgante. Arranca rápido y gira muy cerrado.", vel = -1, acc = 2, giro = 2, turbo = 0, price = 600 },
	{ id = "engranaje", name = "Engranaje Turbo", model = "kart_engranaje", desc = "Cobre y engranajes de la Ciudad. El más rápido en recta y con el mejor turbo, pero gira peor.", vel = 2, acc = -1, giro = -1, turbo = 2, price = 900 },
	{ id = "cristal", name = "Cristal de las Ruinas", model = "kart_ruinas", desc = "Paneles de cristal turquesa y arenisca de las Ruinas de Vidrio. Rápido y ágil.", vel = 1, acc = 1, giro = 1, turbo = -1, price = 1200 },
	{ id = "trineo", name = "Trineo del Glaciar", model = "kart_glaciar", desc = "Un trineo con motor del Glaciar del Eco. Sus derrapes sobre hielo cargan el turbo volando.", vel = 0, acc = 1, giro = 0, turbo = 3, price = 1300 },
	{ id = "concha", name = "Concha de Mareth", model = "kart_mareth", desc = "Caparazón marino con hélice de la ciudad sumergida. El que mejor acelera.", vel = 0, acc = 3, giro = 1, turbo = -1, price = 1400 },
	{ id = "obsidiana", name = "Obsidiana de Ignis", model = "kart_forja", desc = "Forjado en la lava de la Forja. Una bala en recta, pero pesado en las curvas.", vel = 3, acc = -1, giro = -2, turbo = 1, price = 1800 },
	{ id = "sombra", name = "Sombra de la Ciudadela", model = "kart_ciudadela", desc = "El kart de los villanos de la Ciudadela del Orden. Muy bueno en todo.", vel = 2, acc = 1, giro = 1, turbo = 1, price = 2400 },
	{ id = "abisal", name = "Rape Abisal", model = "kart_abisal", desc = "Pez de las profundidades con farolito propio. Gira como nadie y acelera ligero.", vel = 0, acc = 2, giro = 3, turbo = 1, price = 2800 },
	{ id = "reloj", name = "Cuerda de Relojería", model = "kart_reloj", desc = "Latón, engranajes y una llave gigante: cada derrape le da cuerda a su turbo.", vel = 1, acc = 1, giro = 1, turbo = 3, price = 3000 },
	{ id = "solar", name = "Carroza Solar", model = "kart_solar", desc = "Oro pulido y aletas de sol: el más completo de los karts que se compran.", vel = 2, acc = 2, giro = 1, turbo = 2, price = 3600 },
	{ id = "dragon", name = "Dragón de Ascuas", model = "kart_dragon", desc = "Un pequeño dragón con ruedas. Escupe un turbo enorme.", vel = 2, acc = 1, giro = 0, turbo = 3, price = 1600, lock = { text = "Gana 5 carreras", stat = "raceWins", n = 5 } },
	{ id = "espectro", name = "Espectro del Faro", model = "kart_espectro", desc = "El fantasma del viejo farero. Atraviesa las curvas como si no existieran.", vel = 1, acc = 2, giro = 3, turbo = 0, price = 1600, lock = { text = "Juega 5 carreras", stat = "races", n = 5 } },
	{ id = "ecos", name = "Carro Leyenda", model = "kart_ecos", desc = "La leyenda del circuito: mármol, oro y runas que brillan. El mejor kart que existe.", vel = 3, acc = 2, giro = 2, turbo = 2, price = 3000, lock = { text = "Termina 10 carreras", stat = "races", n = 10 } },
	{ id = "navidad", name = "Trineo de Regalos", model = "kart_navidad", desc = "Edición de Navidad: bastón de caramelo, acebo, cascabeles y regalos en la cola. Rápido y con mucho turbo.", vel = 2, acc = 2, giro = 2, turbo = 3, event = "navidad" },
}

function Config.kartById(id)
	for _, k in ipairs(Config.KARTS) do
		if k.id == id then return k end
	end
	return Config.KARTS[1]
end

-- ¿puede usar este kart? (los que tienen reto se ganan jugando y luego se compran)
function Config.kartOk(data, K)
	data = data or {}
	local owned = data.karts or {}
	if owned[K.id] or not K.price then
		if K.event then return owned[K.id] or Config.eventActive(K.event) end
		return true
	end
	return false
end

function Config.kartUnlocked(data, K)
	if not K.lock then return true end
	return ((data or {})[K.lock.stat] or 0) >= K.lock.n
end

Config.RACE = { LAPS = 3, RACERS = 6, MAXV = 27, ACC = 17, LOBBY = 12, RESULTS = 10, ORIGIN = Vector3.new(6000, 0, 0) }

-- objetos de las cajas de carreras (mismos que la web)
Config.RACE_ITEMS = {
	nitro = { name = "Nitro", icon = "»", color = Color3.fromRGB(255, 140, 40) },
	nitro3 = { name = "Triple nitro", icon = "»»»", color = Color3.fromRGB(255, 90, 30), uses = 3 },
	bomba = { name = "Bomba", icon = "•", color = Color3.fromRGB(60, 60, 70) },
	cohete = { name = "Cohete", icon = "»-", color = Color3.fromRGB(220, 60, 50) },
	guiado = { name = "Cohete teledirigido", icon = "(+)", color = Color3.fromRGB(160, 90, 230) },
	escudo = { name = "Burbuja escudo", icon = "( )", color = Color3.fromRGB(70, 160, 255) },
	rayo = { name = "Rayo", icon = "/\\/", color = Color3.fromRGB(255, 220, 40) },
	estrella = { name = "Estrella", icon = "*", color = Color3.fromRGB(255, 190, 40) },
}

-- lo que toca según el puesto: adelante, para defenderse; atrás, para remontar
function Config.rollRaceItem(place, n)
	local k = n > 1 and (place - 1) / (n - 1) or 0
	local w = { nitro = 3, escudo = 2.4 - k * 1.6, bomba = 3 - k * 1.4, cohete = 2.2, guiado = 0.2 + k * 3.2, nitro3 = 0.1 + k * 3, rayo = k > 0.55 and k * 1.1 or 0.04, estrella = 0.1 + k * 1.5 }
	local s = 0
	for _, v in pairs(w) do s += math.max(0, v) end
	local r = math.random() * s
	for id, v in pairs(w) do
		r -= math.max(0, v)
		if r <= 0 then return id end
	end
	return "nitro"
end

Config.KART_PARTS = {{cat = "llantas", id = "std", name = "Estándar", desc = "Las de fábrica.", cost = 0, add = {}, perk = {}, spark = 7000319}, {cat = "llantas", id = "agarre", name = "Agarre", desc = "+2 giro. Rozar las barandas casi no te frena. Chispas verdes.", cost = 400, add = {giro = 2}, perk = {wall = 0.35}, spark = 8060778}, {cat = "llantas", id = "todoterreno", name = "Todoterreno", desc = "+2 aceleración. El barro, el agua y las trampas te frenan la mitad. Chispas doradas.", cost = 450, add = {acc = 2}, perk = {trap = 0.5}, spark = 16765514}, {cat = "llantas", id = "hielo", name = "Clavos de hielo", desc = "+2 giro y +1 aceleración. No patinas en el hielo ni en el vidrio. Chispas de escarcha.", cost = 900, add = {giro = 2, acc = 1}, perk = {slide = 0.35, wall = 0.6}, lock = "glaciar", spark = 14218495}, {cat = "llantas", id = "oro", name = "Llantas de oro", desc = "+2 giro y +2 aceleración. Las barandas no te frenan y el derrape carga un 20 % más rápido. Chispas doradas.", cost = 1700, add = {giro = 2, acc = 2}, perk = {wall = 0.3, mini = 1.2}, spark = 16765514}, {cat = "llantas", id = "neon", name = "Llantas de neón", desc = "+3 giro y +1 aceleración. No patinas nunca y el derrape carga un 25 % más rápido. Chispas rosas.", cost = 2000, add = {giro = 3, acc = 1}, perk = {slide = 0.3, mini = 1.25, wall = 0.5}, spark = 16734936}, {cat = "llantas", id = "garras", name = "Garras de dragón", desc = "+3 giro y +1 turbo. El derrape carga un 30 % más rápido y las barandas no te frenan. Chispas de fuego.", cost = 1400, add = {giro = 3, turbo = 1}, perk = {mini = 1.3, wall = 0.3, trap = 0.7}, lock = "podium8", spark = 16740400}, {cat = "motor", id = "std", name = "Estándar", desc = "El de fábrica.", cost = 0, add = {}, perk = {}}, {cat = "motor", id = "vapor", name = "Caldera de vapor", desc = "+2 velocidad. Recupera la velocidad más rápido tras un golpe. Suena grave.", cost = 450, add = {vel = 2}, perk = {push = 1.35}}, {cat = "motor", id = "rayo", name = "Motor de rayo", desc = "+2 velocidad y +1 aceleración. Recupera la velocidad mucho más rápido. Zumba agudo.", cost = 1100, add = {vel = 2, acc = 1}, perk = {push = 1.6}}, {cat = "motor", id = "lava", name = "Corazón de lava", desc = "+3 velocidad. Los objetos te hacen girar menos tiempo. Ruge.", cost = 1500, add = {vel = 3}, perk = {hit = 0.6, push = 1.3}, lock = "wins3"}, {cat = "motor", id = "eco", name = "Motor del eco", desc = "+3 velocidad y +2 aceleración. Aguanta los golpes y se recupera al instante. Canta.", cost = 2600, add = {vel = 3, acc = 2}, perk = {hit = 0.6, push = 1.8}, lock = "alltracks"}, {cat = "motor", id = "solar", name = "Motor solar", desc = "+3 velocidad y +1 aceleración. Recupera la velocidad muy rápido tras un golpe. Brilla.", cost = 1900, add = {vel = 3, acc = 1}, perk = {push = 1.6}}, {cat = "motor", id = "cuantico", name = "Motor cuántico", desc = "+4 velocidad y +2 aceleración. Los golpes casi no te frenan y te recuperas al instante. Vibra.", cost = 3200, add = {vel = 4, acc = 2}, perk = {hit = 0.5, push = 2}}, {cat = "turbo", id = "std", name = "Estándar", desc = "El de fábrica.", cost = 0, add = {}, perk = {}, flame = 1}, {cat = "turbo", id = "doble", name = "Doble escape", desc = "+2 turbo. Las placas de impulso te lanzan más lejos. Llamas más largas.", cost = 450, add = {turbo = 2}, perk = {pad = 1.3}, flame = 1.3}, {cat = "turbo", id = "cristal", name = "Turbo de cristal", desc = "+3 turbo. Placas de impulso y turbos mucho más largos. Llamas enormes.", cost = 1100, add = {turbo = 3}, perk = {pad = 1.5}, flame = 1.6}, {cat = "turbo", id = "nitro", name = "Nitro infinito", desc = "+4 turbo y +1 velocidad. Cada turbo va más rápido. Un cohete.", cost = 2000, add = {turbo = 4, vel = 1}, perk = {pad = 1.6, kick = 1.06}, lock = "five", flame = 2}, {cat = "turbo", id = "plasma", name = "Turbo de plasma", desc = "+4 turbo. Placas de impulso larguísimas y cada turbo va más rápido. Llamas celestes.", cost = 2400, add = {turbo = 4}, perk = {pad = 1.7, kick = 1.05}, flame = 1.9}, {cat = "turbo", id = "arcoiris", name = "Turbo arcoíris", desc = "+5 turbo y +1 velocidad. El turbo más potente que existe. Llamas de colores.", cost = 3600, add = {turbo = 5, vel = 1}, perk = {pad = 1.8, kick = 1.08}, flame = 2.4}}

Config.PART_CATS = { { id = "llantas", name = "Llantas" }, { id = "motor", name = "Motor" }, { id = "turbo", name = "Turbo" } }
-- retos de las piezas bloqueadas (mismos que la web, contados en Roblox)
Config.PART_LOCKS = {
	glaciar = { text = "Juega 3 carreras", stat = "races", n = 3 },
	five = { text = "Juega 5 carreras", stat = "races", n = 5 },
	wins3 = { text = "Gana 3 carreras", stat = "raceWins", n = 3 },
	podium8 = { text = "Sube al podio 8 veces", stat = "podiums", n = 8 },
	alltracks = { text = "Juega 13 carreras", stat = "races", n = 13 },
}

function Config.partById(cat, id)
	for _, p in ipairs(Config.KART_PARTS) do
		if p.cat == cat and p.id == id then return p end
	end
	for _, p in ipairs(Config.KART_PARTS) do
		if p.cat == cat then return p end
	end
end

function Config.partUnlocked(data, p)
	if not p.lock then return true end
	local L = Config.PART_LOCKS[p.lock]
	return not L or ((data or {})[L.stat] or 0) >= L.n
end

-- estadísticas finales del kart con sus piezas puestas (data.kparts = { llantas = id, ... })
function Config.kartStats(K, kparts)
	local s = { vel = K.vel, acc = K.acc, giro = K.giro, turbo = K.turbo }
	local perk = {}
	local look = {}
	for _, c in ipairs(Config.PART_CATS) do
		local p = Config.partById(c.id, kparts and kparts[c.id] or "std")
		for k, v in pairs(p.add) do s[k] = (s[k] or 0) + v end
		for k, v in pairs(p.perk) do perk[k] = v end
		if p.spark then look.spark = p.spark end
		if p.flame then look.flame = p.flame end
	end
	return s, perk, look
end

-- taller de Destrucción: mejoras por vehículo (tres niveles cada una), como en la web
Config.UPGRADES = {
	{ id = "blindaje", name = "Blindaje", desc = "+12 % de vida por nivel · placas remachadas", cost = { 300, 650, 1100 } },
	{ id = "motor", name = "Motor", desc = "+5 % de velocidad y aceleración · escapes", cost = { 300, 650, 1100 } },
	{ id = "embestida", name = "Embestida", desc = "+15 % de daño al chocar · púas de embestir", cost = { 250, 550, 950 } },
}

function Config.withUpgrades(V, up)
	up = up or {}
	local b, m, e = up.blindaje or 0, up.motor or 0, up.embestida or 0
	local out = table.clone(V)
	out.hp = math.floor(V.hp * (1 + 0.12 * b) + 0.5)
	out.spd = V.spd * (1 + 0.05 * m)
	out.acc = V.acc * (1 + 0.05 * m)
	out.ram = V.ram * (1 + 0.15 * e)
	out.up = { b, m, e }
	return out
end

return Config
