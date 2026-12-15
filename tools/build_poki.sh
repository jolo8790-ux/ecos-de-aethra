#!/bin/bash
# Arma el ZIP de Kart Destruction para subir a Poki for Developers.
# Uso (desde la raíz, en la rama karts): bash tools/build_poki.sh  →  /tmp/kart_destruction_poki.zip
# - Copia el juego sin lo que no se publica (.assetsignore)
# - three.js va dentro del ZIP (no depende de un CDN externo)
# - Marca el build como «Poki» (SDK activo desde el arranque)
set -e
# PORTAL=crazygames bash tools/build_poki.sh  →  /tmp/kart_destruction_crazygames.zip (mismo juego con el SDK de CrazyGames)
PORTAL=${PORTAL:-poki}
if [ "$PORTAL" = crazygames ]; then FLAG=__CG_BUILD; else FLAG=__POKI_BUILD; fi
ROOT=$(pwd); OUT=/tmp/${PORTAL}_dist; ZIP=/tmp/kart_destruction_${PORTAL}.zip
rm -rf "$OUT" "$ZIP"; mkdir -p "$OUT"
EXC=(--exclude=./.git --exclude=./sw.js --exclude=./roblox --exclude=./strings.json --exclude=./assets/intro --exclude=./assets/app/td_intro.mp4); while read -r l; do [ -n "$l" ] && EXC+=(--exclude="./$l"); done < .assetsignore
tar cf - "${EXC[@]}" . | (cd "$OUT" && tar xf -)
T=$(mktemp -d); (cd "$T" && npm pack three@0.160.0 >/dev/null 2>&1 && tar xzf three-0.160.0.tgz)
mkdir -p "$OUT/vendor/three/build" "$OUT/vendor/three/examples/jsm"
cp "$T/package/build/three.module.js" "$OUT/vendor/three/build/"
mkdir -p "$OUT/vendor/three/examples/jsm/loaders"; cp "$T/package/examples/jsm/loaders/GLTFLoader.js" "$OUT/vendor/three/examples/jsm/loaders/"
mkdir -p "$OUT/vendor/three/examples/jsm/objects"; cp "$T/package/examples/jsm/objects/Lensflare.js" "$OUT/vendor/three/examples/jsm/objects/" # destello del sol (gfx.js)
for d in postprocessing shaders geometries utils; do cp -r "$T/package/examples/jsm/$d" "$OUT/vendor/three/examples/jsm/"; done
rm -rf "$T"
FLAG=$FLAG python3 - "$OUT/index.html" <<'P'
import sys; p=sys.argv[1]; s=open(p).read()
s=s.replace('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js','./vendor/three/build/three.module.js')
s=s.replace('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/','./vendor/three/examples/jsm/')
import os
s=s.replace('<head>','<head>\n<script>window.'+os.environ['FLAG']+' = 1;</script>',1)
open(p,'w').write(s)
P
grep -q "cdn.jsdelivr" "$OUT/index.html" && echo "OJO: quedó un enlace al CDN" || true
# JS sin comentarios ni espacios (más liviano; los nombres se conservan para no romper nada)
E=$(mktemp -d); (cd "$E" && npm i esbuild@0.24.0 >/dev/null 2>&1)
for f in "$OUT"/js/*.js "$OUT"/js/zones/*.js; do "$E/node_modules/.bin/esbuild" "$f" --minify-whitespace --minify-syntax --legal-comments=none --charset=utf8 --log-level=error --outfile="$f.min" && mv "$f.min" "$f"; done
rm -rf "$E" "$OUT/tools" "$OUT/README.md"
(cd "$OUT" && zip -qr -9 "$ZIP" .)
ls -lh "$ZIP"
