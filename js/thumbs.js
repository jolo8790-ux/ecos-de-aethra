// Miniaturas de piezas y mejoras para las tarjetas del taller: se dibujan una vez con un renderer pequeño y se guardan.
import * as THREE from 'three';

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
  return R.domElement.toDataURL('image/png');
}
// pide una miniatura: la entrega a cb cuando esté (una por cuadro para no trabar el menú)
export function thumb(key, build, view, cb) {
  if (cache.has(key)) { cb(cache.get(key)); return; }
  queue.push({ key, build, view, cb }); pump();
}
function pump() {
  if (busy || !queue.length) return; busy = true;
  requestAnimationFrame(() => {
    const q = queue.shift(); let url = cache.get(q.key);
    if (!url) { try { url = render(q.build, q.view); } catch (e) { console.warn('miniatura', e); url = null; } if (url) cache.set(q.key, url); }
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].key === q.key) { const w = queue.splice(i, 1)[0]; if (url) w.cb(url); }
    if (url) q.cb(url); busy = false; pump();
  });
}
// pone la miniatura en un <img> cuando llega (si la tarjeta sigue en pantalla)
export function thumbInto(img, key, build, view) { thumb(key, build, view, url => { if (img.isConnected || !img.src) img.src = url; img.classList.add('ok'); }); }
