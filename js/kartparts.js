// Las piezas del taller se ven en el kart: tapacubos y clavos en las llantas, el motor a la vista atrás y las toberas del turbo.
// Cada kart se mide una vez con rayos para pegar las piezas a su forma (sus ruedas, su cola y su lomo).
import * as THREE from 'three';
import { PART_IDS, PART_TINT, partClone, loadPart, onPartLoaded } from './partmodels.js';
import { turboExhaust } from './exhaust.js';

const rc = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(), probes = {};
const S = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: x.r ?? 0.35, metalness: x.m ?? 0.8, emissive: x.e || 0, emissiveIntensity: x.ei ?? 1, transparent: !!x.t, opacity: x.t || 1 });
const ADD = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = true; return k; };

// ---------- cómo se ve cada pieza (un grupo centrado en su punto de anclaje) ----------
// llantas: tapacubo que mira hacia afuera (+x), r = radio de la rueda
function hubPart(id, r) {
  const g = new THREE.Group(), C = { agarre: 0x5aff6a, todoterreno: 0xffc83a, hielo: 0xd8f4ff, tormenta: 0x6ac8ff, garras: 0xff5a20, oro: 0xffc83a, neon: 0xff4ad8, diamante: 0x9af0ff, magma: 0xff6a1a }[id] || 0xcccccc;
  const disc = mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.6, 0.06, 18), S(id === 'hielo' ? 0xe8f6ff : id === 'garras' ? 0x2a1a14 : 0xd8dde2, { r: 0.25, m: 0.9 })); disc.rotation.z = Math.PI / 2; g.add(disc);
  const ring = mesh(new THREE.TorusGeometry(r * 0.5, r * 0.07, 8, 24), S(C, { e: C, ei: id === 'tormenta' || id === 'garras' ? 2.2 : 0.9, m: 0.5 })); ring.rotation.y = Math.PI / 2; ring.position.x = 0.04; g.add(ring);
  const cap = mesh(new THREE.SphereGeometry(r * 0.16, 12, 8), S(C, { e: C, ei: 0.6 })); cap.position.x = 0.05; g.add(cap);
  const n = id === 'todoterreno' ? 6 : id === 'agarre' ? 5 : 0;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = mesh(new THREE.BoxGeometry(0.05, r * 0.34, r * 0.09), S(0x30343a)); b.position.set(0.04, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32); b.rotation.x = -a; g.add(b); }
  if (id === 'hielo') for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = mesh(new THREE.ConeGeometry(r * 0.08, r * 0.3, 6), S(0xf4fbff, { r: 0.1, m: 0.9 })); c.position.set(-0.02, Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98); c.rotation.x = -a; g.add(c); }
  if (id === 'garras') for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, c = mesh(new THREE.ConeGeometry(r * 0.12, r * 0.55, 6), S(0xffe0c0, { r: 0.3, m: 0.6 })); c.position.set(0.12, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32); c.rotation.set(-a, 0, -Math.PI / 2 + 0.5); g.add(c); }
  if (id === 'tormenta') for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4, b = mesh(new THREE.BoxGeometry(0.03, r * 0.42, 0.05), ADD(0x9ae0ff)); b.position.set(0.07, Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3); b.rotation.x = -a + 0.5; g.add(b); }
  return g;
}
// motor: se apoya sobre el lomo trasero (y = 0 es la superficie), mira hacia +z
function motorPart(id) {
  const g = new THREE.Group();
  if (id === 'vapor') { const brass = S(0xc8963a, { r: 0.3, m: 0.9 });
    const b = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.62, 16), brass, 0, 0.24, 0); b.rotation.z = Math.PI / 2; g.add(b);
    for (const x of [-0.22, 0, 0.22]) { const r = mesh(new THREE.TorusGeometry(0.225, 0.025, 6, 18), S(0x5a3a1a), x, 0.24, 0); r.rotation.y = Math.PI / 2; g.add(r); }
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.42, 10), S(0x2a2a2a), 0.12, 0.62, -0.05)); g.add(mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.08, 10), S(0x2a2a2a), 0.12, 0.86, -0.05));
    g.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), S(0xe8e0d0, { e: 0x804020, ei: 0.4 }), -0.18, 0.5, 0.05));
  } else if (id === 'rayo') { g.add(mesh(new THREE.BoxGeometry(0.56, 0.26, 0.46), S(0x3a4250), 0, 0.13, 0));
    for (const x of [-0.17, 0.17]) { for (let k = 0; k < 4; k++) g.add(mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 14), S(0xc87a3a, { m: 0.9 }), x, 0.32 + k * 0.06, 0).rotateX(Math.PI / 2));
      g.add(mesh(new THREE.SphereGeometry(0.08, 12, 10), S(0x9ad8ff, { e: 0x6ac8ff, ei: 2.5 }), x, 0.6, 0)); }
    const arc = mesh(new THREE.BoxGeometry(0.34, 0.025, 0.025), ADD(0xbfe8ff), 0, 0.6, 0); g.add(arc);
  } else if (id === 'lava') { g.add(mesh(new THREE.BoxGeometry(0.6, 0.3, 0.5), S(0x1a1412, { r: 0.8, m: 0.3 }), 0, 0.15, 0));
    for (let k = 0; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(0.62, 0.03, 0.04), S(0xff6a1a, { e: 0xff4a0a, ei: 2.6 }), 0, 0.06 + k * 0.065, 0.26));
    for (const x of [-0.2, 0, 0.2]) g.add(mesh(new THREE.ConeGeometry(0.05, 0.16, 6), S(0x2a1a14), x, 0.38, -0.05));
    g.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), S(0xffa040, { e: 0xff6a10, ei: 2.2 }), 0, 0.33, 0.1));
  } else if (id === 'eco') { g.add(mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 8), S(0x2a3a40), 0, 0.06, 0));
    const cr = mesh(new THREE.OctahedronGeometry(0.24, 0), S(0x6af0e0, { e: 0x2ac8c0, ei: 1.6, r: 0.1, m: 0.2, t: 0.85 }), 0, 0.42, 0); cr.scale.y = 1.5; g.add(cr);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, s = mesh(new THREE.OctahedronGeometry(0.08, 0), S(0x9afff0, { e: 0x2ac8c0, ei: 1.4, m: 0.2 }), Math.cos(a) * 0.24, 0.18, Math.sin(a) * 0.24); s.scale.y = 1.6; g.add(s); }
  } else if (id === 'espectral') { g.add(mesh(new THREE.BoxGeometry(0.5, 0.2, 0.42), S(0x2a3a34, { t: 0.7 }), 0, 0.1, 0));
    for (const x of [-0.14, 0.14]) g.add(mesh(new THREE.ConeGeometry(0.12, 0.5, 10), ADD(0x7affc0), x, 0.45, 0));
    g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), S(0xb0ffd8, { e: 0x5affb0, ei: 2 }), 0, 0.3, 0.12));
  }
  return g;
}
// turbo: una tobera que mira hacia atrás (-z); y el nitro lleva botellas
function turboPart(id) {
  const g = new THREE.Group(), C = { doble: 0xdfe4ea, cristal: 0x8af0ff, nitro: 0x3a7aff, dorado: 0xffc83a, cosmico: 0xb07aff }[id] || 0xcccccc;
  const glass = id === 'cristal' || id === 'cosmico';
  const n = mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.42, 14, 1, true), glass ? S(C, { e: C, ei: 0.8, r: 0.1, m: 0.3, t: 0.85 }) : S(C, { r: 0.18, m: 1 })); n.rotation.x = Math.PI / 2; n.material.side = THREE.DoubleSide; g.add(n);
  const lip = mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 18), S(C, { e: C, ei: id === 'doble' ? 0.2 : 1.8 }), 0, 0, -0.21); g.add(lip);
  if (id !== 'doble') { const core = mesh(new THREE.CircleGeometry(0.08, 14), ADD(id === 'nitro' ? 0x6ab0ff : C), 0, 0, -0.2); core.rotation.y = Math.PI; g.add(core); }
  if (id === 'cosmico') for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, s = mesh(new THREE.OctahedronGeometry(0.03, 0), S(0xffffff, { e: 0xd8b0ff, ei: 2.5 }), Math.cos(a) * 0.15, Math.sin(a) * 0.15, -0.1); g.add(s); }
  if (id === 'dorado') for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, f = mesh(new THREE.BoxGeometry(0.02, 0.07, 0.25), S(0xffd84a, { r: 0.2, m: 1 }), Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.02); f.rotation.z = a; g.add(f); }
  return g;
}
function nitroBottles() {
  const g = new THREE.Group(), blue = S(0x2a5aff, { r: 0.3, m: 0.7 });
  for (const x of [-0.13, 0.13]) { const b = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 14), blue, x, 0.25, 0); g.add(b); g.add(mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, 6.3, 0, 1.6), blue, x, 0.5, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), S(0xdddddd), x, 0.62, 0)); g.add(mesh(new THREE.BoxGeometry(0.205, 0.08, 0.205), S(0xffffff, { m: 0.2 }), x, 0.3, 0)); }
  return g;
}
// una pieza sola, para la miniatura de la tienda
export function kartPartMesh(cat, id) {
  if (!id || id === 'std') { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 18), S(0x8a9098)).rotateZ(Math.PI / 2)); return g; }
  if (cat === 'llantas') { const g = new THREE.Group(), tire = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24), S(0x1c1a18, { r: 0.95, m: 0 })); tire.rotation.z = Math.PI / 2; g.add(tire); const h = hubPart(id, 0.42); h.position.x = 0.15; g.add(h); return g; }
  if (cat === 'motor') return motorPart(id);
  const g = new THREE.Group(); for (const x of [-0.18, 0.18]) { const t = turboPart(id); t.position.x = x; g.add(t); }
  if (id === 'nitro') { const b = nitroBottles(); b.position.set(0, -0.2, 0.35); g.add(b); }
  return g;
}

// ---------- medir el kart ----------
function probeKart(kart, key) {
  if (key && probes[key]) return probes[key];
  const par = kart.parent; if (par) par.remove(kart); const keep = kart.matrix.clone(); kart.position.set(0, 0, 0); kart.rotation.set(0, 0, 0); kart.scale.set(1, 1, 1); kart.updateMatrixWorld(true);
  try { return measure(kart, key); } finally { keep.decompose(kart.position, kart.quaternion, kart.scale); if (par) par.add(kart); }
}
function measure(kart, key) { const meshes = []; kart.traverse(m => { if (m.isMesh && !m.userData.kartPart) meshes.push(m); });
  const bb = new THREE.Box3(); for (const m of meshes) bb.expandByObject(m);
  const cast = (ox, oy, oz, dx, dy, dz) => { rc.set(o.set(ox, oy, oz), d.set(dx, dy, dz)); rc.far = 60; const h = rc.intersectObjects(meshes, false)[0]; return h ? h.point : null; };
  const y0 = bb.min.y, H = bb.max.y - y0, L = bb.max.z - bb.min.z;
  // ruedas: lo más ancho a ras de piso, buscado adelante y atrás
  const N = 28, ext = [];
  for (let i = 0; i <= N; i++) { const z = bb.min.z + L * (0.04 + 0.92 * i / N); let e = 0; for (const yy of [0.12, 0.2, 0.28]) { const p = cast(30, y0 + H * yy, z, -1, 0, 0); if (p) e = Math.max(e, p.x); } ext.push({ z, e }); }
  const pick = (a, b) => ext.filter(q => q.z >= a && q.z <= b).reduce((m, q) => q.e > m.e + 0.005 ? q : m, { z: (a + b) / 2, e: 0 });
  const mz = (bb.min.z + bb.max.z) / 2, wf = pick(mz + L * 0.05, bb.max.z), wr = pick(bb.min.z, mz - L * 0.05);
  const radius = w => { let top = y0 + H * 0.2; for (let k = 2; k <= 16; k++) { const y = y0 + H * k * 0.03, p = cast(30, y, w.z, -1, 0, 0); if (p && p.x >= w.e - 0.07) top = y; else if (k > 4) break; } return Math.max(0.16, Math.min(0.5, (top - y0) / 2 + 0.02)); };
  const rf = radius(wf), rr = radius(wr);
  // cada rueda medida por su lado: el borde de afuera y, sobre él, de dónde a dónde va la rueda (adelante-atrás)
  const wheel = (sd, zg, r0) => {
    let e = 0; for (let dz = -0.2; dz <= 0.2; dz += 0.1) for (const y of [y0 + H * 0.1, y0 + H * 0.18, y0 + r0 * 0.7, y0 + r0, y0 + r0 * 1.25]) { const p = cast(sd * 30, y, zg + dz, -sd, 0, 0); if (p) e = Math.max(e, sd * p.x); } // incluye el tapacubos (a la altura del eje)
    if (!e) return null;
    const ys = [y0 + r0 * 0.6, y0 + r0, y0 + r0 * 1.4], col = z => ys.some(y => { const p = cast(sd * 30, y, z, -sd, 0, 0); return p && sd * p.x > e - 0.2; });
    const st = 0.035; let a = zg, b = zg;
    if (!col(zg)) return null;
    while (a - zg > -1.2 && col(a - st)) a -= st;
    while (b - zg < 1.2 && col(b + st)) b += st;
    let r = Math.max(0.14, Math.min(0.62, (b - a) / 2 + 0.015)), zc = (a + b) / 2;
    // si salió mucho más grande que lo esperado (un parachoques, un esquí o la carrocería pegada a la rueda), se usa el tamaño estimado
    if (r > H * 0.33) { r = Math.min(r0 * 1.1, H * 0.3); zc = zg; } // las ruedas de verdad miden 17–23 % del alto del kart
    const low = x => [-0.25, 0, 0.25].some(k => { const p = cast(sd * x, y0 - 2, zc + k * r, 0, 1, 0); return p && p.y < y0 + r * 0.55; });
    let xi = e - 0.04; while (xi > 0.06 && e - xi < 0.9 && low(xi - 0.03)) xi -= 0.03;
    // ¿dónde está la parte de abajo de la carrocería sobre el eje? (para el soporte que la une con el eje)
    const xs = Math.max(0.06, xi - 0.12); let ub = null; { const p = cast(sd * xs, y0 + r, zc, 0, 1, 0); if (p && p.y - (y0 + r) < 0.9) ub = p.y; }
    return { x: e, xi: Math.max(0.05, xi - 0.03), z: zc, r, y: y0 + r, sd, xs, ub };
  };
  const wheels4 = [];
  for (const [w, r0] of [[wf, rf], [wr, rr]]) for (const sd of [1, -1]) { const m = wheel(sd, w.z, r0); wheels4.push(m || { x: w.e, xi: Math.max(0.05, w.e - 0.4), z: w.z, r: r0, y: y0 + r0, sd }); }
  const back = (y, x) => { const p = cast(x, y, -30, 0, 0, 1); return p ? p.z : bb.min.z; };
  const yT = y0 + H * 0.36, tz = Math.min(back(yT, -0.3), back(yT, 0.3));
  // lomo trasero: la superficie un poco por delante de la cola, sin el asiento
  let mzB = bb.min.z + L * 0.16, my = y0 + H * 0.3; { const p = cast(0, y0 + H * 0.5, mzB, 0, -1, 0); if (p) my = p.y; }
  const P = { y0, H, L, wheels: [{ z: wf.z, x: wf.e, r: rf }, { z: wr.z, x: wr.e, r: rr }], wheels4, turbo: { y: yT, z: tz }, motor: { y: my, z: mzB } };
  if (key) probes[key] = P; return P;
}
// las ruedas de fábrica son parte del mismo modelo que el kart: donde va una llanta nueva, el kart deja de dibujarse
// (se borra justo el volumen de la llanta nueva), así no se asoman por los huecos del rin
const WCLIP_V = 'uniform mat4 uKM;\nvarying vec3 vKP;\n', WCLIP_F = 'uniform vec4 uRW[4];\nuniform int uRN;\nuniform int uRS;\nuniform vec3 uRC2;\nuniform float uRTi;\nuniform float uRTo;\nuniform sampler2D uRT;\nuniform int uRMode;\nuniform vec3 uRC;\nuniform float uRE;\nuniform vec4 uKW[4];\nuniform int uKN;\nuniform vec3 uKBa[8];\nuniform vec3 uKBb[8];\nuniform int uKBN;\nvarying vec3 vKP;\n';
export function reclipKart(kart) { if (kart && kart.userData._clipArgs) clipWheels(kart, ...kart.userData._clipArgs); }
function clipWheels(kart, W, B = null, R = null) {
  kart.userData._clipArgs = [W, B, R];
  kart.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(kart.matrixWorld).invert();
  kart.traverse(m => {
    if (!m.isMesh || m.userData.kartPart || !m.userData.kartBody) return; // solo la carrocería (nunca el piloto)
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (!mat || !mat.isMeshStandardMaterial) continue;
      let U = mat.userData.wclip; if (U && !(U.uKM && U.uKM.value && U.uKM.value.isMatrix4)) U = null; // material copiado: hay que volver a armarlo
      if (U && mat.userData.wclipFor !== mat.uuid) U = null;
      if (!U) {
        if (!W && !B && !R) continue;
        U = mat.userData.wclip = { uKW: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uKN: { value: 0 }, uKBa: { value: [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3()) }, uKBb: { value: [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3()) }, uKBN: { value: 0 }, uKM: { value: new THREE.Matrix4() }, uRW: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uRN: { value: 0 }, uRMode: { value: 0 }, uRC: { value: new THREE.Color() }, uRE: { value: 0 }, uRS: { value: 1 }, uRC2: { value: new THREE.Color() }, uRTi: { value: 1.05 }, uRTo: { value: 1.6 }, uRT: { value: brandTex() } };
        const prev = mat.onBeforeCompile;
        mat.onBeforeCompile = (sh, r) => {
          if (prev) prev(sh, r);
          Object.assign(sh.uniforms, U);
          sh.vertexShader = WCLIP_V + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKP = (uKM * vec4(transformed, 1.0)).xyz;');
          sh.fragmentShader = WCLIP_F + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfor (int i = 0; i < 4; i++) { if (i >= uKN) break; vec4 w = uKW[i]; if ((w.x > 0.0 ? vKP.x > w.x : vKP.x < w.x) && length(vKP.yz - w.yz) < w.w) discard; }\nfor (int i = 0; i < 8; i++) { if (i >= uKBN) break; if (all(greaterThan(vKP, uKBa[i])) && all(lessThan(vKP, uKBb[i]))) discard; }').replace('#include <map_fragment>', '#include <map_fragment>\nfloat rimM = 0.0; for (int i = 0; i < 4; i++) { if (i >= uRN) break; vec4 w = uRW[i]; vec2 q = vKP.yz - w.yz; float d = length(q); if (!((w.x > 0.0 ? vKP.x > w.x : vKP.x < w.x) && d < w.w * uRTo)) continue; vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / (mx + 0.001), l = dot(c, vec3(0.3, 0.59, 0.11)); float an = atan(q.x, q.y * sign(w.x)); bool white = mx > 0.42 && sat < 0.22; bool hit = d < w.w && (uRMode == 0 ? (c.r > c.g * 1.15 && c.r > c.b * 1.2 && sat > 0.15 && mx > 0.1) : white); if (hit) { rimM = 1.0; if ((uRS & 2) != 0) { float rr = d / w.w, sp = abs(fract(an * 24.0 / 6.2832) - 0.5) * 2.0, wd = clamp(0.012 * 24.0 / (6.2832 * max(d, 0.001)), 0.0, 0.5), cr = 0.55 + 0.7 * l; vec3 chrome = uRC * cr; diffuseColor.rgb = (rr < 0.2 || rr > 0.86 || (rr > 0.78 && rr < 0.82) || sp > 1.0 - wd) ? chrome : vec3(0.035, 0.035, 0.04); if (rr < 0.12) diffuseColor.rgb = chrome * 1.1; } else diffuseColor.rgb = uRC * (0.12 + 1.5 * l); } else if (d >= w.w || uRMode == 0) { bool black = mx < 0.3; white = white || (mx > 0.3 && sat < 0.2); if ((uRS & 4) != 0 && (white || black)) { vec3 col = vec3(0.045, 0.045, 0.05) * (0.7 + 0.8 * l); float v = (d / w.w - uRTi) / (uRTo * 0.94 - uRTi); if (v > 0.0 && v < 1.0) { float a = texture2D(uRT, vec2(fract(an / 6.2832 * 2.0), v)).a; col = mix(col, vec3(0.93, 0.93, 0.9), a); } diffuseColor.rgb = col; } else if ((uRS & 8) != 0 && white) diffuseColor.rgb = uRC2 * (0.2 + 1.05 * l); } }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uRC * uRE * rimM;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (!gl_FrontFacing && (uKN > 0 || uKBN > 0)) gl_FragColor = vec4(0.02, 0.022, 0.03, 1.0);'); // por dentro del hueco: oscuro, como el pasarrueda de un auto de verdad
        };
        const pk = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
        mat.customProgramCacheKey = () => pk() + '|wclip'; mat.needsUpdate = true; mat.userData.wclipFor = mat.uuid;
      }
      if (!mat.transparent) { const sd = (W || B) && !R ? THREE.DoubleSide : (mat.userData.wSide0 ?? mat.side); if (mat.userData.wSide0 == null) mat.userData.wSide0 = mat.side; if (mat.side !== sd) { mat.side = sd; mat.needsUpdate = true; } } // así no queda la carrocería "abierta" donde estaba la rueda de fábrica
      U.uKM.value.multiplyMatrices(inv, m.matrixWorld);
      U.uKN.value = W ? Math.min(4, W.length) : 0;
      if (W) W.slice(0, 4).forEach((w, i) => U.uKW.value[i].set(w.xin, w.y, w.z, w.r));
      if (U.uRW) { U.uRN.value = R ? R.w.length : 0; if (R) { R.w.forEach((w, i) => U.uRW.value[i].set(w.x, w.y, w.z, w.r)); U.uRMode.value = R.mode; U.uRC.value.setHex(R.color); U.uRE.value = R.e || 0; U.uRS.value = R.st || 1; U.uRC2.value.setHex(R.tire || 0xffffff); U.uRTi.value = R.ti || 1.08; U.uRTo.value = R.to || 1.6; } }
      U.uKBN.value = B ? Math.min(8, B.length) : 0; if (B) B.slice(0, 8).forEach((b, i) => { U.uKBa.value[i].copy(b.min); U.uKBb.value[i].copy(b.max); });
    }
  });
}
const AXLE_MAT = new THREE.MeshStandardMaterial({ color: 0x4a4f58, metalness: 0.85, roughness: 0.32 });
const AXLE_DARK = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.7, roughness: 0.45 });

let _brandTex = null;
function brandTex() { // la marca impresa en la goma, dos veces alrededor (la textura se repite)
  if (_brandTex) return _brandTex; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 96; const x = cv.getContext('2d');
  x.clearRect(0, 0, 1024, 96); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 60px "Fredoka", "Arial Black", sans-serif';
  x.fillText('KART DESTRUCTION', 400, 50); x.font = '900 44px sans-serif'; x.fillText('\u2605', 880, 50);
  _brandTex = new THREE.CanvasTexture(cv); _brandTex.wrapS = THREE.RepeatWrapping; _brandTex.anisotropy = 4; return _brandTex;
}
// centro real de cada rueda de fábrica, medido sobre la malla: se ajusta un círculo a la cara de afuera de la goma (solo la mitad de abajo, la de arriba la tapan los guardabarros)
const _hubCache = new Map();
function fitHubs(kart, est, ck) {
  if (_hubCache.has(ck)) return _hubCache.get(ck);
  kart.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(kart.matrixWorld).invert(), M4 = new THREE.Matrix4(), v = new THREE.Vector3(), pts = [];
  kart.traverse(m => { if (!m.isMesh || m.userData.kartPart || !m.userData.kartBody || !m.geometry || !m.geometry.attributes.position) return; const a = m.geometry.attributes.position; M4.multiplyMatrices(inv, m.matrixWorld); const st = Math.max(1, Math.floor(a.count / 80000)); for (let i = 0; i < a.count; i += st) { v.fromBufferAttribute(a, i).applyMatrix4(M4); pts.push(v.x, v.y, v.z); } });
  const out = est.map(e => {
    const R = e.R, sel = []; let mx = 0;
    for (let i = 0; i < pts.length; i += 3) { const x = pts[i] * e.sd, y = pts[i + 1], z = pts[i + 2]; if (x <= 0.02 || Math.abs(z - e.z) > R * 1.3 || y > e.y + R * 0.1 || y < e.y - R * 1.4) continue; sel.push(x, y, z); if (x > mx) mx = x; }
    const b = []; for (let i = 0; i < sel.length; i += 3) if (sel[i] > mx - R * 0.2) b.push(sel[i + 1], sel[i + 2]);
    const n = b.length / 2; if (n < 12) return { ...e, xo: mx || e.xo };
    let Syy = 0, Szz = 0, Syz = 0, Sy = 0, Sz = 0, Sw = 0, Swy = 0, Swz = 0; // círculo por mínimos cuadrados (Kasa)
    for (let i = 0; i < b.length; i += 2) { const y = b[i], z = b[i + 1], w = y * y + z * z; Syy += y * y; Szz += z * z; Syz += y * z; Sy += y; Sz += z; Sw += w; Swy += w * y; Swz += w * z; }
    const A = [[Syy, Syz, Sy], [Syz, Szz, Sz], [Sy, Sz, n]], B = [-Swy, -Swz, -Sw];
    const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const d = det(A); if (Math.abs(d) < 1e-12) return { ...e, xo: mx };
    const col = k => A.map((r, i) => r.map((c, j) => j === k ? B[i] : c)), D = det(col(0)) / d, E = det(col(1)) / d, F = det(col(2)) / d;
    const cy = -D / 2, cz = -E / 2, rr = Math.sqrt(Math.max(0, cy * cy + cz * cz - F));
    if (!(rr > R * 0.35 && rr < R * 1.6) || Math.hypot(cy - e.y, cz - e.z) > R * 0.7) return { ...e, xo: mx };
    return { sd: e.sd, y: cy, z: cz, R: rr, xo: mx, fit: 1 };
  });
  _hubCache.set(ck, out); return out;
}

export const CLASSIC_WHEELS = new Set(['oxido', 'menta']);
const WHEEL_FIX = { oxido: { keep: 1, r: 1.16, mode: 0, k: 1.05, dx: 0.9, ti: 1.06, to: 1.62 }, menta: { keep: 1, r: 1.24, fz: 0.15, rz: 0.2, mode: 1, k: 0.95, dx: 0.9, dy: 0.13, ti: 1.06, to: 1.6 } };
export const CLASSIC_RIMS = { cl_cromo: { c: 0xe4e9f0 }, cl_oro: { c: 0xffc232, e: 0.12 }, cl_negro: { c: 0x2a2d34 }, cl_fuego: { c: 0xff4a12, e: 0.35 }, cl_neon: { c: 0xff3ad0, e: 0.45 }, cl_rayos: { c: 0xe8ecf2, st: 2 }, cl_marca: { c: 0xd8dde4, st: 1 | 4 }, cl_pintada: { c: 0xf2ead8, st: 1 | 8, t: 0xd8282a } }; // rines del juego clásico: tiñen el rin de fábrica // r: tamaño; fz: cuánto más adelante van las ruedas delanteras (tapadas por el guardabarros, la medición las ubica atrás)
export function addKartParts(kart, ids = {}, key = '') {
  if (!kart) return null; const old = kart.getObjectByName('piezas'); if (old) kart.remove(old);
  const L = ids.llantas || 'std', Mo = ids.motor || 'std', T = ids.turbo || 'std';

  const need = [PART_IDS.llantas[L], PART_IDS.motor[Mo], PART_IDS.turbo[T]].filter(Boolean), missing = need.filter(id => !partClone(id));
  if (missing.length) { // se dibujan las piezas simples y, cuando llegan los modelos, se cambian solas
    let left = missing.length; const off = onPartLoaded(id => { if (missing.includes(id) && --left <= 0) { off(); if (kart.parent || kart.userData.keepParts) addKartParts(kart, ids, key); } });
    missing.forEach(loadPart);
  }
  const P = probeKart(kart, key), g = new THREE.Group(); g.name = 'piezas';
  P._rim = null; P._clip = null; // P se guarda por modelo: lo de la vez anterior (llantas probadas) no debe quedar pegado a este kart
  const tintOf = id => [['llantas', L], ['motor', Mo], ['turbo', T]].map(([c, k]) => PART_IDS[c][k] === id && (PART_TINT[c] || {})[k]).find(Boolean);
  const M = (id, size) => { const m = partClone(id); if (!m) return null; m.scale.setScalar(size); m.userData.dim = m.userData.size.clone().multiplyScalar(size); tintPart(m, tintOf(id)); return m; };
  // llantas nuevas: un poco más grandes que las de fábrica y con la cara de afuera apenas por fuera, así las tapan del todo
  if (L !== 'std') { const clip = []; // llantas de fábrica: se dejan tal cual; solo al elegir otro juego se cambian por las nuevas
    const kid = String(key).split(':')[0], WF = WHEEL_FIX[kid] || null, zf = P.wheels && P.wheels[0] ? P.wheels[0].z : 0; // hot rods de ruedas enormes con banda blanca: la medición las achica, se corrige
    for (const w0 of P.wheels4 || P.wheels.flatMap(q => [1, -1].map(sd => ({ ...q, y: P.y0 + q.r, sd })))) {
      if (WF && WF.keep) { const rim = CLASSIC_RIMS[L]; if (rim) { const zf2 = P.wheels && P.wheels[0] ? P.wheels[0].z : 0; const est = (P.wheels4 || []).slice(0, 4).map(q => { const r = q.r * (WF.r || 1); return { sd: q.sd, y: P.y0 + r, z: q.z + (Math.abs(q.z - zf2) < 0.05 ? WF.fz || 0 : WF.rz || 0), R: r, xo: q.x }; }); const hubs = fitHubs(kart, est, kid + ':' + key); if (window.__hubDbg) window.__hubDbg.push({ est, hubs }); P._rim = { mode: WF.mode, color: rim.c, e: rim.e, st: rim.st || 1, tire: rim.t, ti: WF.ti, to: WF.to, w: hubs.map(h => ({ x: h.sd * Math.max(0.05, h.xo - h.R * (WF.dx || 0.5)), y: h.y + h.R * (WF.dy || 0), z: h.z, r: h.R * (WF.k || 0.5) })) }; } break; } // clásicos: la rueda viene fundida con la carrocería; se ve igual, la llanta mejora solo el manejo
      const w = !WF ? w0 : { ...w0, r: w0.r * (WF.r || 1), y: P.y0 + w0.r * (WF.r || 1), z: w0.z + (WF.fz && Math.abs(w0.z - zf) < 0.05 ? WF.fz : 0), xi: Math.max(0.05, (w0.xi != null ? w0.xi : w0.x - 0.4) - (WF.in || 0)) }; // in: la rueda de fábrica es más ancha hacia adentro
      const sd = w.sd, m = WF && WF.hub ? null : M(PART_IDS.llantas[L], w.r * 2 * 1.16); // hub: hot rod clásico, conserva sus gomas de banda blanca y solo cambia el rin (sin huecos en la carrocería)
      if (m) { // gruesas, de perfil ancho, y cubriendo toda la rueda de fábrica a lo ancho (desde su cara de adentro hasta un poco por fuera)
        const out = 0.07, inner = w.xi != null ? w.xi - 0.03 : w.x - w.r, span = Math.min(w.r * 2.6, Math.max(w.r * 0.95, w.x + out - inner));
        const wide = Math.max(1, Math.min(WF && WF.in ? 1 : 99, span / m.userData.dim.x)); m.scale.x *= wide; m.userData.dim.x *= wide; // estirada de más se ve como dos ruedas pegadas
        const cx = w.x + out - m.userData.dim.x * 0.5; m.position.set(sd * cx, w.y, w.z); if (sd < 0) m.rotation.y = Math.PI; if (!window.__hideNew) g.add(m);
        clip.push({ xin: sd * Math.min(w.xi != null ? w.xi : 9, cx - m.userData.dim.x * 0.5), y: w.y, z: w.z, r: Math.max(w.r * (WF && WF.cr || 1.04), m.userData.dim.y * 0.5) }); }
      else { const h = hubPart(L, w.r); h.position.set(sd * (w.x + 0.01), w.y, w.z); if (sd < 0) h.rotation.y = Math.PI; g.add(h); }
    }
    P._clip = clip.length === 4 ? clip : null;
    // ejes: una barra de metal que une cada par de llantas, y un soporte corto hasta la carrocería
    const W4 = P.wheels4; if (W4 && W4.length === 4 && !CLASSIC_WHEELS.has(String(key).split(':')[0])) for (const [a, b] of [[W4[0], W4[1]], [W4[2], W4[3]]]) {
      const rr = Math.max(0.035, Math.min(0.07, (a.r + b.r) * 0.09)), y = (a.y + b.y) / 2, z = (a.z + b.z) / 2, len = a.x + b.x - 0.04;
      const ax = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, len, 14), AXLE_MAT); ax.rotation.z = Math.PI / 2; ax.position.set((a.x - b.x) / 2, y, z); ax.castShadow = true; g.add(ax);
      for (const w of [a, b]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(rr * 1.9, rr * 1.9, 0.07, 16), AXLE_DARK); cap.rotation.z = Math.PI / 2; cap.position.set(w.sd * Math.max(0.08, (w.xi || w.x - 0.3) + 0.02), w.y, w.z); g.add(cap);
        if (w.ub != null && w.ub - w.y > rr * 2 && w.ub - w.y < w.r * 0.85) { /* solo si la carrocería está cerca: si no, el soporte se vería como un poste */ const h = w.ub - w.y + 0.03, st = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.8, rr * 0.8, h, 10), AXLE_MAT); st.position.set(w.sd * w.xs, w.y + h / 2, w.z); st.castShadow = true; g.add(st); }
      }
    }
  }
  const tag = (n0, slot) => { for (let i = n0; i < g.children.length; i++) g.children[i].userData.slot = g.children[i].userData.slot || slot; };
  let n0 = g.children.length;
  if (Mo !== 'std') { const m = M(PART_IDS.motor[Mo], 0.85);
    if (m) { m.position.set(0, P.motor.y + m.userData.dim.y / 2 - 0.06, P.motor.z); g.add(m); }
    else { const p = motorPart(Mo); p.position.set(0, P.motor.y - 0.04, P.motor.z); p.scale.setScalar(0.9); g.add(p); } }
  tag(n0, 'motor'); n0 = g.children.length;
  if (T !== 'std') {
    if (T === 'doble' && partClone('tu_doble')) { const m = M('tu_doble', 0.85); m.position.set(0, P.turbo.y + 0.02, P.turbo.z - m.userData.dim.z * 0.35); g.add(m); }
    else if (T === 'nitro' && partClone('tu_nitro')) { const m = M('tu_nitro', 0.72); m.userData.slot = 'motor'; m.position.set(0, P.motor.y + m.userData.dim.y / 2 - 0.04, P.motor.z + (Mo !== 'std' ? 0.62 : 0)); g.add(m);
      for (const x of [-0.3, 0.3]) { const t = turboPart('nitro'); t.position.set(x, P.turbo.y, P.turbo.z - 0.12); g.add(t); } }
    else for (const x of [-0.3, 0.3]) { const m = T !== 'doble' && T !== 'nitro' ? M(PART_IDS.turbo[T], 0.5) : null;
      if (m) { m.position.set(x, P.turbo.y, P.turbo.z - m.userData.dim.z * 0.3); g.add(m); }
      else { const t = turboPart(T); t.position.set(x, P.turbo.y, P.turbo.z - 0.12); g.add(t); if (T === 'nitro' && x > 0) { const b = nitroBottles(); b.position.set(0, P.motor.y - 0.02, P.motor.z + (Mo !== 'std' ? 0.5 : 0)); b.scale.setScalar(0.85); g.add(b); } } }
  }
  tag(n0, 'turbo');
  g.traverse(m => { if (m.isMesh) m.userData.kartPart = true; });
  kart.add(g);
  // motor y turbo nuevos: lo de fábrica que ocupa su lugar deja de dibujarse (solo por encima del lomo y detrás de la cola, para no abrir huecos en la carrocería)
  const boxes = [...(kart.userData.cut || [])]; kart.updateMatrixWorld(true); // cut: lo que el kart trae de fábrica y se cambió (los tubos finos del hot rod) const inv = new THREE.Matrix4().copy(kart.matrixWorld).invert();
  for (const c of g.children) { if (!c.userData.slot) continue; const b = new THREE.Box3().setFromObject(c).applyMatrix4(inv);
    if (c.userData.slot === 'motor') { b.min.y = Math.max(b.min.y, P.motor.y + 0.03); b.max.y = 99; } /* todo lo de fábrica sobre ese lugar (mástiles, chimeneas…) */ else b.max.z = Math.min(b.max.z, P.turbo.z - 0.02);
    b.expandByScalar(0.02); if (!b.isEmpty()) boxes.push(b); }
  clipWheels(kart, P._clip || null, boxes.length ? boxes : null, P._rim || null);
  turboExhaust(kart, P.turbo, T); // con turbo del taller, el fuego sale de sus toberas
  return { group: g, turbo: P.turbo };
}
// miniatura de la tienda: el modelo real de la pieza si ya está, si no la versión simple
export function kartPartThumb(cat, id) { const pid = (PART_IDS[cat] || {})[id]; const m = pid && partClone(pid); if (m) tintPart(m, (PART_TINT[cat] || {})[id]); return m || kartPartMesh(cat, id); }
// pieza que reusa un modelo con otro color (las llantas de oro, el motor solar…)
function tintPart(m, tint) { if (!tint) return; m.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color.set(tint); } }); }
