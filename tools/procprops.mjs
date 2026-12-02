// Modelos de decorado hechos a mano por código: árboles, pinos, palmeras, arbustos, rocas, flores, farolas...
// Estilo low-poly facetado; los colores salen de una paleta (textura pequeña), cada cara con su tono.
import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
const OUT = process.argv[2] || '/home/claude/rbx/proc';
// ---------- utilidades ----------
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a, b) => a + rnd() * (b - a);
const V = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]); const norm = a => mul(a, 1 / (len(a) || 1));
// paleta: nombre → lista de tonos
const PAL = {
  leaf: ['#5f9e3a', '#4f8a32', '#6fae44', '#3f7a2c'], leaf2: ['#7aa83a', '#8ab846', '#6a9a30'], leafDark: ['#2f6a3a', '#3a7a44', '#285e34'],
  autumn: ['#d8822a', '#c86a22', '#e8a03a', '#b8521e'], pink: ['#e88aa8', '#f0a0bc', '#d87898'],
  pine: ['#2e6a48', '#3a7a52', '#28603f'], snow: ['#f4f8ff', '#e6eef8', '#ffffff'],
  bark: ['#7a5236', '#6a4630', '#86603e'], barkDark: ['#4a3a32', '#3e302a'], palmBark: ['#a8885a', '#96784e'],
  rock: ['#8a8a88', '#7a7a7a', '#9a9894', '#6e6e6c'], rockBrown: ['#9a7a5a', '#8a6c4e', '#a88a66'], rockDark: ['#4a4644', '#3e3a38', '#56524e'],
  sandstone: ['#d8a870', '#c8986a', '#e0b47e'], moss: ['#6a8a3a', '#5a7a32'],
  flowerR: ['#e84a4a'], flowerY: ['#f8d24a'], flowerW: ['#f4f0ea'], flowerP: ['#a86ad8'], stem: ['#4a8a32'],
  metal: ['#3a3a40', '#46464c'], lampGlow: ['#fff0b0'], wood: ['#9a6a42', '#8a5c38'], red: ['#c83a32'], gold: ['#e0b040'],
  grassBlade: ['#6aa83e', '#7ab84a', '#5a9834'], mushroomRed: ['#d83a3a'], mushroomCap: ['#f4e8d8'],
  gunDark: ['#2e2e32', '#38383c'], gunMetal: ['#7a7e86', '#868a92'], chrome: ['#c8ccd4', '#d8dce2'], copper: ['#c87a3a', '#b86a2e'], cyan: ['#4ad8ff', '#6ae0ff'], blueTank: ['#2a6ad8', '#3a7ae8'], redPaint: ['#c8302a', '#b8281f'], yellowPaint: ['#f0c020', '#e8b818'], black: ['#1a1a1c'], missileW: ['#e8e8ec', '#dcdce2'], olive: ['#5a6a3a', '#4e5e32'], plank: ['#b07a44', '#a06c3a', '#bc8650'], plankDark: ['#7a5230'], goldBright: ['#f8d040', '#ffe070', '#e8b830'], gem: ['#3ad8ff'], rainbow1: ['#ff5a5a', '#ffb43a', '#ffe84a'], rainbow2: ['#5ae86a', '#4ab4ff', '#b45aff'],
  seatR: ['#d8403a', '#c8362f'], seatB: ['#3a6ad8', '#2f5ac8'], seatY: ['#f0c040'], white: ['#f4f4f0', '#e8e8e2'], rubber: ['#2a2a2c', '#333336'], orange: ['#f07a2a'], hay: ['#e0c060', '#d4b050', '#e8cc70'], concrete: ['#b8b4ac', '#aca8a0'], balloonA: ['#e8483c', '#f8d24a'], balloonB: ['#3a8ae8', '#f4f4f0'], balloonC: ['#7a4ad8', '#f07a2a'], basket: ['#8a5a32'],
};
const names = Object.keys(PAL); const cells = []; for (const n of names) for (const c of PAL[n]) cells.push([n, c]);
const G = Math.ceil(Math.sqrt(cells.length)); const CELL = 16; const TEX = G * CELL;
const uvOf = {}; cells.forEach(([n, c], i) => { const x = i % G, y = Math.floor(i / G); (uvOf[n] = uvOf[n] || []).push([(x + 0.5) / G, (y + 0.5) / G]); });
async function paletteImage() {
  const buf = Buffer.alloc(TEX * TEX * 3);
  cells.forEach(([, c], i) => { const x0 = (i % G) * CELL, y0 = Math.floor(i / G) * CELL; const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const o = ((y0 + y) * TEX + x0 + x) * 3; buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; } });
  return sharp(buf, { raw: { width: TEX, height: TEX, channels: 3 } }).png().toBuffer();
}
// ---------- malla facetada ----------
class Mesh { constructor() { this.p = []; this.n = []; this.uv = []; }
  tri(a, b, c, pal) { const nn = norm(cross(sub(b, a), sub(c, a))); const u = uvOf[pal][Math.floor(rnd() * uvOf[pal].length)]; for (const v of [a, b, c]) { this.p.push(...v); this.n.push(...nn); this.uv.push(...u); } }
  quad(a, b, c, d, pal) { this.tri(a, b, c, pal); this.tri(a, c, d, pal); }
  get tris() { return this.p.length / 9; } }
// esfera geodésica deformada
function ico(sub_ = 1) { const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < sub_; s++) { const cache = {}; const mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (cache[k] === undefined) { cache[k] = v.length; v.push(norm(mul(add(v[a], v[b]), 0.5))); } return cache[k]; };
    const nf = []; for (const [a, b, c] of f) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } f = nf; }
  return { v, f }; }
function blob(m, c, r, pal, { sub = 1, jitter = 0.18, sy = 1, flatBottom = false } = {}) { const { v, f } = ico(sub);
  const vv = v.map(p => { const k = 1 + (rnd() - 0.5) * 2 * jitter; let q = [p[0] * r * k, p[1] * r * k * sy, p[2] * r * k]; if (flatBottom && q[1] < -r * 0.35 * sy) q[1] = -r * 0.35 * sy; return add(c, q); });
  for (const [a, b, cc] of f) m.tri(vv[a], vv[b], vv[cc], pal); }
function cyl(m, a, b, r0, r1, pal, seg = 7, caps = true) { const d = norm(sub(b, a)); const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const u = norm(cross(d, up)), w = cross(d, u);
  const ring = (c, r, ph) => Array.from({ length: seg }, (_, i) => { const t = (i / seg) * Math.PI * 2 + ph; return add(c, add(mul(u, Math.cos(t) * r), mul(w, Math.sin(t) * r))); });
  const A = ring(a, r0, 0), B = ring(b, r1, 0);
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; m.quad(A[i], A[j], B[j], B[i], pal); }
  if (caps) for (let i = 1; i < seg - 1; i++) { m.tri(B[0], B[i], B[i + 1], pal); m.tri(A[0], A[i + 1], A[i], pal); } }
function cone(m, base, h, r, pal, seg = 8, ph = 0) { const tip = add(base, [0, h, 0]); const P = Array.from({ length: seg }, (_, i) => { const t = (i / seg) * Math.PI * 2 + ph; const rr = r * R(0.85, 1.12); return add(base, [Math.cos(t) * rr, R(-0.15, 0.15) * h * 0.2, Math.sin(t) * rr]); });
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; m.tri(P[i], tip, P[j], pal); m.tri(P[j], base, P[i], pal); } }
function box(m, c, s, pal, rotY = 0) { const h = mul(s, 0.5); const cs = Math.cos(rotY), sn = Math.sin(rotY); const T = p => add(c, [p[0] * cs - p[2] * sn, p[1], p[0] * sn + p[2] * cs]);
  const v = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(q => T([q[0] * h[0], q[1] * h[1], q[2] * h[2]]));
  const F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]]; for (const [a, b, cc, d] of F) m.quad(v[a], v[b], v[cc], v[d], pal); }
// tronco curvo por segmentos
function trunk(m, h, r, pal, bend = 0.15, seg = 4) { let p = [0, 0, 0], dir = [R(-bend, bend), 1, R(-bend, bend)]; const pts = [p];
  for (let i = 0; i < seg; i++) { dir = norm(add(dir, [R(-bend, bend), 0, R(-bend, bend)])); p = add(p, mul(dir, h / seg)); pts.push(p); }
  for (let i = 0; i < seg; i++) cyl(m, pts[i], pts[i + 1], r * (1 - i / seg * 0.55), r * (1 - (i + 1) / seg * 0.55), pal, 7, i === seg - 1); return pts; }
// ---------- modelos ----------
const MODELS = {
  arbol_redondo: (v) => { const m = new Mesh(); const pal = ['leaf', 'leaf2', 'leafDark'][v % 3]; const h = R(4.5, 6); const pts = trunk(m, h, 0.55, 'bark', 0.12);
    const top = pts[pts.length - 1]; for (let i = 0; i < 6; i++) blob(m, add(top, [R(-2, 2), R(-0.5, 2.2), R(-2, 2)]), R(1.8, 2.8), pal, { sub: 1, jitter: 0.12 });
    for (let i = 0; i < 2; i++) { const b = add(pts[2], [0, 0, 0]); const e = add(b, [R(-2, 2), R(1, 2), R(-2, 2)]); cyl(m, b, e, 0.25, 0.15, 'bark', 5); blob(m, e, R(1.2, 1.8), pal); } return m; },
  arbol_alto: (v) => { const m = new Mesh(); const pal = v % 2 ? 'leaf2' : 'leaf'; const pts = trunk(m, 3, 0.45, 'bark', 0.05, 3); const top = pts[pts.length - 1];
    blob(m, add(top, [0, 4, 0]), 2.4, pal, { sub: 1, jitter: 0.14, sy: 2.4 }); return m; },
  arbol_otono: (v) => { const m = new Mesh(); const pal = v % 2 ? 'autumn' : 'pink'; const pts = trunk(m, 5, 0.5, 'bark', 0.15); const top = pts[pts.length - 1];
    for (let i = 0; i < 5; i++) blob(m, add(top, [R(-1.8, 1.8), R(-0.3, 1.8), R(-1.8, 1.8)]), R(1.7, 2.5), pal, { jitter: 0.12 }); return m; },
  pino: (v) => { const m = new Mesh(); cyl(m, [0, 0, 0], [0, 2.2, 0], 0.5, 0.4, 'bark', 6); const tiers = 4 + (v % 2); let y = 1.6, r = 3.2;
    for (let i = 0; i < tiers; i++) { cone(m, [0, y, 0], 3.4 - i * 0.2, r, 'pine', 9, rnd() * 3); y += 1.9; r *= 0.78; } return m; },
  pino_nieve: (v) => { const m = new Mesh(); cyl(m, [0, 0, 0], [0, 2.2, 0], 0.5, 0.4, 'bark', 6); let y = 1.6, r = 3.2;
    for (let i = 0; i < 4; i++) { cone(m, [0, y, 0], 3.2, r, 'pine', 9, rnd() * 3); cone(m, [0, y + 1.6, 0], 1.7, r * 0.62, 'snow', 9, rnd() * 3); y += 1.9; r *= 0.78; } return m; },
  palmera: () => { const m = new Mesh(); let p = [0, 0, 0]; const bend = [R(0.12, 0.22), 1, 0]; const pts = [p];
    for (let i = 0; i < 6; i++) { p = add(p, mul(norm(add(bend, [i * 0.05, 0, 0])), 1.3)); pts.push(p); }
    for (let i = 0; i < 6; i++) cyl(m, pts[i], pts[i + 1], 0.42 - i * 0.03, 0.39 - i * 0.03, 'palmBark', 6, i === 5);
    const top = pts[6]; for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + rnd() * 0.3; const L = R(3.6, 4.6); const tip = add(top, [Math.cos(a) * L, -R(0.8, 1.8), Math.sin(a) * L]); const mid = add(top, [Math.cos(a) * L * 0.5, 0.6, Math.sin(a) * L * 0.5]);
      const side = mul(norm(cross(sub(tip, top), [0, 1, 0])), 0.9); m.tri(top, add(mid, side), mid, 'leaf'); m.tri(top, mid, add(mid, mul(side, -1)), 'leaf'); m.tri(mid, add(mid, side), tip, 'leaf2'); m.tri(mid, tip, add(mid, mul(side, -1)), 'leaf2'); }
    blob(m, add(top, [0, -0.3, 0]), 0.55, 'bark'); return m; },
  arbusto: (v) => { const m = new Mesh(); const pal = ['leaf', 'leafDark', 'leaf2'][v % 3]; for (let i = 0; i < 4; i++) blob(m, [R(-1, 1), R(0.6, 1.1), R(-1, 1)], R(0.9, 1.4), pal, { flatBottom: true });
    if (v % 2 === 0) for (let i = 0; i < 5; i++) blob(m, [R(-1.2, 1.2), R(1, 1.9), R(-1.2, 1.2)], 0.18, ['flowerR', 'flowerY', 'flowerW', 'flowerP'][i % 4], { sub: 0, jitter: 0.1 }); return m; },
  roca: (v) => { const m = new Mesh(); const pal = ['rock', 'rockBrown', 'rockDark'][v % 3]; blob(m, [0, 1, 0], 2, pal, { sub: 2, jitter: 0.28, sy: R(0.55, 0.85), flatBottom: true });
    if (v % 2) blob(m, [R(1.4, 2), 0.5, R(-1, 1)], 0.9, pal, { sub: 1, jitter: 0.3, flatBottom: true }); return m; },
  pena: (v) => { const m = new Mesh(); const pal = v % 2 ? 'rock' : 'sandstone'; for (let i = 0; i < 3; i++) blob(m, [R(-0.8, 0.8), 2.5 + i * 2.2, R(-0.8, 0.8)], R(1.6, 2.2) - i * 0.3, pal, { sub: 1, jitter: 0.25, sy: 1.3 });
    blob(m, [0, 1, 0], 2.6, pal, { sub: 1, jitter: 0.2, flatBottom: true }); return m; },
  flores: () => { const m = new Mesh(); for (let i = 0; i < 9; i++) { const b = [R(-1.2, 1.2), 0, R(-1.2, 1.2)]; const t = add(b, [R(-0.15, 0.15), R(0.7, 1.2), R(-0.15, 0.15)]); cyl(m, b, t, 0.05, 0.04, 'stem', 4, false);
      blob(m, t, R(0.18, 0.26), ['flowerR', 'flowerY', 'flowerW', 'flowerP'][i % 4], { sub: 0, jitter: 0.1, sy: 0.6 }); }
    for (let i = 0; i < 12; i++) { const b = [R(-1.3, 1.3), 0, R(-1.3, 1.3)]; const a = rnd() * 6.28; const t = add(b, [Math.cos(a) * 0.25, R(0.5, 0.9), Math.sin(a) * 0.25]); const s = [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]; m.tri(add(b, s), add(b, mul(s, -1)), t, 'grassBlade'); m.tri(add(b, mul(s, -1)), add(b, s), t, 'grassBlade'); } return m; },
  arbol_seco: () => { const m = new Mesh(); const pts = trunk(m, 5, 0.45, 'barkDark', 0.25, 4);
    for (let i = 1; i < 4; i++) { const b = pts[i]; for (let k = 0; k < 2; k++) { const e = add(b, [R(-1.8, 1.8), R(0.6, 1.6), R(-1.8, 1.8)]); cyl(m, b, e, 0.18, 0.06, 'barkDark', 5); const e2 = add(e, [R(-0.8, 0.8), R(0.3, 0.8), R(-0.8, 0.8)]); cyl(m, e, e2, 0.06, 0.03, 'barkDark', 4); } } return m; },
  farola: () => { const m = new Mesh(); cyl(m, [0, 0, 0], [0, 0.4, 0], 0.45, 0.4, 'metal', 8); cyl(m, [0, 0.4, 0], [0, 6, 0], 0.16, 0.13, 'metal', 8); cyl(m, [0, 6, 0], [0.9, 6.4, 0], 0.08, 0.08, 'metal', 6);
    box(m, [0.9, 5.9, 0], [0.7, 0.8, 0.7], 'lampGlow'); cone(m, [0.9, 6.3, 0], 0.5, 0.6, 'metal', 4, Math.PI / 4); return m; },
  valla: () => { const m = new Mesh(); for (const x of [-2, 0, 2]) box(m, [x, 0.7, 0], [0.25, 1.4, 0.25], 'wood'); box(m, [0, 1.05, 0], [4.4, 0.18, 0.12], 'wood'); box(m, [0, 0.55, 0], [4.4, 0.18, 0.12], 'wood'); return m; },
  hongo: (v) => { const m = new Mesh(); const n = 1 + (v % 3); for (let i = 0; i < n; i++) { const b = [R(-1, 1) * (n > 1), 0, R(-1, 1) * (n > 1)]; const h = R(0.8, 1.6); cyl(m, b, add(b, [0, h, 0]), 0.22, 0.18, 'mushroomCap', 6);
      blob(m, add(b, [0, h, 0]), R(0.55, 0.8), v % 2 ? 'mushroomRed' : 'autumn', { sub: 1, jitter: 0.06, sy: 0.55, flatBottom: true }); } return m; },
  cactus: () => { const m = new Mesh(); cyl(m, [0, 0, 0], [0, 4, 0], 0.5, 0.45, 'leafDark', 8); blob(m, [0, 4, 0], 0.45, 'leafDark', { sub: 1, jitter: 0.02 });
    for (const s of [-1, 1]) { const b = [0, R(1.5, 2.5), 0]; const e = [s * 1.1, b[1], 0]; cyl(m, b, e, 0.3, 0.3, 'leafDark', 6, false); cyl(m, e, add(e, [0, R(1, 1.6), 0]), 0.3, 0.28, 'leafDark', 6); } return m; },
};
Object.assign(MODELS, {
  tribuna: (v) => { const m = new Mesh(); const W = 16, rows = 5; const seat = ['seatR', 'seatB', 'seatY'][v % 3];
    for (let r = 0; r < rows; r++) { box(m, [0, 0.6 + r * 1.1, -r * 1.4], [W, 1.2 + r * 2.2 - r * 2.2 + 1.2, 1.4], 'concrete'); box(m, [0, 1.5 + r * 1.1, -r * 1.4 + 0.2], [W - 0.6, 0.5, 0.7], seat); }
    for (let r = 0; r < rows; r++) box(m, [0, (r * 1.1) / 2 + 0.3, -r * 1.4 - 0.7], [W, r * 1.1 + 0.6, 0.2], 'concrete');
    for (const x of [-W / 2 + 0.3, W / 2 - 0.3]) { box(m, [x, 4.5, -rows * 1.4 + 0.5], [0.4, 9, 0.4], 'metal'); box(m, [x, 3.2, 0.6], [0.4, 6.4, 0.4], 'metal'); }
    const top = [0, 9.3, -2.6]; box(m, top, [W + 1, 0.4, rows * 1.4 + 2.6], seat); box(m, [0, 0.3, -rows * 1.4 / 2 + 0.3], [W, 0.6, rows * 1.4 + 1.2], 'concrete'); return m; },
  bandera: (v) => { const m = new Mesh(); cyl(m, [0, 0, 0], [0, 9, 0], 0.12, 0.1, 'metal', 6); blob(m, [0, 9.1, 0], 0.2, 'gold', { sub: 0 }); const pal = ['seatR', 'seatB', 'seatY'][v % 3];
    const a = [0.1, 8.8, 0], b = [0.1, 6.6, 0]; for (let i = 0; i < 4; i++) { const x0 = 0.1 + i * 0.75, x1 = x0 + 0.75; const w0 = Math.sin(i * 1.3) * 0.3, w1 = Math.sin((i + 1) * 1.3) * 0.3; const h0 = 1 - i * 0.2, h1 = 1 - (i + 1) * 0.2; const c = 7.7;
      m.quad([x0, c - 1.1 * h0, w0], [x1, c - 1.1 * h1, w1], [x1, c + 1.1 * h1, w1], [x0, c + 1.1 * h0, w0], pal); m.quad([x0, c + 1.1 * h0, w0], [x1, c + 1.1 * h1, w1], [x1, c - 1.1 * h1, w1], [x0, c - 1.1 * h0, w0], pal); } void a; void b; return m; },
  neumaticos: (v) => { const m = new Mesh(); const n = 2 + (v % 3); for (let i = 0; i < n; i++) { const y = 0.45 + i * 0.9; cyl(m, [0, y - 0.45, 0], [0, y + 0.45, 0], 1.3, 1.3, 'rubber', 12); cyl(m, [0, y + 0.46, 0], [0, y + 0.47, 0], 0.7, 0.7, i % 2 ? 'white' : 'seatR', 12); } return m; },
  cono: () => { const m = new Mesh(); box(m, [0, 0.08, 0], [1.4, 0.16, 1.4], 'orange'); cone(m, [0, 0.16, 0], 1.9, 0.55, 'orange', 10); cyl(m, [0, 0.8, 0], [0, 1.1, 0], 0.37, 0.3, 'white', 10, false); return m; },
  fardo: () => { const m = new Mesh(); box(m, [0, 0.6, 0], [2.6, 1.2, 1.4], 'hay'); box(m, [0, 0.6, 0.71], [0.1, 1.22, 0.02], 'bark'); box(m, [0.7, 0.6, 0], [0.08, 1.22, 1.42], 'bark'); box(m, [-0.7, 0.6, 0], [0.08, 1.22, 1.42], 'bark'); return m; },
  globo: (v) => { const m = new Mesh(); const pal = ['balloonA', 'balloonB', 'balloonC'][v % 3]; blob(m, [0, 7, 0], 3.6, pal, { sub: 2, jitter: 0.02, sy: 1.15 }); cone(m, [0, 3.2, 0], -1.6, 1.6, pal, 10);
    box(m, [0, 0.5, 0], [1.4, 1, 1.4], 'basket'); for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) cyl(m, [x, 1, z], [x * 1.6, 3.4, z * 1.6], 0.04, 0.04, 'bark', 4, false); return m; },
});
// ---------- armas (frente hacia +Z), cajas y barriles ----------
const base = (m) => { cyl(m, [0, 0, 0], [0, 0.25, 0], 0.9, 0.85, 'gunDark', 10); cyl(m, [0, 0.25, 0], [0, 0.5, 0], 0.55, 0.5, 'gunMetal', 10); };
Object.assign(MODELS, {
  arma_torreta: () => { const m = new Mesh(); base(m); box(m, [0, 0.85, 0], [1.1, 0.6, 1.2], 'gunDark'); for (const x of [-0.25, 0.25]) cyl(m, [x, 0.85, 0.5], [x, 0.85, 2.2], 0.12, 0.12, 'gunMetal', 8); return m; },
  arma_metralla: () => { const m = new Mesh(); base(m); box(m, [0, 0.9, -0.1], [1.2, 0.7, 1.3], 'olive'); box(m, [0.8, 0.8, -0.2], [0.5, 0.6, 0.8], 'olive');
    cyl(m, [0, 0.9, 0.55], [0, 0.9, 1.0], 0.38, 0.38, 'gunDark', 10); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const x = Math.cos(a) * 0.22, y = 0.9 + Math.sin(a) * 0.22; cyl(m, [x, y, 0.9], [x, y, 2.6], 0.07, 0.07, 'gunMetal', 6); } cyl(m, [0, 0.9, 2.1], [0, 0.9, 2.25], 0.34, 0.34, 'gunDark', 10); return m; },
  arma_cohete: () => { const m = new Mesh(); base(m); box(m, [0, 1.15, 0.3], [1.6, 1.1, 1.8], 'olive');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = -0.5 + c * 0.5, y = 0.9 + r * 0.5; cyl(m, [x, y, 1.15], [x, y, 1.25], 0.2, 0.2, 'black', 8); cone(m, [x, y, 1.0], 0, 0, 'black'); blob(m, [x, y, 1.22], 0.12, 'redPaint', { sub: 0 }); } return m; },
  arma_misil: () => { const m = new Mesh(); base(m); box(m, [0, 0.75, 0.3], [0.5, 0.25, 2.4], 'gunMetal'); cyl(m, [0, 1.05, -0.7], [0, 1.05, 1.4], 0.22, 0.22, 'missileW', 10);
    const tip = [0, 1.05, 1.4]; const P = 10; for (let i = 0; i < P; i++) { const a0 = i / P * Math.PI * 2, a1 = (i + 1) / P * Math.PI * 2; m.tri([Math.cos(a0) * 0.22, 1.05 + Math.sin(a0) * 0.22, 1.4], [Math.cos(a1) * 0.22, 1.05 + Math.sin(a1) * 0.22, 1.4], [0, 1.05, 1.9], 'redPaint'); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; const d = [Math.cos(a), Math.sin(a)]; m.tri([d[0] * 0.2, 1.05 + d[1] * 0.2, -0.7], [d[0] * 0.55, 1.05 + d[1] * 0.55, -0.85], [d[0] * 0.2, 1.05 + d[1] * 0.2, -0.2], 'redPaint'); m.tri([d[0] * 0.2, 1.05 + d[1] * 0.2, -0.2], [d[0] * 0.55, 1.05 + d[1] * 0.55, -0.85], [d[0] * 0.2, 1.05 + d[1] * 0.2, -0.7], 'redPaint'); } void tip; return m; },
  arma_minas: () => { const m = new Mesh(); base(m); box(m, [0, 1.0, 0], [1.4, 0.9, 1.4], 'yellowPaint'); box(m, [0, 1.0, -0.72], [1.0, 0.5, 0.08], 'black');
    const mine = [0, 1.75, 0]; cyl(m, add(mine, [0, -0.2, 0]), add(mine, [0, 0.15, 0]), 0.6, 0.45, 'gunDark', 12); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; cone(m, add(mine, [Math.cos(a) * 0.35, 0.12, Math.sin(a) * 0.35]), 0.3, 0.08, 'gunMetal', 5); } blob(m, add(mine, [0, 0.2, 0]), 0.12, 'redPaint', { sub: 0 }); return m; },
  arma_bomba: () => { const m = new Mesh(); base(m); box(m, [0, 0.7, 0], [1.6, 0.2, 1.0], 'gunMetal'); for (const x of [-0.45, 0.45]) { blob(m, [x, 1.25, 0], 0.48, 'black', { sub: 1, jitter: 0.02 }); cyl(m, [x, 1.7, 0], [x, 1.95, 0.1], 0.06, 0.05, 'bark', 5); blob(m, [x, 1.98, 0.12], 0.08, 'orange', { sub: 0 }); } return m; },
  arma_fuego: () => { const m = new Mesh(); base(m); cyl(m, [-0.45, 0.6, -0.8], [-0.45, 0.6, 0.6], 0.4, 0.4, 'redPaint', 10); cyl(m, [0.45, 0.6, -0.8], [0.45, 0.6, 0.6], 0.4, 0.4, 'redPaint', 10);
    box(m, [0, 0.95, 0.2], [0.5, 0.4, 1.0], 'gunDark'); cyl(m, [0, 0.95, 0.6], [0, 0.95, 2.0], 0.14, 0.2, 'gunMetal', 8); cyl(m, [0, 0.95, 2.0], [0, 0.95, 2.3], 0.24, 0.26, 'gunDark', 8); blob(m, [0, 0.95, 2.38], 0.12, 'orange', { sub: 0 }); return m; },
  arma_reparar: () => { const m = new Mesh(); base(m); box(m, [0, 0.95, 0], [1.4, 0.8, 0.9], 'redPaint'); box(m, [0, 1.42, 0], [0.8, 0.12, 0.12], 'gunMetal');
    box(m, [0.2, 1.9, 0], [0.22, 1.3, 0.12], 'chrome'); box(m, [0.2, 2.6, 0], [0.6, 0.22, 0.14], 'chrome'); box(m, [0.2, 1.25, 0], [0.5, 0.2, 0.14], 'chrome'); return m; },
  arma_escudo: () => { const m = new Mesh(); base(m); cyl(m, [0, 0.5, 0], [0, 1.0, 0], 0.18, 0.18, 'gunMetal', 8); blob(m, [0, 1.3, 0], 0.75, 'cyan', { sub: 1, jitter: 0.03, sy: 0.5, flatBottom: true }); cyl(m, [0, 1.0, 0], [0, 1.1, 0], 0.85, 0.85, 'chrome', 14); return m; },
  arma_nitro: () => { const m = new Mesh(); base(m); for (const x of [-0.4, 0.4]) { cyl(m, [x, 0.75, -0.9], [x, 0.75, 0.9], 0.32, 0.32, 'blueTank', 10); cyl(m, [x, 0.75, 0.9], [x, 0.75, 1.15], 0.2, 0.12, 'chrome', 10); } box(m, [0, 0.75, 0], [1.1, 0.2, 0.2], 'chrome'); return m; },
  arma_sierra: () => { const m = new Mesh(); base(m); box(m, [0, 0.9, 0.6], [0.3, 0.3, 1.4], 'yellowPaint'); const c = [0, 0.9, 1.5]; const T = 16;
    for (let i = 0; i < T; i++) { const a0 = i / T * Math.PI * 2, a1 = (i + 1) / T * Math.PI * 2, am = (a0 + a1) / 2; const P = (a, r, x) => [x, c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r];
      for (const x of [-0.05, 0.05]) { m.tri([x, c[1], c[2]], P(a0, 0.95, x), P(a1, 0.95, x), 'chrome'); m.tri([x, c[1], c[2]], P(a1, 0.95, x), P(a0, 0.95, x), 'chrome'); }
      m.tri(P(a0, 0.95, 0), P(am, 1.2, 0), P(a1, 0.95, 0), 'gunMetal'); m.tri(P(a1, 0.95, 0), P(am, 1.2, 0), P(a0, 0.95, 0), 'gunMetal'); } cyl(m, [-0.12, c[1], c[2]], [0.12, c[1], c[2]], 0.2, 0.2, 'gunDark', 8); return m; },
  arma_iman: () => { const m = new Mesh(); base(m); cyl(m, [0, 0.5, 0], [0, 1.0, 0], 0.15, 0.15, 'gunMetal', 8);
    const pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; pts.push([Math.cos(a) * 0.7, 1.7 - Math.sin(a) * 0.7, 0.3]); } for (let i = 0; i < 8; i++) cyl(m, pts[i], pts[i + 1], 0.28, 0.28, 'redPaint', 8, false);
    for (const x of [-0.7, 0.7]) { cyl(m, [x, 1.7, 0.3], [x, 2.2, 0.3], 0.28, 0.28, 'redPaint', 8, false); cyl(m, [x, 2.2, 0.3], [x, 2.5, 0.3], 0.29, 0.29, 'chrome', 8); } return m; },
  arma_rayos: () => { const m = new Mesh(); base(m); cyl(m, [0, 0.5, 0], [0, 2.2, 0], 0.28, 0.22, 'gunDark', 10); for (let k = 0; k < 6; k++) cyl(m, [0, 0.7 + k * 0.25, 0], [0, 0.82 + k * 0.25, 0], 0.42, 0.42, 'copper', 12); blob(m, [0, 2.45, 0], 0.4, 'chrome', { sub: 1, jitter: 0.02 }); blob(m, [0, 2.45, 0], 0.18, 'cyan', { sub: 0 }); return m; },
  arma_pulso: () => { const m = new Mesh(); base(m); box(m, [0, 0.9, 0], [1.0, 0.6, 1.0], 'gunMetal'); cyl(m, [0, 0.95, 0.4], [0, 0.95, 1.6], 0.3, 0.36, 'gunDark', 10); for (let k = 0; k < 3; k++) cyl(m, [0, 0.95, 0.7 + k * 0.3], [0, 0.95, 0.78 + k * 0.3], 0.4, 0.4, 'cyan', 10); blob(m, [0, 0.95, 1.7], 0.3, 'cyan', { sub: 1, jitter: 0.02 }); return m; },
  arma_especial: () => { const m = new Mesh(); base(m); cyl(m, [0, 0.5, 0], [0, 0.9, 0], 0.2, 0.2, 'goldBright', 8); const c = [0, 1.6, 0];
    for (let i = 0; i < 5; i++) { const a0 = i / 5 * Math.PI * 2 - Math.PI / 2, a1 = a0 + Math.PI / 5, a2 = a0 + 2 * Math.PI / 5; const P = (a, r, z) => [Math.cos(a) * r, c[1] - Math.sin(a) * r, z];
      for (const z of [-0.15, 0.15]) { const s2 = z > 0; const A = P(a0, 0.8, 0), B = P(a1, 0.34, z), C2 = P(a2, 0.8, 0), O = [0, c[1], z]; if (s2) { m.tri(O, A, B, 'goldBright'); m.tri(O, B, C2, 'goldBright'); } else { m.tri(O, B, A, 'goldBright'); m.tri(O, C2, B, 'goldBright'); } } } return m; },
  caja_arma: () => { const m = new Mesh(); box(m, [0, 1, 0], [1.9, 1.9, 1.9], 'plank'); for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { }
    for (const s1 of [-1, 1]) { box(m, [s1 * 0.97, 1, 0], [0.08, 1.95, 0.3], 'plankDark'); box(m, [0, 1, s1 * 0.97], [0.3, 1.95, 0.08], 'plankDark'); box(m, [0, 1 + s1 * 0.85, 0.97], [1.95, 0.25, 0.08], 'plankDark'); box(m, [0, 1 + s1 * 0.85, -0.97], [1.95, 0.25, 0.08], 'plankDark'); box(m, [0.97, 1 + s1 * 0.85, 0], [0.08, 0.25, 1.95], 'plankDark'); box(m, [-0.97, 1 + s1 * 0.85, 0], [0.08, 0.25, 1.95], 'plankDark'); }
    for (const x of [-1, 1]) for (const y of [0.05, 1.95]) for (const z of [-1, 1]) box(m, [x * 0.95, y, z * 0.95], [0.25, 0.25, 0.25], 'gunMetal'); return m; },
  caja_dorada: () => { const m = new Mesh(); box(m, [0, 1, 0], [1.9, 1.9, 1.9], 'goldBright'); for (const x of [-1, 1]) for (const y of [0.05, 1.95]) for (const z of [-1, 1]) box(m, [x * 0.95, y, z * 0.95], [0.3, 0.3, 0.3], 'chrome');
    for (const s1 of [-1, 1]) { blob(m, [0, 1, s1 * 1.0], 0.35, 'gem', { sub: 0 }); blob(m, [s1 * 1.0, 1, 0], 0.35, 'gem', { sub: 0 }); } blob(m, [0, 2.0, 0], 0.35, 'gem', { sub: 0 }); return m; },
  barril_explosivo: () => { const m = new Mesh(); cyl(m, [0, 0, 0], [0, 2.8, 0], 0.95, 0.95, 'redPaint', 16); for (const y of [0.9, 1.9]) cyl(m, [0, y - 0.06, 0], [0, y + 0.06, 0], 0.99, 0.99, 'redPaint', 16, false);
    cyl(m, [0, 1.15, 0], [0, 1.65, 0], 0.965, 0.965, 'yellowPaint', 16, false); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; box(m, [Math.cos(a) * 0.975, 1.4, Math.sin(a) * 0.975], [0.18, 0.5, 0.04], 'black', -a + Math.PI / 2); }
    cyl(m, [0, 2.8, 0], [0, 2.86, 0], 0.88, 0.88, 'gunMetal', 16); cyl(m, [0.45, 2.86, 0], [0.45, 2.98, 0], 0.13, 0.13, 'gunDark', 8); return m; },
  caja_item: () => { const m = new Mesh(); box(m, [0, 1, 0], [1.8, 1.8, 1.8], 'rainbow2');
    for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { box(m, [s1 * 0.95, 1, s2 * 0.95], [0.22, 2.1, 0.22], 'white'); box(m, [s1 * 0.95, 1 + s2 * 0.95, 0], [0.22, 0.22, 2.1], 'white'); box(m, [0, 1 + s1 * 0.95, s2 * 0.95], [2.1, 0.22, 0.22], 'white'); } return m; },
});
const VARIANTS = { arma_torreta: 1, arma_metralla: 1, arma_cohete: 1, arma_misil: 1, arma_minas: 1, arma_bomba: 1, arma_fuego: 1, arma_reparar: 1, arma_escudo: 1, arma_nitro: 1, arma_sierra: 1, arma_iman: 1, arma_rayos: 1, arma_pulso: 1, arma_especial: 1, caja_arma: 1, caja_dorada: 1, barril_explosivo: 1, caja_item: 1, tribuna: 2, bandera: 3, neumaticos: 2, cono: 1, fardo: 1, globo: 3, arbol_redondo: 3, arbol_alto: 2, arbol_otono: 2, pino: 2, pino_nieve: 2, palmera: 2, arbusto: 3, roca: 3, pena: 2, flores: 2, arbol_seco: 2, farola: 1, valla: 1, hongo: 3, cactus: 1 };
// ---------- escribir un GLB por modelo ----------
const io = new NodeIO(); const png = await paletteImage();
let total = 0;
for (const [name, nv] of Object.entries(VARIANTS)) for (let v = 0; v < nv; v++) {
  seed = 1000 + name.length * 97 + v * 31; const m = MODELS[name](v);
  // base en y=0 y centrado
  let mnx = 1e9, mxx = -1e9, mny = 1e9, mnz = 1e9, mxz = -1e9; for (let i = 0; i < m.p.length; i += 3) { mnx = Math.min(mnx, m.p[i]); mxx = Math.max(mxx, m.p[i]); mny = Math.min(mny, m.p[i + 1]); mnz = Math.min(mnz, m.p[i + 2]); mxz = Math.max(mxz, m.p[i + 2]); }
  const cxx = (mnx + mxx) / 2, czz = (mnz + mxz) / 2; for (let i = 0; i < m.p.length; i += 3) { m.p[i] -= cxx; m.p[i + 1] -= mny; m.p[i + 2] -= czz; }
  const id = `${name}${nv > 1 ? '_' + (v + 1) : ''}`;
  const doc = new Document(); const buf = doc.createBuffer();
  const tex = doc.createTexture('paleta').setImage(png).setMimeType('image/png');
  const mat = doc.createMaterial(id).setBaseColorTexture(tex).setRoughnessFactor(0.9).setMetallicFactor(0);
  const prim = doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.p)).setBuffer(buf))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.n)).setBuffer(buf))
    .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(m.uv)).setBuffer(buf));
  const mesh = doc.createMesh(id + '_1').addPrimitive(prim);
  doc.createScene().addChild(doc.createNode(id + '_1').setMesh(mesh));
  await io.write(`${OUT}/${id}.glb`, doc); total++;
  console.log(id, m.tris);
}
console.log('modelos', total, 'paleta', TEX + 'px');
