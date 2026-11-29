# Piezas del taller (llantas, motores, turbos, mejoras de destrucción) generadas en 3D:
#  - gltfpack las simplifica conservando UV (unos 6-8 mil triángulos),
#  - texturas a 512 px JPEG (color, normales y metal/rugosidad: las piezas sí son de metal),
#  - escribe assets/parts/<id>.glb.js
# Uso: GLTFPACK=ruta python pack_parts.py <carpeta_glb> <repo>
import base64, io, os, subprocess, sys, tempfile
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); import pack
GP = os.environ.get('GLTFPACK', 'gltfpack')
def shrink_pbr(js, bin_, tex=512):
    views = js.get('bufferViews', []); data = [bin_[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']] for v in views]
    for im in js.get('images', []):
        if 'bufferView' not in im: continue
        img = Image.open(io.BytesIO(data[im['bufferView']])).convert('RGB')
        if max(img.size) > tex: img = img.resize((tex, tex), Image.LANCZOS)
        o = io.BytesIO(); img.save(o, 'JPEG', quality=84); data[im['bufferView']] = o.getvalue(); im['mimeType'] = 'image/jpeg'
    nb, off = b'', 0
    for v, d in zip(views, data):
        pad = (4 - off % 4) % 4; nb += b'\x00' * pad; off += pad; v['byteOffset'] = off; v['byteLength'] = len(d); nb += d; off += len(d)
    js['buffers'] = [{'byteLength': len(nb)}]; return js, nb
src, repo = sys.argv[1], sys.argv[2]; out = os.path.join(repo, 'assets', 'parts'); os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(src)):
    if not f.endswith('.glb'): continue
    pid = f[:-4].replace('aeth_', ''); tgt = 6000 if pid.startswith('ll_') else 8000
    js, b = pack.read_glb(open(os.path.join(src, f), 'rb').read()); p = js['meshes'][0]['primitives'][0]
    tri = js['accessors'][p['indices']]['count'] // 3; ratio = min(1, tgt / tri)
    with tempfile.TemporaryDirectory() as d:
        o = os.path.join(d, 'o.glb'); subprocess.run([GP, '-i', os.path.join(src, f), '-o', o, '-si', f'{ratio:.3f}', '-noq'], check=True, capture_output=True)
        js, b = pack.read_glb(open(o, 'rb').read())
    data = pack.write_glb(*shrink_pbr(js, b))
    open(os.path.join(out, pid + '.glb.js'), 'w').write('export default "' + base64.b64encode(data).decode() + '";\n')
    print(pid, len(data) // 1024, 'KB')
