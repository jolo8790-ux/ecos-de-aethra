-- Ecos de Aethra · Destrucción: cliente. Maneja el vehículo propio, disparos, pantalla (vida,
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
local notice = label(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.28), Size = UDim2.fromOffset(600, 50), Text = "", TextSize = 30, Font = Enum.Font.GothamBlack, TextColor3 = GOLD, TextTransparency = 1, TextStrokeTransparency = 1 })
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

local function showNotice(text, color)
	notice.Text = text
	notice.TextColor3 = color or GOLD
	notice.TextTransparency = 0
	notice.TextStrokeTransparency = 0.4
	local tw = TweenService:Create(notice, TweenInfo.new(1.4, Enum.EasingStyle.Quad, Enum.EasingDirection.In, 0, false, 1.2), { TextTransparency = 1, TextStrokeTransparency = 1 })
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
grid.CellSize = UDim2.fromOffset(250, 330)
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
	ecosL.Text = "Ecos: " .. d.ecos
	gEcos.Text = "Tus Ecos: " .. d.ecos
	for _, V in ipairs(Config.VEHICLES) do
		local c = cardRefs[V.id]
		if c then
			local ok = Config.vehicleOk(d, V)
			c.stroke.Color = V.id == choice and GOLD or Color3.fromRGB(90, 80, 110)
			c.use.Visible = ok
			c.next.Visible = ok
			c.buy.Visible = not ok and V.price ~= nil
			c.lock.Visible = not ok and V.price == nil
			if V.price then c.buy.Text = "Comprar · " .. V.price .. " Ecos" end
			if V.lock then
				c.lock.Text = V.lock.text .. "  (" .. math.min(d[V.lock.stat] or 0, V.lock.n) .. "/" .. V.lock.n .. ")"
			elseif V.event then
				c.lock.Text = "Solo durante la Navidad"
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
	local use = button(c, "Usar ahora", -46)
	local nxt = button(c, "Próxima vida", -10, Color3.fromRGB(80, 70, 104), Color3.new(1, 1, 1))
	local buy = button(c, "Comprar", -10, Color3.fromRGB(90, 200, 120))
	local lock = label(c, { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -10), Size = UDim2.new(1, -16, 0, 50), Text = "", TextSize = 13, TextWrapped = true, TextColor3 = Color3.fromRGB(230, 170, 150) })
	cardRefs[V.id] = { stroke = st, use = use, next = nxt, buy = buy, lock = lock }
	local function pick(now)
		R.Choose:FireServer(V.id, now)
		garage.Visible = false
		showNotice(now and ("¡" .. V.name .. "!") or ("Próxima vida: " .. V.name))
	end
	use.MouseButton1Click:Connect(function() pick(true) end)
	nxt.MouseButton1Click:Connect(function() pick(false) end)
	buy.MouseButton1Click:Connect(function() R.Buy:FireServer(V.id) end)
end
for _, a in ipairs({ "Owned", "Ecos", "Kills", "Wins", "Games", "Choice" }) do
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

-- disparo: F, E, clic o el botón táctil
local function fireAction(_, st)
	if st == Enum.UserInputState.Begin then
		R.Fire:FireServer()
	end
	return Enum.ContextActionResult.Pass
end
ContextActionService:BindAction("AethraDisparar", fireAction, true, Enum.KeyCode.F, Enum.KeyCode.E, Enum.KeyCode.ButtonR2, Enum.KeyCode.ButtonX)
ContextActionService:SetTitle("AethraDisparar", "Usar")
ContextActionService:SetPosition("AethraDisparar", UDim2.new(1, -150, 1, -190))
UserInputService.InputBegan:Connect(function(input, processed)
	if processed then return end
	if input.UserInputType == Enum.UserInputType.MouseButton1 and myVehicle() then
		R.Fire:FireServer()
	end
end)
-- que el salto no saque al piloto del vehículo
ContextActionService:BindActionAtPriority("AethraNoSaltar", function()
	if myVehicle() then return Enum.ContextActionResult.Sink end
	return Enum.ContextActionResult.Pass
end, false, Enum.ContextActionPriority.High.Value, Enum.KeyCode.Space, Enum.KeyCode.ButtonA)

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
R.Boom.OnClientEvent:Connect(function(pos, radius)
	local d = (camera.CFrame.Position - pos).Magnitude
	if d < radius * 5 then shake = math.max(shake, math.clamp(1 - d / (radius * 5), 0, 0.8)) end
end)
R.Notice.OnClientEvent:Connect(function(text)
	showNotice(text)
end)
R.Feed.OnClientEvent:Connect(addFeed)

local phase, roundEnd = Shared:GetAttribute("Phase") or "play", Shared:GetAttribute("RoundEnd") or 0
R.Round.OnClientEvent:Connect(function(ph, t, winner, kills)
	phase, roundEnd = ph, t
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
		Drive.apply(m, seat.ThrottleFloat, seat.SteerFloat, dt)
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
			wHint.Text = "x" .. (m:GetAttribute("Charges") or 0) .. "  ·  " .. (pc and "toca Usar" or "F o clic")
		end
	else
		hpText.Text = "Esperando vehículo…"
		hpFill.Size = UDim2.fromScale(0, 1)
	end
	-- reloj (también por atributo, por si el aviso llegó antes de cargar)
	phase = Shared:GetAttribute("Phase") or phase
	roundEnd = Shared:GetAttribute("RoundEnd") or roundEnd
	if phase == "pause" and not endBox.Visible then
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
