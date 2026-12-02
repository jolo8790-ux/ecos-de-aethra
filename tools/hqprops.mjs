// Modelos de mejor acabado para Roblox: formas suavizadas con biseles y texturas PBR generadas
// (color, normal y rugosidad/metal): madera con veta, metal rayado, pintura gastada, caucho, oro, hojas, corteza, roca...
// Escribe un solo GLB con un grupo por modelo (el importador de Roblox crea un Model por grupo).
import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
const OUT = process.argv[2] || '/home/claude/rbx/aethra_hq.glb';
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const TS = 512;

// ---------- ruido ----------
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s, P) { // con período P (textura sin costuras)
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const w = (a) => ((a % P) + P) % P;
  const a = hash(w(xi), w(yi), s), b = hash(w(xi + 1), w(yi), s), c = hash(w(xi), w(yi + 1), s), d = hash(w(xi + 1), w(yi + 1), s);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(u, v, s, base = 4, oct = 5) { let t = 0, amp = 0.5, f = base; for (let o = 0; o < oct; o++) { t += vnoise(u * f, v * f, s + o * 13, f) * amp; f *= 2; amp *= 0.5; } return t; }
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// ---------- texturas: f(u,v) → { c:[r,g,b], h, r (rugosidad), m (metal) } ----------
const TEX = {
  wood: (u, v) => { const plank = Math.floor(v * 4), pv = v * 4 - plank; const off = hash(plank, 1, 7) * 3;
    const g = Math.sin((u * 3 + off) * 24 + fbm(u, v * 0.25, 3, 4, 4) * 9) * 0.5 + 0.5; const n = fbm(u, v, 5, 8, 4);
    const seam = Math.min(pv, 1 - pv) < 0.03 ? 1 : 0; const base = hex('#a8713e'), dk = hex('#6e4524');
    const k = clamp(g * 0.55 + n * 0.45 + (hash(plank, 3, 9) - 0.5) * 0.3); let c = base.map((x, i) => mix(dk[i], x, k)); if (seam) c = c.map(x => x * 0.35);
    return { c, h: seam ? 0 : 0.6 + g * 0.15 + n * 0.1, r: 0.78, m: 0 }; },
  woodDark: (u, v) => { const t = TEX.wood(u * 1.3, v + 0.37); return { ...t, c: t.c.map(x => x * 0.62) }; },
  steel: (u, v) => { const n = fbm(u, v, 11, 8, 5); const scr = Math.abs(Math.sin((u * 0.7 + v * 0.3) * 90 + fbm(u, v, 2, 4, 3) * 40)) > 0.985 ? 1 : 0;
    const g = 120 + n * 60 + scr * 40; return { c: [g, g + 2, g + 6], h: 0.5 + n * 0.1 - scr * 0.1, r: clamp(0.35 + n * 0.3 - scr * 0.2), m: 1 }; },
  darkSteel: (u, v) => { const t = TEX.steel(u, v); return { ...t, c: t.c.map(x => x * 0.42), r: clamp(t.r + 0.15) }; },
  chrome: (u, v) => { const n = fbm(u, v, 17, 6, 4); const g = 200 + n * 40; return { c: [g, g, g + 4], h: 0.5, r: 0.12 + n * 0.1, m: 1 }; },
  gold: (u, v) => { const n = fbm(u, v, 19, 6, 5); return { c: [255, 200 + n * 30, 90 + n * 30], h: 0.5 + n * 0.05, r: 0.32 + n * 0.15, m: 1 }; },
  copper: (u, v) => { const n = fbm(u, v, 23, 6, 5); return { c: [200 + n * 30, 112 + n * 30, 60 + n * 10], h: 0.5, r: 0.3 + n * 0.2, m: 1 }; },
  rubber: (u, v) => { const n = fbm(u, v, 29, 10, 4); const g = 34 + n * 22; return { c: [g, g, g + 2], h: 0.5 + n * 0.1, r: 0.92, m: 0 }; },
  tread: (u, v) => { const n = fbm(u, v, 31, 10, 3); const gr = (Math.abs(((u * 16) % 1) - 0.5) < 0.12) || Math.abs(((v * 4 + (Math.floor(u * 16) % 2) * 0.5) % 1) - 0.5) < 0.06; const g = (gr ? 20 : 40) + n * 18;
    return { c: [g, g, g + 2], h: gr ? 0.2 : 0.7, r: 0.92, m: 0 }; },
  glass: (u, v) => ({ c: [150, 210, 255], h: 0.5, r: 0.05, m: 0 }),
  gem: (u, v) => { const n = fbm(u, v, 37, 4, 3); return { c: [60 + n * 40, 210 + n * 40, 255], h: 0.5, r: 0.08, m: 0.2 }; },
  hay: (u, v) => { const s = Math.sin(v * 140 + fbm(u, v, 41, 6, 3) * 30) * 0.5 + 0.5; const n = fbm(u, v, 43, 12, 3); return { c: [216 * (0.75 + s * 0.3), 180 * (0.72 + s * 0.3), 90 * (0.7 + n * 0.4)], h: 0.4 + s * 0.3, r: 0.9, m: 0 }; },
  concrete: (u, v) => { const n = fbm(u, v, 47, 8, 6); const g = 160 + n * 50; return { c: [g, g - 4, g - 10], h: 0.5 + n * 0.2, r: 0.9, m: 0 }; },
  cloth: (u, v) => { const w = (Math.sin(u * 400) * Math.sin(v * 400)) * 0.5 + 0.5; return { c: [255, 255, 255].map(x => x * (0.9 + w * 0.1)), h: 0.5 + w * 0.05, r: 0.85, m: 0 }; },
  leaf: (u, v) => { const n = fbm(u, v, 53, 6, 5); const cells = vnoise(u * 28, v * 28, 59, 28); const k = clamp(n * 0.6 + cells * 0.5); const lo = hex('#24561f'), hi = hex('#5e9a32');
    return { c: lo.map((x, i) => mix(x, hi[i], k)), h: 0.3 + cells * 0.5 + n * 0.2, r: 0.75, m: 0 }; },
  bark: (u, v) => { const s = Math.abs(Math.sin(u * 30 + fbm(u, v * 0.3, 61, 4, 4) * 12)); const n = fbm(u, v, 67, 8, 4); const lo = hex('#3e2a1c'), hi = hex('#8a6242');
    const k = clamp(s * 0.6 + n * 0.4); return { c: lo.map((x, i) => mix(x, hi[i], k)), h: k, r: 0.9, m: 0 }; },
  rock: (u, v) => { const n = fbm(u, v, 71, 4, 6); const cr = Math.abs(fbm(u, v, 73, 3, 4) - 0.5) < 0.015 ? 1 : 0; const g = 78 + n * 70;
    return { c: [g + 6, g, g - 10].map(x => x * (cr ? 0.55 : 1)), h: n - cr * 0.3, r: 0.85, m: 0 }; },
  snow: (u, v) => { const n = fbm(u, v, 79, 6, 5); const g = 236 + n * 19; return { c: [g - 6, g - 2, g + 4], h: 0.5 + n * 0.2, r: 0.6, m: 0 }; },
  pine: (u, v) => { const s = Math.abs(Math.sin(u * 90 + v * 40)) * 0.5 + fbm(u, v, 83, 8, 4) * 0.5; const lo = hex('#1e4a32'), hi = hex('#3e7a4e'); return { c: lo.map((x, i) => mix(x, hi[i], s)), h: s, r: 0.8, m: 0 }; },
  rainbow: (u, v) => { const hue = ((u + v) * 0.5) % 1; const c = hsl(hue, 0.85, 0.6); const n = fbm(u, v, 89, 8, 3); return { c: c.map(x => x * (0.92 + n * 0.1)), h: 0.5, r: 0.25, m: 0 }; },
};
function hsl(h, s, l) { const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
// pinturas: color + desgaste (deja ver el metal)
for (const [name, col] of Object.entries({ paintRed: '#c42a22', paintYellow: '#e8b81c', paintOlive: '#56653a', paintBlue: '#2a62c8', paintWhite: '#e8e8e4', paintBlack: '#202022', paintOrange: '#ee6e1e', paintCyan: '#2ac0e8', paintGreen: '#2e8a3e', clothRed: '#c8302a', clothBlue: '#2a5ab8', clothYellow: '#e8b020' })) {
  const c0 = hex(col); const cloth = name.startsWith('cloth');
  TEX[name] = (u, v) => { const n = fbm(u, v, name.length * 7, 6, 5); const chip = !cloth && fbm(u, v, name.length * 11, 10, 4) > 0.72;
    if (chip) { const g = 110 + n * 40; return { c: [g, g, g + 4], h: 0.35, r: 0.4, m: 1 }; }
    const k = 0.9 + n * 0.16; return { c: c0.map(x => x * k), h: 0.55 + n * 0.05, r: cloth ? 0.85 : 0.42 + n * 0.15, m: 0 }; };
}
TEX.hazard = (u, v) => { const st = ((u + v) * 6) % 1 < 0.5; const t = (st ? TEX.paintYellow : TEX.paintBlack)(u, v); return t; };

async function makeTextures(name) {
  const f = TEX[name]; const col = Buffer.alloc(TS * TS * 3), mr = Buffer.alloc(TS * TS * 3), nor = Buffer.alloc(TS * TS * 3); const H = new Float32Array(TS * TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const t = f(x / TS, y / TS); const o = (y * TS + x) * 3; col[o] = clamp(t.c[0], 0, 255); col[o + 1] = clamp(t.c[1], 0, 255); col[o + 2] = clamp(t.c[2], 0, 255);
    mr[o] = 255; mr[o + 1] = clamp(t.r) * 255; mr[o + 2] = clamp(t.m) * 255; H[y * TS + x] = t.h; }
  const st = 3.0; for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const h = (xx, yy) => H[((yy + TS) % TS) * TS + ((xx + TS) % TS)];
    let nx = (h(x - 1, y) - h(x + 1, y)) * st, ny = (h(x, y - 1) - h(x, y + 1)) * st, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; const o = (y * TS + x) * 3; nor[o] = (nx * 0.5 + 0.5) * 255; nor[o + 1] = (ny * 0.5 + 0.5) * 255; nor[o + 2] = (nz * 0.5 + 0.5) * 255; }
  const png = (buf) => sharp(buf, { raw: { width: TS, height: TS, channels: 3 } }).jpeg({ quality: 88 }).toBuffer();
  return { col: await png(col), nor: await png(nor), mr: await png(mr) };
}

// ---------- geometría ----------
const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: (a) => Math.hypot(a[0], a[1], a[2]) };
V.norm = (a) => V.mul(a, 1 / (V.len(a) || 1));
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const R = (a, b) => a + rnd() * (b - a);
class Model {
  constructor() { this.g = {}; }
  geo(mat) { return this.g[mat] || (this.g[mat] = { p: [], n: [], uv: [], i: [] }); }
  // caja con bordes redondeados (biseles que atrapan la luz)
  rbox(mat, c, size, rad = 0.08, rotY = 0, tile = 1, seg = 2) {
    const G = this.geo(mat); const h = V.mul(size, 0.5); const r = Math.min(rad, h[0] * 0.95, h[1] * 0.95, h[2] * 0.95);
    const axisVals = (hh) => { const a = [-hh]; for (let k = 1; k <= seg; k++) a.push(-hh + r * (1 - Math.cos(k / seg * Math.PI / 2))); const b = a.map(x => -x).reverse(); return a.concat(b); };
    const cs = Math.cos(rotY), sn = Math.sin(rotY); const T = (p) => [p[0] * cs + p[2] * sn, p[1], -p[0] * sn + p[2] * cs];
    const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [2, 1, 0, 1], [2, 1, 0, -1], [0, 2, 1, 1], [0, 2, 1, -1]]; // eje u, eje v, eje normal, signo
    for (const [ua, va, na, sgn] of faces) {
      const us = axisVals(h[ua]), vs = axisVals(h[va]); const base = G.p.length / 3;
      for (const vv of vs) for (const uu of us) { const p = [0, 0, 0]; p[ua] = uu; p[va] = vv; p[na] = sgn * h[na];
        const inner = p.map((x, k) => clamp(x, -h[k] + r, h[k] - r)); let d = V.sub(p, inner); let n = V.norm(d); if (V.len(d) < 1e-6) { n = [0, 0, 0]; n[na] = sgn; }
        const q = V.add(inner, V.mul(n, r)); const w = T(q), wn = T(n); G.p.push(...V.add(c, w)); G.n.push(...wn); G.uv.push((q[ua] + h[ua]) / tile, (q[va] + h[va]) / tile); }
      const nu = us.length; for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = base + j * nu + i, b = a + 1, cc = a + nu, d = cc + 1;
        const P = (k) => [G.p[k * 3], G.p[k * 3 + 1], G.p[k * 3 + 2]]; const fn = V.cross(V.sub(P(b), P(a)), V.sub(P(d), P(a))); const want = [G.n[a * 3] + G.n[d * 3], G.n[a * 3 + 1] + G.n[d * 3 + 1], G.n[a * 3 + 2] + G.n[d * 3 + 2]];
        if (V.dot(fn, want) >= 0) G.i.push(a, b, d, a, d, cc); else G.i.push(a, d, b, a, cc, d); }
    }
  }
  // cilindro suave entre a y b (con tapas)
  cyl(mat, a, b, r0, r1, seg = 24, caps = true, tile = 1) {
    const G = this.geo(mat); const d = V.norm(V.sub(b, a)); const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const u = V.norm(V.cross(d, up)), w = V.cross(d, u); const L = V.len(V.sub(b, a));
    const base = G.p.length / 3; const slope = (r0 - r1) / (L || 1);
    for (let k = 0; k <= seg; k++) { const t = k / seg * Math.PI * 2; const dir = V.add(V.mul(u, Math.cos(t)), V.mul(w, Math.sin(t))); const n = V.norm(V.add(dir, V.mul(d, slope)));
      for (const [pt, r, vv] of [[a, r0, 0], [b, r1, L]]) { G.p.push(...V.add(pt, V.mul(dir, r))); G.n.push(...n); G.uv.push(t * Math.max(r0, r1) / tile, vv / tile); } }
    for (let k = 0; k < seg; k++) { const i0 = base + k * 2; G.i.push(i0, i0 + 2, i0 + 1, i0 + 1, i0 + 2, i0 + 3); }
    if (caps) for (const [pt, r, sg] of [[a, r0, -1], [b, r1, 1]]) { if (r <= 0.001) continue; const c0 = G.p.length / 3; G.p.push(...pt); G.n.push(...V.mul(d, sg)); G.uv.push(0.5, 0.5);
      for (let k = 0; k <= seg; k++) { const t = k / seg * Math.PI * 2; const dir = V.add(V.mul(u, Math.cos(t)), V.mul(w, Math.sin(t))); G.p.push(...V.add(pt, V.mul(dir, r))); G.n.push(...V.mul(d, sg)); G.uv.push(0.5 + Math.cos(t) * r / tile, 0.5 + Math.sin(t) * r / tile); }
      for (let k = 0; k < seg; k++) { if (sg > 0) G.i.push(c0, c0 + 1 + k, c0 + 2 + k); else G.i.push(c0, c0 + 2 + k, c0 + 1 + k); } }
  }
  // toro (neumáticos, aros)
  torus(mat, c, axis, Rr, r, seg = 28, side = 12, tile = 1) {
    const G = this.geo(mat); const d = V.norm(axis); const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const u = V.norm(V.cross(d, up)), w = V.cross(d, u); const base = G.p.length / 3;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; const dir = V.add(V.mul(u, Math.cos(a)), V.mul(w, Math.sin(a)));
      for (let j = 0; j <= side; j++) { const b = j / side * Math.PI * 2; const n = V.add(V.mul(dir, Math.cos(b)), V.mul(d, Math.sin(b))); G.p.push(...V.add(c, V.add(V.mul(dir, Rr), V.mul(n, r)))); G.n.push(...n); G.uv.push(i / seg * Rr * 6.28 / tile, j / side * r * 6.28 / tile); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < side; j++) { const a = base + i * (side + 1) + j, b = a + side + 1; G.i.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  // esfera / elipsoide deformada (follaje, rocas, bombas)
  blob(mat, c, rad, { sub = 3, disp = 0, sy = 1, flat = null, s = 1, tile = 1 } = {}) {
    const G = this.geo(mat); const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.norm);
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let k = 0; k < sub; k++) { const cache = {}; const mid = (a, b) => { const key = a < b ? a + '_' + b : b + '_' + a; if (cache[key] === undefined) { cache[key] = v.length; v.push(V.norm(V.mul(V.add(v[a], v[b]), 0.5))); } return cache[key]; };
      const nf = []; for (const [a, b, cc] of f) { const ab = mid(a, b), bc = mid(b, cc), ca = mid(cc, a); nf.push([a, ab, ca], [b, bc, ab], [cc, ca, bc], [ab, bc, ca]); } f = nf; }
    const P = v.map(p => { const nn = disp ? (vnoise(p[0] * 2.3 + 9, p[1] * 2.3 + p[2] * 1.7, s, 997) - 0.5) * 2 * disp + (vnoise(p[0] * 6 + 3, p[1] * 6 + p[2] * 5, s + 1, 997) - 0.5) * disp * 0.5 : 0; let q = V.mul(p, rad * (1 + nn)); q[1] *= sy; if (flat !== null && q[1] < -rad * flat) q[1] = -rad * flat; return q; });
    const N = P.map(() => [0, 0, 0]); for (const [a, b, cc] of f) { const fn = V.cross(V.sub(P[b], P[a]), V.sub(P[cc], P[a])); for (const k of [a, b, cc]) N[k] = V.add(N[k], fn); }
    const base = G.p.length / 3; P.forEach((p, k) => { G.p.push(...V.add(c, p)); G.n.push(...V.norm(N[k])); const sp = v[k]; G.uv.push((Math.atan2(sp[2], sp[0]) / (2 * Math.PI) + 0.5) * rad * 6 / tile, (sp[1] * 0.5 + 0.5) * rad * 3 / tile); });
    for (const [a, b, cc] of f) G.i.push(base + a, base + b, base + cc);
  }
  cone(mat, base, h, r, seg = 20, tile = 1) { this.cyl(mat, base, V.add(base, [0, h, 0]), r, 0.001, seg, true, tile); }
}

// ---------- modelos (frente hacia +Z) ----------
const M = {};
const mount = (m) => { m.cyl('darkSteel', [0, 0, 0], [0, 0.22, 0], 0.92, 0.88, 32); m.torus('steel', [0, 0.22, 0], [0, 1, 0], 0.8, 0.07, 32, 8); m.cyl('steel', [0, 0.22, 0], [0, 0.5, 0], 0.55, 0.5, 28); };
// cajas
M.caja_arma = (m) => { m.rbox('wood', [0, 1, 0], [1.86, 1.86, 1.86], 0.04, 0, 1.9);
  for (const s of [-1, 1]) { m.rbox('woodDark', [s * 0.96, 1, 0], [0.1, 1.9, 0.32], 0.03, 0, 1); m.rbox('woodDark', [0, 1, s * 0.96], [0.32, 1.9, 0.1], 0.03, 0, 1);
    for (const y of [0.17, 1.83]) { m.rbox('woodDark', [0, y, s * 0.96], [1.92, 0.3, 0.1], 0.03, 0, 1); m.rbox('woodDark', [s * 0.96, y, 0], [0.1, 0.3, 1.92], 0.03, 0, 1); m.rbox('woodDark', [s * 0.8, y + (y > 1 ? 0.06 : -0.06), 0], [0.3, 0.1, 1.92], 0.03, 0, 1); } }
  for (const x of [-1, 1]) for (const y of [0.04, 1.96]) for (const z of [-1, 1]) m.rbox('darkSteel', [x * 0.95, y, z * 0.95], [0.26, 0.26, 0.26], 0.05);
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0.3, 1.7]) m.blob('steel', [x * 1.0, y, z * 0.8], 0.045, { sub: 1 }); };
M.caja_dorada = (m) => { m.rbox('gold', [0, 1, 0], [1.86, 1.86, 1.86], 0.1, 0, 1.5);
  for (const s of [-1, 1]) for (const y of [0.17, 1.83]) { m.rbox('darkSteel', [0, y, s * 0.95], [1.96, 0.22, 0.1], 0.04); m.rbox('darkSteel', [s * 0.95, y, 0], [0.1, 0.22, 1.96], 0.04); }
  for (const x of [-1, 1]) for (const y of [0.04, 1.96]) for (const z of [-1, 1]) m.rbox('chrome', [x * 0.95, y, z * 0.95], [0.3, 0.3, 0.3], 0.08); };
M.caja_item = (m) => { m.rbox('rainbow', [0, 1, 0], [1.8, 1.8, 1.8], 0.25, 0, 1.8);
  for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { m.rbox('paintWhite', [s1 * 0.92, 1, s2 * 0.92], [0.2, 1.95, 0.2], 0.08); m.rbox('paintWhite', [s1 * 0.92, 1 + s2 * 0.92, 0], [0.2, 0.2, 1.95], 0.08); m.rbox('paintWhite', [0, 1 + s1 * 0.92, s2 * 0.92], [1.95, 0.2, 0.2], 0.08); } };
M.barril_explosivo = (m) => { m.cyl('paintRed', [0, 0.06, 0], [0, 2.84, 0], 0.95, 0.95, 36, true, 2.5); for (const y of [0.08, 0.95, 1.9, 2.82]) m.torus('paintRed', [0, y, 0], [0, 1, 0], 0.95, 0.06, 40, 10);
  m.cyl('hazard', [0, 1.18, 0], [0, 1.66, 0], 0.962, 0.962, 36, false, 1.2); m.cyl('darkSteel', [0, 2.84, 0], [0, 2.88, 0], 0.86, 0.86, 36); m.cyl('steel', [0.45, 2.86, 0], [0.45, 2.98, 0], 0.13, 0.13, 16); m.cyl('steel', [-0.5, 2.86, 0.1], [-0.5, 2.93, 0.1], 0.08, 0.08, 12); };
M.neumaticos = (m) => { for (let i = 0; i < 3; i++) { const y = 0.42 + i * 0.84; m.torus('tread', [0, y, 0], [0, 1, 0], 0.95, 0.42, 36, 14, 1); m.cyl('darkSteel', [0, y - 0.25, 0], [0, y + 0.25, 0], 0.58, 0.58, 28, false); } };
M.cono = (m) => { m.rbox('paintOrange', [0, 0.07, 0], [1.4, 0.14, 1.4], 0.05); m.cyl('paintOrange', [0, 0.14, 0], [0, 2.0, 0], 0.56, 0.06, 28); m.cyl('paintWhite', [0, 0.85, 0], [0, 1.15, 0], 0.37, 0.3, 28, false); };
M.fardo = (m) => { m.rbox('hay', [0, 0.62, 0], [2.6, 1.24, 1.4], 0.18, 0, 1.4); for (const x of [-0.7, 0.7]) m.rbox('clothRed', [x, 0.62, 0], [0.08, 1.27, 1.43], 0.03); };
M.valla = (m) => { for (const x of [-2, 0, 2]) m.rbox('wood', [x, 0.7, 0], [0.22, 1.4, 0.22], 0.05, 0, 1.4); for (const y of [0.55, 1.1]) m.rbox('wood', [0, y, 0.13], [4.5, 0.2, 0.1], 0.04, 0, 1.4); };
M.farola = (m) => { m.cyl('darkSteel', [0, 0, 0], [0, 0.4, 0], 0.42, 0.36, 24); m.cyl('darkSteel', [0, 0.4, 0], [0, 6, 0], 0.13, 0.1, 18); m.torus('darkSteel', [0.45, 6.0, 0], [0, 0, 1], 0.45, 0.07, 16, 8);
  m.rbox('glass', [0.9, 5.75, 0], [0.55, 0.7, 0.55], 0.05); m.cone('darkSteel', [0.9, 6.1, 0], 0.45, 0.5, 4); m.rbox('darkSteel', [0.9, 5.38, 0], [0.62, 0.08, 0.62], 0.03); };
M.bandera = (m, v) => { m.cyl('steel', [0, 0, 0], [0, 9, 0], 0.1, 0.08, 14); m.blob('gold', [0, 9.1, 0], 0.18, { sub: 2 }); const cl = ['clothRed', 'clothBlue', 'clothYellow'][v % 3];
  const G = m.geo(cl); const base = G.p.length / 3; const W = 8, Hh = 6; for (let j = 0; j <= Hh; j++) for (let i = 0; i <= W; i++) { const x = 0.08 + i / W * 2.8, y = 7.8 + (j / Hh - 0.5) * 2.0 * (1 - i / W * 0.6), z = Math.sin(i / W * 5) * 0.25 * (i / W); G.p.push(x, y, z); G.n.push(0, 0, 1); G.uv.push(i / W, j / Hh); }
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const a = base + j * (W + 1) + i, b = a + 1, c = a + W + 1, d = c + 1; G.i.push(a, b, d, a, d, c, a, d, b, a, c, d); } };
M.tribuna = (m, v) => { const W = 16, rows = 5; const seat = ['paintRed', 'paintBlue'][v % 2]; for (let r = 0; r < rows; r++) { m.rbox('concrete', [0, 0.6 + r * 0.55, -r * 1.4], [W, 1.2 + r * 1.1, 1.4], 0.06, 0, 3); for (let k = 0; k < 10; k++) m.rbox(seat, [-W / 2 + 0.9 + k * 1.58, 1.35 + r * 1.1, -r * 1.4 + 0.15], [1.2, 0.35, 0.8], 0.12, 0, 1, 1); }
  for (const x of [-W / 2 + 0.3, W / 2 - 0.3]) { m.cyl('darkSteel', [x, 0, -rows * 1.4 + 0.6], [x, 9.2, -rows * 1.4 + 0.6], 0.16, 0.16, 12); m.cyl('darkSteel', [x, 0, 0.7], [x, 9.0, 0.7], 0.16, 0.16, 12); }
  m.rbox(v % 2 ? 'clothBlue' : 'clothRed', [0, 9.3, -2.6], [W + 1, 0.25, rows * 1.4 + 2.6], 0.1); };
// armas
M.arma_torreta = (m) => { mount(m); m.rbox('darkSteel', [0, 0.85, 0], [1.1, 0.6, 1.2], 0.12); for (const x of [-0.25, 0.25]) { m.cyl('steel', [x, 0.85, 0.5], [x, 0.85, 2.2], 0.11, 0.11, 16); m.cyl('darkSteel', [x, 0.85, 2.0], [x, 0.85, 2.25], 0.15, 0.15, 16); } };
M.arma_metralla = (m) => { mount(m); m.rbox('paintOlive', [0, 0.92, -0.1], [1.2, 0.72, 1.3], 0.14, 0, 1); m.rbox('paintOlive', [0.85, 0.82, -0.25], [0.5, 0.6, 0.8], 0.1); m.cyl('darkSteel', [0, 0.92, 0.55], [0, 0.92, 1.0], 0.38, 0.38, 28);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const x = Math.cos(a) * 0.22, y = 0.92 + Math.sin(a) * 0.22; m.cyl('steel', [x, y, 0.95], [x, y, 2.6], 0.07, 0.07, 12); } for (const z of [1.5, 2.3]) m.cyl('darkSteel', [0, 0.92, z], [0, 0.92, z + 0.12], 0.34, 0.34, 28); };
M.arma_cohete = (m) => { mount(m); m.rbox('paintOlive', [0, 1.15, 0.3], [1.6, 1.1, 1.8], 0.12, 0, 1.2);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = -0.5 + c * 0.5, y = 0.9 + r * 0.5; m.cyl('darkSteel', [x, y, 1.15], [x, y, 1.24], 0.21, 0.21, 20); m.blob('paintRed', [x, y, 1.18], 0.14, { sub: 2, sy: 1 }); } };
M.arma_misil = (m) => { mount(m); m.rbox('steel', [0, 0.75, 0.3], [0.5, 0.25, 2.4], 0.06); m.cyl('paintWhite', [0, 1.06, -0.7], [0, 1.06, 1.4], 0.22, 0.22, 24); m.cyl('paintRed', [0, 1.06, 1.4], [0, 1.06, 1.95], 0.22, 0.01, 24);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; m.rbox('paintRed', [Math.cos(a) * 0.32, 1.06 + Math.sin(a) * 0.32, -0.55], [0.04, 0.3, 0.45], 0.01, 0); } };
M.arma_minas = (m) => { mount(m); m.rbox('hazard', [0, 1.0, 0], [1.4, 0.9, 1.4], 0.12, 0, 1.4); m.cyl('darkSteel', [0, 1.55, 0], [0, 1.85, 0], 0.6, 0.48, 28); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; m.cyl('steel', [Math.cos(a) * 0.35, 1.8, Math.sin(a) * 0.35], [Math.cos(a) * 0.38, 2.1, Math.sin(a) * 0.38], 0.07, 0.01, 10); } m.blob('paintRed', [0, 1.9, 0], 0.1, { sub: 2 }); };
M.arma_bomba = (m) => { mount(m); m.rbox('steel', [0, 0.7, 0], [1.6, 0.2, 1.0], 0.06); for (const x of [-0.45, 0.45]) { m.blob('paintBlack', [x, 1.25, 0], 0.48, { sub: 3 }); m.cyl('darkSteel', [x, 1.65, 0], [x, 1.78, 0], 0.14, 0.14, 16); m.cyl('rubber', [x, 1.78, 0], [x + 0.05, 2.0, 0.1], 0.04, 0.035, 8); m.blob('paintOrange', [x + 0.06, 2.03, 0.12], 0.07, { sub: 2 }); } };
M.arma_fuego = (m) => { mount(m); for (const x of [-0.45, 0.45]) { m.cyl('paintRed', [x, 0.62, -0.8], [x, 0.62, 0.6], 0.38, 0.38, 28); m.blob('paintRed', [x, 0.62, -0.8], 0.38, { sub: 2 }); m.blob('paintRed', [x, 0.62, 0.6], 0.38, { sub: 2 }); }
  m.rbox('darkSteel', [0, 0.98, 0.2], [0.5, 0.4, 1.0], 0.08); m.cyl('steel', [0, 0.98, 0.6], [0, 0.98, 2.0], 0.13, 0.18, 18); m.cyl('darkSteel', [0, 0.98, 2.0], [0, 0.98, 2.3], 0.24, 0.26, 20); };
M.arma_reparar = (m) => { mount(m); m.rbox('paintRed', [0, 0.95, 0], [1.4, 0.8, 0.9], 0.1); m.rbox('steel', [0, 1.42, 0], [0.8, 0.1, 0.12], 0.03); m.rbox('chrome', [0.2, 1.95, 0], [0.2, 1.3, 0.12], 0.05); m.torus('chrome', [0.2, 2.65, 0], [0, 0, 1], 0.24, 0.08, 20, 8); };
M.arma_escudo = (m) => { mount(m); m.cyl('steel', [0, 0.5, 0], [0, 1.0, 0], 0.16, 0.16, 16); m.blob('glass', [0, 1.15, 0], 0.78, { sub: 3, sy: 0.55, flat: 0.05 }); m.torus('chrome', [0, 1.13, 0], [0, 1, 0], 0.8, 0.07, 36, 8); };
M.arma_nitro = (m) => { mount(m); for (const x of [-0.4, 0.4]) { m.cyl('paintBlue', [x, 0.78, -0.9], [x, 0.78, 0.9], 0.32, 0.32, 28); m.blob('paintBlue', [x, 0.78, -0.9], 0.32, { sub: 2 }); m.cyl('chrome', [x, 0.78, 0.9], [x, 0.78, 1.15], 0.2, 0.1, 20); } for (const z of [-0.4, 0.4]) m.torus('chrome', [0, 0.78, z], [0, 0, 1], 0.4, 0.04, 24, 6); };
M.arma_sierra = (m) => { mount(m); m.rbox('paintYellow', [0, 0.9, 0.6], [0.3, 0.3, 1.4], 0.08); const c = [0, 0.9, 1.6]; m.cyl('steel', [-0.04, c[1], c[2]], [0.04, c[1], c[2]], 0.95, 0.95, 48);
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; m.rbox('chrome', [0, c[1] + Math.sin(a) * 1.0, c[2] + Math.cos(a) * 1.0], [0.06, 0.18, 0.18], 0.02, 0, 1, 1); } m.cyl('darkSteel', [-0.12, c[1], c[2]], [0.12, c[1], c[2]], 0.2, 0.2, 20); };
M.arma_iman = (m) => { mount(m); m.cyl('steel', [0, 0.5, 0], [0, 1.0, 0], 0.15, 0.15, 16); m.torus('paintRed', [0, 1.75, 0.3], [0, 0, 1], 0.7, 0.28, 32, 14); for (const x of [-0.7, 0.7]) m.cyl('chrome', [x, 1.75, 0.3], [x, 2.35, 0.3], 0.28, 0.28, 24); m.rbox('paintRed', [0, 2.2, 0.3], [2.0, 1.0, 0.7], 0.3); };
M.arma_rayos = (m) => { mount(m); m.cyl('darkSteel', [0, 0.5, 0], [0, 2.2, 0], 0.26, 0.2, 20); for (let k = 0; k < 6; k++) m.torus('copper', [0, 0.75 + k * 0.25, 0], [0, 1, 0], 0.36, 0.06, 28, 8); m.blob('chrome', [0, 2.45, 0], 0.4, { sub: 3 }); };
M.arma_pulso = (m) => { mount(m); m.rbox('steel', [0, 0.92, 0], [1.0, 0.6, 1.0], 0.12); m.cyl('darkSteel', [0, 0.95, 0.4], [0, 0.95, 1.6], 0.3, 0.36, 24); for (let k = 0; k < 3; k++) m.torus('paintCyan', [0, 0.95, 0.75 + k * 0.3], [0, 0, 1], 0.36, 0.06, 24, 8); m.blob('paintCyan', [0, 0.95, 1.7], 0.3, { sub: 3 }); };
M.arma_especial = (m) => { mount(m); m.cyl('gold', [0, 0.5, 0], [0, 0.9, 0], 0.2, 0.2, 20); m.blob('gold', [0, 1.6, 0], 0.55, { sub: 3, disp: 0 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; m.cyl('gold', [0, 1.6, 0], [Math.cos(a) * 0.95, 1.6 - Math.sin(a) * 0.95, 0], 0.22, 0.01, 12); } };
// naturaleza
M.arbol_redondo = (m, v) => { const h = R(4.5, 6); let p = [0, 0, 0]; const pts = [p]; for (let i = 0; i < 4; i++) { p = V.add(p, [R(-0.25, 0.25), h / 4, R(-0.25, 0.25)]); pts.push(p); }
  for (let i = 0; i < 4; i++) m.cyl('bark', pts[i], pts[i + 1], 0.55 * (1 - i * 0.14), 0.55 * (1 - (i + 1) * 0.14), 14, false, 1.5); const top = pts[4];
  for (let i = 0; i < 7; i++) m.blob('leaf', V.add(top, [R(-2, 2), R(-0.4, 2.2), R(-2, 2)]), R(1.7, 2.6), { sub: 2, disp: 0.22, s: v * 10 + i, tile: 2 });
  for (let k = 0; k < 2; k++) { const e = V.add(pts[2], [R(-2, 2), R(1, 2), R(-2, 2)]); m.cyl('bark', pts[2], e, 0.25, 0.14, 10, false); m.blob('leaf', e, R(1.2, 1.7), { sub: 2, disp: 0.2, s: v * 7 + k, tile: 2 }); } };
M.pino = (m, v) => { m.cyl('bark', [0, 0, 0], [0, 2.4, 0], 0.5, 0.38, 14, false, 1.5); let y = 1.6, r = 3.2; for (let i = 0; i < 5; i++) { m.cyl('pine', [0, y, 0], [0, y + 3.0, 0], r, 0.05, 28, true, 1.5); if (v % 2) m.cyl('snow', [0, y + 1.7, 0], [0, y + 3.05, 0], r * 0.45, 0.04, 28, false, 1.5); y += 1.75; r *= 0.78; } };
M.roca = (m, v) => { m.blob('rock', [0, 1.0, 0], 2, { sub: 3, disp: 0.32, sy: R(0.55, 0.85), flat: 0.35, s: 100 + v, tile: 2 }); if (v % 2) m.blob('rock', [R(1.4, 2), 0.5, R(-1, 1)], 0.9, { sub: 3, disp: 0.3, flat: 0.3, s: 200 + v, tile: 2 }); };
M.arbusto = (m, v) => { for (let i = 0; i < 4; i++) m.blob('leaf', [R(-1, 1), R(0.6, 1.1), R(-1, 1)], R(0.9, 1.4), { sub: 2, disp: 0.22, flat: 0.4, s: v * 13 + i, tile: 1.5 }); };

const VAR = { caja_arma: 1, caja_dorada: 1, caja_item: 1, barril_explosivo: 1, neumaticos: 2, cono: 1, fardo: 1, valla: 1, farola: 1, bandera: 3, tribuna: 2,
  arma_torreta: 1, arma_metralla: 1, arma_cohete: 1, arma_misil: 1, arma_minas: 1, arma_bomba: 1, arma_fuego: 1, arma_reparar: 1, arma_escudo: 1, arma_nitro: 1, arma_sierra: 1, arma_iman: 1, arma_rayos: 1, arma_pulso: 1, arma_especial: 1,
  arbol_redondo: 3, roca: 3, arbusto: 3 };

// ---------- escribir ----------
const doc = new Document(); const buf = doc.createBuffer(); const scene = doc.createScene();
const mats = {};
async function material(name) { if (mats[name]) return mats[name]; const t = await makeTextures(name);
  const tc = doc.createTexture(name + '_c').setImage(t.col).setMimeType('image/jpeg'), tn = doc.createTexture(name + '_n').setImage(t.nor).setMimeType('image/jpeg'), tm = doc.createTexture(name + '_mr').setImage(t.mr).setMimeType('image/jpeg');
  const mt = doc.createMaterial(name).setBaseColorTexture(tc).setNormalTexture(tn).setMetallicRoughnessTexture(tm).setMetallicFactor(1).setRoughnessFactor(1); if (name === 'glass') mt.setAlphaMode('BLEND').setBaseColorFactor([1, 1, 1, 0.55]);
  return (mats[name] = mt); }
let x = 0, total = 0;
for (const [name, n] of Object.entries(VAR)) for (let v = 0; v < n; v++) {
  const id = n > 1 ? `${name}_${v + 1}` : name; if (ONLY && !ONLY.includes(id) && !ONLY.includes(name)) continue;
  seed = 1000 + name.length * 97 + v * 31; const m = new Model(); M[name](m, v);
  // base en y=0, centrado
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const g of Object.values(m.g)) for (let i = 0; i < g.p.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], g.p[i + k]); mx[k] = Math.max(mx[k], g.p[i + k]); }
  const off = [-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2];
  const group = doc.createNode(id).setTranslation([x, 0, 0]); x += 20; scene.addChild(group);
  let k = 0, tris = 0;
  for (const [mat, g] of Object.entries(m.g)) { for (let i = 0; i < g.p.length; i += 3) for (let a = 0; a < 3; a++) g.p[i + a] += off[a];
    const prim = doc.createPrimitive().setMaterial(await material(mat))
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.p)).setBuffer(buf))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.n)).setBuffer(buf))
      .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(g.uv)).setBuffer(buf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(g.i)).setBuffer(buf));
    const mesh = doc.createMesh(`${id}_${++k}`).addPrimitive(prim); group.addChild(doc.createNode(`${id}_${k}`).setMesh(mesh)); tris += g.i.length / 3; }
  total++; console.log(id, 'tris', tris, 'partes', k);
}
await new NodeIO().write(OUT, doc);
console.log('modelos', total, 'materiales', Object.keys(mats).length);
