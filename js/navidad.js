// Adornos de Navidad (temporales): guirnalda de luces que se prenden y apagan, estrellitas y una estrella grande.
// Solo del 1 de diciembre al 6 de enero, solo en los menús (nunca tapa la partida) y se pueden apagar en Ajustes.
// Para quitarlos del todo basta con borrar este archivo y su import en main.js.

const COLORS = ['#fff6d8', '#ffd55a', '#ff5a4a', '#fff6d8', '#ffd55a', '#ff5a4a', '#7fe08a'];

export function xmasSeason(now = new Date()) { return now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6); }

let root = null;

function garland(w) {
  // cable en arcos (como en la foto: tramos que cuelgan entre ganchos) y una bombita cada ~95 px
  const span = Math.max(260, Math.min(420, w / 3)), sag = 34, n = Math.ceil(w / span) + 1;
  let path = `M 0 14`, bulbs = '';
  for (let i = 0; i < n; i++) {
    const x0 = i * span, x1 = x0 + span;
    path += ` Q ${x0 + span / 2} ${14 + sag * 2} ${x1} 14`;
    const per = Math.max(3, Math.round(span / 95));
    for (let k = 0; k < per; k++) {
      const t = (k + 0.5) / per, x = x0 + span * t, y = 14 + sag * 2 * 2 * t * (1 - t); // punto sobre la curva
      const c = COLORS[(i * per + k) % COLORS.length], d = ((i * per + k) * 0.37) % 2.4, dur = 1.6 + ((i * 7 + k * 3) % 5) * 0.35;
      bulbs += `<g class="xb" style="--c:${c};animation-delay:-${d.toFixed(2)}s;animation-duration:${dur.toFixed(2)}s" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
        <circle class="xg" r="15" fill="${c}"/><rect x="-3.2" y="-1" width="6.4" height="6" rx="1.5" fill="#b8c4e0"/>
        <ellipse cx="0" cy="13" rx="7" ry="10" fill="${c}"/><ellipse cx="-2.3" cy="9.5" rx="1.8" ry="3" fill="#fff" opacity=".55"/></g>`;
    }
  }
  return `<svg class="xGar" viewBox="0 0 ${w} 110" width="${w}" height="110" preserveAspectRatio="xMinYMin meet"><defs><filter id="xBlur"><feGaussianBlur stdDeviation="5"/></filter></defs>
    <path d="${path}" fill="none" stroke="#9fb4e6" stroke-opacity=".55" stroke-width="2"/>${bulbs}</svg>`;
}

function stars() {
  const pts = [[0.12, 0.42, 14], [0.46, 0.33, 9], [0.56, 0.78, 8], [0.88, 0.5, 10], [0.3, 0.86, 6], [0.75, 0.24, 7]];
  return pts.map(([x, y, s], i) => `<svg class="xs" style="left:${x * 100}%;top:${y * 100}%;width:${s * 2}px;height:${s * 2}px;animation-delay:-${i * 0.9}s" viewBox="-10 -10 20 20"><path d="M0-10 L1.8-1.8 10 0 1.8 1.8 0 10-1.8 1.8-10 0-1.8-1.8Z" fill="#fff6dc"/></svg>`).join('')
    + `<svg class="xBig" viewBox="-40 -60 80 120"><circle r="34" fill="#ffd75e" opacity=".18" filter="url(#xBlur2)"/><defs><filter id="xBlur2"><feGaussianBlur stdDeviation="9"/></filter></defs>
      <path d="M-18-18 18 18M18-18-18 18" stroke="#e8e8f0" stroke-width="2.5" stroke-linecap="round" opacity=".85"/>
      <path d="M0-48 4-5 30 0 4 5 0 58-4 5-30 0-4-5Z" fill="#ffd25e"/></svg>`;
}

function build() {
  if (root) root.remove();
  root = document.createElement('div'); root.id = 'xmas'; root.setAttribute('aria-hidden', 'true');
  let snow = ''; for (let i = 0; i < 34; i++) { const sz = 2 + (i * 7 % 5), x = (i * 37 % 100), d = 7 + (i * 13 % 9), dl = (i * 1.7) % d, dx = ((i % 5) - 2) * 14;
    snow += `<i class="xf" style="left:${x}%;width:${sz}px;height:${sz}px;--dx:${dx}px;animation-duration:${d}s;animation-delay:-${dl.toFixed(1)}s;opacity:${(0.45 + (i % 4) * 0.15).toFixed(2)}"></i>`; }
  root.innerHTML = `<div class="xSnow">${snow}</div>` + garland(Math.max(innerWidth, 400) + 40) + `<div class="xStars">${stars()}</div>`;
  document.body.appendChild(root);
}

const CSS = `
#xmas{position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden}
#xmas .xGar{position:absolute;left:-20px;top:calc(env(safe-area-inset-top,0px) - 20px);overflow:visible}
#xmas .xb{animation:xTw 2s ease-in-out infinite}
#xmas .xb .xg{filter:url(#xBlur);opacity:.55}
@keyframes xTw{0%,100%{opacity:1}45%{opacity:1}55%{opacity:.28}70%{opacity:.28}}
#xmas .xb:nth-child(3n) .xg{animation:xGl 2.6s ease-in-out infinite}
@keyframes xGl{0%,100%{opacity:.65}50%{opacity:.15}}
#xmas .xStars{position:absolute;inset:0}
#xmas .xs{position:absolute;opacity:.85;animation:xSt 3.2s ease-in-out infinite}
@keyframes xSt{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(.45);opacity:.25}}
#xmas .xBig{position:absolute;right:2.5%;top:17%;width:56px;height:84px;animation:xBg 4s ease-in-out infinite;filter:drop-shadow(0 0 10px rgba(255,210,94,.6))}
@keyframes xBg{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.08) rotate(4deg)}}
#xmas .xSnow{position:absolute;inset:0}
#xmas .xf{position:absolute;top:-10px;border-radius:50%;background:#fff;box-shadow:0 0 4px rgba(255,255,255,.7);animation:xFall linear infinite}
@keyframes xFall{0%{transform:translate3d(0,-10px,0)}50%{transform:translate3d(var(--dx),52vh,0)}100%{transform:translate3d(0,105vh,0)}}
body.racing #xmas, body.inGame #xmas{display:none}
@media (max-height:430px){#xmas .xGar{transform:scale(.8);transform-origin:0 0}#xmas .xBig{width:40px;height:60px;top:14%}}
@media (prefers-reduced-motion:reduce){#xmas *{animation:none!important}}
`;

// on: se prenden si es temporada y el jugador no los apagó · se llama de nuevo al cambiar el ajuste
export function initNavidad(settings) {
  window.__xmasHats = xmasSeason() && settings.xmas !== false; // gorritos de Papá Noel para los pilotos (karts y Destrucción)
  let st = document.getElementById('xmasCss');
  const want = xmasSeason() && settings.xmas !== false;
  if (!want) { if (root) { root.remove(); root = null; } return; }
  if (!st) { st = document.createElement('style'); st.id = 'xmasCss'; st.textContent = CSS; document.head.appendChild(st); }
  build();
  if (!initNavidad.r) { initNavidad.r = 1; let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (root) build(); }, 300); }); }
}

// gorrito de Papá Noel: cono rojo un poco caído, borde y pompón blancos
export function santaHat(THREE) {
  const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0xd42430, roughness: 0.8 }), white = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 1 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 14, 1, true), red); cone.position.set(0, 0.14, -0.03); cone.rotation.x = -0.45; g.add(cone);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), red); cap.rotation.x = Math.PI / 2; g.add(cap);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 18), white); brim.rotation.x = Math.PI / 2; g.add(brim);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), white); pom.position.set(0, 0.25, -0.13); g.add(pom);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.name = 'gorroNavidad';
  return g;
}
