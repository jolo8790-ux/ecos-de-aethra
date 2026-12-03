// Efectos del Junkyard en la web: texturas de humo/fuego/chispas para las partículas
// y el arma montada a la vista sobre el vehículo (cambia según el arma que tengas).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { DecalGeometry as _Decal } from 'three/addons/geometries/DecalGeometry.js';

const rnd = (a, b) => a + Math.random() * (b - a);
function tex(size, draw) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; draw(cv.getContext('2d'), size);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// bocanada suave hecha de varias manchas difusas (no un círculo perfecto)
const puff = (c, s, blobs, core, edge) => {
  for (let i = 0; i < blobs; i++) {
    const a = Math.random() * 6.28, d = Math.random() * s * 0.16, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, r = s * rnd(0.22, 0.36);
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, core); g.addColorStop(0.55, edge); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
};
let _T = null;
export function fxTex() {
  if (_T) return _T;
  _T = {
    smoke: tex(128, (c, s) => { puff(c, s, 14, 'rgba(235,232,228,.32)', 'rgba(200,196,190,.14)');
      c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(0,0,0,${rnd(0.05, 0.18)})`; c.beginPath(); c.arc(rnd(0, s), rnd(0, s), rnd(3, 10), 0, 7); c.fill(); } }),
    fire: tex(128, (c, s) => { puff(c, s, 10, 'rgba(255,236,170,.55)', 'rgba(255,120,30,.25)');
      const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.2); g.addColorStop(0, 'rgba(255,250,220,.9)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }),
    flash: tex(128, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.25, 'rgba(255,220,140,.8)'); g.addColorStop(0.6, 'rgba(255,120,40,.25)'); g.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }),
    spark: tex(32, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.3, 'rgba(255,210,110,.9)'); g.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }),
    // marca quemada en el suelo: centro negro, borde irregular y hollín
    scorch: tex(128, (c, s) => { for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, d = rnd(0, s * 0.18), x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, r = s * rnd(0.18, 0.34);
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(12,10,8,.55)'); g.addColorStop(0.7, 'rgba(20,16,12,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; for (let k = 0; k < 9; k++) { const a = Math.random() * 6.28; c.beginPath(); c.moveTo(s / 2, s / 2); c.lineTo(s / 2 + Math.cos(a) * s * rnd(0.3, 0.48), s / 2 + Math.sin(a) * s * rnd(0.3, 0.48)); c.stroke(); } }),
    // onda expansiva: anillo de polvo
    ring: tex(128, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,240,220,0)'); g.addColorStop(0.7, 'rgba(255,235,210,.6)'); g.addColorStop(0.85, 'rgba(255,220,180,.35)'); g.addColorStop(1, 'rgba(255,220,180,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }),
  };
  return _T;
}

// ---------- armas montadas ----------
let _MM = null;
const mats = () => _MM || (_MM = {
  gun: new THREE.MeshStandardMaterial({ color: 0x34373c, roughness: 0.42, metalness: 0.85 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.32, metalness: 0.9 }),
  olive: new THREE.MeshStandardMaterial({ color: 0x4a5236, roughness: 0.7, metalness: 0.35 }),
  red: new THREE.MeshStandardMaterial({ color: 0xc02a20, roughness: 0.45, metalness: 0.3 }),
  white: new THREE.MeshStandardMaterial({ color: 0xe6e6e0, roughness: 0.4, metalness: 0.2 }),
  hazard: new THREE.MeshStandardMaterial({ color: 0xf0c020, roughness: 0.55, metalness: 0.2 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xc8783a, roughness: 0.3, metalness: 0.95 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x2a6ad8, roughness: 0.3, metalness: 0.6 }),
  green: new THREE.MeshStandardMaterial({ color: 0x2f8a3a, roughness: 0.6, metalness: 0.2 }),
  black: new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.5, metalness: 0.5 }),
  hole: new THREE.MeshBasicMaterial({ color: 0x050505 }),
});
const glow = (col, op = 1) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.2, roughness: 0.3, metalness: 0, transparent: op < 1, opacity: op });
const B = (w, h, l, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.set(x, y, z); return o; };
const C = (r1, r2, h, m, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
const put = (par, m) => { par.add(m); return m; };
const along = (o, x, y, z) => { o.rotation.x = Math.PI / 2; o.position.set(x, y, z); return o; }; // cilindro acostado hacia adelante (+z)

// cada arma devuelve un grupo con el frente hacia +z y la base en y = 0
export function makeMount(id, n = 1) {
  const K = mats(), g = new THREE.Group(), U = g.userData; g.name = 'montaje';
  const base = () => { g.add(C(0.3, 0.34, 0.12, K.gun, 14)); };
  if (id === 'metralla') { // ametralladora rotativa con caja de balas
    base(); g.add(B(0.38, 0.3, 0.5, K.gun, 0, 0.25, 0)); g.add(B(0.2, 0.24, 0.32, K.olive, 0.3, 0.24, -0.05));
    const rot = new THREE.Group(); rot.position.set(0, 0.27, 0.25); g.add(rot);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; rot.add(along(C(0.035, 0.035, 0.95, K.steel, 6), Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.45)); }
    for (const z of [0.25, 0.8]) rot.add(along(C(0.13, 0.13, 0.05, K.gun, 12), 0, 0, z));
    U.spin = rot;
  } else if (id === 'cohete') { // lanzacohetes de 3 tubos: se ven los cohetes que quedan
    base(); g.add(B(0.78, 0.36, 0.8, K.olive, 0, 0.3, 0.05));
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.24; g.add(along(C(0.1, 0.1, 0.04, K.hole, 10), x, 0.3, 0.46));
      if (i < n) { g.add(along(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 10), K.red), x, 0.3, 0.55)); } }
    g.add(B(0.8, 0.05, 0.82, K.hazard, 0, 0.5, 0.05));
  } else if (id === 'misil') { // misil grande sobre un riel
    base(); g.add(B(0.12, 0.2, 0.3, K.gun, 0, 0.16, 0)); g.add(B(0.14, 0.06, 1.1, K.gun, 0, 0.29, 0.15));
    const m = new THREE.Group(); m.position.set(0, 0.43, 0.15); m.rotation.x = -0.06; g.add(m);
    m.add(along(C(0.11, 0.11, 1.0, K.white, 14), 0, 0, 0)); m.add(along(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 14), K.red), 0, 0, 0.65));
    m.add(along(C(0.112, 0.112, 0.06, K.black, 14), 0, 0, 0.3));
    for (let i = 0; i < 4; i++) { const f = B(0.02, 0.2, 0.18, K.red, 0, 0, -0.42); f.rotation.z = i * Math.PI / 2; const p = new THREE.Group(); p.add(f); f.position.y = 0.14; p.rotation.z = i * Math.PI / 2 + Math.PI / 4; p.position.z = 0; m.add(p); }
  } else if (id === 'minas') { // pila de minas con luz roja, en la parte de atrás
    g.position.z = -0.5; g.add(B(0.7, 0.06, 0.7, K.hazard, 0, 0.03, 0));
    for (let i = 0; i < n; i++) { const d = C(0.28, 0.3, 0.1, K.olive, 16); d.position.y = 0.11 + i * 0.12; g.add(d); const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6, 0, 6.28, 0, 1.6), glow(0xff2a1a)); l.position.y = 0.17 + i * 0.12; g.add(l); U.blink = (U.blink || []).concat(l); }
  } else if (id === 'bomba') { // mortero inclinado con las bombas al lado
    base(); const t = C(0.18, 0.2, 0.7, K.gun, 14); t.position.set(0, 0.42, 0.12); t.rotation.x = 0.75; g.add(t);
    put(g, along(C(0.15, 0.15, 0.02, K.hole, 12), 0, 0.67, 0.38)).rotation.x = 0.75 + Math.PI / 2;
    for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), K.black); b.position.set(i ? -0.32 : 0.32, 0.18, -0.15); g.add(b); const f = C(0.015, 0.015, 0.12, K.hazard, 5); f.position.set(i ? -0.32 : 0.32, 0.36, -0.15); g.add(f); }
  } else if (id === 'fuego') { // lanzallamas: dos tanques rojos y la boquilla con llama piloto
    base(); for (const x of [-0.18, 0.18]) g.add(along(C(0.13, 0.13, 0.65, K.red, 14), x, 0.24, -0.15));
    g.add(along(C(0.06, 0.07, 0.9, K.steel, 10), 0, 0.32, 0.4)); g.add(along(C(0.1, 0.07, 0.14, K.gun, 10), 0, 0.32, 0.88));
    const pf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 8), glow(0x4aa0ff, 0.8)); pf.rotation.x = Math.PI / 2; pf.position.set(0, 0.32, 1.02); g.add(pf); U.flick = pf;
  } else if (id === 'reparar') { // caja de herramientas verde con cruz y una llave
    g.add(B(0.6, 0.36, 0.45, K.green, 0, 0.18, 0)); g.add(B(0.4, 0.08, 0.06, K.white, 0, 0.27, 0.23)); g.add(B(0.08, 0.26, 0.06, K.white, 0, 0.22, 0.23)); g.add(B(0.5, 0.05, 0.05, K.steel, 0, 0.42, 0));
  } else if (id === 'escudo') { // emisor con cúpula que late
    base(); put(g, C(0.12, 0.16, 0.3, K.steel, 10)).position.y = 0.2;
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 10, 0, 6.28, 0, 1.5), glow(0x6ad8ff, 0.75)); d.position.y = 0.36; g.add(d); U.pulse = d;
  } else if (id === 'nitro') { // dos botellas azules inclinadas con mangueras
    for (const x of [-0.18, 0.18]) { const b = C(0.12, 0.12, 0.75, K.blue, 14); b.position.set(x, 0.34, -0.1); b.rotation.x = -0.45; g.add(b); const t = C(0.06, 0.08, 0.1, K.steel, 8); t.position.set(x, 0.7, -0.26); t.rotation.x = -0.45; g.add(t); }
    g.add(B(0.6, 0.06, 0.3, K.gun, 0, 0.04, -0.1));
  } else if (id === 'sierra') { // disco de sierra vertical al frente
    g.add(B(0.3, 0.28, 0.5, K.gun, 0, 0.14, 0)); const s = new THREE.Group(); s.position.set(0, 0.35, 0.42); g.add(s);
    const disc = C(0.42, 0.42, 0.03, K.steel, 24); disc.rotation.z = Math.PI / 2; s.add(disc);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, t = B(0.035, 0.1, 0.06, K.steel); t.position.set(0, Math.cos(a) * 0.45, Math.sin(a) * 0.45); t.rotation.x = -a; s.add(t); }
    put(s, C(0.08, 0.08, 0.06, K.red, 10)).rotation.z = Math.PI / 2; U.spinX = s;
  } else if (id === 'iman') { // imán de herradura rojo con puntas de acero
    base(); const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 10, 20, Math.PI), K.red); t.position.set(0, 0.48, 0.05); t.rotation.z = Math.PI; g.add(t);
    for (const x of [-0.3, 0.3]) g.add(B(0.2, 0.18, 0.2, K.steel, x, 0.42, 0.05));
    put(g, C(0.06, 0.06, 0.3, K.gun, 8)).position.set(0, 0.22, 0.05);
  } else if (id === 'rayos') { // bobina de Tesla: anillos de cobre y esfera que brilla
    base(); put(g, C(0.08, 0.1, 0.6, K.gun, 10)).position.y = 0.35;
    for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 16), K.copper); r.rotation.x = Math.PI / 2; r.position.y = 0.16 + i * 0.1; g.add(r); }
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), glow(0x7ab8ff)); s.position.y = 0.76; g.add(s); U.pulse = s;
  } else if (id === 'pulso') { // lanzagranadas de tambor con anillo violeta
    base(); g.add(along(C(0.2, 0.2, 0.3, K.gun, 12), 0, 0.3, 0)); g.add(along(C(0.08, 0.08, 0.6, K.steel, 10), 0, 0.3, 0.42));
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.03, 6, 18), glow(0xb07aff)); r.position.set(0, 0.3, 0.16); g.add(r); U.pulse = r;
  } else return null;
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; } });
  U.k = 1.55; return g;
}

// animación por cuadro: girar, latir, parpadear y aparecer con rebote
export function tickMount(g, dt, t, firing) {
  const U = g.userData;
  U.age = (U.age || 0) + dt; const a = Math.min(1, U.age / 0.35), s = a < 1 ? 1 + 1.6 * Math.pow(a - 1, 3) + 0.6 * Math.pow(a - 1, 2) : 1;
  g.scale.setScalar(Math.max(0.01, s) * (U.k || 1));
  if (U.spin) U.spin.rotation.z += dt * (firing ? 40 : 2);
  if (U.spinX) U.spinX.rotation.x += dt * (firing ? 30 : 6);
  if (U.pulse) U.pulse.material.emissiveIntensity = 1.6 + Math.sin(t * 6) * 0.9;
  if (U.flick) U.flick.scale.set(1, 0.8 + Math.random() * 0.5, 1);
  if (U.blink) for (const l of U.blink) l.visible = Math.sin(t * 7) > -0.2;
}

// neumático de verdad: perfil redondeado con dibujo de tacos en V, llanta con rayos y tuercas
let _tread = null; const _wg = {};
function treadTex() {
  if (_tread) return _tread;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#262422'; c.fillRect(0, 0, 128, 64);
  c.fillStyle = '#4a4744'; for (let k = 0; k < 2; k++) { const x = k * 64; c.beginPath(); c.moveTo(x + 6, 10); c.lineTo(x + 30, 30); c.lineTo(x + 6, 54); c.lineTo(x + 20, 54); c.lineTo(x + 44, 30); c.lineTo(x + 20, 10); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 300; i++) c.fillRect(Math.random() * 128, Math.random() * 64, 1.5, 1.5);
  _tread = new THREE.CanvasTexture(cv); _tread.wrapS = _tread.wrapT = THREE.RepeatWrapping; _tread.colorSpace = THREE.SRGBColorSpace; return _tread;
}
export function realWheel(r, w, spikes) {
  const key = r.toFixed(2) + ':' + w.toFixed(2); let G = _wg[key];
  if (!G) {
    const pts = [], n = 10; // perfil del neumático (radio, ancho)
    pts.push(new THREE.Vector2(r * 0.6, -w * 0.5));
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; pts.push(new THREE.Vector2(r * 0.82 + Math.cos(a) * r * 0.18, Math.sin(a) * w * 0.5)); }
    pts.push(new THREE.Vector2(r * 0.6, w * 0.5));
    const tire = new THREE.LatheGeometry(pts, 36).rotateZ(Math.PI / 2);
    const tt = treadTex().clone(); tt.needsUpdate = true; tt.repeat.set(Math.round(r * 9), 1);
    G = _wg[key] = { tire, tireM: new THREE.MeshStandardMaterial({ color: 0xffffff, map: tt, bumpMap: tt, bumpScale: 2.5, roughness: 0.92, metalness: 0 }),
      rim: new THREE.CylinderGeometry(r * 0.6, r * 0.6, w * 0.82, 20).rotateZ(Math.PI / 2), dish: new THREE.CylinderGeometry(r * 0.48, r * 0.52, w * 0.9, 20).rotateZ(Math.PI / 2),
      spoke: new THREE.BoxGeometry(w * 0.92, r * 0.1, r * 0.44), nut: new THREE.CylinderGeometry(r * 0.04, r * 0.04, w * 0.98, 6).rotateZ(Math.PI / 2), cap: new THREE.CylinderGeometry(r * 0.13, r * 0.16, w * 1.02, 12).rotateZ(Math.PI / 2) };
  }
  const K = mats(), g = new THREE.Group();
  const rimM = G.rimM || (G.rimM = new THREE.MeshStandardMaterial({ color: 0x8a9096, roughness: 0.3, metalness: 0.9 })), holeM = G.holeM || (G.holeM = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.6, metalness: 0.5 }));
  g.add(new THREE.Mesh(G.tire, G.tireM)); g.add(new THREE.Mesh(G.dish, holeM)); const rm = new THREE.Mesh(G.rim, rimM); rm.userData.rim = 1; g.add(rm);
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(G.spoke, rimM); s.userData.rim = 1; s.rotation.x = i / 6 * Math.PI * 2; s.position.set(0, Math.cos(i / 6 * Math.PI * 2) * r * 0.27, Math.sin(i / 6 * Math.PI * 2) * r * 0.27); g.add(s); }
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2, t = new THREE.Mesh(G.nut, K.steel); t.position.set(0, Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22); g.add(t); }
  g.add(new THREE.Mesh(G.cap, K.steel));
  if (spikes) for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), K.steel); c.rotation.z = -sd * Math.PI / 2; c.position.x = sd * (w / 2 + 0.3); g.add(c); }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return g;
}

// ---------- entorno: rocas, chapas corrugadas, contenedores ----------
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t, h = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm3 = (x, y, z) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * vnoise(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s; };
const _rockG = [];
// roca con forma irregular (facetas grandes + grietas), radio ~1, base plana enterrada
export function rockGeo(k = 0) {
  if (_rockG[k]) return _rockG[k];
  let g = new THREE.IcosahedronGeometry(1, 3); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const P = g.attributes.position, uv = new Float32Array(P.count * 2), o = k * 17.3, v = new THREE.Vector3();
  const cut = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => { const n = new THREE.Vector3(hash3(o, i, 1) - 0.5, hash3(o, i, 2) * 1.1 - 0.15, hash3(o, i, 3) - 0.5).normalize(); n.d = 0.62 + hash3(o, i, 4) * 0.22; return n; }); // planos de corte: caras talladas
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const n = v.clone().normalize();
    let r = 0.95 + fbm3(n.x * 1.6 + o, n.y * 1.6, n.z * 1.6) * 0.3;
    for (const c of cut) { const d = n.dot(c); if (d > 0.05) r = Math.min(r, c.d / d); }
    r += (fbm3(n.x * 9 + o, n.y * 9, n.z * 9) - 0.5) * 0.05;
    v.copy(n).multiplyScalar(r); if (v.y < -0.35) v.y = -0.35 - (v.y + 0.35) * 0.15;
    P.setXYZ(i, v.x, v.y, v.z); uv[i * 2] = Math.atan2(n.z, n.x) / 6.283 + 0.5; uv[i * 2 + 1] = v.y * 0.5 + 0.5;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g = g.toNonIndexed(); g.computeVertexNormals(); // caras talladas, aristas marcadas
  return (_rockG[k] = g);
}
const _rt = {};
// textura de roca: manchas, vetas horizontales y puntos; sirve también de relieve
export function rockTex(id = 'x') {
  if (_rt[id]) return _rt[id];
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), im = c.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = x / S * 6, ny = y / S * 6, wrap = (fx, fy) => fbm3(Math.cos(fx / 6 * 6.283) * 1.5, Math.sin(fx / 6 * 6.283) * 1.5, fy); // continua en horizontal
    const f = wrap(nx, ny * 1.3); let h = 0.62 + (f - 0.5) * 0.5 + (vnoise(x / S * 48, y / S * 48, 3) - 0.5) * 0.14;
    h += Math.sin(ny * 7 + f * 5) * 0.04; // estratos suaves
    const cr = Math.abs(wrap(nx * 1.7 + 3, ny * 1.7) - 0.5); if (cr < 0.018) h -= 0.22 * (1 - cr / 0.018); // grietas finas
    const g = Math.max(0, Math.min(255, h * 255)), i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = g; im.data[i + 3] = 255;
  }
  c.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (_rt[id] = t);
}
const _ct = {};
// chapa corrugada (contenedores, cercas): ondas verticales, óxido que chorrea, bordes con marco
export function corrugTex(hex, frame = true) {
  const key = hex + ':' + frame; if (_ct[key]) return _ct[key];
  const W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const col = new THREE.Color(hex), rgb = (k, a = 1) => `rgba(${Math.round(col.r * 255 * k)},${Math.round(col.g * 255 * k)},${Math.round(col.b * 255 * k)},${a})`;
  c.fillStyle = rgb(1); c.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 8) { const g = c.createLinearGradient(x, 0, x + 8, 0); g.addColorStop(0, rgb(0.72)); g.addColorStop(0.35, rgb(1.12)); g.addColorStop(0.7, rgb(0.95)); g.addColorStop(1, rgb(0.7)); c.fillStyle = g; c.fillRect(x, 0, 8, H); }
  for (let i = 0; i < 26; i++) { const x = Math.random() * W, y = Math.random() * H * 0.7, l = 10 + Math.random() * 60; const g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(110,52,22,.55)'); g.addColorStop(1, 'rgba(110,52,22,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + Math.random() * 5, l); } // chorreado de óxido
  for (let i = 0; i < 500; i++) { c.fillStyle = Math.random() < 0.6 ? `rgba(90,45,20,${Math.random() * 0.35})` : `rgba(255,255,255,${Math.random() * 0.12})`; c.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1 + Math.random() * 3); }
  const g2 = c.createLinearGradient(0, H * 0.75, 0, H); g2.addColorStop(0, 'rgba(60,40,25,0)'); g2.addColorStop(1, 'rgba(60,40,25,.55)'); c.fillStyle = g2; c.fillRect(0, 0, W, H); // suciedad abajo
  if (frame) { c.fillStyle = rgb(0.55); c.fillRect(0, 0, W, 6); c.fillRect(0, H - 7, W, 7); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (_ct[key] = t);
}
// contenedor marítimo: caja corrugada con marco, puertas con barras y cerrojos en un extremo
export function container(L, H, W, hex) {
  const g = new THREE.Group(), tx = corrugTex(hex).clone(); tx.needsUpdate = true; tx.repeat.set(L / 3, 1);
  const side = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tx, bumpMap: tx, bumpScale: 3, roughness: 0.62, metalness: 0.45 });
  const endT = corrugTex(hex).clone(); endT.needsUpdate = true; endT.repeat.set(W / 3, 1);
  const end = new THREE.MeshStandardMaterial({ color: 0xffffff, map: endT, bumpMap: endT, bumpScale: 2, roughness: 0.62, metalness: 0.45 });
  const roof = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).multiplyScalar(0.8), roughness: 0.7, metalness: 0.4 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, L), [end.clone ? side : side, side, roof, roof, end, end]);
  // orden de caras de BoxGeometry: +x, -x, +y, -y, +z, -z
  box.material = [side, side, roof, roof, end, end]; box.position.y = H / 2; g.add(box);
  const fr = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).multiplyScalar(0.6), roughness: 0.6, metalness: 0.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, H + 0.02, 0.22), fr); p.position.set(sx * (W / 2 - 0.08), H / 2, sz * (L / 2 - 0.08)); g.add(p); }
  const bar = new THREE.MeshStandardMaterial({ color: 0x8a8e92, roughness: 0.4, metalness: 0.9 });
  for (const x of [-0.6, -0.2, 0.2, 0.6]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, H * 0.92, 6), bar); b.position.set(x * W / 2, H / 2, L / 2 + 0.04); g.add(b); }
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.06, H * 0.95, 0.04), fr); seam.position.set(0, H / 2, L / 2 + 0.02); g.add(seam);
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

// suelo fotográfico (generado con Artlist): se repite sin que se note el patrón mezclando dos escalas
const PHOTO_GROUND = { chatarreria: 1, caldera: 1, ciudad: 1, puerto: 1, glaciar: 1, base: 1 };
export function photoGround(T, mat, rep = 34) {
  if (!PHOTO_GROUND[T]) return false; const url = `assets/hd/suelo_${T}.jpg`;
  new THREE.TextureLoader().load(url, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8;
    mat.map = t; mat.bumpMap = t; mat.bumpScale = 1.2; mat.color.setHex({ puerto: 0xe2dcd2, glaciar: 0xeef0f2, ciudad: 0xf2ebe2 }[T] || 0xffffff); mat.roughness = 0.95;
    mat.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
        #ifdef USE_MAP
        vec2 gu = vMapUv; vec2 gu2 = mat2(0.8, -0.6, 0.6, 0.8) * gu * 0.37 + 0.13;
        vec4 ga = texture2D(map, gu), gb = texture2D(map, gu2);
        float gm = smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(gu.x * 0.21 + sin(gu.y * 0.17) * 2.0) * cos(gu.y * 0.19 + sin(gu.x * 0.13) * 1.7));
        vec4 sampledDiffuseColor = mix(ga, gb, gm * 0.65);
        diffuseColor *= sampledDiffuseColor;
        #endif`);
    };
    mat.customProgramCacheKey = () => 'photoGround'; mat.needsUpdate = true;
  });
  return true;
}

// roca fotográfica para las rocas y mesetas (tintada según la arena)
const ROCK_TINT = { chatarreria: 0xb89c88, caldera: 0x5a504c, ciudad: 0xc8c2ba, puerto: 0x9aa0a6, base: 0xc4b4a0 };
export function photoRock(T, mat) {
  if (!(T in ROCK_TINT)) return false;
  new THREE.TextureLoader().load(['ciudad', 'puerto', 'caldera'].includes(T) ? 'assets/hd/roca_gris.jpg' : 'assets/hd/roca.jpg', t => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.4); t.anisotropy = 4;
    mat.map = t; mat.bumpMap = t; mat.bumpScale = 2.2; mat.color.setHex(ROCK_TINT[T]); mat.roughness = 0.92; mat.needsUpdate = true;
  });
  return true;
}

// material con foto de Artlist (chapa estriada, barril, concreto, chatarra); se aplica al cargar
const _ptex = {};
export function photoMat(name, mat, rx = 1, ry = 1, tint = 0xffffff, bump = 1.5) {
  const key = name + ':' + rx + ':' + ry;
  const apply = t => { mat.map = t; mat.bumpMap = t; mat.bumpScale = bump; mat.color.setHex(tint); mat.needsUpdate = true; };
  if (_ptex[key]) { if (_ptex[key].image) apply(_ptex[key]); else _ptex[key].userData.wait.push(apply); return mat; }
  const t = _ptex[key] = new THREE.TextureLoader().load(`assets/hd/${name}.jpg`, tt => { for (const f of tt.userData.wait) f(tt); tt.userData.wait = []; });
  t.userData.wait = [apply]; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return mat;
}

// ---------- misil: estela de rayo lila y mira de fijación sobre el objetivo ----------
// estela: cinta doble (horizontal y vertical) que sigue al misil y se desvanece hacia la cola
export function makeTrail(col = 0xb070ff, width = 0.7, n = 28) {
  const pos = new Float32Array(n * 4 * 3), colr = new Float32Array(n * 4 * 3), idx = [];
  for (let i = 0; i < n - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o, b = a + 1, c = a + 4, d = a + 5; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 3;
  const pts = [], C = new THREE.Color(col), W = new THREE.Color(0xffffff);
  m.userData.C = C;
  m.userData.push = (x, y, z, t) => {
    pts.unshift([x, y, z, t]); if (pts.length > n) pts.pop();
    for (let i = 0; i < n; i++) {
      const p = pts[Math.min(i, pts.length - 1)], q = pts[Math.min(i + 1, pts.length - 1)];
      const f = pts.length > 1 ? 1 - i / (n - 1) : 0, w = width * (0.25 + 0.75 * f) * (0.85 + Math.random() * 0.3);
      let dx = p[0] - q[0], dz = p[2] - q[2]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const jx = (Math.random() - 0.5) * 0.18 * (1 - f), jy = (Math.random() - 0.5) * 0.18 * (1 - f); // chisporroteo de rayo
      const k = i * 12;
      pos.set([p[0] - dz * w + jx, p[1] + jy, p[2] + dx * w, p[0] + dz * w + jx, p[1] + jy, p[2] - dx * w, p[0] + jx, p[1] - w + jy, p[2], p[0] + jx, p[1] + w + jy, p[2]], k);
      const cc = C.clone().lerp(W, f * f * f * 0.25).multiplyScalar(f * 0.9);
      for (let v = 0; v < 4; v++) colr.set([cc.r, cc.g, cc.b], k + v * 3);
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  };
  return m;
}
let _retT = null;
// mira de fijación: anillo rojo con cuatro marcas (como en Roblox); late y gira
export function makeReticle() {
  if (!_retT) { const s = 128, cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d');
    c.strokeStyle = '#ff3228'; c.lineWidth = 7; c.shadowColor = '#ff3228'; c.shadowBlur = 8;
    c.beginPath(); c.arc(s / 2, s / 2, s * 0.34, 0, 7); c.stroke();
    c.fillStyle = '#ff3228'; for (let i = 0; i < 4; i++) { c.save(); c.translate(s / 2, s / 2); c.rotate(i * Math.PI / 2); c.fillRect(-3.5, -s * 0.5 + 2, 7, s * 0.2); c.restore(); }
    c.beginPath(); c.arc(s / 2, s / 2, 5, 0, 7); c.fill();
    _retT = new THREE.CanvasTexture(cv); _retT.colorSpace = THREE.SRGBColorSpace; }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _retT, transparent: true, depthTest: false, depthWrite: false }));
  sp.renderOrder = 10; sp.frustumCulled = false; return sp;
}

// ---------- estilo del vehículo: calcomanías, llantas y estelas de nitro (solo se ven: no cambian el juego) ----------
export const STYLE = {
  decal: [{ id: 'nada', name: 'Sin calcomanía', price: 0 }, { id: 'llamas', name: 'Llamas', price: 250 }, { id: 'rayo', name: 'Relámpago', price: 250 }, { id: 'numero', name: 'Número 8', price: 200 },
    { id: 'garras', name: 'Zarpazo', price: 300 }, { id: 'calavera', name: 'Calavera', price: 400 }, { id: 'tribal', name: 'Tribal', price: 350 }, { id: 'cuadros', name: 'Bandera a cuadros', price: 300 }, { id: 'corona', name: 'Corona', price: 0, season: true }],
  rim: [{ id: 'acero', name: 'Acero', price: 0, c: 0x8a9096 }, { id: 'negro', name: 'Negro mate', price: 150, c: 0x1e1e22, r: 0.6, m: 0.4 }, { id: 'oro', name: 'Oro', price: 400, c: 0xe0b040, r: 0.22, m: 1 },
    { id: 'cromo', name: 'Cromo', price: 300, c: 0xf0f4f8, r: 0.08, m: 1 }, { id: 'rojo', name: 'Rojo', price: 200, c: 0xc02020, r: 0.35, m: 0.6 }, { id: 'neon', name: 'Neón', price: 500, c: 0x30ffd0, e: 0x20d0a0 }, { id: 'amatista', name: 'Amatista', price: 0, season: true, c: 0xa060ff, r: 0.12, m: 1, e: 0x5a20c0 }],
  trail: [{ id: 'fuego', name: 'Fuego', price: 0 }, { id: 'plasma', name: 'Plasma azul', price: 350, c: 0x40a0ff, f: [0x80c8ff, 0x3070ff] }, { id: 'toxico', name: 'Tóxico', price: 350, c: 0x60ff40, f: [0xb0ff60, 0x40d020] },
    { id: 'lila', name: 'Rayo lila', price: 450, c: 0xb070ff, f: [0xd8b0ff, 0x9a50ff] }, { id: 'oro', name: 'Dorado', price: 450, c: 0xffc830, f: [0xffe080, 0xffa020] }, { id: 'arcoiris', name: 'Arcoíris', price: 700, c: -1, f: null }, { id: 'cometa', name: 'Cometa', price: 0, season: true, c: 0x9ef0ff, f: [0xffffff, 0x70e0ff] }],
  paint: [{ id: 'metal_oro', name: 'Oro pulido', price: 800, c: 0xc89a3a }, { id: 'metal_cromo', name: 'Cromado', price: 900, c: 0xc8ccd2 }, { id: 'metal_perla', name: 'Perla', price: 600, c: 0xe8e4dc }, { id: 'metal_magma', name: 'Magma', price: 700, c: 0x8a1a08 }, { id: 'metal_aurora', name: 'Aurora', price: 0, season: true, c: 0x3a8a9a }]
};
export const styleBy = (k, id) => STYLE[k].find(s => s.id === id) || STYLE[k][0];
const _dtex = {};
export function decalTex(id) { // dibujadas a mano en un lienzo: nada de imágenes ajenas
  if (_dtex[id]) return _dtex[id];
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), W = 512, H = 256;
  const grad = (a, b) => { const l = g.createLinearGradient(0, H, 0, 0); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (id === 'llamas') { g.fillStyle = grad('#ffe040', '#d81e00'); g.strokeStyle = '#2a0a00'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, H * 0.95);
    for (let k = 0; k < 6; k++) { const x0 = k * 85, h = 0.25 + (k % 3) * 0.13 + k * 0.04; g.quadraticCurveTo(x0 + 30, H * (0.9 - h * 1.4), x0 + 70, H * (0.25 - h * 0.2)); g.quadraticCurveTo(x0 + 50, H * (0.65 - h * 0.5), x0 + 90, H * 0.8); }
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill(); g.stroke(); }
  else if (id === 'rayo') { g.fillStyle = grad('#ffd020', '#fff6a0'); g.strokeStyle = '#1a1400'; g.lineWidth = 8; g.beginPath();
    const P = [[20, 150], [190, 70], [175, 120], [330, 50], [300, 110], [495, 40], [320, 170], [340, 130], [180, 210], [200, 160]]; P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.stroke(); }
  else if (id === 'numero') { g.fillStyle = '#f4f4f0'; g.strokeStyle = '#111'; g.lineWidth = 10; g.beginPath(); g.arc(W / 2, H / 2, 112, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#111'; g.font = '900 190px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8', W / 2, H / 2 + 10); }
  else if (id === 'garras') { for (let k = 0; k < 4; k++) { g.strokeStyle = '#111'; g.lineWidth = 34; g.beginPath(); g.moveTo(90 + k * 80, 30); g.quadraticCurveTo(150 + k * 80, 120, 120 + k * 80, 230); g.stroke();
    g.strokeStyle = '#d02010'; g.lineWidth = 20; g.stroke(); } }
  else if (id === 'calavera') { g.fillStyle = '#f2efe6'; g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath(); g.ellipse(W / 2, 105, 88, 82, 0, 0, 7); g.fill(); g.stroke();
    g.fillRect(W / 2 - 52, 160, 104, 62); g.strokeRect(W / 2 - 52, 160, 104, 62); g.fillStyle = '#111';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * 36, 110, 26, 30, 0, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(W / 2, 140); g.lineTo(W / 2 - 13, 165); g.lineTo(W / 2 + 13, 165); g.fill(); for (const x of [-30, 0, 30]) g.fillRect(W / 2 + x - 3, 180, 6, 42);
    g.strokeStyle = '#111'; g.lineWidth = 22; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 - 200 * s, 40); g.lineTo(W / 2 + 200 * s, 230); g.stroke(); }
    g.strokeStyle = '#f2efe6'; g.lineWidth = 12; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 - 200 * s, 40); g.lineTo(W / 2 - 100 * s, 88); g.moveTo(W / 2 + 100 * s, 183); g.lineTo(W / 2 + 200 * s, 230); g.stroke(); } }
  else if (id === 'tribal') { g.fillStyle = '#141414'; for (const s of [-1, 1]) { g.save(); g.translate(W / 2, H / 2); g.scale(s, 1); g.beginPath(); g.moveTo(0, -20);
    g.bezierCurveTo(60, -110, 160, -60, 240, -100); g.bezierCurveTo(170, -30, 120, -30, 90, 0); g.bezierCurveTo(160, 10, 200, 60, 250, 100); g.bezierCurveTo(150, 80, 70, 40, 0, 20); g.closePath(); g.fill(); g.restore(); } }
  else if (id === 'corona') { g.fillStyle = grad('#c88a10', '#ffe680'); g.strokeStyle = '#3a2400'; g.lineWidth = 9; g.beginPath(); g.moveTo(120, 220); g.lineTo(100, 70); g.lineTo(175, 140); g.lineTo(256, 30); g.lineTo(337, 140); g.lineTo(412, 70); g.lineTo(392, 220); g.closePath(); g.fill(); g.stroke();
    for (const [x, y, c] of [[100, 70, '#e02040'], [256, 30, '#30a0ff'], [412, 70, '#e02040']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = '#3a2400'; g.fillRect(130, 186, 252, 10); for (const x of [180, 256, 332]) { g.fillStyle = '#40e0a0'; g.beginPath(); g.arc(x, 170, 12, 0, 7); g.fill(); } }
  else if (id === 'cuadros') { const s = 32; for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { if (((x + y) / s) % 2) continue; const fade = Math.min(1, (W - x) / 200); g.fillStyle = `rgba(16,16,16,${fade})`; g.fillRect(x, y, s, s); } for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { if (!(((x + y) / s) % 2)) continue; g.fillStyle = `rgba(245,245,240,${Math.min(1, (W - x) / 200)})`; g.fillRect(x, y, s, s); } }
  // desgaste: la calcomanía también recibe golpes
  g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(0,0,0,${0.3 + Math.random() * 0.7})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, Math.random() * 6 + 1, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (_dtex[id] = t);
}
let _chromeEnv = null;
function chromeEnv() { // cielo y suelo pintados en un cubo: los metales tienen algo que reflejar en cualquier lugar
  if (_chromeEnv) return _chromeEnv;
  const face = (top, mid, bot, sun) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 64);
    l.addColorStop(0, top); l.addColorStop(0.5, mid); l.addColorStop(0.52, '#5a4434'); l.addColorStop(1, bot); g.fillStyle = l; g.fillRect(0, 0, 64, 64);
    if (sun) { const r = g.createRadialGradient(40, 22, 0, 40, 22, 22); r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } return c; };
  const side = s => face('#7ab0e8', '#f0e4d0', '#3a2a20', s), up = document.createElement('canvas'); up.width = up.height = 64; { const g = up.getContext('2d'); g.fillStyle = '#9cc8f4'; g.fillRect(0, 0, 64, 64); }
  const dn = document.createElement('canvas'); dn.width = dn.height = 64; { const g = dn.getContext('2d'); g.fillStyle = '#4a3828'; g.fillRect(0, 0, 64, 64); }
  const t = new THREE.CubeTexture([side(true), side(false), up, dn, side(false), side(true)]); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return (_chromeEnv = t);
}
const _rimM = {};
export function applyStyle(B, sty) { // se llama al armar el vehículo (antes de clonar materiales)
  if (!sty) return;
  const R = styleBy('rim', sty.rim);
  if (R.id !== 'acero') { const m = _rimM[R.id] || (_rimM[R.id] = new THREE.MeshStandardMaterial({ color: R.c, roughness: R.r ?? 0.3, metalness: R.m ?? 0.9, emissive: R.e || 0, emissiveIntensity: R.e ? 0.9 : 0, envMap: chromeEnv(), envMapIntensity: 1.2 }));
    for (const w of B.wheels) w.wh.traverse(o => { if (o.isMesh && o.userData.rim) o.material = m; }); }
  const P = STYLE.paint.find(p => p.id === sty.paint);
  if (P) (B.shell || B.body).traverse(o => { if (o.isMesh && !o.userData.baseGun && o.material && o.material.metalness !== undefined) { o.material.metalness = 0.8; o.material.roughness = P.id === 'metal_perla' ? 0.35 : 0.24; o.material.envMap = chromeEnv(); o.material.envMapIntensity = 1.3; } });
  const D = styleBy('decal', sty.decal);
  if (D.id !== 'nada' && _Decal) {
    B.root.updateMatrixWorld(true); const meshes = []; B.body.traverse(o => { if (o.isMesh && !o.userData.baseGun && !o.userData.decal && o.geometry && o.geometry.attributes.position.count > 20) meshes.push(o); });
    const bb = new THREE.Box3(); for (const m of meshes) if (!m.userData.part) bb.expandByObject(m); const sz = bb.getSize(new THREE.Vector3()), cy = bb.min.y + sz.y * 0.42;
    const mat = new THREE.MeshStandardMaterial({ map: decalTex(D.id), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.55, metalness: 0.1 });
    const shots = [[new THREE.Vector3(bb.max.x, cy, sz.z * 0.02), new THREE.Euler(0, Math.PI / 2, 0), new THREE.Vector3(sz.z * 0.55, sz.y * 0.4, sz.x * 0.6)],
      [new THREE.Vector3(bb.min.x, cy, sz.z * 0.02), new THREE.Euler(0, -Math.PI / 2, 0), new THREE.Vector3(sz.z * 0.55, sz.y * 0.4, sz.x * 0.6)]];
    if (D.id === 'numero' || D.id === 'calavera' || D.id === 'cuadros' || D.id === 'corona') shots.push([new THREE.Vector3(0, bb.max.y, bb.min.z + sz.z * 0.72), new THREE.Euler(-Math.PI / 2, 0, 0), new THREE.Vector3(sz.x * 0.62, sz.x * 0.31, sz.y * 1.2)]);
    for (const [p, e, s] of shots) for (const m of meshes) { try { const g = new _Decal(m, p, e, s); if (!g.attributes.position.count) { g.dispose(); continue; } g.applyMatrix4(new THREE.Matrix4().copy(m.matrixWorld).invert()); const d = new THREE.Mesh(g, mat); d.renderOrder = 2; d.userData.decal = true; m.add(d); /* pegada a su pieza: si sale volando, la calcomanía se va con ella */ } catch (er) {} }
  }
}

// ---------- trampas de la arena: prensa hidráulica, grúa con electroimán y pozo de fuego ----------
let _hz = null;
function hazardTex() { if (_hz) return _hz; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f2c018'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#161410';
  for (let k = -128; k < 256; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 16, 0); g.lineTo(k + 16 - 128, 128); g.lineTo(k - 128, 128); g.closePath(); g.fill(); }
  g.globalAlpha = 0.25; for (let k = 0; k < 300; k++) { g.fillStyle = Math.random() < 0.5 ? '#5a3a1a' : '#000'; g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 4, 1 + Math.random() * 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return (_hz = t); }
const _steel = () => new THREE.MeshStandardMaterial({ color: 0x8a8e92, roughness: 0.55, metalness: 0.35, map: hazardTex() ? null : null });
export function makePress() { // base con franjas, 4 columnas, viga y un bloque de acero que cae
  const g = new THREE.Group(), st = _steel(), hz = new THREE.MeshStandardMaterial({ map: hazardTex(), roughness: 0.6, metalness: 0.3 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 0.25, 32), hz); plate.position.y = 0.12; plate.receiveShadow = true; g.add(plate);
  for (const [x, z] of [[-4.6, -4.6], [4.6, -4.6], [-4.6, 4.6], [4.6, 4.6]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 13, 0.9), st); p.position.set(x, 6.5, z); p.castShadow = true; g.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.2, 10.6), st); beam.position.y = 13.4; beam.castShadow = true; g.add(beam);
  const ram = new THREE.Group(); const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 10, 16), new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: 0.15, metalness: 1 })); piston.position.y = 6; ram.add(piston);
  const block = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.2, 8.4), st); block.castShadow = true; ram.add(block);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.5, 8.5), hz); edge.position.y = -0.9; ram.add(edge);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2010, emissiveIntensity: 0 })); lamp.position.set(0, 14.4, 0); g.add(lamp);
  ram.position.y = 10; g.add(ram);
  return { g, ram, lamp, r: 4.6 };
}
export function makeMagnet() { // torre de grúa con brazo, cable y electroimán
  const g = new THREE.Group(), st = _steel(), yl = new THREE.MeshStandardMaterial({ map: hazardTex(), roughness: 0.55, metalness: 0.4 });
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 1.6), yl); tower.position.y = 9; tower.castShadow = true; g.add(tower);
  const base = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 4), st); base.position.y = 0.5; g.add(base);
  const arm = new THREE.Group(); arm.position.y = 18; g.add(arm);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 16), yl); boom.position.z = 6; boom.castShadow = true; arm.add(boom);
  const cw = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2, 2.4), st); cw.position.set(0, -0.6, -2.6); arm.add(cw);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 6), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); arm.add(cable);
  const mag = new THREE.Group(); const disk = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.8, 24), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.4, metalness: 0.9 })); mag.add(disk);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 0.6, 24), new THREE.MeshStandardMaterial({ color: 0xc02818, roughness: 0.5, metalness: 0.4 })); top.position.y = 0.7; mag.add(top);
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.05, 24), new THREE.MeshBasicMaterial({ color: 0x80c8ff, transparent: true, opacity: 0, depthWrite: false })); glow.position.y = -0.43; mag.add(glow);
  arm.add(mag); mag.position.set(0, -6, 12);
  return { g, arm, mag, cable, glow, reach: 12 };
}
export function makeFirePit() { // aro de chapa oxidada con el fondo al rojo
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.55, 10, 40), new THREE.MeshStandardMaterial({ color: 0x5a3a28, roughness: 0.8, metalness: 0.6 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.35; g.add(rim);
  const hot = new THREE.Mesh(new THREE.CircleGeometry(5, 40), new THREE.MeshStandardMaterial({ color: 0x2a0a04, emissive: 0xff4a10, emissiveIntensity: 0.4, roughness: 0.9 })); hot.rotation.x = -Math.PI / 2; hot.position.y = 0.06; g.add(hot);
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28, n = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.8, roughness: 0.4 })); n.position.set(Math.sin(a) * 3, 0.4, Math.cos(a) * 3); g.add(n); }
  return { g, hot, r: 5 };
}
