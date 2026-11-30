# Lista de archivos (ruta → hash y tamaño) para subir el juego a Cloudflare (sitio «ecos-de-aethra»).
# Mismo hash que usa wrangler: blake3(base64(contenido) + extensión), 32 caracteres. Uso: python3 tools/cf_manifest.py
import subprocess, os, json, base64, blake3
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(root)
skip = ('prototipos/', 'tools/', 'model_sheet', 'README', '.gitignore', '.assetsignore', 'wrangler.jsonc')
man = {}
for f in subprocess.check_output(['git', 'ls-files']).decode().splitlines():
    if f.startswith(skip): continue
    b = open(f, 'rb').read(); ext = os.path.splitext(f)[1][1:]
    man['/' + f] = {'hash': blake3.blake3((base64.b64encode(b).decode() + ext).encode()).hexdigest()[:32], 'size': len(b)}
json.dump(man, open('tools/cf_manifest.json', 'w'))
print(len(man), 'archivos')
