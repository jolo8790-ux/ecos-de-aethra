// Miniaturas de piezas y mejoras para las tarjetas del taller: se dibujan una vez con un renderer pequeño y se guardan.
import * as THREE from 'three';
import PRE from '../assets/thumbs/index.js';
// 1) imágenes ya dibujadas que vienen con el juego (aparecen al instante, sin bajar modelos 3D)
// 2) memoria del navegador (IndexedDB) para las que dependen del jugador (un kart con su pintura, un vehículo con mejoras)
// 3) si no está en ninguna, se dibuja en 3D y se guarda
// marca del aspecto del piloto propio (si lo cambia, su imagen se vuelve a dibujar)
export const lookSig = (sv, D) => { if (!D || D.look !== 'mine') return ''; const t = JSON.stringify([sv && sv.hero, sv && sv.custom]); let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return '~' + (h >>> 0).toString(36); };
export const normKey = k => String(k).replace(/:(true|false)(?=:|$)/g, '');
export const preFile = k => (!window.__noPre && PRE[normKey(k)]) ? 'assets/thumbs/' + PRE[normKey(k)] : null;
export function preInto(img, key) { const f = preFile(key); if (!f) return false; img.src = f; img.classList.add('ok'); img.classList.remove('flat'); return true; }
const TV = 'tv1', DBN = 'kd_thumbs';
let dbP = null;
const db = () => dbP || (dbP = new Promise(res => { try { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } }));
const idbGet = k => db().then(d => d && new Promise(res => { try { const q = d.transaction('t').objectStore('t').get(TV + k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }));
const idbPut = (k, v) => db().then(d => { try { d && d.transaction('t', 'readwrite').objectStore('t').put(v, TV + k); } catch (e) {} });

let R = null, scene = null, cam = null; const cache = new Map(), queue = []; let busy = false;
function init() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  R = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  R.setPixelRatio(1); R.setSize(256, 160, false); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.2;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 256 / 160, 0.05, 200);
  scene.add(new THREE.HemisphereLight(0xfff4ff, 0x4a3a6a, 1.7));
  const k = new THREE.DirectionalLight(0xfff0dd, 2.4); k.position.set(3, 5, 4); scene.add(k);
  const r = new THREE.DirectionalLight(0x9fd8ff, 1.3); r.position.set(-4, 3, -4); scene.add(r);
}
// build(): devuelve un Object3D; view: { dir:[x,y,z] desde dónde mira, focus:[x,y,z] relativo al centro (en tamaños), zoom }
function render(build, view = {}) {
  if (!R) init();
  const W = view.w || 256, H = view.h || 160; R.setSize(W, H, false); cam.aspect = W / H; // las cartas piden un formato vertical
  const obj = build(); if (!obj) return null; scene.add(obj); obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(obj), size = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  const f = view.focus || [0, 0, 0]; c.add(new THREE.Vector3(f[0] * size.x, f[1] * size.y, f[2] * size.z));
  const rad = (view.radius || 1) * size.length() / 2, dir = new THREE.Vector3(...(view.dir || [1, 0.55, 1.2])).normalize();
  const dist = rad / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 0.82 / (view.zoom || 1);
  cam.position.copy(c).addScaledVector(dir, dist); cam.lookAt(c); cam.near = dist / 50; cam.far = dist * 4; cam.updateProjectionMatrix();
  R.render(scene, cam); scene.remove(obj);
  return R.domElement.toDataURL(window.__thumbDump ? 'image/png' : 'image/webp', 0.9);
}
// pide una miniatura: la entrega a cb cuando esté (una por cuadro para no trabar el menú)
export function thumb(key, build, view, cb) {
  if (cache.has(key)) { cb(cache.get(key)); return; }
  const f = preFile(key); if (f) { cb(f); return; }
  // solo se guardan en el navegador las que ya tienen su modelo cargado (las «false» son provisorias)
  const keep = !/:false(?=:|$)/.test(key) && !window.__thumbDump;
  if (!keep) { queue.push({ key, build, view, cb }); pump(); return; }
  idbGet(key).then(v => { if (v) { cache.set(key, v); cb(v); return; } queue.push({ key, build, view, cb, keep }); pump(); });
}
function pump() {
  if (busy || !queue.length) return; busy = true;
  requestAnimationFrame(() => {
    const q = queue.shift(); let url = cache.get(q.key);
    if (!url) { try { url = render(q.build, q.view); } catch (e) { console.warn('miniatura', e); url = null; } if (url) { cache.set(q.key, url); if (q.keep) idbPut(q.key, url); if (window.__thumbDump) window.__thumbDump[normKey(q.key)] = url; } }
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].key === q.key) { const w = queue.splice(i, 1)[0]; if (url) w.cb(url); }
    if (url) q.cb(url); busy = false; pump();
  });
}
// pone la miniatura en un <img> cuando llega (si la tarjeta sigue en pantalla)
export function thumbInto(img, key, build, view) { if (preInto(img, key)) return; thumb(key, build, view, url => { if (img.isConnected || !img.src) img.src = url; img.classList.add('ok'); }); }
export const thumbsIdle = () => !busy && !queue.length;
