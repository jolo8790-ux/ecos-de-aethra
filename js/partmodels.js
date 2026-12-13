// Modelos 3D de las piezas del taller (generados y simplificados en tools/gen3d/pack_parts.py).
// Cada uno se carga una vez, se centra, se orienta (frente = +z, eje de la rueda = x) y se escala a 1 de tamaño mayor.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { glbBuffer, LOW_MEM, shrinkTextures } from './glbload.js';

// giro para dejar cada pieza «mirando» como la usa el juego
const ROT = {
  ll_agarre: [0, Math.PI / 2, 0], ll_todoterreno: [0, Math.PI / 2, 0], ll_hielo: [0, Math.PI / 2, 0], ll_tormenta: [0, Math.PI / 2, 0], ll_garras: [0, Math.PI / 2, 0], ll_std: [0, Math.PI / 2, 0], tu_std: [0, Math.PI, 0],
  tu_doble: [0, Math.PI, 0], tu_dorado: [0, Math.PI, 0], tu_cosmico: [0, Math.PI, 0], tu_cristal: [-Math.PI / 2, 0, 0],
  dv_placa: [0, Math.PI / 2, 0],
};
export const PART_IDS = { llantas: { std: 'll_std', agarre: 'll_agarre', todoterreno: 'll_todoterreno', hielo: 'll_hielo', tormenta: 'll_tormenta', garras: 'll_garras', oro: 'll_agarre', neon: 'll_tormenta', diamante: 'll_hielo', magma: 'll_garras', cl_cromo: 'll_std', cl_oro: 'll_std', cl_negro: 'll_std', cl_fuego: 'll_std', cl_neon: 'll_std', cl_rayos: 'll_std', cl_marca: 'll_std', cl_pintada: 'll_std' },
  motor: { std: 'mo_std', vapor: 'mo_vapor', rayo: 'mo_rayo', lava: 'mo_lava', eco: 'mo_eco', espectral: 'mo_espectral', solar: 'mo_rayo', cuantico: 'mo_eco', estelar: 'mo_espectral', dragon: 'mo_lava' },
  turbo: { std: 'tu_std', doble: 'tu_doble', cristal: 'tu_cristal', nitro: 'tu_nitro', dorado: 'tu_dorado', cosmico: 'tu_cosmico', plasma: 'tu_cristal', arcoiris: 'tu_cosmico', supernova: 'tu_dorado', agujero: 'tu_cosmico' } };
// piezas nuevas que reusan un modelo con otro color
export const PART_TINT = { llantas: { oro: 0xffc83a, neon: 0xff4ad8, diamante: 0xaef4ff, magma: 0xff4a10 }, motor: { solar: 0xffa030, cuantico: 0x9a6aff, estelar: 0x5aa8ff, dragon: 0xff2a1a }, turbo: { plasma: 0x4ae0ff, arcoiris: 0xff7ab8, supernova: 0xfff4c8, agujero: 0x4a1a9a } };
export const DERBY_PARTS = ['dv_chimeneas', 'dv_compresor', 'dv_defensa', 'dv_pala', 'dv_placa', 'tu_doble'];
const cache = {}, loading = {}, waiters = new Set();
let ver = 0; export const partsVersion = () => ver;
export function loadPart(id) {
  if (!id) return Promise.resolve(null);
  if (cache[id]) return Promise.resolve(cache[id]);
  return loading[id] || (loading[id] = (async () => {
    try {
      const g = await new GLTFLoader().parseAsync(await glbBuffer(new URL(`../assets/parts/${id}.glb.js`, import.meta.url)), '');
      if (LOW_MEM) shrinkTextures(g.scene, 256);
      const o = g.scene, r = ROT[id]; if (r) o.rotation.set(r[0], r[1], r[2]);
      const w = new THREE.Group(); w.add(o); w.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(w), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), s = 1 / Math.max(sz.x, sz.y, sz.z);
      o.position.sub(c); w.scale.setScalar(s); const n = new THREE.Group(); n.add(w);
      n.userData.size = sz.clone().multiplyScalar(s); // medidas ya normalizadas (centro en el origen)
      n.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) m.material.envMapIntensity = 1.2; } });
      cache[id] = n; ver++; for (const f of waiters) try { f(id); } catch (e) {} return n;
    } catch (e) { console.warn('pieza 3D', id, e); return null; }
  })());
}
export const preloadParts = ids => Promise.all([...new Set(ids.filter(Boolean))].map(loadPart));
export const partReady = id => !!cache[id];
// copia lista para usar (comparte geometría y texturas); null si todavía no cargó
export function partClone(id) { const t = cache[id]; if (!t) return null; const c = t.clone(true); c.userData.size = t.userData.size; return c; }
export function onPartLoaded(f) { waiters.add(f); return () => waiters.delete(f); }
