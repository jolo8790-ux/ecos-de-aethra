# Empaqueta los scripts de roblox/src en paquete.json (lo descarga el instalador desde Studio).
import json, os
here = os.path.dirname(os.path.abspath(__file__))
def src(p): return open(os.path.join(here, 'src', p), encoding='utf-8').read()
items = [
    {'svc': 'ReplicatedStorage', 'path': ['Aethra'], 'name': 'Config', 'class': 'ModuleScript', 'src': src('shared/Config.lua')},
    {'svc': 'ReplicatedStorage', 'path': ['Aethra'], 'name': 'Sfx', 'class': 'ModuleScript', 'src': src('shared/Sfx.lua')},
    {'svc': 'ReplicatedStorage', 'path': ['Aethra'], 'name': 'Drive', 'class': 'ModuleScript', 'src': src('shared/Drive.lua')},
    {'svc': 'ReplicatedStorage', 'path': ['Aethra'], 'name': 'Fx', 'class': 'ModuleScript', 'src': src('shared/Fx.lua')},
    {'svc': 'ServerScriptService', 'path': ['Aethra'], 'name': 'Arena', 'class': 'ModuleScript', 'src': src('server/Arena.lua')},
    {'svc': 'ServerScriptService', 'path': ['Aethra'], 'name': 'Vehicles', 'class': 'ModuleScript', 'src': src('server/Vehicles.lua')},
    {'svc': 'ServerScriptService', 'path': ['Aethra'], 'name': 'Combat', 'class': 'ModuleScript', 'src': src('server/Combat.lua')},
    {'svc': 'ServerScriptService', 'path': ['Aethra'], 'name': 'Hazards', 'class': 'ModuleScript', 'src': src('server/Hazards.lua')},
    {'svc': 'ServerScriptService', 'path': ['Aethra'], 'name': 'Bots', 'class': 'ModuleScript', 'src': src('server/Bots.lua')},
    {'svc': 'ReplicatedStorage', 'path': ['Aethra'], 'name': 'Tracks', 'class': 'ModuleScript', 'src': src('shared/Tracks.lua')},
    {'svc': 'ServerScriptService', 'path': ['Aethra'], 'name': 'Scenery', 'class': 'ModuleScript', 'src': src('server/Scenery.lua')},
    {'svc': 'ServerScriptService', 'path': ['Aethra'], 'name': 'Race', 'class': 'ModuleScript', 'src': src('server/Race.lua')},
    {'svc': 'ServerScriptService', 'path': ['Aethra'], 'name': 'Main', 'class': 'Script', 'src': src('server/Main.server.lua')},
    {'svc': 'StarterPlayer', 'path': ['StarterPlayerScripts'], 'name': 'AethraClient', 'class': 'LocalScript', 'src': src('client/Client.client.lua')},
]
json.dump(items, open(os.path.join(here, 'paquete.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print(len(items), 'scripts,', os.path.getsize(os.path.join(here, 'paquete.json')), 'bytes')
