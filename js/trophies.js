// Trofeos 3D: uno distinto por copa (y uno del torneo semanal), modelados con Artlist.
// Cada podio de una copa te da un trofeo de oro, plata o bronce que va a tu vitrina; los trofeos se pueden
// apostar en las carreras en línea (el mejor de los que apostaron se lleva los trofeos de los demás).
import * as THREE from 'three';
import { trophyUrl } from './assetver.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { glbBuffer, LOW_MEM, shrinkTextures } from './glbload.js';

export const TROPHIES = [
  { id: 'brisa', name: 'Copa Brisa', icon: '🌬', desc: 'Oro con asas de viento y alas de vela.' },
  { id: 'abismo', name: 'Copa Abismo', icon: '⚙', desc: 'Engranajes, cadenas y un cristal violeta.' },
  { id: 'estrella', name: 'Copa Estrella', icon: '⭐', desc: 'Una gran estrella dorada con estrellitas en órbita.' },
  { id: 'cristal', name: 'Copa Cristal', icon: '💎', desc: 'Cristal turquesa tallado con bordes de oro.' },
  { id: 'volcan', name: 'Copa Volcán', icon: '🌋', desc: 'Obsidiana con lava que corre por los costados.' },
  { id: 'tormenta', name: 'Copa Tormenta', icon: '⚡', desc: 'Un rayo de oro que sale de una nube de tormenta.' },
  { id: 'leyenda', name: 'Copa Leyenda', icon: '👑', desc: 'La más grande: corona real, laureles y gemas.' },
  { id: 'lanzamiento', name: 'Trofeo del Lanzamiento', icon: '🚀', desc: 'Un cohete de oro con un cristal violeta. Del evento del estreno de Aethra.' },
  { id: 'navidad', name: 'Copa de Navidad', icon: '🎄', desc: 'Oro, acebo y un pino con su estrella. Del evento de Navidad en Aethra.' },
  { id: 'torneo', name: 'Trofeo del Torneo', icon: '🌐', desc: 'Un mundo de islas en un anillo de laureles. Del torneo semanal en línea.' },
];
export const trophyById = id => TROPHIES.find(t => t.id === id) || TROPHIES[0];
export const MEDALS = { 1: { name: 'Oro', icon: '🥇' }, 2: { name: 'Plata', icon: '🥈' }, 3: { name: 'Bronce', icon: '🥉' } };

// ---------- colección guardada ----------
export function trophiesOf(sv) {
  if (!sv) return [];
  if (!sv.trophies) { // primera vez: los podios que ya tenías en las copas se vuelven trofeos
    sv.trophies = [];
    for (const [k, m] of Object.entries((sv.race || {}).cups || {})) if (m >= 1 && m <= 3 && TROPHIES.some(t => t.id === k)) sv.trophies.push(newTrophy(k, m));
  }
  return sv.trophies;
}
export function newTrophy(k, m, from = null) { return { u: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), k, m, d: Date.now(), ...(from ? { f: String(from).slice(0, 16) } : {}) }; }
export function addTrophy(sv, k, m, from = null) { const T = newTrophy(k, m, from); trophiesOf(sv).push(T); return T; }
export const trophyLabel = T => `${MEDALS[T.m] ? MEDALS[T.m].icon : '🏆'} ${trophyById(T.k).name}${T.m ? ' · ' + MEDALS[T.m].name : ''}`;

// ---------- modelos ----------
const cache = {}, loading = {};
export function loadTrophy(id) {
  if (cache[id]) return Promise.resolve(cache[id]);
  return loading[id] || (loading[id] = (async () => {
    try {
      const g = await new GLTFLoader().parseAsync(await glbBuffer(new URL(`../${trophyUrl(id + '.glb.js')}`, import.meta.url)), '');
      if (LOW_MEM) shrinkTextures(g.scene, 512);
      const o = g.scene, bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()), s = 1 / sz.y; // alto 1, base en y = 0
      o.scale.setScalar(s); o.position.set(-(bb.min.x + bb.max.x) / 2 * s, -bb.min.y * s, -(bb.min.z + bb.max.z) / 2 * s);
      o.traverse(m => { if (m.isMesh) { m.castShadow = true; if (m.material) { m.material.metalness = Math.max(m.material.metalness || 0, 0.45); m.material.roughness = Math.min(m.material.roughness ?? 1, 0.45); } } });
      const w = new THREE.Group(); w.add(o); cache[id] = w; return w;
    } catch (e) { console.warn('trofeo 3D', id, e); return null; }
  })());
}
// copia lista para poner en escena; la plata y el bronce se tiñen
export function trophyMesh(base, medal = 1) {
  const c = base.clone(true);
  c.traverse(m => { if (!m.isMesh) return; m.material = m.material.clone();
    if (medal === 2) { m.material.metalness = 0.8; m.material.color.setHex(0xf0f4fa); }
    else if (medal === 3) { m.material.color.setHex(0xd08a58); m.material.metalness = 0.7; } });
  if (medal === 2) c.traverse(m => { if (m.isMesh && m.material.map) m.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  { float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * 1.15, 0.85); }'); }; });
  return c;
}

// ---------- visor 3D pequeño (vitrina) ----------
export class TrophyViewer {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); this.r.setPixelRatio(Math.min(2, devicePixelRatio)); this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15;
    this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50); this.cam.position.set(0, 0.75, 3.1); this.cam.lookAt(0, 0.5, 0);
    this.s.add(new THREE.HemisphereLight(0xfff4e0, 0x403850, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.6); d.position.set(2, 3, 2.5); this.s.add(d);
    const d2 = new THREE.DirectionalLight(0x9ac8ff, 1.2); d2.position.set(-2.5, 1.5, -1); this.s.add(d2);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.12, 40), new THREE.MeshStandardMaterial({ color: 0x2a2440, roughness: 0.4, metalness: 0.5 })); ped.position.y = -0.06; this.s.add(ped);
    this.hold = new THREE.Group(); this.s.add(this.hold); this.t = 0; this.on = true; this.drag = 0; this.vy = 0;
    canvas.onpointerdown = e => { this.px = e.clientX; this.drag = 1; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = e => { if (!this.drag) return; this.vy = (e.clientX - this.px) * 0.012; this.hold.rotation.y += this.vy; this.px = e.clientX; };
    canvas.onpointerup = () => { this.drag = 0; };
    const loop = this._loop = () => { if (!this.on) return; requestAnimationFrame(loop); this.t += 1 / 60;
      const w = canvas.clientWidth, h = canvas.clientHeight; if (w && (w !== this._w || h !== this._h)) { this._w = w; this._h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
      if (!this.drag) { this.vy *= 0.95; this.hold.rotation.y += 0.008 + this.vy; } this.hold.position.y = Math.sin(this.t * 1.6) * 0.02; this.r.render(this.s, this.cam); };
    loop();
  }
  pause() { this.on = false; }
  resume() { if (this.on) return; this.on = true; this._loop(); }
  async show(id, medal) {
    const key = id + medal; this.key = key; this.hold.clear();
    const base = await loadTrophy(id); if (!base || this.key !== key || !this.on) return;
    this.hold.clear(); this.hold.add(trophyMesh(base, medal));
  }
  dispose() { this.on = false; this.hold.clear(); this.r.dispose(); }
}
