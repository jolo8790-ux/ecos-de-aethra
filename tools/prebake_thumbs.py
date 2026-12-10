# Dibuja de una vez todas las imágenes fijas (karts, piezas, pilotos, estelas y cartas) y las guarda en assets/thumbs/,
# así el juego las muestra al instante en lugar de bajar modelos 3D y dibujarlas en el celular.
# Uso: python3 tools/prebake_thumbs.py   (necesita playwright + chrome; THREE_DIR apunta a una copia local de three@0.160.0)
import asyncio, base64, hashlib, io, json, os, sys
from playwright.async_api import async_playwright
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THREE = os.environ.get('THREE_DIR', '/tmp/web/package')
OUT = os.path.join(ROOT, 'assets', 'thumbs')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-proxy-server'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        pg.on('pageerror', lambda e: print('PAGEERR', e))
        async def route(r):
            u = r.request.url
            if 'poki-sdk.js' in u or 'crazygames-sdk' in u:
                await r.fulfill(body='', content_type='application/javascript'); return
            if 'cdn.jsdelivr.net/npm/three@0.160.0/' in u:
                await r.fulfill(path=THREE + '/' + u.split('three@0.160.0/')[1].split('?')[0], content_type='application/javascript'); return
            if u.startswith('http://local/'):
                f = ROOT + '/' + u[len('http://local/'):].split('?')[0]
                if os.path.isdir(f): f += '/index.html'
                if os.path.exists(f):
                    if f.endswith('.js'): await r.fulfill(path=f, content_type='application/javascript')
                    else: await r.fulfill(path=f)
                    return
                await r.fulfill(status=404); return
            await r.abort()
        await pg.route('**/*', route)
        await pg.goto('http://local/index.html?lang=es&prebake=1')
        await pg.wait_for_function("!document.getElementById('bKdStart').disabled", timeout=180000)
        await pg.click('#bKdStart', force=True)
        await pg.wait_for_function("window.__aethra && __aethra.race && __aethra.race.active", timeout=180000)
        await pg.evaluate("document.getElementById('bRaceLeave').click()"); await pg.wait_for_timeout(3000)
        n = await pg.evaluate("window.__prebake()", )
        print('dibujadas', n)
        dump = await pg.evaluate("window.__thumbDump")
        await b.close()
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith('.webp'): os.remove(os.path.join(OUT, f))
    idx, tot = {}, 0
    for key, url in sorted(dump.items()):
        raw = base64.b64decode(url.split(',', 1)[1])
        im = Image.open(io.BytesIO(raw)).convert('RGBA')
        if im.getbbox() is None: continue  # vacía: no se guarda (se dibujará en vivo)
        name = hashlib.sha1(key.encode()).hexdigest()[:12] + '.webp'
        im.save(os.path.join(OUT, name), 'WEBP', quality=82, method=6)
        tot += os.path.getsize(os.path.join(OUT, name)); idx[key] = name
    with open(os.path.join(OUT, 'index.js'), 'w') as fh:
        fh.write('// imágenes ya dibujadas (las genera tools/prebake_thumbs.py): clave → archivo\nexport default ' + json.dumps(idx, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('guardadas', len(idx), 'imágenes,', round(tot / 1e6, 2), 'MB')

asyncio.run(main())
