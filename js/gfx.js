// Paquete gráfico de las carreras: reflejos del cielo y pintura con barniz en los karts, marcas de derrape en el piso
// y líneas de velocidad con el turbo. Todo se apaga en calidad baja (celulares simples).
import * as THREE from 'three';

// ---------- reflejos: un mapa del cielo de la pista para que los karts lo reflejen ----------
let pmrem = null, envTex = null, envKey = '';
export function skyEnv(renderer, top, bottom, ground) {
  const key = [top, bottom, ground].join(':'); if (envTex && key === envKey) return envTex;
  if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer);
  const es = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 16);
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) }, ground: { value: new THREE.Color(ground) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform vec3 ground; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(bottom, top, pow(h, 0.6)) : mix(bottom, ground, min(1.0, -h * 3.0)); float sun = pow(max(0.0, dot(vP, normalize(vec3(0.5, 0.55, -0.6)))), 64.0); gl_FragColor = vec4(c + vec3(1.0, 0.95, 0.85) * sun * 3.0, 1.0); }' });
  es.add(new THREE.Mesh(g, mat));
  // unas «ventanas» de luz alrededor: dan los brillos que hacen que la pintura parezca de auto de verdad
  const lm = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, p = new THREE.Mesh(new THREE.PlaneGeometry(14, 4), lm); p.position.set(Math.cos(a) * 40, 14, Math.sin(a) * 40); p.lookAt(0, 0, 0); es.add(p); }
  const rt = pmrem.fromScene(es, 0.03, 0.1, 200);
  es.traverse(o => { if (o.geometry) o.geometry.dispose(); }); mat.dispose(); lm.dispose();
  if (envTex) envTex.dispose(); envTex = rt.texture; envKey = key; return envTex;
}
// a cada kart le copia sus materiales con el reflejo (y en Alta, una capa de barniz brillante)
export function shineKart(root, env, alta) {
  const done = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || !o.material || o.userData.noShine || o.userData.lid) return; // los personajes (y sus párpados) no: la piel con barniz se ve de plástico
    const one = m => {
      if (!m || !m.isMeshStandardMaterial || m.transparent) return m;
      if (done.has(m)) return done.get(m);
      let n;
      if (alta && !m.isMeshPhysicalMaterial) { n = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(n, m); n.clearcoat = 0.75; n.clearcoatRoughness = 0.18; }
      else n = m.clone();
      n.envMap = env; n.envMapIntensity = alta ? 0.85 : 0.6;
      if (n.roughness > 0.8 && n.metalness < 0.2) n.roughness = 0.62; // los modelos vienen muy mates: un poco de brillo
      n.needsUpdate = true; done.set(m, n); (root.userData.shineMats = root.userData.shineMats || []).push(n); return n;
    };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
}

// ---------- marcas de derrape: rayas oscuras que quedan en el piso y se desvanecen ----------
const dy = (last, y) => y - last.y;
export class SkidMarks {
  constructor(scene, n = 420) {
    const g = new THREE.PlaneGeometry(0.34, 0.75); g.rotateX(-Math.PI / 2);
    this.mat = new THREE.MeshBasicMaterial({ color: 0x15110e, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mesh = new THREE.InstancedMesh(g, this.mat, n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
    this.n = n; this.i = 0; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(1, 1, 1); this.p = new THREE.Vector3(); this.e = new THREE.Euler();
    const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let k = 0; k < n; k++) this.mesh.setMatrixAt(k, z);
    scene.add(this.mesh);
  }
  // un tramo de huella desde el punto anterior de esa rueda hasta (x, y, z): así la marca queda continua
  seg(last, x, y, z) {
    if (last.ok) {
      const dx = x - last.x, dz = z - last.z, d = Math.hypot(dx, dz);
      if (d > 0.05 && d < 4) {
        this.e.set(Math.atan2(dy(last, y), d) * -1, Math.atan2(dx, dz), 0, 'YXZ'); this.q.setFromEuler(this.e);
        this.p.set((x + last.x) / 2, (y + last.y) / 2 + 0.04, (z + last.z) / 2); this.s.set(1, 1, d / 0.75 + 0.06);
        this.m.compose(this.p, this.q, this.s); this.mesh.setMatrixAt(this.i, this.m); this.i = (this.i + 1) % this.n; this.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    last.x = x; last.y = y; last.z = z; last.ok = true;
  }
  dispose() { this.mesh.parent && this.mesh.parent.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.dispose(); }
}

// ---------- líneas de velocidad (con el turbo) ----------
let lines = null;
export function speedLines(k) {
  if (!lines) { lines = document.createElement('div'); lines.id = 'speedLines'; document.body.appendChild(lines); }
  const v = Math.max(0, Math.min(1, k)); lines.style.opacity = v.toFixed(2); lines.classList.toggle('on', v > 0.02);
}
export function unshine(root) { for (const m of root.userData.shineMats || []) m.dispose(); root.userData.shineMats = []; }

// ---------- humo de neumáticos al derrapar: nubecitas que salen de las ruedas, crecen y se desvanecen ----------
let puffTex = null;
function puffTexture() {
  if (puffTex) return puffTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.5, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); puffTex = new THREE.CanvasTexture(c); puffTex.colorSpace = THREE.SRGBColorSpace; return puffTex;
}
export class TireSmoke {
  constructor(scene, n = 70) {
    this.list = []; this.k = 0; this.scene = scene;
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture(), color: 0xe8e2da, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false; scene.add(s); this.list.push({ s, t: 9, life: 0.8, vx: 0, vy: 0, vz: 0 });
    }
  }
  emit(x, y, z, vx, vz, tint) {
    const P = this.list[this.k]; this.k = (this.k + 1) % this.list.length;
    P.t = 0; P.life = 0.55 + Math.random() * 0.4; P.vx = vx * 0.25 + (Math.random() - 0.5) * 1.2; P.vy = 0.8 + Math.random() * 0.8; P.vz = vz * 0.25 + (Math.random() - 0.5) * 1.2;
    P.s.position.set(x, y + 0.25, z); P.s.material.color.setHex(tint || 0xe8e2da); P.s.visible = true;
  }
  update(dt) {
    for (const P of this.list) {
      if (P.t > P.life) { if (P.s.visible) P.s.visible = false; continue; }
      P.t += dt; const k = P.t / P.life;
      P.s.position.x += P.vx * dt; P.s.position.y += P.vy * dt; P.s.position.z += P.vz * dt;
      P.s.scale.setScalar(0.6 + k * 2.2); P.s.material.opacity = 0.42 * (1 - k) * Math.min(1, P.t * 8);
    }
  }
  dispose() { for (const P of this.list) { this.scene.remove(P.s); P.s.material.dispose(); } this.list = []; }
}

// ---------- chispas: al chocar con la pared o recibir un objeto saltan chispas que caen ----------
let sparkTex = null;
function sparkTexture() {
  if (sparkTex) return sparkTex;
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(0.35, 'rgba(255,200,90,0.9)'); r.addColorStop(1, 'rgba(255,120,20,0)');
  g.fillStyle = r; g.fillRect(0, 0, 32, 32); sparkTex = new THREE.CanvasTexture(c); return sparkTex;
}
export class Sparks {
  constructor(scene, n = 90) {
    this.scene = scene; this.list = []; this.k = 0;
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTexture(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; scene.add(s); this.list.push({ s, t: 9, life: 0.5, v: new THREE.Vector3() }); }
  }
  burst(x, y, z, n = 18, color = 0xffc070, power = 7) {
    for (let i = 0; i < n; i++) {
      const P = this.list[this.k]; this.k = (this.k + 1) % this.list.length;
      P.t = 0; P.life = 0.35 + Math.random() * 0.45; const a = Math.random() * Math.PI * 2, up = 0.4 + Math.random() * 0.9;
      P.v.set(Math.cos(a) * power * (0.4 + Math.random()), up * power, Math.sin(a) * power * (0.4 + Math.random()));
      P.s.position.set(x, y, z); P.s.material.color.setHex(color); P.s.visible = true;
    }
  }
  update(dt) {
    for (const P of this.list) {
      if (P.t > P.life) { if (P.s.visible) P.s.visible = false; continue; }
      P.t += dt; P.v.y -= 22 * dt; P.s.position.addScaledVector(P.v, dt);
      const k = 1 - P.t / P.life; P.s.scale.setScalar(0.75 * k + 0.15); P.s.material.opacity = k;
    }
  }
  dispose() { for (const P of this.list) { this.scene.remove(P.s); P.s.material.dispose(); } this.list = []; }
}

// ---------- destello del sol (lente de cámara) en las pistas de día ----------
let flareTex = null;
function flareTextures() {
  if (flareTex) return flareTex;
  const mk = (sz, stops) => { const c = document.createElement('canvas'); c.width = c.height = sz; const g = c.getContext('2d'), r = g.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2); stops.forEach(([o, col]) => r.addColorStop(o, col)); g.fillStyle = r; g.fillRect(0, 0, sz, sz); return new THREE.CanvasTexture(c); };
  flareTex = { main: mk(256, [[0, 'rgba(255,255,240,1)'], [0.12, 'rgba(255,240,200,0.8)'], [0.4, 'rgba(255,200,120,0.15)'], [1, 'rgba(255,180,100,0)']]),
    ring: mk(128, [[0, 'rgba(255,255,255,0)'], [0.7, 'rgba(255,255,255,0)'], [0.8, 'rgba(200,230,255,0.35)'], [1, 'rgba(200,230,255,0)']]),
    dot: mk(64, [[0, 'rgba(255,230,190,0.5)'], [1, 'rgba(255,230,190,0)']]) };
  return flareTex;
}
export async function makeFlare() {
  const { Lensflare, LensflareElement } = await import('three/addons/objects/Lensflare.js');
  const T = flareTextures(), f = new Lensflare();
  f.addElement(new LensflareElement(T.main, 240, 0, new THREE.Color(0xffe8c8)));
  f.addElement(new LensflareElement(T.dot, 60, 0.45, new THREE.Color(0xffc890)));
  f.addElement(new LensflareElement(T.ring, 110, 0.65, new THREE.Color(0xa8c8e8)));
  f.addElement(new LensflareElement(T.dot, 90, 0.85, new THREE.Color(0xb8ffd0)));
  f.addElement(new LensflareElement(T.dot, 50, 1.0, new THREE.Color(0xffb0e0)));
  return f;
}
// ¿la pista es de día? (cielo claro arriba)
const lum = h => (((h >> 16) & 255) + ((h >> 8) & 255) + (h & 255)) / 765;
export const isDay = sky => (lum(sky.top) + lum(sky.bottom)) / 2 > 0.33; // de noche (cielo oscuro) no hay destello de sol

// textura de luz redonda y suave (manchas de luz en el piso)
let glowT = null;
export function glowTex() { if (glowT) return glowT; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 63); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); glowT = new THREE.CanvasTexture(c); return glowT; }
