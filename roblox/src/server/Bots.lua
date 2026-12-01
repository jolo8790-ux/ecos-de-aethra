-- Pilotos automáticos: buscan cajas si no tienen arma, persiguen y embisten al rival más
-- cercano, disparan cuando lo tienen enfrente y retroceden si se atascan.
local CollectionService = game:GetService("CollectionService")
local Bots = {}

function Bots.newBrain()
	return { stuck = 0, reverse = 0, wander = math.random() * 6.28, retarget = 0, target = nil, aim = 0 }
end

local function steerTo(ch, pos)
	local rel = ch.CFrame:PointToObjectSpace(pos)
	-- adelante es -Z; ángulo hacia el punto (positivo = a la derecha)
	local ang = math.atan2(rel.X, -rel.Z)
	return math.clamp(ang * 1.6, -1, 1), ang, rel
end

function Bots.think(b, dt, Combat, playing)
	local m = b.model
	local ch = m.PrimaryPart
	local br = b.brain
	if not playing then return 0, 0, false end
	local pos = ch.Position
	local speed = ch.AssemblyLinearVelocity.Magnitude

	-- elegir objetivo cada tanto
	br.retarget -= dt
	if br.retarget <= 0 or not (br.target and Combat.alive(br.target)) then
		br.retarget = 2 + math.random() * 2
		br.target = Combat.nearestTarget(m, pos, 9999)
		br.goal = nil
		if (m:GetAttribute("Weapon") or "") == "" then
			-- sin arma: la caja más cercana (si no está lejísimos)
			local best, bd = nil, 260
			for _, c in ipairs(CollectionService:GetTagged("AethraCrate")) do
				local d = (c.Position - pos).Magnitude
				if d < bd then best, bd = c, d end
			end
			if best then br.goal = best.Position end
		end
	end

	local goal = br.goal
	if not goal and br.target and Combat.alive(br.target) then
		local tp = br.target.PrimaryPart
		-- apunta un poco adelante de donde va el rival
		goal = tp.Position + tp.AssemblyLinearVelocity * 0.35
	end
	if not goal then
		br.wander += dt * 0.3
		goal = Vector3.new(math.cos(br.wander) * 150, 0, math.sin(br.wander) * 150)
	end

	local steer, ang, rel = steerTo(ch, goal)
	local throttle = 1
	if math.abs(ang) > 1.9 and rel.Magnitude < 60 then
		throttle = -0.6
		steer = -steer
	end

	-- atascado: marcha atrás un rato
	if speed < 5 then
		br.stuck += dt
	else
		br.stuck = math.max(0, br.stuck - dt)
	end
	if br.stuck > 1.6 then
		br.reverse = 1.2
		br.stuck = 0
	end
	if br.reverse > 0 then
		br.reverse -= dt
		throttle = -1
		steer = -steer
	end

	-- disparar
	local fire = false
	local w = m:GetAttribute("Weapon") or ""
	if w == "" and m:GetAttribute("VehicleId") == "tanque" then w = "canon" end
	if w ~= "" and br.target and Combat.alive(br.target) then
		local tp = br.target.PrimaryPart.Position
		local d = (tp - pos).Magnitude
		local look = ch.CFrame.LookVector:Dot((tp - pos).Unit)
		if w == "reparar" then
			fire = (m:GetAttribute("HP") or 0) < (m:GetAttribute("MaxHP") or 1) * 0.6
		elseif w == "escudo" or w == "nitro" then
			fire = d < 90
		elseif w == "minas" then
			fire = d < 70 and look < -0.3 or math.random() < dt * 0.25
		elseif w == "fuego" then
			fire = d < 40 and look > 0.8
		elseif w == "sierra" then
			fire = d < 30 and look > 0.6
		elseif w == "iman" or w == "rayos" then
			fire = d < 85
		elseif w == "bomba" or w == "pulso" then
			fire = d > 40 and d < 130 and look > 0.85
		else
			fire = d < 220 and look > 0.9
		end
		if fire then
			br.aim += dt
			fire = br.aim > 0.35 -- pequeña demora para que no sea perfecto
			if fire then br.aim = 0 end
		else
			br.aim = 0
		end
	end
	return throttle, steer, fire
end

return Bots
