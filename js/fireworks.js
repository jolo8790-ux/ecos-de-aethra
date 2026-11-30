// Fuegos artificiales a lo lejos (al ganar una carrera): cohetes que suben con estela, estallan en el cielo
// (esfera, anillo, sauce que cae, palmera con chispas) y suenan con retraso según la distancia, como en la vida real.
import * as THREE from 'three';

const PALETTE = [[1, 0.12, 0.1], [1, 0.7, 0.05], [0.15, 0.65, 1], [0.35, 1, 0.2], [1, 0.2, 0.85], [1, 0.95, 0.7], [0.6, 0.3, 1], [1, 0.45, 0.05]];
let dotTex = null;
function dot() { // punto suave y brillante
  if (dotTex) return dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.85)'); r.addColorStop(0.6, 'rgba(255,255,255,0.18)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); dotTex = new THREE.CanvasTexture(c); return dotTex;
}
const MAXP = 3400; // partículas a la vez (estelas incluidas)

export class Fireworks {
  constructor(root, camera, audio) {
    this.root = root; this.cam = camera; this.audio = audio; this.t = 0; this.dur = 0; this.next = 0; this.rockets = []; this.pending = [];
    // un solo «Points» con todas las chispas (barato en el teléfono)
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAXP * 3); this.col = new Float32Array(MAXP * 3); this.siz = new Float32Array(MAXP); this.alp = new Float32Array(MAXP);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); geo.setAttribute('size', new THREE.BufferAttribute(this.siz, 1)); geo.setAttribute('alpha', new THREE.BufferAttribute(this.alp, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: dot() }, scale: { value: 420 } }, transparent: true, depthWrite: false, fog: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, // premultiplicado: tapa el cielo y además brilla
      vertexShader: 'attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float scale; void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / max(1.0, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); float a = t.a * vA; if (a < 0.01) discard; vec3 c = mix(vC, vec3(1.0), smoothstep(0.55, 1.0, t.a) * 0.6); gl_FragColor = vec4(c * a * 1.25, a * 0.92); }',
    });
    this.points = new THREE.Points(geo, mat); this.points.frustumCulled = false; this.points.renderOrder = 5; this.points.visible = false; root.add(this.points);
    this.P = []; // chispas vivas: { x,y,z, vx,vy,vz, life, max, r,g,b, s, drag, grav, kind }
    // destello que ilumina el cielo en cada estallido
    this.flash = new THREE.PointLight(0xffffff, 0, 400, 1.2); root.add(this.flash); this.flashT = 0;
  }
  get active() { return this.dur > 0 && (this.t < this.dur || this.P.length > 0 || this.rockets.length > 0); }
  start(dur = 12) { this.t = 0; this.dur = dur; this.next = 0.25; this.points.visible = true; }
  stop() { this.dur = 0; this.P.length = 0; this.rockets.length = 0; this.pending.length = 0; this.points.visible = false; this.flash.intensity = 0; }
  dispose() { this.stop(); this.root.remove(this.points); this.root.remove(this.flash); this.points.geometry.dispose(); this.points.material.dispose(); }

  // dónde: a lo lejos, delante de la cámara (70–150 m) y repartidos a los lados
  _spot() {
    const c = this.cam, f = new THREE.Vector3(); c.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
    const side = new THREE.Vector3(-f.z, 0, f.x), d = 70 + Math.random() * 55, s = (Math.random() * 0.8 - 0.12) * d; // más a la derecha: a la izquierda va la tabla de resultados
    const v = new THREE.Vector3(c.position.x + f.x * d + side.x * s, c.position.y - 6 - Math.random() * 4, c.position.z + f.z * d + side.z * s);
    v.top = c.position.y + d * (0.09 + Math.random() * 0.16); return v; // estalla entre 5° y 14° sobre el horizonte: dentro de lo que ve la cámara
  }
  _launch() {
    const p = this._spot(), kinds = ['esfera', 'esfera', 'anillo', 'sauce', 'palmera', 'brillo'];
    const c1 = PALETTE[(Math.random() * PALETTE.length) | 0], c2 = Math.random() < 0.5 ? PALETTE[(Math.random() * PALETTE.length) | 0] : c1;
    this.rockets.push({ x: p.x, y: p.y, z: p.z, vy: Math.sqrt(2 * 9 * (p.top - p.y)) + 8, top: p.top, kind: kinds[(Math.random() * kinds.length) | 0], c1, c2, trail: 0 });
    this._sound('fw_lanza', p, 0.35, 0.9 + Math.random() * 0.25);
  }
  _sound(name, p, vol, rate = 1) {
    const A = this.audio; if (!A || !A.sample) return;
    const d = this.cam.position.distanceTo(p), delay = Math.min(0.5, d / 340 * 0.9); // el sonido llega después de la luz
    const v = vol * Math.max(0.25, Math.min(1, 90 / d));
    this.pending.push({ at: this.t + delay, f: () => A.sample('race/' + name, { vol: v, rate, vary: 0.08 }) });
  }
  _add(o) { if (this.P.length < MAXP) this.P.push(o); }
  _burst(R) {
    const n = R.kind === 'anillo' ? 90 : R.kind === 'brillo' ? 150 : 130, sp = R.kind === 'sauce' ? 22 : R.kind === 'palmera' ? 30 : 34;
    // un anillo se ve inclinado hacia la cámara
    const tilt = new THREE.Euler(Math.random() * 0.8 - 0.4, Math.random() * Math.PI, Math.random() * 0.8 - 0.4), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      if (R.kind === 'anillo') { const a = (i / n) * Math.PI * 2; v.set(Math.cos(a), 0, Math.sin(a)).applyEuler(tilt).multiplyScalar(sp * (0.95 + Math.random() * 0.1)); }
      else if (R.kind === 'palmera') { const a = (i / n) * Math.PI * 2, e = 0.25 + Math.random() * 0.5; v.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(sp * (0.8 + Math.random() * 0.4)); }
      else { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u); v.set(r * Math.cos(a), u, r * Math.sin(a)).multiplyScalar(sp * (0.75 + Math.random() * 0.3)); }
      const c = i % 2 ? R.c1 : R.c2, life = R.kind === 'sauce' ? 3.2 + Math.random() * 0.8 : 1.6 + Math.random() * 0.8;
      this._add({ x: R.x, y: R.y, z: R.z, vx: v.x, vy: v.y, vz: v.z, life, max: life, r: c[0], g: c[1], b: c[2], s: R.kind === 'sauce' ? 2.4 : 3.0, drag: R.kind === 'sauce' ? 1.6 : 1.1, grav: R.kind === 'sauce' ? 7 : 4.5, trail: R.kind === 'sauce' || R.kind === 'palmera', tw: R.kind === 'brillo' });
    }
    // núcleo blanco que se apaga rápido
    for (let i = 0; i < 18; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u); this._add({ x: R.x, y: R.y, z: R.z, vx: r * Math.cos(a) * 6, vy: u * 6, vz: r * Math.sin(a) * 6, life: 0.35, max: 0.35, r: 1, g: 1, b: 0.9, s: 7, drag: 3, grav: 0 }); }
    this.flash.position.set(R.x, R.y, R.z); this.flash.color.setRGB(R.c1[0], R.c1[1], R.c1[2]); this.flash.intensity = 2600; this.flashT = 0.35;
    const p = new THREE.Vector3(R.x, R.y, R.z); this._sound(Math.random() < 0.5 ? 'fw_boom1' : 'fw_boom2', p, 0.9, 0.9 + Math.random() * 0.2);
    if (R.kind === 'brillo' || R.kind === 'sauce' || Math.random() < 0.35) { const q = p.clone(); this.pending.push({ at: this.t + 0.5 + Math.random() * 0.4, f: () => { this._sound('fw_chispas', q, 0.5, 0.9 + Math.random() * 0.3); } }); }
  }
  tick(dt) {
    if (!this.dur) return;
    this.t += dt; dt = Math.min(dt, 0.05);
    // salvas: de a uno, dos o tres cohetes; al final, el gran final con varios a la vez
    if (this.t < this.dur && this.t >= this.next) {
      const fin = this.t > this.dur - 2.2, k = fin ? 4 + ((Math.random() * 3) | 0) : 1 + ((Math.random() * (Math.random() < 0.3 ? 3 : 1.6)) | 0);
      for (let i = 0; i < k; i++) setTimeout(() => this.dur && this._launch(), i * 90);
      this.next = this.t + (fin ? 0.45 : 0.55 + Math.random() * 0.75);
    }
    for (let i = this.pending.length - 1; i >= 0; i--) if (this.t >= this.pending[i].at) { try { this.pending[i].f(); } catch (e) {} this.pending.splice(i, 1); }
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const R = this.rockets[i]; R.y += R.vy * dt; R.vy -= 9 * dt; R.trail += dt;
      while (R.trail > 0.016) { R.trail -= 0.016; this._add({ x: R.x + (Math.random() - 0.5) * 0.3, y: R.y, z: R.z + (Math.random() - 0.5) * 0.3, vx: 0, vy: -2, vz: 0, life: 0.5, max: 0.5, r: 1, g: 0.75, b: 0.4, s: 1.8, drag: 2, grav: 2 }); }
      if (R.y >= R.top || R.vy < 6) { this._burst(R); this.rockets.splice(i, 1); }
    }
    // chispas
    const P = this.P;
    for (let i = P.length - 1; i >= 0; i--) {
      const o = P[i]; o.life -= dt; if (o.life <= 0) { P[i] = P[P.length - 1]; P.pop(); continue; }
      const k = Math.exp(-o.drag * dt); o.vx *= k; o.vy = o.vy * k - o.grav * dt; o.vz *= k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      if (o.trail && Math.random() < 0.35) this._add({ x: o.x, y: o.y, z: o.z, vx: 0, vy: -1, vz: 0, life: 0.45, max: 0.45, r: o.r, g: o.g * 0.8, b: o.b * 0.6, s: o.s * 0.6, drag: 2, grav: 1.5 });
    }
    const n = Math.min(P.length, MAXP);
    for (let i = 0; i < n; i++) {
      const o = P[i], q = o.life / o.max, tw = o.tw ? (Math.random() < 0.5 ? 1.6 : 0.2) : 1, a = Math.min(1, q * 1.6) * tw;
      this.pos[i * 3] = o.x; this.pos[i * 3 + 1] = o.y; this.pos[i * 3 + 2] = o.z;
      this.col[i * 3] = o.r; this.col[i * 3 + 1] = o.g; this.col[i * 3 + 2] = o.b; this.alp[i] = Math.min(1, a); this.siz[i] = o.s * (0.6 + 0.4 * q);
    }
    const g = this.points.geometry; g.setDrawRange(0, n); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = g.attributes.alpha.needsUpdate = true;
    if (this.flashT > 0) { this.flashT -= dt; this.flash.intensity = Math.max(0, this.flashT / 0.35) * 2600; } else this.flash.intensity = 0;
    if (!this.active) this.stop();
  }
}
