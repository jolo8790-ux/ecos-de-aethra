// Pinturas temáticas: un diseño (llamas, franjas, ajedrez…) dibujado sobre la carrocería de cada kart.
// Solo se pinta donde el kart tiene su color principal (los mismos tonos que usa la pintura de un color),
// así ruedas, piloto, motor y cromados quedan como están. El diseño se mide con la caja del kart:
// las llamas salen siempre del frente y las franjas recorren el kart entero, sea largo o corto.
import * as THREE from 'three';

export const THEME_KARTS = new Set(['velero', 'gatuno', 'cohete', 'tuerca', 'oxido', 'menta', 'cristal', 'engranaje', 'abisal', 'solar', 'tiburon', 'dragon', 'dorado', 'cometa', 'navidad']); // karts donde el diseño queda prolijo (carrocería de un color parejo)
export const THEMES = {
  llamas: { base: 0x15151c },
  carreras: { base: 0x1f4fd0 },
  ajedrez: { base: 0xf2f2f2 },
  camuflaje: { base: 0x5a6a3a },
  relampago: { base: 0x14306e },
  retro: { base: 0x2ac7b5 },
  nebulosa: { base: 0x1a0f3a },
};
const ID = Object.fromEntries(Object.keys(THEMES).map((k, i) => [k, i]));

const V = 'uniform mat4 uTM;\nvarying vec3 vTP;\n';
const F = `uniform int uTLow; uniform int uTT; uniform vec3 uTmin; uniform vec3 uTsz; uniform vec2 uTH[4]; uniform int uTHN;
varying vec3 vTP;
float th_h(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float th_n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(th_h(i), th_h(i + vec3(1,0,0)), f.x), mix(th_h(i + vec3(0,1,0)), th_h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(th_h(i + vec3(0,0,1)), th_h(i + vec3(1,0,1)), f.x), mix(th_h(i + vec3(0,1,1)), th_h(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 th_hsv(vec3 c) { vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x); }
vec3 th_col(vec3 p, vec3 w) {
  // p: posición 0..1 dentro de la caja del kart (x ancho, y alto, z largo; el frente es z = 1); w: posición real (metros del kart)
  float side = abs(p.x - 0.5) * 2.0;
  if (uTT == 0) { // llamas desde el frente, lenguas onduladas hacia atrás
    float t = 1.0 - p.z, edge = 0.34 + 0.12 * sin(p.y * 19.0 + side * 4.0) + 0.07 * sin(p.y * 47.0 + 1.3) + 0.05 * th_n(w * 9.0);
    if (t < edge) { float k = t / edge; vec3 c = mix(vec3(1.0, 0.92, 0.35), vec3(1.0, 0.45, 0.06), smoothstep(0.15, 0.6, k)); c = mix(c, vec3(0.85, 0.1, 0.05), smoothstep(0.65, 0.98, k)); return c; }
    if (t < edge + 0.02) return vec3(0.95, 0.3, 0.05) * 0.6;
    return vec3(0.08, 0.08, 0.11); }
  if (uTT == 1) { // franjas de carrera por el centro, con filete blanco
    float c = abs(p.x - 0.5); if ((c > 0.045 && c < 0.115)) return vec3(0.97); if (c > 0.125 && c < 0.14) return vec3(0.9, 0.12, 0.1); return vec3(0.12, 0.31, 0.82); }
  if (uTT == 2) { // ajedrez de bandera a cuadros (cuadros de tamaño fijo)
    vec3 q = floor(w / 0.13); return mod(q.x + q.y + q.z, 2.0) < 0.5 ? vec3(0.07) : vec3(0.95); }
  if (uTT == 3) { // camuflaje de manchas
    float n = th_n(w * 4.5) * 0.65 + th_n(w * 9.0) * 0.35; return n < 0.38 ? vec3(0.2, 0.25, 0.13) : n < 0.55 ? vec3(0.36, 0.42, 0.22) : n < 0.68 ? vec3(0.48, 0.38, 0.24) : vec3(0.62, 0.6, 0.45); }
  if (uTT == 4) { // relámpago amarillo en zigzag por los costados, sobre azul
    float zz = abs(fract(p.z * 3.2) - 0.5) * 2.0, y0 = 0.38 + 0.22 * zz, d = abs(p.y - y0);
    if (d < 0.055) return vec3(1.0, 0.86, 0.12); if (d < 0.075) return vec3(0.98); return mix(vec3(0.08, 0.16, 0.42), vec3(0.16, 0.36, 0.86), p.y); }
  if (uTT == 5) { // dos tonos retro: crema arriba, color abajo, filete al medio
    float y = p.y + 0.04 * sin(p.z * 3.14159); if (abs(y - 0.52) < 0.02) return vec3(0.96, 0.96, 0.92); return y > 0.52 ? vec3(0.97, 0.93, 0.82) : vec3(0.1, 0.72, 0.66); }
  // nebulosa: espacio con nubes de colores y estrellas
  float n = th_n(w * 3.0) * 0.6 + th_n(w * 7.0) * 0.4; vec3 c = mix(vec3(0.05, 0.03, 0.16), vec3(0.42, 0.1, 0.55), smoothstep(0.45, 0.85, n)); c = mix(c, vec3(0.1, 0.55, 0.85), smoothstep(0.7, 0.95, th_n(w * 5.0 + 7.0)) * 0.6);
  float s = th_h(floor(w * 60.0)); if (s > 0.985) c = vec3(1.0); return c;
}
`;

const _cache = new Map();
// kart: el modelo ya armado (sin repintar); theme: id; ranges: tonos [desde, hasta] del color principal del kart
export function applyTheme(kart, theme, ranges, opt = {}) {
  const tt = ID[theme]; if (tt == null) return;
  kart.userData._retheme = () => applyTheme(kart, theme, ranges, opt); // si después se copian los materiales (brillo en calidad alta), se vuelve a poner
  kart.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(kart.matrixWorld).invert();
  const box = new THREE.Box3(), v = new THREE.Vector3(), M4 = new THREE.Matrix4();
  kart.traverse(m => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return; const a = m.geometry.attributes.position; M4.multiplyMatrices(inv, m.matrixWorld); const st = Math.max(1, Math.floor(a.count / 4000)); for (let i = 0; i < a.count; i += st) box.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(M4)); });
  const size = box.getSize(new THREE.Vector3()).max(new THREE.Vector3(0.01, 0.01, 0.01));
  const H = (ranges || []).slice(0, 4).map(([a, b]) => new THREE.Vector2(a / 360, b / 360)); while (H.length < 4) H.push(new THREE.Vector2(2, 2));
  kart.traverse(m => {
    if (!m.isMesh || !m.material || !m.material.map) return;
    const mat = m.material; if (mat.userData.thFor === mat.uuid) return; mat.userData.thFor = mat.uuid;
    const U = { uTM: { value: new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld) }, uTT: { value: tt }, uTmin: { value: box.min.clone() }, uTsz: { value: size }, uTH: { value: H }, uTHN: { value: Math.min(4, (ranges || []).length) }, uTLow: { value: opt.low ? 1 : 0 } };
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = V + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTP = (uTM * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = F + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 hv = th_hsv(pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2))); /* el tono se mide como en la textura (sRGB), igual que la pintura de un color */ bool body = false; for (int i = 0; i < 4; i++) { if (i >= uTHN) break; vec2 r = uTH[i]; if (hv.y > 0.2 && hv.z > 0.24 && hv.x >= r.x && hv.x <= r.y) body = true; }
  { vec3 pp = (vTP - uTmin) / uTsz; if (uTLow == 1 && pp.y < 0.42 && abs(pp.x - 0.5) > 0.27) body = false; } /* ruedas de ese kart: del mismo tono que la carrocería */
  if (body) { float l = clamp(hv.z * 1.25, 0.35, 1.15); vec3 p = (vTP - uTmin) / uTsz; diffuseColor.rgb = th_col(p, vTP) * l; } }`);
    };
    const pk = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    mat.customProgramCacheKey = () => pk() + '|th' + tt; mat.needsUpdate = true;
  });
}
