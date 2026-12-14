// Escapes de cada kart: de dónde sale el fuego del turbo, hacia dónde y de qué tipo.
// Medido sobre cada modelo ya normalizado (ancho/largo máx. 2,25; +z hacia delante; y = 0 el suelo).
//   fuego: tubos de motor a combustión → llama + humo
//   jet:   toberas o reactores → brillo en la boca + chorro largo con núcleo blanco
//   magia: karts sin motor (madera, cristal, hielo, criaturas…) → chispas y brillo del color de la estela
// p: [x, y, z, dx, dy, dz, tamaño]; mirror (por defecto sí) repite cada escape en el otro lado.
import * as THREE from 'three';

const SPEC = {
  kart: { fx: 'fuego', p: [[0.4, 0.43, -0.74, 0, 0, -1, 0.8]], stack: [0, 1.27, 0.9] },
  kart_gato: { fx: 'fuego', zoomie: { a: [0.47, 0.86, -0.68], d: [0, 0.53, -0.85], len: 0.3, r: 0.085 }, cut: [[0.385, 0.75, 0.885, 1.4, -1.4, -0.69]] },
  kart_perro: { fx: 'jet', p: [[0.45, 0.85, -0.99, 0, 0, -1, 1]] },
  kart_robot: { fx: 'fuego', p: [[0.55, 0.37, -0.36, 1, -0.2, -0.3, 0.9]] },
  kart_bosque: { fx: 'magia', p: [[0.27, 0.84, -1.02, 0, 0.6, -0.8, 0.8]] },
  kart_engranaje: { fx: 'fuego', p: [[0.35, 0.78, -1.1, 0, 0.25, -1, 0.75], [0.35, 0.62, -1.1, 0, 0.15, -1, 0.75]] },
  kart_ruinas: { fx: 'magia', p: [[0.33, 0.45, -0.96, 0, 0, -1, 0.8]] },
  kart_glaciar: { fx: 'magia', p: [[0.32, 0.61, -0.97, 0, 0, -1, 0.9]] },
  kart_mareth: { fx: 'magia', p: [[0, 0.7, -1.08, 0, 0, -1, 1.1]], mirror: false },
  kart_forja: { fx: 'fuego', p: [[0.32, 0.93, -1.06, 0, 0.55, -0.85, 0.9]] },
  kart_ciudadela: { fx: 'jet', p: [[0.55, 0.87, -0.98, 0, 0.28, -0.96, 1]] },
  kart_abisal: { fx: 'magia', p: [[0, 0.62, -1.1, 0, 0, -1, 1.1]], mirror: false },
  kart_reloj: { fx: 'magia', p: [[0.25, 0.45, -1.08, 0, 0, -1, 0.8]] },
  kart_solar: { fx: 'jet', p: [[0, 0.45, -1.07, 0, 0, -1, 1.2]], mirror: false },
  kart_dragon: { fx: 'fuego', p: [[0, 0.72, -1.1, 0, 0.3, -1, 1.1]], mirror: false },
  kart_espectro: { fx: 'magia', p: [[0.47, 0.6, -0.95, 0, 0.2, -1, 0.9]] },
  kart_ecos: { fx: 'jet', p: [[0.3, 0.6, -0.81, 0, 0, -1, 0.8]] },
  kart_navidad: { fx: 'magia', p: [[0.3, 0.45, -1.05, 0, 0, -1, 0.8]] },
  // hot rods especiales
  kart_hr_llamas: { fx: 'fuego', p: [[0.6, 0.65, 0.74, 1, 0.05, -0.35, 0.5], [0.6, 0.65, 0.56, 1, 0.05, -0.35, 0.5], [0.6, 0.65, 0.41, 1, 0.05, -0.35, 0.5]] },
  kart_hr_oxido: { fx: 'fuego', p: [[0.62, 0.3, -0.3, 0.6, -0.1, -0.8, 0.75]] },
  kart_hr_menta: { fx: 'fuego', p: [[0.3, 0.22, -1.1, 0, 0, -1, 1]] },
  kart_fenix: { fx: 'fuego', p: [[0.38, 0.6, -0.85, 0, 0.1, -1, 0.95]] },
  kart_nave: { fx: 'jet', p: [[0.58, 0.56, -1.05, 0, 0, -1, 0.9]] },
  kart_tiburon: { fx: 'fuego', p: [[0.35, 0.7, -0.85, 0, 0.35, -1, 0.75]], chrome: [[0.22, 0.9, 0.5, 1.05, -1.1, -0.3]] }, // chrome: zona [x0,x1,y0,y1,z0,z1] de los caños cromados de fábrica
  _formas: { fx: 'fuego', p: [[0.3, 0.42, -1.62, 0, 0, -1, 1]] }, // el kart hecho con formas (sin modelo)
};
const V = a => new THREE.Vector3(a[0], a[1], a[2]);
const CHROME = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 0.95, roughness: 0.22 });
const SOOT = new THREE.MeshBasicMaterial({ color: 0x0c0c0e, side: THREE.DoubleSide });

// prepara el kart: recortes de lo que no sirve (los «palillos» del hot rod) y tubos nuevos; deja las bocas en kart.userData.exh
export function fitExhaust(kart, model) {
  const S = SPEC[model] || SPEC._formas, mouths = [];
  for (const q of S.p || []) for (const sd of S.mirror === false || !q[0] ? [1] : [1, -1]) mouths.push({ p: new THREE.Vector3(q[0] * sd, q[1], q[2]), d: new THREE.Vector3(q[3] * sd, q[4], q[5]).normalize(), s: q[6] || 1 });
  if (S.zoomie) { // tubos de escape de hot rod: cromados, abiertos y con hollín adentro
    const Z = S.zoomie, g = new THREE.Group(); g.name = 'escapes';
    for (const sd of [1, -1]) {
      const a = V(Z.a), d = V(Z.d).normalize(); a.x *= sd;
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(Z.r * 1.08, Z.r, Z.len, 18, 1, true).translate(0, Z.len / 2, 0), CHROME); tube.material.side = THREE.DoubleSide;
      const lip = new THREE.Mesh(new THREE.TorusGeometry(Z.r * 1.12, Z.r * 0.22, 8, 20).rotateX(Math.PI / 2).translate(0, Z.len, 0), CHROME);
      const soot = new THREE.Mesh(new THREE.CircleGeometry(Z.r * 0.98, 18).rotateX(-Math.PI / 2).translate(0, Z.len - 0.06, 0), SOOT);
      for (const m of [tube, lip, soot]) { m.position.copy(a); m.quaternion.copy(q); m.castShadow = m !== soot; m.userData.kartExh = m.userData.kartPart = true; g.add(m); }
      mouths.push({ p: a.clone().addScaledVector(d, Z.len), d, s: 0.85 });
    }
    kart.add(g);
  }
  kart.userData.cut = (S.cut || []).flatMap(c => [1, -1].map(sd => new THREE.Box3(new THREE.Vector3(sd > 0 ? c[0] : -c[1], c[2], c[4]), new THREE.Vector3(sd > 0 ? c[1] : -c[0], c[3], c[5]))));
  kart.userData.exh = { fx: S.fx, mouths, stack: S.stack ? V(S.stack) : null, chrome: S.chrome || null };
  return kart.userData.exh;
}
// con un turbo del taller puesto, el fuego sale de sus toberas
export function turboExhaust(kart, turbo, T) {
  if (kart && kart.userData.exh0 && (!T || T === 'std')) { kart.userData.exh = kart.userData.exh0; return; } // de vuelta al de fábrica: el fuego sale otra vez por sus escapes
  if (!kart || !turbo || !T || T === 'std') return;
  if (!kart.userData.exh0) kart.userData.exh0 = kart.userData.exh;
  const z = turbo.z - 0.33, ex = kart.userData.exh0 || kart.userData.exh || { fx: 'fuego', mouths: [] };
  kart.userData.exh = { ...ex, fx: T === 'doble' ? 'fuego' : 'jet', mouths: [-(turbo.x || 0.3), turbo.x || 0.3].map(x => ({ p: new THREE.Vector3(x, turbo.y, z), d: new THREE.Vector3(0, 0, -1), s: 0.9 })) };
}
export const exhaustOf = kart => (kart && kart.userData.exh) || fitExhaust(new THREE.Group(), '_formas');

// llamas (conos con la base en la boca, apuntando hacia afuera). Comparten el material: su opacidad y color los maneja el juego
export function makeFlames(parent, ex, mat) {
  const out = [];
  for (const M of ex.mouths) {
    // fuego: llamarada corta y ancha que se abre en la boca; jet: chorro largo y recto; magia: un velo suave
    const jet = ex.fx === 'jet', mag = ex.fx === 'magia', L = (jet ? 1.05 : mag ? 0.75 : 0.62) * M.s, r = (jet ? 0.13 : mag ? 0.14 : 0.19) * M.s;
    const geo = jet || mag ? new THREE.ConeGeometry(r, L, 14, 1, true) : flameGeo(r, L);
    const f = new THREE.Mesh(geo.translate(0, L / 2, 0), mat);
    // la llama se va un poco hacia atrás (el kart avanza), salvo en los que ya apuntan atrás
    const dir = M.d.clone(); if (!jet) dir.add(new THREE.Vector3(0, 0, -0.55)).normalize();
    f.position.copy(M.p); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); f.renderOrder = 2; parent.add(f); out.push(f);
    const core = new THREE.Mesh((jet ? new THREE.ConeGeometry(r * 0.45, L * 0.55, 10, 1, true) : flameGeo(r * 0.5, L * 0.55)).translate(0, L * 0.275, 0), coreMat(mat)); if (!mag) f.add(core);
  }
  return out;
}
// llama de fuego: abombada cerca de la boca y en punta al final
function flameGeo(r, L) { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(r * Math.sin(Math.PI * Math.min(1, 0.35 + t * 0.9)) * (1 - t * 0.15) + 0.0001, L * (t - 0.5))); } return new THREE.LatheGeometry(pts, 14); }
// núcleo blanco del chorro: sigue la opacidad del fuego
function coreMat(mat) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  Object.defineProperty(m, 'opacity', { get: () => Math.min(1, mat.opacity * 1.1), set: () => {} });
  return m;
}
// brillo en la boca de las toberas (jet) y de los karts de magia: un disco que siempre se ve un poco
export function makeGlows(parent, ex, color) {
  if (ex.fx === 'fuego') return null;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const M of ex.mouths) {
    const r = (ex.fx === 'jet' ? 0.11 : 0.09) * M.s, g = new THREE.Mesh(new THREE.CircleGeometry(r, 18), mat);
    g.position.copy(M.p).addScaledVector(M.d, 0.015); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), M.d); parent.add(g);
  }
  return mat;
}

// humo y chispas: unas pocas bolitas reusadas, pegadas al kart (viajan con él: así nunca quedan flotando delante de la cámara)
const PUFF_GEO = new THREE.IcosahedronGeometry(1, 1), _p = new THREE.Vector3(), _d = new THREE.Vector3();
export class ExhaustFX {
  constructor(root, n = 14) {
    this.pool = []; this.k = 0;
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(PUFF_GEO, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.frustumCulled = false; root.add(m); this.pool.push({ m, t: 1, dur: 1, v: new THREE.Vector3(), r0: 0.1, r1: 0.3, a: 0.5 }); }
  }
  emit(pos, vel, color, { dur = 0.6, r0 = 0.08, r1 = 0.3, a = 0.45, add = false } = {}) {
    const P = this.pool[this.k = (this.k + 1) % this.pool.length];
    P.m.position.copy(pos); P.m.scale.setScalar(r0); P.m.material.opacity = 0; P.v.copy(vel); P.t = 0; P.dur = dur; P.r0 = r0; P.r1 = r1; P.a = a; P.m.visible = true;
    const mt = P.m.material; mt.color.setHex(color); if (mt.blending !== (add ? THREE.AdditiveBlending : THREE.NormalBlending)) { mt.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending; mt.needsUpdate = true; }
  }
  update(dt) {
    for (const P of this.pool) { if (!P.m.visible) continue; P.t += dt / P.dur; if (P.t >= 1) { P.m.visible = false; continue; }
      P.m.position.addScaledVector(P.v, dt); P.v.multiplyScalar(Math.max(0, 1 - dt * 1.5)); P.v.y += dt * 0.8; P.v.z -= dt * 3; /* el aire lo empuja hacia atrás */
      P.m.scale.setScalar(P.r0 + (P.r1 - P.r0) * Math.sqrt(P.t)); P.m.material.opacity = P.a * (1 - P.t) * Math.min(1, P.t * 8); }
  }
  // un kart echando humo/chispas por sus escapes (en el espacio del kart); boost: sí/no; moving: 0..1; color: el de la estela
  kart(R, ex, dt, boost, moving, color) {
    R._exT = (R._exT || 0) - dt; if (R._exT > 0) return;
    const fx = ex.fx, rate = fx === 'fuego' ? (boost ? 0.035 : 0.11 / Math.max(0.35, moving)) : fx === 'magia' ? (boost ? 0.03 : 0.12) : (boost ? 0.04 : 0.3);
    R._exT = rate * (0.8 + Math.random() * 0.4);
    if (fx === 'jet' && !boost) return; // los reactores solo brillan; echan chispas con el turbo
    const list = ex.stack && !boost ? [...ex.mouths, { p: ex.stack, d: new THREE.Vector3(0, 1, 0), s: 1 }] : ex.mouths;
    const M = list[(R._exI = ((R._exI || 0) + 1) % list.length)];
    _p.copy(M.p); _d.copy(M.d);
    if (fx === 'fuego') this.emit(_p, _d.multiplyScalar(boost ? 2.6 : 1.2), boost ? 0x6a6a70 : 0xc4c4ca, { dur: boost ? 0.4 : 0.55, r0: 0.05 * M.s, r1: (boost ? 0.24 : 0.17) * M.s, a: boost ? 0.38 : 0.2 });
    else { const c = color === 'rainbow' ? new THREE.Color().setHSL(Math.random(), 1, 0.6).getHex() : color;
      _d.multiplyScalar(boost ? 2.4 : 0.9).add(_p.set(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).multiplyScalar(0.6)); _p.copy(M.p);
      this.emit(_p, _d, c, { dur: boost ? 0.45 : 0.55, r0: 0.04 * M.s, r1: (boost ? 0.11 : 0.07) * M.s, a: 0.9, add: true }); }
  }
}
