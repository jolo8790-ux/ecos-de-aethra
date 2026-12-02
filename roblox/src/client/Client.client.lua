-- Junkyard: cliente. Maneja el vehículo propio, disparos, pantalla (vida,
-- arma, tiempo, avisos), el garaje para elegir vehículo y los efectos de golpes y explosiones.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local ContextActionService = game:GetService("ContextActionService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local plr = Players.LocalPlayer
local Shared = ReplicatedStorage:WaitForChild("Aethra")
local Config = require(Shared:WaitForChild("Config"))
local Drive = require(Shared:WaitForChild("Drive"))
local Fx = require(Shared:WaitForChild("Fx"))
local R = Shared:WaitForChild("Remotes")
local camera = workspace.CurrentCamera

local GOLD = Color3.fromRGB(255, 205, 90)
local INK = Color3.fromRGB(18, 16, 30)

-- ---------- interfaz ----------
local gui = Instance.new("ScreenGui")
gui.Name = "AethraHUD"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.Parent = plr:WaitForChild("PlayerGui")

local function corner(p, r)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, r or 10)
	c.Parent = p
	return c
end
local function stroke(p, col, th)
	local s = Instance.new("UIStroke")
	s.Color = col or GOLD
	s.Thickness = th or 2
	s.Transparency = 0.2
	s.Parent = p
	return s
end
local function label(parent, props)
	local t = Instance.new("TextLabel")
	t.BackgroundTransparency = 1
	t.Font = Enum.Font.GothamBold
	t.TextColor3 = Color3.new(1, 1, 1)
	t.TextStrokeTransparency = 0.5
	for k, v in pairs(props) do
		t[k] = v
	end
	t.Parent = parent
	return t
end
local function panel(parent, props)
	local f = Instance.new("Frame")
	f.BackgroundColor3 = INK
	f.BackgroundTransparency = 0.25
	f.BorderSizePixel = 0
	for k, v in pairs(props) do
		f[k] = v
	end
	f.Parent = parent
	corner(f, 12)
	return f
end

-- tiempo y nombre de la arena
local top = panel(gui, { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 10), Size = UDim2.fromOffset(240, 62) })
stroke(top)
local timerL = label(top, { Size = UDim2.new(1, 0, 0, 34), Position = UDim2.fromOffset(0, 4), Text = "3:00", TextSize = 30, Font = Enum.Font.GothamBlack, TextColor3 = GOLD })
local arenaL = label(top, { Size = UDim2.new(1, 0, 0, 18), Position = UDim2.fromOffset(0, 38), Text = "", TextSize = 14, TextColor3 = Color3.fromRGB(230, 215, 190) })
local function arenaName()
	arenaL.Text = Config.arenaById(Shared:GetAttribute("Arena") or "chatarreria").name
end
Shared:GetAttributeChangedSignal("Arena"):Connect(arenaName)
arenaName()

-- vida
local hpBox = panel(gui, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 16, 1, -16), Size = UDim2.fromOffset(300, 64) })
stroke(hpBox)
local vName = label(hpBox, { Size = UDim2.new(1, -20, 0, 20), Position = UDim2.fromOffset(12, 6), Text = "", TextSize = 16, TextXAlignment = Enum.TextXAlignment.Left })
local hpBar = Instance.new("Frame")
hpBar.BackgroundColor3 = Color3.fromRGB(40, 24, 24)
hpBar.BorderSizePixel = 0
hpBar.Position = UDim2.fromOffset(12, 32)
hpBar.Size = UDim2.new(1, -24, 0, 20)
hpBar.Parent = hpBox
corner(hpBar, 6)
local hpFill = Instance.new("Frame")
hpFill.BackgroundColor3 = Color3.fromRGB(90, 220, 90)
hpFill.BorderSizePixel = 0
hpFill.Size = UDim2.fromScale(1, 1)
hpFill.Parent = hpBar
corner(hpFill, 6)
local hpText = label(hpBar, { Size = UDim2.fromScale(1, 1), Text = "", TextSize = 14, ZIndex = 2 })

-- arma
local wBox = panel(gui, { AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -16, 1, -16), Size = UDim2.fromOffset(250, 76) })
stroke(wBox)
local wIcon = label(wBox, { Size = UDim2.fromOffset(60, 60), Position = UDim2.fromOffset(8, 8), Text = "", TextScaled = true, Font = Enum.Font.GothamBlack, TextColor3 = GOLD })
local wName = label(wBox, { Size = UDim2.new(1, -80, 0, 24), Position = UDim2.fromOffset(72, 10), Text = "Sin arma", TextSize = 17, TextXAlignment = Enum.TextXAlignment.Left })
local wHint = label(wBox, { Size = UDim2.new(1, -80, 0, 20), Position = UDim2.fromOffset(72, 38), Text = "Busca una caja", TextSize = 13, TextColor3 = Color3.fromRGB(200, 190, 170), TextXAlignment = Enum.TextXAlignment.Left })

-- avisos al centro y destrozos a la derecha
local notice = label(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, 0, 0, 215), Size = UDim2.fromOffset(600, 50), Text = "", TextSize = 30, Font = Enum.Font.GothamBlack, TextColor3 = GOLD, TextTransparency = 1, TextStrokeTransparency = 1 })
local feed = Instance.new("Frame")
feed.BackgroundTransparency = 1
feed.AnchorPoint = Vector2.new(1, 0)
feed.Position = UDim2.new(1, -16, 0, 140)
feed.Size = UDim2.fromOffset(360, 200)
feed.Parent = gui
local fl = Instance.new("UIListLayout")
fl.HorizontalAlignment = Enum.HorizontalAlignment.Right
fl.Padding = UDim.new(0, 4)
fl.Parent = feed

-- golpe: borde rojo
local hitFx = Instance.new("Frame")
hitFx.Size = UDim2.fromScale(1, 1)
hitFx.BackgroundTransparency = 1
hitFx.BorderSizePixel = 0
hitFx.ZIndex = 0
hitFx.Parent = gui
local hitStroke = Instance.new("UIStroke")
hitStroke.Color = Color3.fromRGB(255, 40, 30)
hitStroke.Thickness = 40
hitStroke.Transparency = 1
hitStroke.Parent = hitFx

-- fin de ronda
local endBox = panel(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.45), Size = UDim2.fromOffset(460, 170), Visible = false })
stroke(endBox, GOLD, 3)
label(endBox, { Size = UDim2.new(1, 0, 0, 40), Position = UDim2.fromOffset(0, 14), Text = "FIN DE LA RONDA", TextSize = 30, Font = Enum.Font.GothamBlack, TextColor3 = GOLD })
local endWin = label(endBox, { Size = UDim2.new(1, -20, 0, 34), Position = UDim2.fromOffset(10, 64), Text = "", TextSize = 24 })
local endNext = label(endBox, { Size = UDim2.new(1, 0, 0, 24), Position = UDim2.fromOffset(0, 116), Text = "", TextSize = 16, TextColor3 = Color3.fromRGB(210, 200, 180) })

notice.RichText = true
notice.Size = UDim2.fromOffset(700, 84)
notice.TextWrapped = true
local function showNotice(text, color)
	-- con dos líneas: título grande y debajo la explicación (por ejemplo, qué hace el arma)
	local title, sub = string.match(text, "^(.-)\n(.*)$")
	if title then
		notice.Text = title .. '\n<font size="18" face="Gotham" weight="medium" color="#FFFFFF">' .. sub .. "</font>"
	else
		notice.Text = text
	end
	notice.TextColor3 = color or GOLD
	notice.TextTransparency = 0
	notice.TextStrokeTransparency = 0.4
	local tw = TweenService:Create(notice, TweenInfo.new(1.4, Enum.EasingStyle.Quad, Enum.EasingDirection.In, 0, false, title and 2.6 or 1.2), { TextTransparency = 1, TextStrokeTransparency = 1 })
	tw:Play()
end

local function addFeed(text)
	local l = label(feed, { Size = UDim2.fromOffset(360, 24), Text = text, TextSize = 15, TextXAlignment = Enum.TextXAlignment.Right })
	task.delay(6, function()
		l:Destroy()
	end)
	local items = {}
	for _, c in ipairs(feed:GetChildren()) do
		if c:IsA("TextLabel") then table.insert(items, c) end
	end
	if #items > 6 then items[1]:Destroy() end
end

-- ---------- garaje ----------
local HttpService = game:GetService("HttpService")
local garageBtn = Instance.new("TextButton")
garageBtn.Text = "Garaje"
garageBtn.Font = Enum.Font.GothamBold
garageBtn.TextSize = 18
garageBtn.TextColor3 = INK
garageBtn.BackgroundColor3 = GOLD
garageBtn.Size = UDim2.fromOffset(120, 40)
garageBtn.AnchorPoint = Vector2.new(1, 0)
garageBtn.Position = UDim2.new(1, -16, 0, 68)
garageBtn.Parent = gui
corner(garageBtn, 10)
local ecosL = label(gui, { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 112), Size = UDim2.fromOffset(200, 24), Text = "", TextSize = 16, TextColor3 = GOLD, TextXAlignment = Enum.TextXAlignment.Right })

local garage = panel(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.new(0.9, 0, 0.84, 0), Visible = false, BackgroundTransparency = 0.06 })
garage.ZIndex = 10
local gsz = Instance.new("UISizeConstraint")
gsz.MaxSize = Vector2.new(1100, 640)
gsz.Parent = garage
-- en pantallas chicas (celulares) las tarjetas se achican
local gScale = Instance.new("UIScale")
gScale.Parent = garage
local function fitScale()
	local y = camera.ViewportSize.Y
	local k = math.clamp(y / 760, 0.55, 1)
	gScale.Scale = k
	garage.Size = UDim2.fromScale(0.9 / k, 0.84 / k)
end
camera:GetPropertyChangedSignal("ViewportSize"):Connect(fitScale)
fitScale()
stroke(garage, GOLD, 3)
label(garage, { Size = UDim2.new(1, -140, 0, 40), Position = UDim2.fromOffset(16, 10), Text = "GARAJE", TextSize = 26, Font = Enum.Font.GothamBlack, TextColor3 = GOLD, TextXAlignment = Enum.TextXAlignment.Left })
local gEcos = label(garage, { Size = UDim2.new(0, 260, 0, 40), Position = UDim2.new(0.5, -130, 0, 10), Text = "", TextSize = 18, TextColor3 = GOLD })
local closeBtn = Instance.new("TextButton")
closeBtn.Text = "Cerrar"
closeBtn.Font = Enum.Font.GothamBold
closeBtn.TextSize = 16
closeBtn.TextColor3 = Color3.new(1, 1, 1)
closeBtn.BackgroundColor3 = Color3.fromRGB(70, 60, 90)
closeBtn.Size = UDim2.fromOffset(100, 34)
closeBtn.AnchorPoint = Vector2.new(1, 0)
closeBtn.Position = UDim2.new(1, -12, 0, 12)
closeBtn.Parent = garage
corner(closeBtn, 8)
local cards = Instance.new("ScrollingFrame")
cards.BackgroundTransparency = 1
cards.BorderSizePixel = 0
cards.Position = UDim2.fromOffset(16, 58)
cards.Size = UDim2.new(1, -32, 1, -70)
cards.ScrollBarThickness = 8
cards.AutomaticCanvasSize = Enum.AutomaticSize.Y
cards.CanvasSize = UDim2.new()
cards.Parent = garage
local grid = Instance.new("UIGridLayout")
grid.CellSize = UDim2.fromOffset(250, 410)
grid.CellPadding = UDim2.fromOffset(12, 12)
grid.Parent = cards

local function myData()
	local owned = {}
	pcall(function() owned = HttpService:JSONDecode(plr:GetAttribute("Owned") or "{}") end)
	return { owned = owned, kills = plr:GetAttribute("Kills") or 0, wins = plr:GetAttribute("Wins") or 0, games = plr:GetAttribute("Games") or 0, ecos = plr:GetAttribute("Ecos") or 0 }
end

local function button(parent, text, y, bg, fg)
	local b = Instance.new("TextButton")
	b.Text = text
	b.Font = Enum.Font.GothamBold
	b.TextSize = 14
	b.TextColor3 = fg or INK
	b.BackgroundColor3 = bg or GOLD
	b.AnchorPoint = Vector2.new(0.5, 1)
	b.Position = UDim2.new(0.5, 0, 1, y)
	b.Size = UDim2.new(1, -16, 0, 30)
	b.Parent = parent
	corner(b, 8)
	return b
end

local statBar = function(parent, y, name, frac)
	label(parent, { Size = UDim2.new(0.42, 0, 0, 16), Position = UDim2.new(0, 8, 0, y), Text = name, TextSize = 12, TextXAlignment = Enum.TextXAlignment.Left, TextColor3 = Color3.fromRGB(210, 200, 180) })
	local bg = Instance.new("Frame")
	bg.BackgroundColor3 = Color3.fromRGB(50, 44, 60)
	bg.BorderSizePixel = 0
	bg.Position = UDim2.new(0.45, 0, 0, y + 4)
	bg.Size = UDim2.new(0.5, 0, 0, 8)
	bg.Parent = parent
	corner(bg, 4)
	local f = Instance.new("Frame")
	f.BackgroundColor3 = GOLD
	f.BorderSizePixel = 0
	f.Size = UDim2.fromScale(math.clamp(frac, 0.05, 1), 1)
	f.Parent = bg
	corner(f, 4)
end

local cardRefs = {}
local function refreshGarage()
	local d = myData()
	local choice = plr:GetAttribute("Choice") or "monstruo"
	ecosL.Text = "Monedas: " .. d.ecos
	gEcos.Text = "Tus monedas: " .. d.ecos
	for _, V in ipairs(Config.VEHICLES) do
		local c = cardRefs[V.id]
		if c then
			local ok = Config.vehicleOk(d, V)
			c.stroke.Color = V.id == choice and GOLD or Color3.fromRGB(90, 80, 110)
			c.use.Visible = ok
			c.next.Visible = ok
			c.buy.Visible = not ok and V.price ~= nil
			c.lock.Visible = not ok and V.price == nil
			if V.price then c.buy.Text = "Comprar · " .. V.price .. " monedas" end
			if V.lock then
				c.lock.Text = V.lock.text .. "  (" .. math.min(d[V.lock.stat] or 0, V.lock.n) .. "/" .. V.lock.n .. ")"
			elseif V.event then
				c.lock.Text = "Solo durante la Navidad"
			end
			local up = {}
			pcall(function() up = HttpService:JSONDecode(plr:GetAttribute("Up") or "{}")[V.id] or {} end)
			for _, U in ipairs(Config.UPGRADES) do
				local b = c.ups[U.id]
				local lvl = up[U.id] or 0
				b.Visible = ok
				b.Text = U.name .. "  " .. string.rep("■", lvl) .. string.rep("□", 3 - lvl) .. (lvl < 3 and ("  ·  " .. U.cost[lvl + 1] .. " monedas") or "  ·  al máximo")
				b.BackgroundColor3 = lvl >= 3 and Color3.fromRGB(60, 60, 70) or Color3.fromRGB(70, 110, 70)
			end
		end
	end
end

for _, V in ipairs(Config.VEHICLES) do
	local c = Instance.new("Frame")
	c.BackgroundColor3 = Color3.fromRGB(40, 34, 56)
	c.BorderSizePixel = 0
	c.Parent = cards
	corner(c, 10)
	local st = stroke(c, Color3.fromRGB(90, 80, 110), 2)
	local sw = Instance.new("Frame")
	sw.BackgroundColor3 = V.color
	sw.BorderSizePixel = 0
	sw.Position = UDim2.fromOffset(8, 8)
	sw.Size = UDim2.new(1, -16, 0, 8)
	sw.Parent = c
	corner(sw, 4)
	label(c, { Size = UDim2.new(1, -16, 0, 22), Position = UDim2.fromOffset(8, 20), Text = V.name, TextSize = 16, Font = Enum.Font.GothamBlack, TextScaled = true })
	label(c, { Size = UDim2.new(1, -16, 0, 56), Position = UDim2.fromOffset(8, 46), Text = V.desc, TextSize = 12, TextWrapped = true, Font = Enum.Font.Gotham, TextColor3 = Color3.fromRGB(215, 205, 190), TextYAlignment = Enum.TextYAlignment.Top })
	statBar(c, 106, "Vida", V.hp / 225)
	statBar(c, 124, "Velocidad", V.spd / 34.5)
	statBar(c, 142, "Embestida", V.ram / 2.4)
	label(c, { Size = UDim2.new(1, -16, 0, 34), Position = UDim2.fromOffset(8, 162), Text = "Especial: " .. V.special.name, TextSize = 13, TextWrapped = true, TextColor3 = GOLD, TextYAlignment = Enum.TextYAlignment.Top })
	if V.perk then
		label(c, { Size = UDim2.new(1, -16, 0, 18), Position = UDim2.fromOffset(8, 196), Text = "Ventaja: " .. V.perk, TextSize = 12, TextColor3 = Color3.fromRGB(150, 220, 255) })
	end
	-- taller: tres mejoras con su nivel
	local ups = {}
	for k, U in ipairs(Config.UPGRADES) do
		local ub = Instance.new("TextButton")
		ub.Font = Enum.Font.GothamBold
		ub.TextSize = 12
		ub.TextColor3 = Color3.new(1, 1, 1)
		ub.BackgroundColor3 = Color3.fromRGB(70, 90, 70)
		ub.Position = UDim2.new(0, 8, 0, 214 + (k - 1) * 30)
		ub.Size = UDim2.new(1, -16, 0, 26)
		ub.Parent = c
		corner(ub, 6)
		ups[U.id] = ub
		ub.MouseButton1Click:Connect(function() R.Upgrade:FireServer(V.id, U.id) end)
	end
	local use = button(c, "Usar ahora", -46)
	local nxt = button(c, "Próxima vida", -10, Color3.fromRGB(80, 70, 104), Color3.new(1, 1, 1))
	local buy = button(c, "Comprar", -10, Color3.fromRGB(90, 200, 120))
	local lock = label(c, { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -10), Size = UDim2.new(1, -16, 0, 50), Text = "", TextSize = 13, TextWrapped = true, TextColor3 = Color3.fromRGB(230, 170, 150) })
	cardRefs[V.id] = { stroke = st, use = use, next = nxt, buy = buy, lock = lock, ups = ups }
	local function pick(now)
		R.Choose:FireServer(V.id, now)
		garage.Visible = false
		showNotice(now and ("¡" .. V.name .. "!") or ("Próxima vida: " .. V.name))
	end
	use.MouseButton1Click:Connect(function() pick(true) end)
	nxt.MouseButton1Click:Connect(function() pick(false) end)
	buy.MouseButton1Click:Connect(function() R.Buy:FireServer(V.id) end)
end
for _, a in ipairs({ "Owned", "Ecos", "Kills", "Wins", "Games", "Choice", "Up" }) do
	plr:GetAttributeChangedSignal(a):Connect(refreshGarage)
end
refreshGarage()
garageBtn.MouseButton1Click:Connect(function()
	refreshGarage()
	garage.Visible = not garage.Visible
end)
closeBtn.MouseButton1Click:Connect(function()
	garage.Visible = false
end)

-- ---------- vehículo propio ----------
local function myVehicle()
	local char = plr.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local seat = hum and hum.SeatPart
	if seat and seat:IsA("VehicleSeat") then
		local m = seat.Parent
		if m and m:GetAttribute("VehicleId") then return m, seat end
	end
	return nil
end

-- disparo: F, el gatillo del mando o el botón táctil
local function fireAction(_, st)
	if st == Enum.UserInputState.Begin then
		R.Fire:FireServer()
	end
	return Enum.ContextActionResult.Pass
end
-- solo con una tecla pensada para eso: F (o el gatillo del mando / el botón táctil). Ni el clic ni la E, que se tocan sin querer
ContextActionService:BindAction("AethraDisparar", fireAction, true, Enum.KeyCode.F, Enum.KeyCode.ButtonR2)
ContextActionService:SetTitle("AethraDisparar", "Usar")
ContextActionService:SetPosition("AethraDisparar", UDim2.new(1, -150, 1, -190))
-- derrape (espacio, shift, L2 o el botón táctil); el salto no saca al piloto del vehículo
local drifting = false
ContextActionService:BindActionAtPriority("AethraNoSaltar", function(_, st)
	if myVehicle() then
		drifting = st == Enum.UserInputState.Begin
		return Enum.ContextActionResult.Sink
	end
	return Enum.ContextActionResult.Pass
end, false, Enum.ContextActionPriority.High.Value, Enum.KeyCode.Space, Enum.KeyCode.ButtonA, Enum.KeyCode.LeftShift, Enum.KeyCode.ButtonL2)
ContextActionService:BindAction("AethraDerrape", function(_, st)
	drifting = st == Enum.UserInputState.Begin
	return Enum.ContextActionResult.Pass
end, true)
ContextActionService:SetTitle("AethraDerrape", "Derrape")
ContextActionService:SetPosition("AethraDerrape", UDim2.new(1, -230, 1, -120))

R.Knock.OnClientEvent:Connect(function(impulse)
	local m = myVehicle()
	if m and m.PrimaryPart then
		m.PrimaryPart:ApplyImpulse(impulse * m.PrimaryPart.AssemblyMass)
	end
end)

local shake = 0
R.Hit.OnClientEvent:Connect(function(amount)
	hitStroke.Transparency = 0.35
	TweenService:Create(hitStroke, TweenInfo.new(0.5), { Transparency = 1 }):Play()
	shake = math.max(shake, math.clamp(amount / 30, 0.1, 1))
end)
R.Boom.OnClientEvent:Connect(function(pos, radius, kind)
	local d = (camera.CFrame.Position - pos).Magnitude
	if d < radius * 5 then shake = math.max(shake, math.clamp(1 - d / (radius * 5), 0, 0.8)) end
	if d < 900 then
		if kind == "aplastamonstruo" or kind == "terremoto" then
			Fx.slam(pos, radius)
			Fx.explosion(pos, radius * 0.35, kind)
		else
			Fx.explosion(pos, radius, kind)
		end
	end
end)

-- marcador de impacto: una X en el centro y el daño que hiciste flotando sobre el rival
local hitMark = Instance.new("Frame")
hitMark.AnchorPoint = Vector2.new(0.5, 0.5)
hitMark.Position = UDim2.fromScale(0.5, 0.45)
hitMark.Size = UDim2.fromOffset(34, 34)
hitMark.BackgroundTransparency = 1
hitMark.Visible = false
hitMark.ZIndex = 8
hitMark.Parent = gui
for i = 0, 1 do
	local bar = Instance.new("Frame")
	bar.AnchorPoint = Vector2.new(0.5, 0.5)
	bar.Position = UDim2.fromScale(0.5, 0.5)
	bar.Size = UDim2.fromOffset(4, 34)
	bar.Rotation = i == 0 and 45 or -45
	bar.BorderSizePixel = 0
	bar.BackgroundColor3 = Color3.new(1, 1, 1)
	bar.ZIndex = 8
	bar.Parent = hitMark
end
local hitMarkT = 0
-- número de daño sobre el rival; los golpes seguidos al mismo rival se suman en un solo número
local dealtLabels = setmetatable({}, { __mode = "k" })
local function showDealt(pos, amount, killed, target)
	hitMarkT = os.clock()
	hitMark.Visible = true
	for _, b in ipairs(hitMark:GetChildren()) do b.BackgroundColor3 = killed and Color3.fromRGB(255, 60, 40) or Color3.new(1, 1, 1) end
	hitMark.Size = UDim2.fromOffset(killed and 54 or 40, killed and 54 or 40)
	TweenService:Create(hitMark, TweenInfo.new(0.15), { Size = UDim2.fromOffset(28, 28) }):Play()
	task.delay(0.25, function()
		if os.clock() - hitMarkT >= 0.24 then hitMark.Visible = false end
	end)
	local e = target and dealtLabels[target]
	if e and e.g.Parent and not killed and os.clock() - e.t < 0.7 then
		e.sum += amount
		e.t = os.clock()
		e.label.Text = "-" .. math.floor(e.sum + 0.5)
		e.label.TextColor3 = e.sum >= 20 and Color3.fromRGB(255, 190, 60) or Color3.new(1, 1, 1)
		e.label.TextTransparency = 0
		e.label.TextStrokeTransparency = 0.2
		e.g.StudsOffsetWorldSpace = Vector3.new(0, 7, 0)
		e.g.Size = UDim2.fromOffset(110, 42)
		TweenService:Create(e.g, TweenInfo.new(0.15), { Size = UDim2.fromOffset(90, 34) }):Play()
		return
	end
	local g = Instance.new("BillboardGui")
	g.Size = UDim2.fromOffset(90, 34)
	g.AlwaysOnTop = true
	g.StudsOffsetWorldSpace = Vector3.new(0, 7, 0)
	if target and target.PrimaryPart then
		g.Adornee = target.PrimaryPart
	else
		local a = Instance.new("Part")
		a.Anchored = true
		a.CanCollide = false
		a.CanQuery = false
		a.CanTouch = false
		a.Transparency = 1
		a.Size = Vector3.one * 0.2
		a.Position = pos
		a.Parent = workspace
		g.Adornee = a
		game:GetService("Debris"):AddItem(a, 3)
	end
	local t = Instance.new("TextLabel")
	t.Size = UDim2.fromScale(1, 1)
	t.BackgroundTransparency = 1
	t.Font = Enum.Font.GothamBlack
	t.TextScaled = true
	t.Text = killed and "DESTRUIDO" or ("-" .. math.floor(amount + 0.5))
	t.TextColor3 = killed and Color3.fromRGB(255, 70, 50) or (amount >= 20 and Color3.fromRGB(255, 190, 60) or Color3.new(1, 1, 1))
	t.TextStrokeTransparency = 0.2
	t.Parent = g
	g.Parent = workspace:FindFirstChild("FxLocal") or workspace
	local entry = { g = g, label = t, sum = amount, t = os.clock() }
	if target and not killed then dealtLabels[target] = entry end
	-- se desvanece cuando dejan de llegar golpes
	task.spawn(function()
		while g.Parent do
			task.wait(0.1)
			local idle = os.clock() - entry.t
			if idle > 0.7 then
				TweenService:Create(g, TweenInfo.new(0.6, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { StudsOffsetWorldSpace = Vector3.new(0, 13, 0) }):Play()
				TweenService:Create(t, TweenInfo.new(0.6, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { TextTransparency = 1, TextStrokeTransparency = 1 }):Play()
				task.wait(0.65)
				if os.clock() - entry.t > 0.7 then
					g:Destroy()
					if target and dealtLabels[target] == entry then dealtLabels[target] = nil end
				end
			end
		end
	end)
end

R.Fx.OnClientEvent:Connect(function(kind, a, b, c, d, e)
	if kind == "mg" then
		-- a = boca del cañón (CFrame), b = impacto, c = normal, d = le dio a un vehículo, e = chocó con algo
		local from = a.Position
		if (camera.CFrame.Position - from).Magnitude > 700 then return end
		Fx.muzzle(a)
		if math.random() < 0.6 then Fx.casing(a * CFrame.new(0, 0.4, 1.6)) end
		Fx.tracer(from, b)
		if e then
			local dt = (b - from).Magnitude / 1100
			task.delay(dt, function() Fx.impact(b, c, d) end)
		end
	elseif kind == "bolt" then
		Fx.bolt(a, b, c)
	elseif kind == "dealt" then
		showDealt(a, b, c, d)
	elseif kind == "repair" then
		Fx.repair(a, b)
	elseif kind == "burn" then
		Fx.burn(a)
	elseif kind == "saw" then
		Fx.saws(a, b)
	elseif kind == "jump" then
		Fx.jump(a)
	elseif kind == "chunks" then
		if a and a.PrimaryPart and (a.PrimaryPart.Position - camera.CFrame.Position).Magnitude < 500 then Fx.chunks(a, b) end
	elseif kind == "wreck" then
		Fx.wreck(a)
	elseif kind == "boxbreak" then
		if (camera.CFrame.Position - a).Magnitude < 500 then Fx.boxBreak(a) end
	end
end)

-- cohetes, misiles y bombas: el servidor los mueve, aquí se les pone fuego, humo y estela
local function watchFx(f)
	local function dress(p)
		if p:IsA("BasePart") and p:GetAttribute("Proj") then
			Fx.dressProjectile(p)
			local o = p:GetAttribute("Proj") == "misil" and p:WaitForChild("Objetivo", 0.5)
			if o and o.Value then
				local m = myVehicle()
				if m and o.Value:IsDescendantOf(m) then
					showNotice("¡Misil fijado en ti!")
				end
				local g = Fx.lockOn(o.Value, 7)
				p.AncestryChanged:Connect(function()
					if not p.Parent and g then g:Destroy() end
				end)
			end
		end
	end
	for _, p in ipairs(f:GetChildren()) do task.spawn(dress, p) end
	f.ChildAdded:Connect(function(p) task.spawn(dress, p) end)
end
task.spawn(function()
	watchFx(workspace:WaitForChild("AethraFX"))
end)
R.Notice.OnClientEvent:Connect(function(text)
	showNotice(text)
end)
R.Feed.OnClientEvent:Connect(addFeed)

local phase, roundEnd = Shared:GetAttribute("Phase") or "play", Shared:GetAttribute("RoundEnd") or 0
R.Round.OnClientEvent:Connect(function(ph, t, winner, kills)
	phase, roundEnd = ph, t
	if plr:GetAttribute("Mode") == "race" then
		endBox.Visible = false
		return
	end
	if ph == "pause" then
		endBox.Visible = true
		endWin.Text = "Ganó " .. tostring(winner) .. " con " .. tostring(kills or 0) .. " destrozos"
	else
		endBox.Visible = false
		local A = Config.arenaById(Shared:GetAttribute("Arena") or "chatarreria")
		showNotice(A.name .. " · ¡A destrozar!")
	end
end)

-- ---------- bucle ----------
local lastWeapon = ""
RunService.RenderStepped:Connect(function(dt)
	local m, seat = myVehicle()
	if m and seat then
		-- teclado directo (más fiable que el asiento) y, si no, lo que dé el asiento (mando / táctil)
		local th, st = seat.ThrottleFloat, seat.SteerFloat
		if not UserInputService:GetFocusedTextBox() then
			local K = Enum.KeyCode
			local kth = (UserInputService:IsKeyDown(K.W) or UserInputService:IsKeyDown(K.Up)) and 1 or 0
			kth -= (UserInputService:IsKeyDown(K.S) or UserInputService:IsKeyDown(K.Down)) and 1 or 0
			local kst = (UserInputService:IsKeyDown(K.D) or UserInputService:IsKeyDown(K.Right)) and 1 or 0
			kst -= (UserInputService:IsKeyDown(K.A) or UserInputService:IsKeyDown(K.Left)) and 1 or 0
			if kth ~= 0 then th = kth end
			if kst ~= 0 then st = kst end
		end
		-- solo en Studio: manejo de prueba desde la consola o con piloto automático (para probar sin teclado)
		if RunService:IsStudio() then
			if plr:GetAttribute("PruebaAuto") then
				th, st = plr:GetAttribute("AutoTh") or 0, plr:GetAttribute("AutoSt") or 0
			elseif plr:GetAttribute("PruebaTh") then
				th, st = plr:GetAttribute("PruebaTh"), plr:GetAttribute("PruebaSt") or 0
			end
		end
		Drive.apply(m, th, st, dt, drifting)
		local myTag = m.PrimaryPart and m.PrimaryPart:FindFirstChild("Tag")
		if myTag and myTag.Enabled then myTag.Enabled = false end -- tu propia vida ya está abajo en pantalla
		local hp, mx = m:GetAttribute("HP") or 0, m:GetAttribute("MaxHP") or 1
		local f = math.clamp(hp / mx, 0, 1)
		hpFill.Size = UDim2.fromScale(f, 1)
		hpFill.BackgroundColor3 = f > 0.5 and Color3.fromRGB(90, 220, 90) or (f > 0.25 and Color3.fromRGB(240, 200, 60) or Color3.fromRGB(235, 70, 60))
		hpText.Text = math.ceil(hp) .. " / " .. mx
		vName.Text = Config.vehicleById(m:GetAttribute("VehicleId")).name
		local w = m:GetAttribute("Weapon") or ""
		if w ~= lastWeapon then
			lastWeapon = w
			if w == "" then
				wIcon.Text = ""
				wName.Text = "Sin arma"
			else
				local W = Config.WEAPONS[w]
				wIcon.Text = W.icon
				wName.Text = w == "especial" and Config.vehicleById(m:GetAttribute("VehicleId")).special.name or W.name
			end
		end
		if w == "" then
			wHint.Text = "Busca una caja"
		else
			local pc = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
			wHint.Text = "x" .. (m:GetAttribute("Charges") or 0) .. "  ·  " .. (pc and "toca Usar" or "F")
		end
	else
		hpText.Text = "Esperando vehículo…"
		hpFill.Size = UDim2.fromScale(0, 1)
		if lastWeapon ~= nil then
			lastWeapon = nil
			wIcon.Text = ""
			wName.Text = "Sin arma"
			wHint.Text = ""
		end
	end
	-- reloj (también por atributo, por si el aviso llegó antes de cargar)
	phase = Shared:GetAttribute("Phase") or phase
	roundEnd = Shared:GetAttribute("RoundEnd") or roundEnd
	if phase == "pause" and not endBox.Visible and plr:GetAttribute("Mode") ~= "race" then
		local w = string.split(Shared:GetAttribute("Winner") or "-|0", "|")
		endBox.Visible = true
		endWin.Text = "Ganó " .. w[1] .. " con " .. (w[2] or "0") .. " destrozos"
	elseif phase == "play" and endBox.Visible then
		endBox.Visible = false
	end
	local left = math.max(0, roundEnd - workspace:GetServerTimeNow())
	if phase == "pause" then
		endNext.Text = "Próxima arena: " .. (Shared:GetAttribute("NextArena") or "") .. " · en " .. math.ceil(left) .. " s"
		timerL.Text = "0:00"
	else
		timerL.Text = string.format("%d:%02d", math.floor(left / 60), math.floor(left % 60))
	end
	-- sacudida de cámara
	if shake > 0.01 then
		local s = shake * 0.6
		camera.CFrame = camera.CFrame * CFrame.new((math.random() - 0.5) * s, (math.random() - 0.5) * s, 0)
		shake = shake * math.exp(-dt * 7)
	end
end)

-- =====================================================================
-- Modos: Destrucción y Carreras (menú, karts, pantalla de carrera y cielo de cada lugar)
-- =====================================================================
local Tracks = require(Shared:WaitForChild("Tracks"))
local Lighting = game:GetService("Lighting")

local function hexColor(h)
	return Color3.fromRGB(math.floor(h / 65536) % 256, math.floor(h / 256) % 256, h % 256)
end

-- cielo: cada cliente pone el de su modo (la arena o la pista)
local function applySky(s)
	Lighting.ClockTime = s.clock
	Lighting.Brightness = s.bright or 2.4
	Lighting.Ambient = s.amb
	Lighting.OutdoorAmbient = s.out
	Lighting.ExposureCompensation = s.exposure or 0
	local atm = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere", Lighting)
	atm.Density = s.density
	atm.Color = s.atm
	atm.Decay = s.decay
	atm.Haze = s.haze
	local cc = Lighting:FindFirstChildOfClass("ColorCorrectionEffect") or Instance.new("ColorCorrectionEffect", Lighting)
	cc.TintColor = s.tint
end

local function trackById(id)
	for _, T in ipairs(Tracks) do
		if T.id == id then return T end
	end
	return Tracks[1]
end

local NIGHT = { faroles = true, sombras = true, ovni = true }
local function trackSky(T)
	local night = NIGHT[T.decor] or NIGHT[T.id]
	local fog = hexColor(T.sky.fog)
	if night then
		return { exposure = 0.5, clock = 0.5, bright = 3.2, density = 0.24, haze = 0.3, atm = fog:Lerp(Color3.fromRGB(40, 50, 100), 0.4), decay = hexColor(T.sky.bottom), amb = Color3.fromRGB(96, 100, 140), out = Color3.fromRGB(120, 130, 180), tint = Color3.fromRGB(240, 238, 255) }
	end
	return { clock = 14.2, bright = 3, density = 0.2, haze = 0.6, atm = fog:Lerp(Color3.fromRGB(200, 215, 235), 0.4), decay = hexColor(T.sky.bottom):Lerp(Color3.fromRGB(150, 170, 200), 0.5), amb = hexColor(T.light.hemiGround):Lerp(Color3.new(1, 1, 1), 0.25), out = hexColor(T.light.hemiSky):Lerp(Color3.new(0.5, 0.5, 0.5), 0.3), tint = Color3.new(1, 1, 1) }
end

local function refreshSky()
	if plr:GetAttribute("Mode") == "race" and Shared:GetAttribute("RaceTrack") then
		applySky(trackSky(trackById(Shared:GetAttribute("RaceTrack"))))
	else
		applySky(Config.arenaById(Shared:GetAttribute("Arena") or "chatarreria").sky)
	end
end
Shared:GetAttributeChangedSignal("RaceTrack"):Connect(refreshSky)
Shared:GetAttributeChangedSignal("Arena"):Connect(refreshSky)

-- menú de modo
local menu = panel(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(620, 300), BackgroundTransparency = 0.05, ZIndex = 20 })
stroke(menu, GOLD, 3)
local mScale = Instance.new("UIScale")
mScale.Parent = menu
label(menu, { Size = UDim2.new(1, 0, 0, 50), Position = UDim2.fromOffset(0, 16), Text = "JUNKYARD  ·  KARTS RACE", TextSize = 38, Font = Enum.Font.GothamBlack, TextColor3 = GOLD, ZIndex = 21 })
label(menu, { Size = UDim2.new(1, 0, 0, 24), Position = UDim2.fromOffset(0, 66), Text = "¿Qué quieres jugar?", TextSize = 18, ZIndex = 21 })
local function bigButton(text, sub, x, col)
	-- todo el texto en el propio botón (las etiquetas encima le robarían el toque)
	local b = Instance.new("TextButton")
	b.RichText = true
	b.TextWrapped = true
	b.Font = Enum.Font.GothamBlack
	b.TextColor3 = Color3.new(1, 1, 1)
	b.TextStrokeTransparency = 0.5
	b.TextSize = 28
	b.Text = text .. '\n<font size="14" face="Gotham">' .. sub .. "</font>"
	b.BackgroundColor3 = col
	b.Size = UDim2.fromOffset(270, 150)
	b.Position = UDim2.fromOffset(x, 110)
	b.ZIndex = 21
	b.Parent = menu
	corner(b, 14)
	stroke(b, Color3.new(1, 1, 1), 2)
	return b
end
local bDerby = bigButton("JUNKYARD", "Vehículos de combate, armas y explosiones en arenas de chatarra", 26, Color3.fromRGB(170, 70, 40))
local bRace = bigButton("KARTS RACE", "Karts en 13 pistas: 3 vueltas, turbos y objetos", 324, Color3.fromRGB(40, 110, 190))
local modeBtn = garageBtn:Clone()
modeBtn.Text = "Modo"
modeBtn.Position = UDim2.new(1, -146, 0, 68)
modeBtn.Size = UDim2.fromOffset(110, 40)
modeBtn.BackgroundColor3 = Color3.fromRGB(120, 200, 255)
modeBtn.Parent = gui
local function fitMenu()
	mScale.Scale = math.clamp(math.min(camera.ViewportSize.X / 680, camera.ViewportSize.Y / 380), 0.5, 1)
end
camera:GetPropertyChangedSignal("ViewportSize"):Connect(fitMenu)
fitMenu()

-- karts
local kartsPanel = panel(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.new(0.9, 0, 0.84, 0), Visible = false, BackgroundTransparency = 0.06, ZIndex = 10 })
stroke(kartsPanel, Color3.fromRGB(120, 200, 255), 3)
local kScale = Instance.new("UIScale")
kScale.Parent = kartsPanel
local function fitK()
	local k = math.clamp(camera.ViewportSize.Y / 760, 0.55, 1)
	kScale.Scale = k
	kartsPanel.Size = UDim2.fromScale(0.9 / k, 0.84 / k)
end
camera:GetPropertyChangedSignal("ViewportSize"):Connect(fitK)
fitK()
label(kartsPanel, { Size = UDim2.new(1, -140, 0, 40), Position = UDim2.fromOffset(16, 10), Text = "KARTS", TextSize = 26, Font = Enum.Font.GothamBlack, TextColor3 = Color3.fromRGB(150, 215, 255), TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 11 })
local kEcos = label(kartsPanel, { Size = UDim2.new(0, 260, 0, 40), Position = UDim2.new(0.5, -130, 0, 10), Text = "", TextSize = 18, TextColor3 = GOLD, ZIndex = 11 })
local kClose = closeBtn:Clone()
kClose.ZIndex = 11
kClose.Parent = kartsPanel
local kList = Instance.new("ScrollingFrame")
kList.BackgroundTransparency = 1
kList.BorderSizePixel = 0
kList.Position = UDim2.fromOffset(16, 58)
kList.Size = UDim2.new(1, -32, 1, -70)
kList.ScrollBarThickness = 8
kList.AutomaticCanvasSize = Enum.AutomaticSize.Y
kList.CanvasSize = UDim2.new()
kList.ZIndex = 11
kList.Parent = kartsPanel
local kGrid = Instance.new("UIGridLayout")
kGrid.CellSize = UDim2.fromOffset(250, 250)
kGrid.CellPadding = UDim2.fromOffset(12, 12)
kGrid.Parent = kList

local kRefs = {}
local function kData()
	local karts = {}
	pcall(function() karts = HttpService:JSONDecode(plr:GetAttribute("Karts") or "{}") end)
	return { karts = karts, races = plr:GetAttribute("Races") or 0, raceWins = plr:GetAttribute("RaceWins") or 0, ecos = plr:GetAttribute("Ecos") or 0 }
end
local function refreshKarts()
	local d = kData()
	local cur = plr:GetAttribute("Kart") or "velero"
	kEcos.Text = "Tus monedas: " .. d.ecos
	for _, K in ipairs(Config.KARTS) do
		local c = kRefs[K.id]
		if c then
			local ok = Config.kartOk(d, K)
			c.stroke.Color = K.id == cur and Color3.fromRGB(150, 215, 255) or Color3.fromRGB(90, 80, 110)
			c.use.Visible = ok
			c.buy.Visible = not ok and K.price ~= nil and Config.kartUnlocked(d, K)
			c.lock.Visible = not ok and not c.buy.Visible
			if K.price then c.buy.Text = "Comprar · " .. K.price .. " monedas" end
			if K.lock then
				c.lock.Text = K.lock.text .. "  (" .. math.min(d[K.lock.stat] or 0, K.lock.n) .. "/" .. K.lock.n .. ")"
			elseif K.event then
				c.lock.Text = "Solo durante la Navidad"
			end
		end
	end
end
local function sbar(parent, y, name, v)
	label(parent, { Size = UDim2.new(0.42, 0, 0, 16), Position = UDim2.new(0, 8, 0, y), Text = name, TextSize = 12, TextXAlignment = Enum.TextXAlignment.Left, TextColor3 = Color3.fromRGB(210, 200, 180), ZIndex = 13 })
	local bg = Instance.new("Frame")
	bg.BackgroundColor3 = Color3.fromRGB(50, 44, 60)
	bg.BorderSizePixel = 0
	bg.Position = UDim2.new(0.45, 0, 0, y + 4)
	bg.Size = UDim2.new(0.5, 0, 0, 8)
	bg.ZIndex = 13
	bg.Parent = parent
	corner(bg, 4)
	local f = Instance.new("Frame")
	f.BackgroundColor3 = Color3.fromRGB(150, 215, 255)
	f.BorderSizePixel = 0
	f.Size = UDim2.fromScale(math.clamp((v + 3) / 6, 0.05, 1), 1)
	f.ZIndex = 14
	f.Parent = bg
	corner(f, 4)
end
for _, K in ipairs(Config.KARTS) do
	local c = Instance.new("Frame")
	c.BackgroundColor3 = Color3.fromRGB(34, 40, 60)
	c.BorderSizePixel = 0
	c.ZIndex = 12
	c.Parent = kList
	corner(c, 10)
	local st = stroke(c, Color3.fromRGB(90, 80, 110), 2)
	label(c, { Size = UDim2.new(1, -16, 0, 24), Position = UDim2.fromOffset(8, 8), Text = K.name, TextScaled = true, Font = Enum.Font.GothamBlack, ZIndex = 13 })
	label(c, { Size = UDim2.new(1, -16, 0, 50), Position = UDim2.fromOffset(8, 36), Text = K.desc, TextSize = 12, TextWrapped = true, Font = Enum.Font.Gotham, TextColor3 = Color3.fromRGB(215, 205, 190), TextYAlignment = Enum.TextYAlignment.Top, ZIndex = 13 })
	sbar(c, 92, "Velocidad", K.vel)
	sbar(c, 110, "Aceleración", K.acc)
	sbar(c, 128, "Giro", K.giro)
	sbar(c, 146, "Turbo", K.turbo)
	local use = button(c, "Usar", -10, Color3.fromRGB(150, 215, 255))
	use.ZIndex = 13
	local buy = button(c, "Comprar", -10, Color3.fromRGB(90, 200, 120))
	buy.ZIndex = 13
	local lock = label(c, { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -8), Size = UDim2.new(1, -16, 0, 40), Text = "", TextSize = 13, TextWrapped = true, TextColor3 = Color3.fromRGB(230, 170, 150), ZIndex = 13 })
	kRefs[K.id] = { stroke = st, use = use, buy = buy, lock = lock }
	use.MouseButton1Click:Connect(function()
		R.KartChoose:FireServer(K.id)
		kartsPanel.Visible = false
	end)
	buy.MouseButton1Click:Connect(function() R.KartBuy:FireServer(K.id) end)
end
for _, a in ipairs({ "Karts", "Kart", "Ecos", "Races", "RaceWins" }) do
	plr:GetAttributeChangedSignal(a):Connect(refreshKarts)
end
refreshKarts()
kClose.MouseButton1Click:Connect(function() kartsPanel.Visible = false end)

-- pantalla de carrera
local raceBox = panel(gui, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 16, 1, -16), Size = UDim2.fromOffset(250, 90), Visible = false })
stroke(raceBox, Color3.fromRGB(150, 215, 255))
local posL = label(raceBox, { Size = UDim2.new(0.5, 0, 1, -10), Position = UDim2.fromOffset(10, 5), Text = "1º", TextScaled = true, Font = Enum.Font.GothamBlack, TextColor3 = GOLD })
local lapL = label(raceBox, { Size = UDim2.new(0.5, -10, 0, 30), Position = UDim2.new(0.5, 0, 0, 12), Text = "", TextSize = 18 })
local nL = label(raceBox, { Size = UDim2.new(0.5, -10, 0, 24), Position = UDim2.new(0.5, 0, 0, 46), Text = "", TextSize = 14, TextColor3 = Color3.fromRGB(210, 200, 180) })
local itemBox = panel(gui, { AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -16, 1, -16), Size = UDim2.fromOffset(220, 76), Visible = false })
stroke(itemBox, Color3.fromRGB(150, 215, 255))
local itIcon = label(itemBox, { Size = UDim2.fromOffset(64, 60), Position = UDim2.fromOffset(8, 8), Text = "?", TextScaled = true, Font = Enum.Font.GothamBlack, TextColor3 = GOLD })
local itName = label(itemBox, { Size = UDim2.new(1, -84, 0, 24), Position = UDim2.fromOffset(78, 12), Text = "", TextSize = 16, TextXAlignment = Enum.TextXAlignment.Left })
local itHint = label(itemBox, { Size = UDim2.new(1, -84, 0, 20), Position = UDim2.fromOffset(78, 40), Text = "", TextSize = 13, TextColor3 = Color3.fromRGB(200, 190, 170), TextXAlignment = Enum.TextXAlignment.Left })
-- casilla grande del objeto arriba al centro (con ruleta al agarrar una caja)
local itSlot = Instance.new("Frame")
itSlot.AnchorPoint = Vector2.new(0.5, 0)
itSlot.Position = UDim2.new(0.5, 0, 0, 64)
itSlot.Size = UDim2.fromOffset(96, 96)
itSlot.BackgroundColor3 = Color3.fromRGB(20, 22, 30)
itSlot.BackgroundTransparency = 0.25
itSlot.Visible = false
itSlot.Parent = gui
corner(itSlot, 18)
local itSlotStroke = stroke(itSlot, Color3.new(1, 1, 1), 3)
local itSlotIcon = label(itSlot, { Size = UDim2.new(1, -16, 1, -16), Position = UDim2.fromOffset(8, 8), Text = "", TextScaled = true, Font = Enum.Font.GothamBlack, TextColor3 = Color3.new(1, 1, 1) })
local itSlotName = label(itSlot, { Size = UDim2.new(0, 220, 0, 22), Position = UDim2.new(0.5, -110, 1, 6), Text = "", TextSize = 18, Font = Enum.Font.GothamBlack, TextColor3 = Color3.new(1, 1, 1), TextStrokeTransparency = 0.3 })
local rouletteUntil = 0
local SfxR = require(Shared:WaitForChild("Sfx"))
local function paintSlot(id)
	local I = Config.RACE_ITEMS[id]
	if not I then return end
	itSlotIcon.Text = I.icon
	itSlot.BackgroundColor3 = I.color or Color3.fromRGB(20, 22, 30)
	itSlotStroke.Color = Color3.new(1, 1, 1)
end
plr:GetAttributeChangedSignal("RaceItem"):Connect(function()
	local it = plr:GetAttribute("RaceItem") or ""
	if it == "" then return end
	if os.clock() < rouletteUntil then return end
	-- ruleta: pasan los objetos rápido y se frena en el que te tocó
	rouletteUntil = os.clock() + 0.9
	task.spawn(function()
		local keys = {}
		for k in pairs(Config.RACE_ITEMS) do table.insert(keys, k) end
		local i = 0
		while os.clock() < rouletteUntil do
			i += 1
			paintSlot(keys[i % #keys + 1])
			itSlotName.Text = ""
			SfxR.play("ui/mover", nil, { volume = 0.25 })
			task.wait(0.07 + (1 - (rouletteUntil - os.clock()) / 0.9) * 0.08)
		end
		local now2 = plr:GetAttribute("RaceItem") or ""
		if now2 ~= "" then
			paintSlot(now2)
			local I = Config.RACE_ITEMS[now2]
			itSlotName.Text = I.name
			SfxR.play("ui/aceptar", nil, { volume = 0.5 })
			itSlot.Size = UDim2.fromOffset(124, 124)
			TweenService:Create(itSlot, TweenInfo.new(0.25, Enum.EasingStyle.Back), { Size = UDim2.fromOffset(96, 96) }):Play()
			local pc = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
			showNotice("¡" .. I.name .. "!  ·  " .. (pc and "toca Usar" or "F para usar"), I.color)
		end
	end)
end)
local resBox = panel(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.45), Size = UDim2.fromOffset(480, 330), Visible = false })
stroke(resBox, GOLD, 3)
label(resBox, { Size = UDim2.new(1, 0, 0, 40), Position = UDim2.fromOffset(0, 10), Text = "RESULTADOS", TextSize = 28, Font = Enum.Font.GothamBlack, TextColor3 = GOLD })
local resText = label(resBox, { Size = UDim2.new(1, -40, 1, -100), Position = UDim2.fromOffset(20, 56), Text = "", TextSize = 17, TextXAlignment = Enum.TextXAlignment.Left, TextYAlignment = Enum.TextYAlignment.Top, Font = Enum.Font.GothamMedium })
local resNext = label(resBox, { Size = UDim2.new(1, 0, 0, 24), Position = UDim2.new(0, 0, 1, -34), Text = "", TextSize = 15, TextColor3 = Color3.fromRGB(210, 200, 180) })
-- en pantallas chicas, los cuadros grandes se achican
for _, box in ipairs({ resBox, endBox }) do
	local sc = Instance.new("UIScale")
	sc.Parent = box
	local function fit()
		sc.Scale = math.clamp(math.min(camera.ViewportSize.X / 560, camera.ViewportSize.Y / 420), 0.5, 1)
	end
	camera:GetPropertyChangedSignal("ViewportSize"):Connect(fit)
	fit()
end
local bigCount = label(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.4), Size = UDim2.fromOffset(400, 120), Text = "", TextSize = 90, Font = Enum.Font.GothamBlack, TextColor3 = GOLD, TextStrokeTransparency = 0.2 })

local function setMode(mode)
	R.Mode:FireServer(mode)
	menu.Visible = false
end
bDerby.MouseButton1Click:Connect(function() setMode("derby") end)
bRace.MouseButton1Click:Connect(function() setMode("race") end)
modeBtn.MouseButton1Click:Connect(function()
	menu.Visible = not menu.Visible
	garage.Visible = false
	kartsPanel.Visible = false
end)

-- el botón Garaje abre los karts cuando estás en Carreras
garageBtn.MouseButton1Click:Connect(function()
	if plr:GetAttribute("Mode") == "race" then
		garage.Visible = false
		refreshKarts()
		kartsPanel.Visible = not kartsPanel.Visible
	end
end)

-- atajos de teclado: M abre el menú de modo, G el garaje
ContextActionService:BindAction("AethraMenu", function(_, st, input)
	if st ~= Enum.UserInputState.Begin then return Enum.ContextActionResult.Pass end
	if input.KeyCode == Enum.KeyCode.M then
		menu.Visible = not menu.Visible
	elseif input.KeyCode == Enum.KeyCode.G then
		if plr:GetAttribute("Mode") == "race" then
			refreshKarts()
			kartsPanel.Visible = not kartsPanel.Visible
		else
			refreshGarage()
			garage.Visible = not garage.Visible
		end
	elseif menu.Visible and input.KeyCode == Enum.KeyCode.One then
		setMode("derby")
	elseif menu.Visible and input.KeyCode == Enum.KeyCode.Two then
		setMode("race")
	end
	return Enum.ContextActionResult.Pass
end, false, Enum.KeyCode.M, Enum.KeyCode.G, Enum.KeyCode.One, Enum.KeyCode.Two)
label(menu, { Size = UDim2.new(1, 0, 0, 20), Position = UDim2.new(0, 0, 1, -30), Text = "Teclas: 1 Junkyard · 2 Karts Race · M este menú · G garaje", TextSize = 13, TextColor3 = Color3.fromRGB(200, 190, 170), ZIndex = 21 })

local function refreshMode()
	local race = plr:GetAttribute("Mode") == "race"
	top.Visible = not race
	hpBox.Visible = not race
	wBox.Visible = not race
	raceBox.Visible = race
	itemBox.Visible = race
	if not race then itSlot.Visible = false end
	garageBtn.Text = race and "Karts" or "Garaje"
	if not race then
		kartsPanel.Visible = false
		resBox.Visible = false
		bigCount.Text = ""
	else
		garage.Visible = false
		endBox.Visible = false
	end
	refreshSky()
end
plr:GetAttributeChangedSignal("Mode"):Connect(function()
	menu.Visible = false
	refreshMode()
end)
refreshMode()

RunService.RenderStepped:Connect(function()
	if plr:GetAttribute("Mode") ~= "race" then return end
	local ph = Shared:GetAttribute("RacePhase") or "idle"
	local left = math.max(0, (Shared:GetAttribute("RaceEnd") or 0) - workspace:GetServerTimeNow())
	local T = trackById(Shared:GetAttribute("RaceTrack") or "puerto")
	posL.Text = (plr:GetAttribute("RacePos") or 1) .. "º"
	nL.Text = "de " .. (plr:GetAttribute("RaceN") or 1) .. " · " .. T.short
	lapL.Text = "Vuelta " .. (plr:GetAttribute("RaceLap") or 1) .. "/" .. Config.RACE.LAPS
	local it = plr:GetAttribute("RaceItem") or ""
	itSlot.Visible = (ph == "race" or ph == "countdown")
	if it == "" and os.clock() >= rouletteUntil then
		itSlotIcon.Text = ""
		itSlotName.Text = ""
		itSlot.BackgroundColor3 = Color3.fromRGB(20, 22, 30)
		itSlotStroke.Color = Color3.fromRGB(150, 215, 255)
	elseif it ~= "" and os.clock() >= rouletteUntil then
		paintSlot(it)
		local u = plr:GetAttribute("RaceUses") or 1
		itSlotName.Text = Config.RACE_ITEMS[it].name .. (u > 1 and ("  x" .. u) or "")
	end
	if it == "" then
		itIcon.Text = "?"
		itName.Text = "Sin objeto"
		itHint.Text = "Pasa por una caja"
	else
		local I = Config.RACE_ITEMS[it]
		itIcon.Text = I.icon
		itName.Text = I.name
		local pc = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
		itHint.Text = "x" .. (plr:GetAttribute("RaceUses") or 1) .. "  ·  " .. (pc and "toca Usar" or "F")
	end
	if ph == "lobby" then
		bigCount.TextSize = 34
		bigCount.Text = T.name .. "\nempieza en " .. math.ceil(left) .. " s"
		resBox.Visible = false
	elseif ph == "countdown" then
		bigCount.TextSize = 90
		bigCount.Text = left > 1 and tostring(math.ceil(left - 1)) or "¡YA!"
	elseif ph == "race" then
		bigCount.Text = ""
	elseif ph == "results" then
		bigCount.Text = ""
		resBox.Visible = true
		local ok, res = pcall(function() return HttpService:JSONDecode(Shared:GetAttribute("RaceResults") or "[]") end)
		if ok and type(res) == "table" then
			local lines = {}
			for _, r in ipairs(res) do
				table.insert(lines, r.place .. "º  " .. r.name .. "  ·  " .. r.kart .. (r.time ~= "-" and ("  ·  " .. r.time .. " s") or ""))
			end
			resText.Text = table.concat(lines, "\n")
		end
		resNext.Text = "Próxima pista en " .. math.ceil(left) .. " s"
	else
		bigCount.Text = ""
	end
end)

-- =====================================================================
-- Cámara de persecución, turbo, chispas del derrape y velocidad
-- =====================================================================
local CollectionService = game:GetService("CollectionService")
local camYaw, camPos
local baseFov = 70
local fx = setmetatable({}, { __mode = "k" }) -- efectos por vehículo

local function emitter(parent, color, size, speed, rate, life)
	local pe = Instance.new("ParticleEmitter")
	pe.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	pe.Color = ColorSequence.new(color)
	pe.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, size), NumberSequenceKeypoint.new(1, 0) })
	pe.Speed = NumberRange.new(speed * 0.6, speed)
	pe.Rate = rate
	pe.Lifetime = NumberRange.new(life * 0.6, life)
	pe.SpreadAngle = Vector2.new(25, 25)
	pe.LightEmission = 1
	pe.Enabled = false
	pe.Parent = parent
	return pe
end

local function setupFx(m)
	local ch = m.PrimaryPart
	if not ch then return nil end
	local sz = ch.Size
	local back = Instance.new("Attachment")
	back.CFrame = CFrame.new(0, 0.2, sz.Z / 2 + 0.6) * CFrame.Angles(0, math.pi, 0)
	back.Parent = ch
	-- llamas del turbo (más grandes con mejores turbos)
	local flame = Instance.new("ParticleEmitter")
	flame.Texture = "rbxasset://textures/particles/fire_main.dds"
	flame.Color = ColorSequence.new(Color3.fromRGB(255, 220, 120), Color3.fromRGB(255, 80, 30))
	local fs = m:GetAttribute("Flame") or 1
	flame.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1.6 * fs), NumberSequenceKeypoint.new(1, 0.2) })
	flame.Speed = NumberRange.new(14, 22)
	flame.Lifetime = NumberRange.new(0.15, 0.3)
	flame.Rate = 90
	flame.EmissionDirection = Enum.NormalId.Back
	flame.LightEmission = 1
	flame.Enabled = false
	flame.Parent = back
	local light = Instance.new("PointLight")
	light.Color = Color3.fromRGB(255, 150, 60)
	light.Range = 14
	light.Brightness = 0
	light.Parent = back
	-- chispas de las ruedas traseras
	local sparks = {}
	for _, sx in ipairs({ -1, 1 }) do
		local a = Instance.new("Attachment")
		a.CFrame = CFrame.new(sx * sz.X * 0.55, -sz.Y / 2 - 0.4, sz.Z * 0.38)
		a.Parent = ch
		table.insert(sparks, emitter(a, Color3.new(1, 1, 1), 0.7, 18, 70, 0.35))
	end
	return { flame = flame, light = light, sparks = sparks }
end

local SPARK = { [1] = Color3.fromRGB(110, 200, 255), [2] = Color3.fromRGB(255, 160, 50), [3] = Color3.fromRGB(210, 110, 255) }

-- =====================================================================
-- Sonido: motores de todos los vehículos cercanos, derrape, mini turbo, turbo, cuenta regresiva y música
-- =====================================================================
local Sfx = require(Shared:WaitForChild("Sfx"))
local engines = {} -- modelo → { s = Sound, gear = n }
local GEARS = { "kart/motor_0", "kart/motor_1", "kart/motor_2", "kart/motor_3", "kart/motor_4" }
local function setGear(e, g)
	local r = Sfx.R[GEARS[g + 1]]
	if not r then return end
	e.gear = g
	e.s.PlaybackRegion = NumberRange.new(r[1], r[2])
	e.s.LoopRegion = NumberRange.new(r[1], r[2])
	e.s.TimePosition = r[1]
end
local engAcc = 0
RunService.Heartbeat:Connect(function(dt)
	engAcc += dt
	local cam = workspace.CurrentCamera
	local mine = myVehicle()
	local seen = {}
	for _, tag in ipairs({ "AethraVehicle", "AethraKart" }) do
		for _, m in ipairs(CollectionService:GetTagged(tag)) do
			local ch = m.PrimaryPart
			if ch and not m:GetAttribute("Dead") and (ch.Position - cam.CFrame.Position).Magnitude < 240 then
				seen[m] = true
				local e = engines[m]
				if not e then
					local kart = m:GetAttribute("Kart")
					local s = Sfx.make("kart/motor_0", ch, { loop = true, volume = 0.4, min = 8, max = 170 })
					if s then
						e = { s = s, gear = -1, base = kart and 1 or 0.72, vol = kart and 0.42 or 0.62 }
						engines[m] = e
						setGear(e, 0)
						s:Play()
					end
				end
				if e then
					local spd = ch.AssemblyLinearVelocity.Magnitude
					local top = math.max(m:GetAttribute("Speed") or 80, 20)
					local ratio = math.clamp(spd / top, 0, 1.2)
					local g = math.clamp(math.floor(ratio * 4.2), 0, 4)
					if g ~= e.gear and engAcc > 0.05 then setGear(e, g) end
					local within = ratio * 4.2 - g
					e.s.PlaybackSpeed = e.base * (0.86 + math.clamp(within, 0, 1) * 0.32 + ((m:GetAttribute("BoostUntil") or 0) > workspace:GetServerTimeNow() and 0.12 or 0))
					e.s.Volume = e.vol * (m == mine and 1.25 or 1) * (0.7 + math.clamp(ratio, 0, 1) * 0.4)
				end
			end
		end
	end
	if engAcc > 0.05 then engAcc = 0 end
	for m, e in pairs(engines) do
		if not seen[m] or not m.Parent then
			e.s:Destroy()
			engines[m] = nil
		end
	end
end)

-- polvo de las ruedas y marcas de derrape en el suelo (todos los vehículos cercanos)
local trails = {} -- modelo → { dust, marks = {trailL, trailR} }
local groundParams = RaycastParams.new()
groundParams.FilterType = Enum.RaycastFilterType.Exclude
local DUST = {
	[Enum.Material.Sand] = Color3.fromRGB(214, 186, 140), [Enum.Material.Sandstone] = Color3.fromRGB(200, 150, 110), [Enum.Material.Snow] = Color3.fromRGB(245, 248, 255),
	[Enum.Material.Glacier] = Color3.fromRGB(220, 235, 250), [Enum.Material.Ice] = Color3.fromRGB(220, 235, 250), [Enum.Material.Grass] = Color3.fromRGB(150, 130, 96), [Enum.Material.LeafyGrass] = Color3.fromRGB(140, 122, 90),
	[Enum.Material.Mud] = Color3.fromRGB(110, 88, 66), [Enum.Material.Ground] = Color3.fromRGB(150, 120, 90), [Enum.Material.Basalt] = Color3.fromRGB(90, 84, 80),
}
local function makeFx(m)
	local ch = m.PrimaryPart
	local sz = ch.Size
	local back = sz.Z / 2
	local y = -sz.Y / 2 - 0.4
	local a = Instance.new("Attachment")
	a.Name = "Polvo"
	a.Position = Vector3.new(0, y + 0.6, back)
	a.Parent = ch
	local e = Instance.new("ParticleEmitter")
	e.Texture = "rbxasset://textures/particles/smoke_main.dds"
	e.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1.5), NumberSequenceKeypoint.new(1, 6) })
	e.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.55), NumberSequenceKeypoint.new(1, 1) })
	e.Lifetime = NumberRange.new(0.8, 1.6)
	e.Speed = NumberRange.new(2, 5)
	e.SpreadAngle = Vector2.new(30, 30)
	e.Acceleration = Vector3.new(0, 3, 0)
	e.Drag = 2
	e.Rate = 0
	e.LightInfluence = 1
	e.Parent = a
	local marks = {}
	for _, sx in ipairs({ -1, 1 }) do
		local a0 = Instance.new("Attachment")
		a0.Position = Vector3.new(sx * (sz.X / 2 - 0.4), y + 0.15, back * 0.8)
		a0.Parent = ch
		local a1 = Instance.new("Attachment")
		a1.Position = Vector3.new(sx * (sz.X / 2 - 1.4), y + 0.15, back * 0.8)
		a1.Parent = ch
		local t = Instance.new("Trail")
		t.Attachment0, t.Attachment1 = a0, a1
		t.Color = ColorSequence.new(Color3.fromRGB(28, 26, 26))
		t.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.35), NumberSequenceKeypoint.new(1, 1) })
		t.Lifetime = 3.5
		t.MinLength = 0.2
		t.FaceCamera = false
		t.LightInfluence = 1
		t.Enabled = false
		t.Parent = ch
		table.insert(marks, t)
	end
	return { dust = e, marks = marks }
end
local fxAcc = 0
RunService.Heartbeat:Connect(function(dt)
	fxAcc += dt
	if fxAcc < 0.1 then return end
	fxAcc = 0
	local cam = workspace.CurrentCamera
	for _, tag in ipairs({ "AethraVehicle", "AethraKart" }) do
		for _, m in ipairs(CollectionService:GetTagged(tag)) do
			local ch = m.PrimaryPart
			if ch and (ch.Position - cam.CFrame.Position).Magnitude < 200 then
				local f = trails[m]
				if not f then
					f = makeFx(m)
					trails[m] = f
				end
				local v = ch.AssemblyLinearVelocity
				local spd = v.Magnitude
				groundParams.FilterDescendantsInstances = { m }
				local hit = workspace:Raycast(ch.Position, Vector3.new(0, -ch.Size.Y - 6, 0), groundParams)
				local onGround = hit ~= nil
				local mat = hit and hit.Material
				local col = mat and DUST[mat]
				local loose = col ~= nil
				f.dust.Color = ColorSequence.new(col or Color3.fromRGB(200, 196, 190))
				f.dust.Rate = (onGround and spd > 12) and math.clamp((spd - 12) * (loose and 0.9 or 0.25), 0, loose and 60 or 14) or 0
				local lat = math.abs(v:Dot(ch.CFrame.RightVector))
				local skid = onGround and spd > 18 and (lat > 10 or (m:GetAttribute("Kart") and Drive.driftLevel(m) ~= nil and m == myVehicle() and drifting))
				for _, t in ipairs(f.marks) do
					t.Enabled = skid and not loose
				end
			end
		end
	end
	for m, f in pairs(trails) do
		if not m.Parent then trails[m] = nil end
	end
end)

-- derrape, mini turbo y turbo del propio vehículo
local lastSkid, lastMini, lastBoost, watched = 0, 0, 0, nil
RunService.Heartbeat:Connect(function()
	local m = myVehicle()
	if m ~= watched then
		watched = m
		lastMini = m and (m:GetAttribute("MiniAt") or 0) or 0
		lastBoost = m and (m:GetAttribute("BoostUntil") or 0) or 0
	end
	if not m or not m.PrimaryPart then return end
	local t = os.clock()
	local spd = m.PrimaryPart.AssemblyLinearVelocity.Magnitude
	if drifting and spd > 25 and m:GetAttribute("Kart") and t - lastSkid > 0.42 then
		lastSkid = t
		Sfx.play("race/derrape", m.PrimaryPart, { volume = 0.45, jitter = 0.1 })
	end
	local mini = m:GetAttribute("MiniAt") or 0
	if mini ~= lastMini then
		lastMini = mini
		Sfx.play("race/miniturbo", m.PrimaryPart, { volume = 0.7, pitch = 0.9 + (m:GetAttribute("MiniLevel") or 1) * 0.08 })
	end
	local b = m:GetAttribute("BoostUntil") or 0
	if b > lastBoost + 0.3 then
		if m:GetAttribute("Kart") then Sfx.play("race/impulso", m.PrimaryPart, { volume = 0.6 }) end
	end
	lastBoost = b
end)

-- cuenta regresiva (luces) y final de carrera
local function inRace() return plr:GetAttribute("Mode") == "race" end
local countThread
Shared:GetAttributeChangedSignal("RacePhase"):Connect(function()
	local ph = Shared:GetAttribute("RacePhase")
	if not inRace() then return end
	if ph == "countdown" then
		if countThread then task.cancel(countThread) end
		countThread = task.spawn(function()
			local ends = Shared:GetAttribute("RaceEnd") or 0
			for k = 3, 1, -1 do
				local at = ends - k
				local w = at - workspace:GetServerTimeNow()
				if w > 0 then task.wait(w) end
				Sfx.play("kart/luz_" .. (4 - k), nil, { volume = 0.7 })
			end
		end)
	elseif ph == "race" then
		Sfx.play("kart/apagon", nil, { volume = 0.8 })
	elseif ph == "results" then
		Sfx.play("race/fw_boom1", nil, { volume = 0.6 })
		task.delay(0.6, function() Sfx.play("race/fw_chispas", nil, { volume = 0.5 }) end)
		task.delay(1.2, function() Sfx.play("race/fw_boom2", nil, { volume = 0.6 }) end)
	end
end)

-- música según el modo y el lugar
local music, musicKey
local function musicFor()
	if inRace() then
		local id = Shared:GetAttribute("RaceTrack") or ""
		if id == "glaciar" or id == "cumbre" then return "hielo" end
		if id == "forja" or id == "canon" or id == "ovni" then return "fuego" end
		return "brisa"
	end
	return "metal" -- Junkyard: solo metal pesado, en todas las arenas
end
local metalIdx = 0
local function nextId(key)
	local v = Sfx.MUSIC[key]
	if type(v) ~= "table" then return v end
	-- lista: cada pista suena entera y luego otra distinta al azar
	local n = #v
	if n == 0 then return nil end
	local k = math.random(1, n)
	if n > 1 and k == metalIdx then k = k % n + 1 end
	metalIdx = k
	return v[k]
end
local function startMusic(key)
	local id = nextId(key)
	if not id or id == "rbxassetid://0" then return end
	local old = music
	if old then
		TweenService:Create(old, TweenInfo.new(1.2), { Volume = 0 }):Play()
		task.delay(1.3, function() old:Destroy() end)
	end
	local list = type(Sfx.MUSIC[key]) == "table"
	local snd = Instance.new("Sound")
	snd.Name = "Musica"
	snd.SoundId = id
	snd.Looped = not list
	snd.Volume = 0
	snd.Parent = game:GetService("SoundService")
	snd:Play()
	music = snd
	TweenService:Create(snd, TweenInfo.new(1.5), { Volume = list and 0.38 or 0.32 }):Play()
	if list then
		snd.Ended:Connect(function()
			if music == snd and musicKey == key then startMusic(key) end
		end)
	end
end
local function refreshMusic()
	if not plr:GetAttribute("Mode") then return end
	local key = musicFor()
	if key == musicKey then return end
	musicKey = key
	startMusic(key)
end
plr:GetAttributeChangedSignal("Mode"):Connect(function()
	Sfx.play("ui/aceptar", nil, { volume = 0.5 })
	refreshMusic()
end)
Shared:GetAttributeChangedSignal("RaceTrack"):Connect(refreshMusic)
Shared:GetAttributeChangedSignal("Arena"):Connect(refreshMusic)
task.defer(refreshMusic)

RunService:BindToRenderStep("AethraCamara", Enum.RenderPriority.Camera.Value + 1, function(dt)
	local t = workspace:GetServerTimeNow()
	-- efectos de todos los vehículos
	for _, tag in ipairs({ "AethraVehicle", "AethraKart" }) do
		for _, m in ipairs(CollectionService:GetTagged(tag)) do
			if m.PrimaryPart then
				local f = fx[m]
				if f == nil then
					f = setupFx(m) or false
					fx[m] = f
				end
				if f then
					local boost = (m:GetAttribute("BoostUntil") or 0) > t
					f.flame.Enabled = boost
					f.light.Brightness = boost and 3 or 0
				end
				if tag == "AethraVehicle" and (m.PrimaryPart.Position - camera.CFrame.Position).Magnitude < 450 then
					Fx.vehicleState(m, t)
				end
			end
		end
	end
	local m, seat = myVehicle()
	do
		-- guía de alcance del arma que llevas (solo en Junkyard)
		local w = m and not m:GetAttribute("Kart") and (m:GetAttribute("Weapon") or "") or ""
		local W = w ~= "" and (m:GetAttribute("Charges") or 0) > 0 and Config.WEAPONS[w] or nil
		Fx.rangeGuide(m, w, W, CollectionService:GetTagged("AethraVehicle"))
	end
	if not m or not m.PrimaryPart then
		if camera.CameraType == Enum.CameraType.Scriptable then
			camera.CameraType = Enum.CameraType.Custom
			camera.FieldOfView = baseFov
		end
		camYaw, camPos = nil, nil
		return
	end
	local ch = m.PrimaryPart
	-- chispas del derrape propio
	local f = fx[m]
	if f then
		local lvl = Drive.driftLevel(m)
		local on = drifting and lvl ~= nil and (lvl > 0 or true) and math.abs(seat.SteerFloat) >= 0 and lvl ~= nil
		local dl = Drive.driftLevel(m)
		for _, e in ipairs(f.sparks) do
			if drifting and dl and dl >= 0 then
				local col = dl == 0 and Color3.fromRGB(230, 230, 230) or SPARK[dl]
				if dl == 1 and m:GetAttribute("Spark") then col = Color3.fromRGB(math.floor(m:GetAttribute("Spark") / 65536) % 256, math.floor(m:GetAttribute("Spark") / 256) % 256, m:GetAttribute("Spark") % 256) end
				e.Color = ColorSequence.new(col)
				e.Rate = 40 + dl * 40
				e.Enabled = ch.AssemblyLinearVelocity.Magnitude > 20
			else
				e.Enabled = false
			end
		end
		local _ = on
	end
	-- cámara detrás del vehículo, suave, que se abre con la velocidad
	camera.CameraType = Enum.CameraType.Scriptable
	local look = ch.CFrame.LookVector
	local flat = Vector3.new(look.X, 0, look.Z)
	if flat.Magnitude < 0.1 then flat = Vector3.new(0, 0, -1) end
	local yaw = math.atan2(-flat.X, -flat.Z)
	camYaw = camYaw or yaw
	local dy = math.atan2(math.sin(yaw - camYaw), math.cos(yaw - camYaw))
	camYaw += dy * math.clamp(dt * 5, 0, 1)
	local top = m:GetAttribute("TopY") or 6
	local kart = m:GetAttribute("Kart")
	local dist = kart and 25 or math.clamp(top * 2.6 + 12, 22, 34)
	local height = kart and 10.5 or math.clamp(top + 5, 8, 16)
	local rot = CFrame.Angles(0, camYaw, 0)
	local want = ch.Position + rot:VectorToWorldSpace(Vector3.new(0, height, dist))
	-- sigue al vehículo sin quedarse atrás a alta velocidad; solo la altura se suaviza (baches, rampas)
	if camPos then
		want = Vector3.new(want.X, camPos.Y + (want.Y - camPos.Y) * math.clamp(dt * 8, 0, 1), want.Z)
	end
	camPos = want
	-- que la cámara no se meta dentro de cerros, túneles ni paredes
	do
		local rp = RaycastParams.new()
		rp.FilterType = Enum.RaycastFilterType.Exclude
		local ex = { m }
		if plr.Character then table.insert(ex, plr.Character) end
		local fxl = workspace:FindFirstChild("FxLocal")
		if fxl then table.insert(ex, fxl) end
		local afx = workspace:FindFirstChild("AethraFX")
		if afx then table.insert(ex, afx) end
		rp.FilterDescendantsInstances = ex
		local from = ch.Position + Vector3.new(0, 3, 0)
		local hit = workspace:Spherecast(from, 1.2, want - from, rp)
		if hit and hit.Instance.CanCollide and hit.Distance < (want - from).Magnitude * 0.85 then
			-- algo tapa la vista: primero probar más arriba y algo más cerca, mirando desde lo alto
			local alt = ch.Position + rot:VectorToWorldSpace(Vector3.new(0, height + 12, dist * 0.6))
			local hit2 = workspace:Spherecast(from, 1.2, alt - from, rp)
			if not hit2 or not hit2.Instance.CanCollide then
				want = alt
			else
				want = from + (want - from).Unit * math.max(10, hit.Distance - 0.5)
			end
		end
	end
	local target = ch.Position + rot:VectorToWorldSpace(Vector3.new(0, kart and 4 or 4, kart and -16 or -10))
	local shakeOff = Vector3.zero
	if shake > 0.01 then
		shakeOff = Vector3.new(math.random() - 0.5, math.random() - 0.5, 0) * shake * 0.8
	end
	camera.CFrame = CFrame.lookAt(want + shakeOff, target)
	local speed = ch.AssemblyLinearVelocity.Magnitude
	local boost = (m:GetAttribute("BoostUntil") or 0) > t
	local fov = baseFov + math.clamp(speed / 12, 0, 10) + (boost and 8 or 0)
	camera.FieldOfView += (fov - camera.FieldOfView) * math.clamp(dt * 4, 0, 1)
	-- aviso del mini turbo
	local mt = m:GetAttribute("MiniAt")
	if mt and mt ~= m:GetAttribute("_shownMini") then
		m:SetAttribute("_shownMini", mt)
		local lv = m:GetAttribute("MiniLevel") or 1
		showNotice(lv == 3 and "¡ULTRA TURBO!" or (lv == 2 and "¡Súper turbo!" or "Mini turbo"), SPARK[lv])
	end
end)

-- =====================================================================
-- Piezas de los karts (llantas, motor, turbo) como en la web
-- =====================================================================
local partsPanel = panel(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.new(0.9, 0, 0.84, 0), Visible = false, BackgroundTransparency = 0.06, ZIndex = 30 })
stroke(partsPanel, Color3.fromRGB(255, 180, 90), 3)
local pScale = Instance.new("UIScale")
pScale.Parent = partsPanel
local function fitP()
	local k = math.clamp(camera.ViewportSize.Y / 760, 0.55, 1)
	pScale.Scale = k
	partsPanel.Size = UDim2.fromScale(0.9 / k, 0.84 / k)
end
camera:GetPropertyChangedSignal("ViewportSize"):Connect(fitP)
fitP()
label(partsPanel, { Size = UDim2.new(1, -140, 0, 40), Position = UDim2.fromOffset(16, 10), Text = "PIEZAS DEL KART", TextSize = 26, Font = Enum.Font.GothamBlack, TextColor3 = Color3.fromRGB(255, 190, 110), TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 31 })
local pEcos = label(partsPanel, { Size = UDim2.new(0, 260, 0, 40), Position = UDim2.new(0.5, -130, 0, 10), Text = "", TextSize = 18, TextColor3 = GOLD, ZIndex = 31 })
local pClose = closeBtn:Clone()
pClose.ZIndex = 31
pClose.Parent = partsPanel
local pList = kList:Clone()
for _, ch in ipairs(pList:GetChildren()) do
	if not ch:IsA("UIGridLayout") then ch:Destroy() end
end
pList.ZIndex = 31
pList.Parent = partsPanel
pList.UIGridLayout.CellSize = UDim2.fromOffset(250, 170)
local partsBtn = button(kartsPanel, "Piezas", 0, Color3.fromRGB(255, 180, 90))
partsBtn.AnchorPoint = Vector2.new(1, 0)
partsBtn.Position = UDim2.new(1, -124, 0, 12)
partsBtn.Size = UDim2.fromOffset(110, 34)
partsBtn.ZIndex = 11
local pRefs = {}
local function refreshParts()
	local owned, cur = {}, {}
	pcall(function() owned = HttpService:JSONDecode(plr:GetAttribute("KPOwned") or "{}") end)
	pcall(function() cur = HttpService:JSONDecode(plr:GetAttribute("KParts") or "{}") end)
	local d = { races = plr:GetAttribute("Races") or 0, raceWins = plr:GetAttribute("RaceWins") or 0, podiums = plr:GetAttribute("Podiums") or 0 }
	pEcos.Text = "Tus monedas: " .. (plr:GetAttribute("Ecos") or 0)
	for _, p in ipairs(Config.KART_PARTS) do
		local r = pRefs[p.cat .. ":" .. p.id]
		if r then
			local on = (cur[p.cat] or "std") == p.id
			local have = p.cost == 0 or owned[p.cat .. ":" .. p.id]
			r.stroke.Color = on and Color3.fromRGB(255, 190, 110) or Color3.fromRGB(90, 80, 110)
			if on then
				r.btn.Text = "Instalada"
				r.btn.BackgroundColor3 = Color3.fromRGB(80, 80, 90)
			elseif have then
				r.btn.Text = "Instalar"
				r.btn.BackgroundColor3 = Color3.fromRGB(255, 190, 110)
			elseif not Config.partUnlocked(d, p) then
				local L = Config.PART_LOCKS[p.lock]
				r.btn.Text = L.text .. " (" .. math.min(d[L.stat] or 0, L.n) .. "/" .. L.n .. ")"
				r.btn.BackgroundColor3 = Color3.fromRGB(90, 60, 60)
			else
				r.btn.Text = "Comprar · " .. p.cost .. " monedas"
				r.btn.BackgroundColor3 = Color3.fromRGB(90, 200, 120)
			end
		end
	end
end
for _, p in ipairs(Config.KART_PARTS) do
	local c = Instance.new("Frame")
	c.BackgroundColor3 = Color3.fromRGB(50, 40, 40)
	c.BorderSizePixel = 0
	c.ZIndex = 32
	c.Parent = pList
	corner(c, 10)
	local st = stroke(c, Color3.fromRGB(90, 80, 110), 2)
	local catName = p.cat == "llantas" and "Llantas" or (p.cat == "motor" and "Motor" or "Turbo")
	label(c, { Size = UDim2.new(1, -16, 0, 16), Position = UDim2.fromOffset(8, 6), Text = catName, TextSize = 12, TextColor3 = Color3.fromRGB(255, 190, 110), TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 33 })
	label(c, { Size = UDim2.new(1, -16, 0, 22), Position = UDim2.fromOffset(8, 22), Text = p.name, TextScaled = true, Font = Enum.Font.GothamBlack, TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 33 })
	label(c, { Size = UDim2.new(1, -16, 0, 64), Position = UDim2.fromOffset(8, 48), Text = p.desc, TextSize = 12, TextWrapped = true, Font = Enum.Font.Gotham, TextColor3 = Color3.fromRGB(215, 205, 190), TextYAlignment = Enum.TextYAlignment.Top, TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 33 })
	local b = button(c, "", -8, Color3.fromRGB(255, 190, 110))
	b.ZIndex = 33
	b.TextWrapped = true
	pRefs[p.cat .. ":" .. p.id] = { stroke = st, btn = b }
	b.MouseButton1Click:Connect(function() R.PartBuy:FireServer(p.cat, p.id) end)
end
for _, a in ipairs({ "KPOwned", "KParts", "Ecos", "Races", "RaceWins", "Podiums" }) do
	plr:GetAttributeChangedSignal(a):Connect(refreshParts)
end
refreshParts()
partsBtn.MouseButton1Click:Connect(function()
	refreshParts()
	partsPanel.Visible = true
end)
pClose.MouseButton1Click:Connect(function() partsPanel.Visible = false end)
ContextActionService:BindAction("AethraPiezas", function(_, st)
	if st == Enum.UserInputState.Begin and plr:GetAttribute("Mode") == "race" then
		refreshParts()
		partsPanel.Visible = not partsPanel.Visible
	end
	return Enum.ContextActionResult.Pass
end, false, Enum.KeyCode.P)
