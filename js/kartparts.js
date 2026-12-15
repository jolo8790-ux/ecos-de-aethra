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
const WCLIP_V = 'uniform mat4 uKM;\nvarying vec3 vKP;\n', WCLIP_F = 'uniform vec3 uKCa[4];\nuniform vec3 uKCb[4];\nuniform int uKCN;\nuniform vec4 uRW[4];\nuniform int uRN;\nuniform int uRS;\nuniform vec3 uRC2;\nuniform float uRTi;\nuniform float uRTo;\nuniform sampler2D uRT;\nuniform int uRMode;\nuniform vec3 uRC;\nuniform float uRE;\nuniform vec4 uKW[4];\nuniform int uKN;\nuniform vec3 uKBa[8];\nuniform vec3 uKBb[8];\nuniform int uKBN;\nvarying vec3 vKP;\n';
export function reclipKart(kart) { if (kart && kart.userData._retheme) try { kart.userData._retheme(); } catch (e) {} if (kart && kart.userData._clipArgs) clipWheels(kart, ...kart.userData._clipArgs); }
function clipWheels(kart, W, B = null, R = null, CK = null) {
  kart.userData._clipArgs = [W, B, R, CK];
  kart.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(kart.matrixWorld).invert();
  kart.traverse(m => {
    if (!m.isMesh || m.userData.kartPart || !m.userData.kartBody) return; // solo la carrocería (nunca el piloto)
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (!mat || !mat.isMeshStandardMaterial) continue;
      let U = mat.userData.wclip; if (U && !(U.uKM && U.uKM.value && U.uKM.value.isMatrix4)) U = null; // material copiado: hay que volver a armarlo
      if (U && mat.userData.wclipFor !== mat.uuid) U = null;
      if (!U) {
        if (!W && !B && !R && !CK) continue;
        U = mat.userData.wclip = { uKW: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uKN: { value: 0 }, uKBa: { value: [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3()) }, uKBb: { value: [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3()) }, uKBN: { value: 0 }, uKM: { value: new THREE.Matrix4() }, uRW: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uRN: { value: 0 }, uRMode: { value: 0 }, uRC: { value: new THREE.Color() }, uRE: { value: 0 }, uRS: { value: 1 }, uRC2: { value: new THREE.Color() }, uRTi: { value: 1.05 }, uRTo: { value: 1.6 }, uRT: { value: brandTex() }, uKCa: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uKCb: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uKCN: { value: 0 } };
        const prev = mat.onBeforeCompile;
        mat.onBeforeCompile = (sh, r) => {
          if (prev) prev(sh, r);
          Object.assign(sh.uniforms, U);
          sh.vertexShader = WCLIP_V + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKP = (uKM * vec4(transformed, 1.0)).xyz;');
          sh.fragmentShader = WCLIP_F + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfor (int i = 0; i < 4; i++) { if (i >= uKN) break; vec4 w = uKW[i]; if ((w.x > 0.0 ? vKP.x > w.x : vKP.x < w.x) && length(vKP.yz - w.yz) < w.w) discard; }\nfor (int i = 0; i < 8; i++) { if (i >= uKBN) break; if (all(greaterThan(vKP, uKBa[i])) && all(lessThan(vKP, uKBb[i]))) discard; }').replace('#include <map_fragment>', '#include <map_fragment>\nfor (int i = 0; i < 4; i++) { if (i >= uKCN) break; if (all(greaterThan(vKP, uKCa[i])) && all(lessThan(vKP, uKCb[i]))) { if (!gl_FrontFacing) discard; vec3 cc = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2)); float cmx = max(cc.r, max(cc.g, cc.b)), cmn = min(cc.r, min(cc.g, cc.b)); if ((cmx - cmn) / (cmx + 0.001) < 0.32 || cmx < 0.2) discard; } }\nfloat rimM = 0.0; for (int i = 0; i < 4; i++) { if (i >= uRN) break; vec4 w = uRW[i]; vec2 q = vKP.yz - w.yz; float d = length(q); if (!((w.x > 0.0 ? vKP.x > w.x : vKP.x < w.x) && d < w.w * uRTo)) continue; vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / (mx + 0.001), l = dot(c, vec3(0.3, 0.59, 0.11)); float an = atan(q.x, q.y * sign(w.x)); bool white = mx > 0.42 && sat < 0.22; bool hit = d < w.w && (uRMode == 0 ? (c.r > c.g * 1.15 && c.r > c.b * 1.2 && sat > 0.15 && mx > 0.1) : white); if (hit) { rimM = 1.0; if ((uRS & 2) != 0) { float rr = d / w.w, sp = abs(fract(an * 24.0 / 6.2832) - 0.5) * 2.0, wd = clamp(0.012 * 24.0 / (6.2832 * max(d, 0.001)), 0.0, 0.5), cr = 0.55 + 0.7 * l; vec3 chrome = uRC * cr; diffuseColor.rgb = (rr < 0.2 || rr > 0.86 || (rr > 0.78 && rr < 0.82) || sp > 1.0 - wd) ? chrome : vec3(0.035, 0.035, 0.04); if (rr < 0.12) diffuseColor.rgb = chrome * 1.1; } else diffuseColor.rgb = uRC * (0.12 + 1.5 * l); } else if (d >= w.w || uRMode == 0) { bool black = mx < 0.3; white = white || (mx > 0.3 && sat < 0.2); if ((uRS & 4) != 0 && (white || black)) { vec3 col = vec3(0.045, 0.045, 0.05) * (0.7 + 0.8 * l); float v = (d / w.w - uRTi) / (uRTo * 0.94 - uRTi); if (v > 0.0 && v < 1.0) { float a = texture2D(uRT, vec2(fract(an / 6.2832 * 2.0), v)).a; col = mix(col, vec3(0.93, 0.93, 0.9), a); } diffuseColor.rgb = col; } else if ((uRS & 8) != 0 && white) diffuseColor.rgb = uRC2 * (0.2 + 1.05 * l); } }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uRC * uRE * rimM;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (!gl_FrontFacing && (uKN > 0 || uKBN > 0)) gl_FragColor = vec4(0.02, 0.022, 0.03, 1.0);'); // por dentro del hueco: oscuro, como el pasarrueda de un auto de verdad
        };
        const pk = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
        mat.customProgramCacheKey = () => pk() + '|wclip'; mat.needsUpdate = true; mat.userData.wclipFor = mat.uuid;
      }
      if (!mat.transparent) { const sd = (W || B) && !R ? THREE.DoubleSide : (mat.userData.wSide0 ?? mat.side); if (mat.userData.wSide0 == null) mat.userData.wSide0 = mat.side; if (mat.side !== sd) { mat.side = sd; mat.needsUpdate = true; } } // así no queda la carrocería "abierta" donde estaba la rueda de fábrica
      U.uKM.value.multiplyMatrices(inv, m.matrixWorld);
      U.uKN.value = W ? Math.min(4, W.length) : 0;
      if (W) W.slice(0, 4).forEach((w, i) => U.uKW.value[i].set(w.xin, w.y, w.z, w.r));
      if (U.uRW) { U.uRN.value = R ? R.w.length : 0; if (R) { R.w.forEach((w, i) => U.uRW.value[i].set(w.x, w.y, w.z, w.r)); U.uRMode.value = R.mode; U.uRC.value.setHex(R.color); U.uRE.value = R.e || 0; U.uRS.value = R.st || 1; U.uRC2.value.setHex(R.tire || 0xffffff); U.uRTi.value = R.ti || 1.08; U.uRTo.value = R.to || 1.6; } }
      if (U.uKCa) { U.uKCN.value = CK ? Math.min(4, CK.length) : 0; if (CK) CK.slice(0, 4).forEach((b, i) => { U.uKCa.value[i].copy(b.min); U.uKCb.value[i].copy(b.max); }); }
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
function circ(b) { // círculo por mínimos cuadrados (Kasa) sobre pares (y, z)
  const n = b.length / 2; if (n < 6) return null; let Syy = 0, Szz = 0, Syz = 0, Sy = 0, Sz = 0, Sw = 0, Swy = 0, Swz = 0;
  for (let i = 0; i < b.length; i += 2) { const y = b[i], z = b[i + 1], w = y * y + z * z; Syy += y * y; Szz += z * z; Syz += y * z; Sy += y; Sz += z; Sw += w; Swy += w * y; Swz += w * z; }
  const A = [[Syy, Syz, Sy], [Syz, Szz, Sz], [Sy, Sz, n]], B = [-Swy, -Swz, -Sw], det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d = det(A); if (Math.abs(d) < 1e-12) return null; const col = k => A.map((r, i) => r.map((c, j) => j === k ? B[i] : c)), D = det(col(0)) / d, E = det(col(1)) / d, F = det(col(2)) / d, y = -D / 2, z = -E / 2;
  return { y, z, r: Math.sqrt(Math.max(0, y * y + z * z - F)) };
}
// silueta real de cada goma vista de costado: se rellenan los triángulos de la franja de afuera de la rueda y, fila por fila
// desde el piso, el ancho del tramo que contiene el centro da el radio exacto (un círculo que toca el piso: R = (w² + h²) / 2h)
function tireSilhouette(kart, est) {
  kart.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(kart.matrixWorld).invert(), M4 = new THREE.Matrix4(), v = new THREE.Vector3(), meshes = [];
  kart.traverse(m => { if (!m.isMesh || m.userData.kartPart || !m.userData.kartBody || !m.geometry || !m.geometry.attributes.position) return; M4.multiplyMatrices(inv, m.matrixWorld); const a = m.geometry.attributes.position, P = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M4); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; } meshes.push({ P, I: m.geometry.index ? m.geometry.index.array : null, n: a.count }); });
  return est.map(e => {
    const R0 = e.R, sd = e.sd, z0 = e.z - R0 * 2, cs = Math.max(0.004, R0 / 60), NZ = Math.ceil(R0 * 4 / cs);
    let g = 9, xo = 0; // piso y cara de afuera bajo esta rueda
    for (const { P, n } of meshes) for (let i = 0; i < n; i++) { const x = P[i * 3] * sd, y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x < 0.05 || Math.abs(z - e.z) > R0 * 0.9) continue; if (y < g) g = y; if (y < g + R0 * 1.2 && x > xo) xo = x; }
    if (g > 8) return null;
    const NY = Math.ceil(R0 * 2.6 / cs), mask = new Uint8Array(NZ * NY), xa = xo - Math.max(0.1, R0 * 0.55);
    const tri = (P, a, b, c) => {
      const ax = P[a * 3] * sd, bx = P[b * 3] * sd, cx = P[c * 3] * sd; if ((ax + bx + cx) / 3 < xa) return;
      const ay = (P[a * 3 + 1] - g) / cs, az = (P[a * 3 + 2] - z0) / cs, by = (P[b * 3 + 1] - g) / cs, bz = (P[b * 3 + 2] - z0) / cs, cy = (P[c * 3 + 1] - g) / cs, cz = (P[c * 3 + 2] - z0) / cs;
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(NY - 1, Math.ceil(Math.max(ay, by, cy))), q0 = Math.max(0, Math.floor(Math.min(az, bz, cz))), q1 = Math.min(NZ - 1, Math.ceil(Math.max(az, bz, cz)));
      if (y0 > y1 || q0 > q1) return; const d = (by - cy) * (az - cz) + (cz - bz) * (ay - cy); if (Math.abs(d) < 1e-9) { for (const [yy, zz] of [[ay, az], [by, bz], [cy, cz]]) { const r = Math.round(yy), q = Math.round(zz); if (r >= 0 && r < NY && q >= 0 && q < NZ) mask[r * NZ + q] = 1; } return; }
      for (let r = y0; r <= y1; r++) for (let q = q0; q <= q1; q++) { const py = r + 0.5, pz = q + 0.5, l1 = ((by - cy) * (pz - cz) + (cz - bz) * (py - cy)) / d, l2 = ((cy - ay) * (pz - cz) + (az - cz) * (py - cy)) / d; if (l1 >= -0.05 && l2 >= -0.05 && 1 - l1 - l2 >= -0.05) mask[r * NZ + q] = 1; }
    };
    for (const { P, I, n } of meshes) { const T = I ? I.length : n; for (let t = 0; t + 2 < T; t += 3) { const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2; const za = P[a * 3 + 2]; if (Math.abs(za - e.z) > R0 * 2 || P[a * 3 + 1] - g > R0 * 2.6) continue; tri(P, a, b, c); } }
    // filas desde el piso: el tramo continuo que contiene el centro
    const run = (r, q) => { if (r < 0 || r >= NY) return null; q = Math.round(q); if (!mask[r * NZ + q]) { let f = -1; for (let k = 1; k < R0 * 0.25 / cs; k++) { if (mask[r * NZ + q + k]) { f = q + k; break; } if (mask[r * NZ + q - k]) { f = q - k; break; } } if (f < 0) return null; q = f; } let a = q, b = q; while (a > 0 && mask[r * NZ + a - 1]) a--; while (b < NZ - 1 && mask[r * NZ + b + 1]) b++; return [a, b]; };
    const med = A => A.slice().sort((p, q) => p - q)[Math.floor(A.length / 2)];
    const qc = Math.round((e.z - z0) / cs), Rs = [], Zs = []; let lastMid = qc;
    for (let r = 1; r < Math.round(R0 * 0.85 / cs); r++) { const ab = run(r, lastMid); if (!ab) continue; const [a, b] = ab, h = (r + 0.5) * cs, w = (b - a + 1) * cs / 2; if (h < R0 * 0.06) continue; Rs.push((w * w + h * h) / (2 * h)); Zs.push(z0 + (a + b + 1) / 2 * cs); if (Rs.length < 6) lastMid = (a + b) / 2; }
    if (Rs.length < 6) return null;
    const R1 = med(Rs.slice(0, Math.max(6, Math.round(Rs.length * 0.6)))), Z1 = med(Zs.slice(0, Math.max(6, Math.round(Rs.length * 0.6))));
    // la goma entera cabe en un círculo del ancho que tiene a media altura (las gomas con tacos o algo achatadas también quedan tapadas)
    const W = []; for (let r = Math.round(R1 * 0.55 / cs); r <= Math.round(R1 * 1.45 / cs); r++) { const ab = run(r, (Z1 - z0) / cs); if (ab && Math.abs((ab[0] + ab[1] + 1) / 2 * cs + z0 - Z1) < R1 * 0.08) W.push({ r, w: (ab[1] - ab[0] + 1) * cs / 2, m: z0 + (ab[0] + ab[1] + 1) / 2 * cs }); }
    let R = R1, Y = g + R1, Z = Z1;
    if (W.length > 5) { const ws = W.map(o => o.w).sort((p, q) => p - q), w85 = ws[Math.min(ws.length - 1, Math.floor(ws.length * 0.85))];
      if (w85 > R1 * 0.85 && w85 < R1 * 1.3) { const eq = W.filter(o => o.w >= w85 * 0.97 && o.w <= w85 * 1.03); R = Math.max(R1, w85); Z = med(eq.map(o => o.m)); Y = Math.max(g + R * 0.9, Math.min(g + R * 1.05, g + med(eq.map(o => (o.r + 0.5) * cs)))); } }
    return { g, R, y: Y, z: Z, xo };
  });
}
function fitHubs(kart, est, ck, useSil = true) {
  let gk = ''; kart.traverse(m => { if (m.isMesh && m.userData.kartBody && !m.userData.kartPart && m.geometry) gk += m.geometry.uuid.slice(0, 8) + (m.geometry.attributes.position ? m.geometry.attributes.position.count : 0); }); ck += '|' + gk; // la malla real: el kart provisorio (mientras carga) no debe dejar su medida guardada
  if (_hubCache.has(ck)) return _hubCache.get(ck);
  kart.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(kart.matrixWorld).invert(), M4 = new THREE.Matrix4(), v = new THREE.Vector3(), pts = [];
  kart.traverse(m => { if (!m.isMesh || m.userData.kartPart || !m.userData.kartBody || !m.geometry || !m.geometry.attributes.position) return; const a = m.geometry.attributes.position; M4.multiplyMatrices(inv, m.matrixWorld); const st = Math.max(1, Math.floor(a.count / 80000)); for (let i = 0; i < a.count; i += st) { v.fromBufferAttribute(a, i).applyMatrix4(M4); pts.push(v.x, v.y, v.z); } });
  { // dónde tocan el piso las ruedas: los puntos más bajos, en dos grupos (eje de adelante y de atrás) a cada lado. Esto no falla aunque la rueda sea rara (anillos de luz, orugas…)
    let minY = 9; for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i]) > 0.08 && pts[i + 1] < minY) minY = pts[i + 1];
    const zs = []; for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i]) > 0.08 && pts[i + 1] < minY + 0.035) zs.push(pts[i + 2]);
    zs.sort((a, b) => a - b); let gap = 0, cut = -1; for (let i = 1; i < zs.length; i++) if (zs[i] - zs[i - 1] > gap) { gap = zs[i] - zs[i - 1]; cut = i; }
    if (zs.length > 8 && gap > 0.35) { const med = a => a[Math.floor(a.length / 2)], zr = med(zs.slice(0, cut)), zfr = med(zs.slice(cut));
      const z0 = est[0] ? est[0].z : 0, z2 = est[2] ? est[2].z : -1, firstFront = Math.abs(z0 - z2) < 0.2 ? true : z0 > z2;
      est = est.map((e, i) => { const zc = (i < 2) === firstFront ? zfr : zr; if (Math.abs(zc - e.z) < 0.08) return e; const R = Math.max(e.R, 0.22); return { ...e, z: zc, y: minY + R, R }; }); }
  }
  let sil = null; try { sil = useSil ? tireSilhouette(kart, est) : null; } catch (er) { sil = null; }
  const out0 = est.map(e => {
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
    // la goma entera: círculo ajustado al borde de abajo de la rueda (la silueta), que es la goma de verdad
    const NB = 48, z0 = cz - R * 1.25, bw = R * 2.5 / NB, low = new Array(NB).fill(9);
    for (let i = 0; i < sel.length; i += 3) { const k = Math.floor((sel[i + 2] - z0) / bw); if (k >= 0 && k < NB && sel[i + 1] < low[k]) low[k] = sel[i + 1]; }
    let cp = []; for (let k = 0; k < NB; k++) { const zk = z0 + (k + 0.5) * bw; if (low[k] < cy - rr * 0.05 && Math.abs(zk - cz) < Math.max(rr * 1.15, R * 0.8)) cp.push(low[k], zk); }
    let fc = circ(cp); if (fc) { const keep = []; for (let i = 0; i < cp.length; i += 2) if (Math.abs(Math.hypot(cp[i] - fc.y, cp[i + 1] - fc.z) - fc.r) < fc.r * 0.06) keep.push(cp[i], cp[i + 1]); const f2 = circ(keep); if (f2) fc = f2; } const ok = fc && fc.r > Math.max(rr * 0.9, R * 0.7) && fc.r < R * 1.5 && Math.abs(fc.z - cz) < rr;
    const ty = ok ? fc.y : cy, tz = ok ? fc.z : cz, Rt = ok ? fc.r : rr * 1.4, xs = []; // ancho: la cara de adentro de la goma (franja de la banda, mitad de abajo)
    for (let i = 0; i < pts.length; i += 3) { const x = pts[i] * e.sd, y = pts[i + 1], z = pts[i + 2]; if (x <= 0.02 || y > ty) continue; const d = Math.hypot(y - ty, z - tz); if (d > Rt * 0.8 && d < Rt * 1.0) xs.push(x); }
    xs.sort((a, b) => a - b); const xi = xs.length > 10 ? xs[Math.floor(xs.length * 0.04)] : mx - Rt * 0.8;
    return { sd: e.sd, y: cy, z: cz, R: rr, xo: mx, fit: 1, ty, tz, Rt, xi, tok: ok ? 1 : 0 };
  });
  const out = out0.map((o, i) => { // la silueta de costado manda: es la goma real, entera
    const S = sil && sil[i], e = est[i]; if (!S || !(S.R > e.R * 0.6 && S.R < e.R * 1.6)) return o;
    const ty = S.y, tz = S.z, Rt = S.R, xs = []; for (let k = 0; k < pts.length; k += 3) { const x = pts[k] * e.sd, y = pts[k + 1], z = pts[k + 2]; if (x <= 0.02 || y > ty) continue; const d = Math.hypot(y - ty, z - tz); if (d > Rt * 0.8 && d < Rt * 1.0) xs.push(x); }
    xs.sort((a, b) => a - b); const xo = Math.max(o.xo || 0, S.xo); let xi = xs.length > 10 ? xs[Math.floor(xs.length * 0.04)] : xo - Rt * 0.8;
    { // hasta dónde llega la rueda de fábrica hacia adentro (rin y costado de adentro incluidos): rodajas desde la cara de afuera mientras sigan siendo un disco grande
      const sl = 0.012, N = Math.ceil(Rt * 1.3 / sl), md = new Float32Array(N), cn = new Uint16Array(N);
      for (let k = 0; k < pts.length; k += 3) { const x = pts[k] * e.sd, y = pts[k + 1], z = pts[k + 2]; if (y > ty + Rt * 0.1) continue; const j = Math.floor((xo - x) / sl); if (j < 0 || j >= N) continue; const d = Math.hypot(y - ty, z - tz); if (d > Rt * 1.05) continue; cn[j]++; if (d > md[j]) md[j] = d; }
      let last = 0, miss = 0; for (let j = 0; j < N; j++) { if (cn[j] >= 3 && md[j] > Rt * 0.55) { last = j; miss = 0; } else if (++miss >= 3) break; }
      xi = Math.max(0.05, Math.min(xi, xo - (last + 1) * sl)); }
    return { ...o, sd: e.sd, xo, ty, tz, Rt, xi, tok: 1 };
  });
  for (const [a, b] of [[0, 1], [2, 3]]) if (out[a] && out[b] && out[a].tok && out[b].tok) { const m = k => (out[a][k] + out[b][k]) / 2, v = { ty: m('ty'), tz: m('tz'), Rt: m('Rt'), xo: m('xo'), xi: m('xi') }; Object.assign(out[a], v); Object.assign(out[b], v); } // simétrico de los dos lados
  _hubCache.set(ck, out); return out;
}


// ruedas clásicas de verdad (3D), hechas a la medida exacta de la goma de fábrica y un poco más grandes, para envolverla entera
function polarRing(r0, r1, seg = 64) { // anillo plano en el plano yz, mirando a +x, con uv polares (u = vuelta, v = radio): para escribir alrededor de la goma
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(0, s * r0, c * r0, 0, s * r1, c * r1); uv.push(i / seg, 0, i / seg, 1); if (i < seg) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const RUB = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88, metalness: 0 });
const CHROME = new THREE.MeshStandardMaterial({ color: 0xeef1f5, roughness: 0.22, metalness: 0.7, emissive: 0x2a2c30, emissiveIntensity: 1 }); // algo de brillo propio: sin reflejos del cielo (calidad baja) el cromo no queda negro
const VSTYLE = { cl_cromo: { rim: 0xdfe3ea, rm: 0.6, rr: 0.25 }, cl_oro: { rim: 0xf2b82a, rm: 0.65, rr: 0.3 }, cl_negro: { rim: 0x22252b, rm: 0.4, rr: 0.5 }, cl_fuego: { rim: 0xff4a12, rm: 0.3, rr: 0.35, e: 0.35 }, cl_neon: { rim: 0xff38cf, rm: 0.2, rr: 0.3, e: 0.6 },
  cl_rayos: { spokes: 1 }, cl_marca: { rim: 0xd4d8df, rm: 0.6, rr: 0.28, wall: 'brand' }, cl_pintada: { rim: 0xf4ecda, rm: 0.2, rr: 0.4, wall: 0xd42a2c } };
function vintageWheel(id, R, W) {
  const st = VSTYLE[id] || VSTYLE.cl_cromo, g = new THREE.Group(), ri = R * 0.6, h = W / 2;
  // goma: perfil redondeado girado alrededor del eje (x)
  const P = [[ri, -h], [R * 0.9, -h], [R * 0.97, -h * 0.82], [R, -h * 0.5], [R, h * 0.5], [R * 0.97, h * 0.82], [R * 0.9, h], [ri, h]].map(([r, y]) => new THREE.Vector2(r, y));
  const tg = new THREE.LatheGeometry(P, 44); tg.rotateZ(-Math.PI / 2); const tire = mesh(tg, st.full ? new THREE.MeshStandardMaterial({ color: st.wall, roughness: 0.75, metalness: 0 }) : RUB); g.add(tire);
  // banda del costado (de afuera): blanca, de color o negra con la marca
  if (!st.full) { const wall = st.wall === 'brand' ? null : new THREE.Mesh(polarRing(R * 0.64, R * 0.85), new THREE.MeshStandardMaterial({ color: typeof st.wall === 'number' ? st.wall : 0xf3f1ea, roughness: 0.7, metalness: 0 })); if (wall) { wall.position.x = h + 0.002; g.add(wall); } }
  if (st.wall === 'brand') { const t = new THREE.Mesh(polarRing(R * 0.66, R * 0.93, 96), new THREE.MeshStandardMaterial({ color: 0xf4f4f0, map: brandTex(), transparent: true, roughness: 0.6, metalness: 0, depthWrite: false })); t.position.x = h + 0.003; g.add(t); }
  if (st.full) { const w2 = new THREE.Mesh(polarRing(R * 0.6, R * 0.68), RUB); w2.position.x = h + 0.002; g.add(w2); }
  // aro del rin (hundido) y tapa
  const back = mesh(new THREE.CylinderGeometry(ri, ri, 0.012, 36), st.spokes ? new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.6, metalness: 0.3 }) : new THREE.MeshStandardMaterial({ color: st.rim, roughness: st.rr, metalness: st.rm, emissive: st.e ? st.rim : 0, emissiveIntensity: st.e || 0 })); back.rotation.z = Math.PI / 2; back.position.x = h - W * 0.16; g.add(back);
  const lip = mesh(new THREE.TorusGeometry(ri * 0.98, R * 0.035, 8, 40), CHROME); lip.rotation.y = Math.PI / 2; lip.position.x = h - 0.004; g.add(lip);
  if (st.spokes) { // rayos: dos capas cruzadas, como los de alambre
    const sg = new THREE.CylinderGeometry(R * 0.011, R * 0.011, ri * 0.86, 5);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, sp = mesh(sg, CHROME); sp.rotation.x = a + (i % 2 ? 0.16 : -0.16); const m = ri * 0.5; sp.position.set(h - W * 0.16 + 0.012 + (i % 2) * 0.012, Math.cos(a) * m, Math.sin(a) * m); g.add(sp); }
    const hub = mesh(new THREE.CylinderGeometry(ri * 0.2, ri * 0.24, W * 0.22, 16), CHROME); hub.rotation.z = Math.PI / 2; hub.position.x = h - W * 0.08; g.add(hub);
    const knock = mesh(new THREE.CylinderGeometry(ri * 0.12, ri * 0.12, 0.03, 6), CHROME); knock.rotation.z = Math.PI / 2; knock.position.x = h + 0.01; g.add(knock);
  } else {
    const dish = mesh(new THREE.SphereGeometry(ri * 0.9, 32, 10, 0, Math.PI * 2, 0, 0.55), new THREE.MeshStandardMaterial({ color: st.rim, roughness: st.rr, metalness: st.rm, emissive: st.e ? st.rim : 0, emissiveIntensity: st.e || 0 })); dish.rotation.z = -Math.PI / 2; dish.position.x = h - W * 0.16 - ri * 0.9 * Math.cos(0.55) + 0.005; g.add(dish);
    const cap = mesh(new THREE.SphereGeometry(ri * 0.36, 24, 10, 0, Math.PI * 2, 0, 1.0), CHROME); cap.rotation.z = -Math.PI / 2; cap.position.x = h - W * 0.16 - ri * 0.36 * Math.cos(1.0) + 0.03; g.add(cap);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, n = mesh(new THREE.CylinderGeometry(R * 0.03, R * 0.03, 0.02, 6), CHROME); n.rotation.z = Math.PI / 2; n.position.set(h - W * 0.04, Math.cos(a) * ri * 0.5, Math.sin(a) * ri * 0.5); g.add(n); }
  }
  return g;
}

const HUB_FIX = { sombra: { cr: 1.16 }, nave: { f: { R: 1.2 }, cr: 1.08 } };
export const CLASSIC_WHEELS = new Set(['oxido', 'menta']);
const WHEEL_FIX = { oxido: { keep: 1, r: 1.16, mode: 0, k: 1.05, dx: 0.9, ti: 1.06, to: 1.62 }, menta: { keep: 1, r: 1.24, fz: 0.15, rz: 0.2, mode: 1, k: 0.95, dx: 0.9, dy: 0.13, ti: 1.06, to: 1.6 } };
export const CLASSIC_RIMS = { cl_cromo: { c: 0xe4e9f0 }, cl_oro: { c: 0xffc232, e: 0.12 }, cl_negro: { c: 0x2a2d34 }, cl_fuego: { c: 0xff4a12, e: 0.35 }, cl_neon: { c: 0xff3ad0, e: 0.45 }, cl_rayos: { c: 0xe8ecf2, st: 2 }, cl_marca: { c: 0xd8dde4, st: 1 | 4 }, cl_pintada: { c: 0xf2ead8, st: 1 | 8, t: 0xd8282a } }; // rines del juego clásico: tiñen el rin de fábrica // r: tamaño; fz: cuánto más adelante van las ruedas delanteras (tapadas por el guardabarros, la medición las ubica atrás)
// ---------- ruedas que giran ----------
// cada rueda va en un pivote en su centro: el pivote dobla (ruedas de adelante) y lo de adentro gira (race.js)
function wheelPivot(g, spin, x, y, z, obj, front, r) { const piv = new THREE.Group(); piv.position.set(x, y, z); obj.position.set(0, 0, 0); piv.add(obj); piv.userData.front = front; piv.userData.r = r; g.add(piv); spin.push(piv); return piv; }
// llantas de fábrica: vienen fundidas con la carrocería, así que se separa la goma (la misma medida que usan las llantas del taller para taparla)
const _fabCache = new Map();
function unsplitFactory(kart) {
  const fab = kart.getObjectByName('llantasFab'); if (fab) kart.remove(fab);
  kart.traverse(m => { if (m.isMesh && m.userData.geo0) { m.geometry = m.userData.geo0; delete m.userData.geo0; } });
}
function splitGeo(G0, M4, hubs) {
  const pos = G0.attributes.position; if (!pos) return null;
  const idx = G0.index ? G0.index.array : null, nt = (idx ? idx.length : pos.count) / 3, vi = (t, k) => idx ? idx[t * 3 + k] : t * 3 + k;
  const v = new THREE.Vector3(), own = new Int8Array(nt).fill(-1), P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; let any = false;
  for (let t = 0; t < nt; t++) {
    for (let k = 0; k < 3; k++) P[k].fromBufferAttribute(pos, vi(t, k)).applyMatrix4(M4);
    const cx = (P[0].x + P[1].x + P[2].x) / 3, cy = (P[0].y + P[1].y + P[2].y) / 3, cz = (P[0].z + P[1].z + P[2].z) / 3;
    for (let h = 0; h < hubs.length; h++) { const H = hubs[h], x0 = H.xi + (H.xo - H.xi) * 0.42; /* solo la mitad de afuera (cara de la llanta y goma exterior): adentro están pegados la suspensión y los guardabarros */
      if (Math.min(P[0].x * H.sd, P[1].x * H.sd, P[2].x * H.sd) < x0 || cx * H.sd > H.xo + 0.06) continue;
      const rc = H.Rt * H.cr; if (Math.hypot(cy - H.ty, cz - H.tz) >= rc) continue;
      let far = false; for (let k = 0; k < 3; k++) if (Math.hypot(P[k].y - H.ty, P[k].z - H.tz) > rc * 1.1) far = true; if (far) continue; // triángulo grande de la carrocería que solo roza la rueda
      own[t] = h; any = true; break; }
  }
  if (!any) return null;
  const bodyIdx = []; for (let t = 0; t < nt; t++) if (own[t] < 0) bodyIdx.push(vi(t, 0), vi(t, 1), vi(t, 2));
  const body = new THREE.BufferGeometry(); for (const [k, A] of Object.entries(G0.attributes)) body.setAttribute(k, A);
  body.setIndex(bodyIdx); body.boundingBox = null; body.boundingSphere = null;
  const wheels = hubs.map((H, h) => { const tri = []; for (let t = 0; t < nt; t++) if (own[t] === h) tri.push(t); if (!tri.length) return null;
    const g = new THREE.BufferGeometry();
    for (const [k, A] of Object.entries(G0.attributes)) { const S = Math.min(4, A.itemSize), get = ['getX', 'getY', 'getZ', 'getW'], out = new Float32Array(tri.length * 3 * S); tri.forEach((t, i) => { for (let c = 0; c < 3; c++) { const j = vi(t, c); for (let e = 0; e < S; e++) out[(i * 3 + c) * S + e] = A[get[e]](j); } }); g.setAttribute(k, new THREE.BufferAttribute(out, S, false)); } /* getX…: también desarma medidas comprimidas (enteros normalizados) e intercaladas */
    g.applyMatrix4(M4); g.translate(-H.sd * (H.xi + H.xo) / 2, -H.ty, -H.tz); return g; });
  return { body, wheels };
}
function splitFactory(kart, hubs, key, spin) {
  kart.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(kart.matrixWorld).invert(), zmid = hubs.reduce((a, h) => a + h.tz, 0) / hubs.length;
  const fab = new THREE.Group(); fab.name = 'llantasFab';
  const pivs = hubs.map(H => { const wh = new THREE.Group(); return wheelPivot(fab, spin, H.sd * (H.xi + H.xo) / 2, H.ty, H.tz, wh, H.tz > zmid, H.Rt); });
  const hk = hubs.map(H => [H.sd, H.ty, H.tz, H.Rt, H.xi, H.xo, H.cr].map(n => (+n).toFixed(3)).join(',')).join(';'), meshes = [];
  kart.traverse(m => { if (m.isMesh && m.userData.kartBody && !m.userData.kartPart && !Array.isArray(m.material) && m.geometry && m.geometry.attributes.position && !m.geometry.morphAttributes.position) meshes.push(m); });
  for (const m of meshes) {
    const M4 = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), ck = key + '|' + m.geometry.uuid + '|' + hk;
    let S = _fabCache.get(ck); if (S === undefined) { try { S = splitGeo(m.geometry, M4, hubs); } catch (e) { S = null; } _fabCache.set(ck, S); }
    if (!S) continue;
    m.userData.geo0 = m.geometry; m.geometry = S.body;
    S.wheels.forEach((wg, i) => { if (!wg) return; const me = new THREE.Mesh(wg, m.material); me.castShadow = m.castShadow; me.receiveShadow = m.receiveShadow; me.userData.kartBody = true; me.userData.kartPart = true; me.userData.fab = true; pivs[i].children[0].add(me); });
  }
  // núcleo oscuro fijo dentro de cada rueda: tapa las rendijas que se abren al girar (las ruedas de los modelos no son círculos perfectos)
  if (!_coreMat) _coreMat = new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: 1, metalness: 0 });
  hubs.forEach(H => { const W = H.xo - H.xi, a0 = H.xi + W * 0.08, a1 = H.xi + W * 0.55, c = new THREE.Mesh(new THREE.CylinderGeometry(H.Rt * 0.9, H.Rt * 0.9, Math.max(0.01, a1 - a0), 20, 1, false), _coreMat); /* solo en la mitad de adentro, alrededor de la unión: la cara de la llanta queda a la vista */
    c.rotation.z = Math.PI / 2; c.position.set(H.sd * (a0 + a1) / 2, H.ty, H.tz); c.userData.kartPart = true; c.userData.noShine = true; fab.add(c); });
  kart.add(fab);
}
let _coreMat = null;
export function addKartParts(kart, ids = {}, key = '') {
  if (!kart) return null; const old = kart.getObjectByName('piezas'); if (old) kart.remove(old);
  unsplitFactory(kart); const spin = []; kart.userData.spin = spin; /* se mide siempre con la carrocería entera */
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
    const WL = P.wheels4 || P.wheels.flatMap(q => [1, -1].map(sd => ({ ...q, y: P.y0 + q.r, sd })));
    const HB = !WF && WL.length === 4 ? fitHubs(kart, WL.map(q => ({ sd: q.sd, y: q.y != null ? q.y : P.y0 + q.r, z: q.z, R: q.r, xo: q.x })), kid + ':g:' + key) : null; // medida real de cada rueda (centro, radio y ancho)
    if (window.__hubDbg && HB) window.__hubDbg.push({ est: WL.map(q => ({ sd: q.sd, z: q.z, R: q.r, x: q.x, xi: q.xi })), hubs: HB });
    const zmidW = WL.reduce((q, w) => q + w.z, 0) / Math.max(1, WL.length);
    for (const [wi, w0] of WL.entries()) {
      if (WF && WF.keep) { if (VSTYLE[L]) { const zf2 = P.wheels && P.wheels[0] ? P.wheels[0].z : 0; const est = (P.wheels4 || []).slice(0, 4).map(q => { const r = q.r * (WF.r || 1); return { sd: q.sd, y: P.y0 + r, z: q.z + (Math.abs(q.z - zf2) < 0.05 ? WF.fz || 0 : WF.rz || 0), R: r, xo: q.x }; }); const hubs = fitHubs(kart, est, kid + ':' + key, false); if (window.__hubDbg) window.__hubDbg.push({ est, hubs });
        for (const hb of hubs) { const R2 = hb.Rt * 1.045, W = Math.min(hb.xo - hb.xi + 0.04, hb.Rt * (WF.wmax || 1.15)), wv = vintageWheel(L, R2, W); if (hb.sd < 0) wv.rotation.y = Math.PI; wheelPivot(g, spin, hb.sd * (hb.xo + 0.018 - W / 2), hb.ty, hb.tz, wv, false, R2); } /* envuelve la rueda original, que no dobla: estas ruedan pero no doblan (si no, asoma la de abajo) */ } break; } // clásicos: rueda 3D a la medida exacta de la de fábrica, envolviéndola // clásicos: la rueda viene fundida con la carrocería; se ve igual, la llanta mejora solo el manejo
      let hb = HB && HB[wi] && HB[wi].tok ? HB[wi] : null;
      const HX = HUB_FIX[kid]; if (hb && HX) { const f = wi < 2 ? HX.f : HX.r; if (f && f.R) { const R2 = hb.Rt * f.R; hb = { ...hb, ty: hb.ty + (R2 - hb.Rt), Rt: R2 }; } } /* ajustes a mano de los pocos karts con gomas raras (tacos grandes, alerón bajo) */
      const w = hb ? { ...w0, sd: hb.sd, x: hb.xo, xi: hb.xi, y: hb.ty, z: hb.tz, r: hb.Rt } : !WF ? w0 : { ...w0, r: w0.r * (WF.r || 1), y: P.y0 + w0.r * (WF.r || 1), z: w0.z + (WF.fz && Math.abs(w0.z - zf) < 0.05 ? WF.fz : 0), xi: Math.max(0.05, (w0.xi != null ? w0.xi : w0.x - 0.4) - (WF.in || 0)) }; // in: la rueda de fábrica es más ancha hacia adentro
      const sd = w.sd, m = WF && WF.hub ? null : M(PART_IDS.llantas[L], w.r * 2 * (hb ? 1.08 : 1.16)); // hub: hot rod clásico, conserva sus gomas de banda blanca y solo cambia el rin (sin huecos en la carrocería)
      if (m) { // gruesas, de perfil ancho, y cubriendo toda la rueda de fábrica a lo ancho (desde su cara de adentro hasta un poco por fuera)
        const out = 0.07, inner = w.xi != null ? w.xi - 0.03 : w.x - w.r, span = Math.min(w.r * (hb ? 1.0 : 2.6), Math.max(w.r * 0.95, w.x + out - inner)); // medidas reales: ancho de rueda normal, no un cilindro
        const wide = Math.max(1, Math.min(WF && WF.in ? 1 : 99, span / m.userData.dim.x)); m.scale.x *= wide; m.userData.dim.x *= wide; // estirada de más se ve como dos ruedas pegadas
        const cx = w.x + out - m.userData.dim.x * 0.5; if (sd < 0) m.rotation.y = Math.PI; if (!window.__hideNew) wheelPivot(g, spin, sd * cx, w.y, w.z, m, w.z > zmidW, m.userData.dim.y * 0.5);
        clip.push({ xin: sd * Math.min(w.xi != null ? w.xi : 9, cx - m.userData.dim.x * 0.5), y: w.y, z: w.z, r: hb ? w.r * (HX && HX.cr || 1.03) : Math.max(w.r * (WF && WF.cr || 1.04), m.userData.dim.y * 0.5)  /* medida exacta: se borra solo la goma de fábrica, no la carrocería de al lado */ }); }
      else { const h = hubPart(L, w.r); if (sd < 0) h.rotation.y = Math.PI; wheelPivot(g, spin, sd * (w.x + 0.01), w.y, w.z, h, w.z > zmidW, w.r); }
    }
    P._clip = clip.length === 4 ? clip : null;
    // ejes: una barra de metal que une cada par de llantas, y un soporte corto hasta la carrocería
    const W4 = P.wheels4 && P.wheels4.map((q, i) => HB && HB[i] && HB[i].tok ? { ...q, y: HB[i].ty, z: HB[i].tz, r: HB[i].Rt, xi: HB[i].xi } : q); if (W4 && W4.length === 4 && !CLASSIC_WHEELS.has(String(key).split(':')[0])) for (const [a, b] of [[W4[0], W4[1]], [W4[2], W4[3]]]) {
      const rr = Math.max(0.035, Math.min(0.07, (a.r + b.r) * 0.09)), y = (a.y + b.y) / 2, z = (a.z + b.z) / 2, len = a.x + b.x - 0.04;
      const ax = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, len, 14), AXLE_MAT); ax.rotation.z = Math.PI / 2; ax.position.set((a.x - b.x) / 2, y, z); ax.castShadow = true; g.add(ax);
      for (const w of [a, b]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(rr * 1.9, rr * 1.9, 0.07, 16), AXLE_DARK); cap.rotation.z = Math.PI / 2; cap.position.set(w.sd * Math.max(0.08, (w.xi || w.x - 0.3) + 0.02), w.y, w.z); g.add(cap);
        if (w.ub != null && w.ub - w.y > rr * 2 && w.ub - w.y < w.r * 0.85) { /* solo si la carrocería está cerca: si no, el soporte se vería como un poste */ const h = w.ub - w.y + 0.03, st = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.8, rr * 0.8, h, 10), AXLE_MAT); st.position.set(w.sd * w.xs, w.y + h / 2, w.z); st.castShadow = true; g.add(st); }
      }
    }
  }
  if (L === 'std' && !window.__noFabSpin) try { // llantas de fábrica: se separan de la carrocería para que giren
    const kid = String(key).split(':')[0], WF = WHEEL_FIX[kid] || null, HX = HUB_FIX[kid];
    const WL = P.wheels4 || (P.wheels || []).flatMap(q => [1, -1].map(sd => ({ ...q, y: P.y0 + q.r, sd })));
    let hubs = null;
    if (WF && WF.keep) { const zf2 = P.wheels && P.wheels[0] ? P.wheels[0].z : 0; const est = (P.wheels4 || []).slice(0, 4).map(q => { const r = q.r * (WF.r || 1); return { sd: q.sd, y: P.y0 + r, z: q.z + (Math.abs(q.z - zf2) < 0.05 ? WF.fz || 0 : WF.rz || 0), R: r, xo: q.x }; }); if (est.length === 4) hubs = fitHubs(kart, est, kid + ':' + key, false).map(h => ({ ...h, cr: 1.045 })); }
    else if (!WF && WL.length === 4) { const HB = fitHubs(kart, WL.map(q => ({ sd: q.sd, y: q.y != null ? q.y : P.y0 + q.r, z: q.z, R: q.r, xo: q.x })), kid + ':g:' + key); hubs = HB.map((h, i) => { if (!h.tok) return null; const f = HX && (i < 2 ? HX.f : HX.r); const Rt = f && f.R ? h.Rt * f.R : h.Rt; return { ...h, ty: h.ty + (Rt - h.Rt), Rt, cr: (HX && HX.cr) || 1.03 }; }); }
    if (hubs) { hubs = hubs.filter(h => h && h.Rt > 0 && h.xo > h.xi); if (hubs.length >= 2) splitFactory(kart, hubs, kid + ':' + key, spin); }
  } catch (e) { console.warn('ruedas de fábrica', e); unsplitFactory(kart); spin.length = 0; }
  const tag = (n0, slot) => { for (let i = n0; i < g.children.length; i++) g.children[i].userData.slot = g.children[i].userData.slot || slot; };
  let n0 = g.children.length;
  if (Mo !== 'std') { const m = M(PART_IDS.motor[Mo], 0.85);
    if (m) { m.position.set(0, P.motor.y + m.userData.dim.y / 2 - 0.06, P.motor.z); g.add(m); }
    else { const p = motorPart(Mo); p.position.set(0, P.motor.y - 0.04, P.motor.z); p.scale.setScalar(0.9); g.add(p); } }
  tag(n0, 'motor'); n0 = g.children.length;
  const ex0 = kart.userData.exh0 || (kart.userData.exh0 = kart.userData.exh), m0 = ex0 && ex0.mouths && ex0.mouths.find(m => m.d.z < -0.7);
  const PT = { x: 0.3, y: P.turbo.y, z: P.turbo.z }; void m0;
  if (T !== 'std') {
    if (T === 'doble' && partClone('tu_doble')) { const m = M('tu_doble', 0.85); m.position.set(0, PT.y + 0.02, PT.z - m.userData.dim.z * 0.35); g.add(m); }
    else if (T === 'nitro' && partClone('tu_nitro')) { const m = M('tu_nitro', 0.72); m.userData.slot = 'motor'; m.position.set(0, P.motor.y + m.userData.dim.y / 2 - 0.04, P.motor.z + (Mo !== 'std' ? 0.62 : 0)); g.add(m);
      for (const x of [-PT.x, PT.x]) { const t = turboPart('nitro'); t.position.set(x, PT.y, PT.z - 0.12); g.add(t); } }
    else for (const x of [-PT.x, PT.x]) { const m = T !== 'doble' && T !== 'nitro' ? M(PART_IDS.turbo[T], 0.5) : null;
      if (m) { m.position.set(x, PT.y, PT.z - m.userData.dim.z * 0.3); g.add(m); }
      else { const t = turboPart(T); t.position.set(x, PT.y, PT.z - 0.12); g.add(t); if (T === 'nitro' && x > 0) { const b = nitroBottles(); b.position.set(0, P.motor.y - 0.02, P.motor.z + (Mo !== 'std' ? 0.5 : 0)); b.scale.setScalar(0.85); g.add(b); } } }
  }
  tag(n0, 'turbo');
  g.traverse(m => { if (m.isMesh) m.userData.kartPart = true; });
  kart.add(g);
  // motor y turbo nuevos: lo de fábrica que ocupa su lugar deja de dibujarse (solo por encima del lomo y detrás de la cola, para no abrir huecos en la carrocería)
  const boxes = [...(kart.userData.cut || [])];
  const CK = T !== 'std' && ex0 && ex0.chrome ? ex0.chrome.flatMap(c => [1, -1].map(sd => new THREE.Box3(new THREE.Vector3(sd > 0 ? c[0] : -c[1], c[2], c[4]), new THREE.Vector3(sd > 0 ? c[1] : -c[0], c[3], c[5])))) : null; // caños cromados de fábrica: con turbo nuevo se borran (solo lo cromado de esa zona)
  { const esc = kart.getObjectByName('escapes'); if (esc) esc.visible = T === 'std'; /* turbo nuevo: los escapes de fábrica desaparecen */ }
  kart.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(kart.matrixWorld).invert(); /* cut: lo que el kart trae de fábrica y se cambió (los tubos finos del hot rod) */
  if (window.__slotCut) for (const c of g.children) { if (!c.userData.slot) continue; /* (apagado: recortaba de más la carrocería) */ const b = new THREE.Box3().setFromObject(c).applyMatrix4(inv);
    if (c.userData.slot === 'motor') { b.min.y = Math.max(b.min.y, P.motor.y + 0.03); b.max.y = 99; } /* todo lo de fábrica sobre ese lugar (mástiles, chimeneas…) */ else b.max.z = Math.min(b.max.z, P.turbo.z - 0.02);
    b.expandByScalar(0.02); if (!b.isEmpty()) boxes.push(b); }
  if (window.__showBoxes) for (const b of boxes) { const h = new THREE.Box3Helper(b, 0xff0000); h.userData.kartPart = true; g.add(h); }
  clipWheels(kart, P._clip || null, boxes.length ? boxes : null, P._rim || null, CK);
  turboExhaust(kart, PT, T); // con turbo del taller, el fuego sale de sus toberas
  return { group: g, turbo: P.turbo };
}
// miniatura de la tienda: el modelo real de la pieza si ya está, si no la versión simple
export function kartPartThumb(cat, id) { const pid = (PART_IDS[cat] || {})[id]; const m = pid && partClone(pid); if (m) tintPart(m, (PART_TINT[cat] || {})[id]); return m || kartPartMesh(cat, id); }
// pieza que reusa un modelo con otro color (las llantas de oro, el motor solar…)
function tintPart(m, tint) { if (!tint) return; m.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color.set(tint); } }); }
