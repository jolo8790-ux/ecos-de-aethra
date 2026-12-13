// Carreras · etapa 2: cajas de objetos en la pista.
// Nitro, triple nitro, bomba (se lanza adelante o se deja atrás), cohete directo «a pulso» (sale recto
// hacia donde apuntas), cohete teledirigido (persigue al que va delante) y burbuja escudo.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angD = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export const ITEMS = {
  nitro: { icon: '🔥', name: 'Nitro' },
  nitro3: { icon: '🔥🔥🔥', name: 'Triple nitro', uses: 3 },
  bomba: { icon: '💣', name: 'Bomba' },
  cohete: { icon: '🚀', name: 'Cohete' },
  guiado: { icon: '🎯', name: 'Cohete teledirigido' },
  escudo: { icon: '🫧', name: 'Burbuja escudo' },
  reloj: { icon: '⏳', name: 'Reloj lento' },      // el tiempo va lento para todos los demás un momento
  rayo: { icon: '⚡', name: 'Rayo' },              // un rayo a cada rival a la vez
  estrella: { icon: '🌟', name: 'Estrella' },      // intocable y brillante: atropellas a quien tocas y aceleras más
};
// lo que toca según el puesto: adelante, cosas para defenderse; atrás, para remontar
function roll(place, n, only) {
  const k = n > 1 ? (place - 1) / (n - 1) : 0; // 0 = primero, 1 = último
  const w = {
    nitro: 3, escudo: 2.4 - k * 1.6, bomba: 3 - k * 1.4, cohete: 2.2,
    guiado: 0.2 + k * 3.2, nitro3: 0.1 + k * 3,
    reloj: 0.1 + k * 1.3, rayo: k > 0.55 ? k * 1.1 : 0.04, estrella: 0.1 + k * 1.5,
  };
  if (only) for (const id of Object.keys(w)) if (!only[id]) w[id] = 0; else w[id] = Math.max(0.3, w[id]) * only[id]; // eventos: solo ciertos objetos (y con su peso)
  let s = 0; for (const v of Object.values(w)) s += Math.max(0, v);
  let r = Math.random() * s;
  for (const [id, v] of Object.entries(w)) { r -= Math.max(0, v); if (r <= 0) return id; }
  return 'nitro';
}

function rollGold() { // cajas doradas del carril colgante: solo objetos buenos
  const w = { nitro3: 2.5, guiado: 2.5, escudo: 1.5, cohete: 1.5, estrella: 1.2, reloj: 0.8 }; let r = Math.random() * 10;
  for (const [id, v] of Object.entries(w)) { r -= v; if (r <= 0) return id; } return 'nitro3';
}
function goldTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.5, '#ffb020'); g.addColorStop(1, '#c06a00');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#fff8d0'; c.lineWidth = 10; c.strokeRect(5, 5, 118, 118);
  c.font = 'bold 80px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(120,50,0,.8)'; c.lineWidth = 6;
  c.strokeText('★', 64, 68); c.fillText('★', 64, 68);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function qTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, '#ff7ab8'); g.addColorStop(0.5, '#ffd24a'); g.addColorStop(1, '#4cbcff');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 10; c.strokeRect(5, 5, 118, 118);
  c.font = 'bold 84px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(60,20,90,.7)'; c.lineWidth = 6;
  c.strokeText('?', 64, 70); c.fillText('?', 64, 70);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class RaceItems {
  local(R) { return !R.remote; } // este equipo decide por R (yo, o la CPU si soy el anfitrión)
  constructor(race) {
    this.race = race; this.root = new THREE.Group(); race.root.add(this.root);
    this.boxes = []; this.shots = []; this.booms = []; this.bits = [];
    const T = race.track, mat = new THREE.MeshStandardMaterial({ map: qTex(), transparent: true, opacity: 0.92, roughness: 0.3, emissive: 0x331144, emissiveIntensity: 0.5 });
    const geo = new THREE.BoxGeometry(1.25, 1.25, 1.25);
    const glow = new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const f of race.def.items || [0.2, 0.47, 0.74]) {
      const i = Math.floor(f * T.N), c = T.c[i], r = T.r[i];
      for (let k = 0; k < 5; k++) {
        const lat = (k - 2) * T.hw * 0.36;
        const m = new THREE.Mesh(geo, mat); m.castShadow = true;
        const h = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10), glow); m.add(h);
        m.position.set(c.x + r.x * lat, c.y + 1.0, c.z + r.z * lat); this.root.add(m);
        this.boxes.push({ m, i, lat, t: 0, ph: k * 0.7 });
      }
    }
    if (T.sky) { // cajas doradas arriba, en el carril colgante
      const S = T.sky, gm = new THREE.MeshStandardMaterial({ map: goldTex(), roughness: 0.25, metalness: 0.5, emissive: 0x6a4000, emissiveIntensity: 0.7 });
      const gg = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
      for (const f of [0.35, 0.75]) { const i = S.s0 + Math.floor((S.s1 - S.s0) * f), c = T.c[i], r = T.r[i];
        for (let k = 0; k < 3; k++) { const lat = (k - 1) * 2.6, m = new THREE.Mesh(geo, gm); m.add(new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 10), gg));
          m.position.set(c.x + r.x * lat, c.y + S.H + 1.0, c.z + r.z * lat); this.root.add(m); this.boxes.push({ m, i, lat, t: 0, ph: k * 0.9, yOff: S.H, gold: true }); } }
    }
    // bidón de gasolina: solo en algunas carreras, en un lugar y una vuelta al azar (lo decide main.js). Solo lo recoge el jugador.
    try { const fd = !race.net && race.ctx.fuelRoll ? race.ctx.fuelRoll(race) : null; if (fd) this._fuelSpawn(fd); } catch (e) { console.warn('bidón', e); }
    this.shield = new THREE.MeshBasicMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending });
  }

  _fuelSpawn(fd) {
    const T = this.race.track, S = fd.sky && T.sky ? T.sky : null;
    const i = S ? S.s0 + Math.floor((S.s1 - S.s0) * fd.f) : Math.floor(fd.f * T.N) % T.N, lat = S ? fd.lat * 2.6 : fd.lat * T.hw;
    const tex = new THREE.TextureLoader().load('assets/emoji/gasolina.webp'); tex.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group(), spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    spr.scale.set(2.4, 2.4, 1); g.add(spr);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 14, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff9a6a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.y = 6; g.add(beam); // columna de luz: se ve de lejos
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.25, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff7a4a, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(halo);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); ring.rotation.x = Math.PI / 2; g.add(ring);
    const c = T.c[i], r = T.r[i], yOff = S ? S.H : 0; g.position.set(c.x + r.x * lat, c.y + 1.3 + yOff, c.z + r.z * lat); g.visible = false; this.root.add(g);
    this.fuel = { g, halo, ring, i, yOff, lap: fd.lap, got: false };
  }
  _fuelTick(dt, time) {
    const F = this.fuel, race = this.race, me = race.racers.find(q => q.you); if (!me || F.got) return;
    const on = me.lap === F.lap && race.phase === 'race'; F.g.visible = on; if (!on) return;
    F.g.position.y = race.track.c[F.i].y + 1.3 + F.yOff + Math.sin(time * 2.6) * 0.22; F.ring.rotation.z = time * 2; F.halo.scale.setScalar(1 + Math.sin(time * 5) * 0.08);
    const P = F.g.position;
    if (Math.hypot(me.pos.x - P.x, me.pos.z - P.z) < 2.3 && Math.abs(me.pos.y - P.y) < 2.8) {
      F.got = true; F.g.visible = false; this._pop(P, 0xff7a4a, 1.6); this._pop(P, 0xffd27a, 1.0);
      const A = race.ctx.audio; A.play('unlock'); race.ctx.input && race.ctx.input.rumble && race.ctx.input.rumble(120, 0.4);
      const n = race.ctx.fuelPick ? race.ctx.fuelPick() : 0; race._flash(n ? `+1 bidón de gasolina (${n})` : '+1 bidón de gasolina', '#ffb09a');
    }
  }

  // ---------- recoger ----------
  update(dt, time) {
    const race = this.race, T = race.track;
    if (this.fuel) this._fuelTick(dt, time);
    for (const B of this.boxes) {
      B.t -= dt;
      const on = B.t <= 0; B.m.visible = on;
      if (on) { B.m.rotation.set(time * 0.9 + B.ph, time * 1.3 + B.ph, 0); B.m.position.y = T.c[B.i].y + 1.0 + (B.yOff || 0) + Math.sin(time * 2.4 + B.ph) * 0.15; B.m.scale.setScalar(Math.min(1, B.m.scale.x + dt * 3)); }
      else B.m.scale.setScalar(0.01);
      if (!on) continue;
      for (const R of race.racers) {
        if (B.t > 0) break;
        if (Math.hypot(R.pos.x - B.m.position.x, R.pos.z - B.m.position.z) < 2.1 && Math.abs(R.pos.y - B.m.position.y) < 2.5) { // la caja se rompe siempre; da objeto si tienes la mano libre
          B.t = B.gold ? 6 : 3; this._pop(B.m.position, 0xffd24a, B.gold ? 2 : 1.2); this._shards(B.m.position);
          { // caja de madera que se rompe: suena donde esté (fuerte si eres tú, más bajo si es un rival)
            const A = race.ctx.audio, P = B.m.position, me = race.racers.find(q => q.you), dd = me ? Math.hypot(me.pos.x - P.x, me.pos.z - P.z) : 0;
            if (R.you || dd < 45) { const v = R.you ? 0.85 : 0.5 * Math.max(0.15, 1 - dd / 45); if (!(A.sample && A.sample('caja' + (1 + Math.floor(Math.random() * 3)), { vol: v, pos: { x: P.x, z: P.z }, vary: 0.1 }))) A.play('crack'); }
            if (R.you && !R.item && !(R.roll > 0)) { A.play('crystal'); if (!race.net && race.ctx.track) race.ctx.track('rbox'); } // y el destello de objeto nuevo
          }
          if (!R.item && !(R.roll > 0) && !R.remote && !R.duel) { R.roll = R.you ? 1.0 : 0.4; R.rollFor = B.gold || race.opts.allGold ? rollGold() : roll(R.place, race.racers.length, race.opts.items); if (B.gold && R.you) race._flash('¡Caja dorada!', '#ffd24a'); }
        }
      }
    }
    for (const R of race.racers) {
      if (R.roll > 0 && (R.roll -= dt) <= 0) { R.item = R.rollFor; R.uses = ITEMS[R.item].uses || 1; if (R.you) race.ctx.audio.play('energy'); R.cpuWait = 0.6 + Math.random() * 1.6; }
      R.inv = Math.max(0, (R.inv || 0) - dt);
      if (R.shieldT > 0) { R.shieldT -= dt; if (!R.bubble) { R.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.9, 20, 14), this.shield); R.bubble.position.y = 0.9; R.root.add(R.bubble); } R.bubble.scale.setScalar(1 + Math.sin(time * 6) * 0.04); }
      else if (R.bubble) { R.root.remove(R.bubble); R.bubble = null; if (!R.remote) race._fx('burbuja_pop', R, 0.7); }
      if (R._glT > 0) R._glT -= dt;
      if (R.starT > 0) { this._starTick(R, dt, time); if (R.you && !this._starLoop) this._starLoop = race.ctx.audio.loopBuf && race.ctx.audio.loopBuf('race/estrella_loop', 0.32); }
      else { if (R.star) { R.root.remove(R.star); R.star = null; } if (R.you && this._starLoop) { this._starLoop.stop(); this._starLoop = null; } }
      if (R.slowT > 0) { R.slowT -= dt; if (!R.clockFx) { R.clockFx = this._clockSprite(); R.root.add(R.clockFx); } R.clockFx.rotation.y = time * 2; }
      else if (R.clockFx) { R.root.remove(R.clockFx); R.clockFx = null; }
      if (!R.you && !R.remote && R.item && race.phase === 'race') this._cpuThink(R, dt);
      if (R.duel && !R.remote) this._bomber(R, dt);
    }
    this._shots(dt, time);
    for (let k = this.bits.length - 1; k >= 0; k--) {
      const b = this.bits[k]; b.t += dt; b.vy -= 18 * dt;
      b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; b.m.rotation.x += dt * 9; b.m.rotation.y += dt * 7;
      b.m.material.opacity = Math.max(0, 1 - b.t / 0.8);
      if (b.t > 0.8) { this.root.remove(b.m); b.m.material.dispose(); this.bits.splice(k, 1); }
    }
    for (let k = this.booms.length - 1; k >= 0; k--) {
      const b = this.booms[k]; b.t += dt; const q = b.t / b.dur;
      b.m.scale.setScalar(0.3 + q * b.r); b.m.material.opacity = (b.a || 0.85) * (1 - q);
      if (q >= 1) { this.root.remove(b.m); if (!b.keep) b.m.geometry.dispose(); b.m.material.dispose(); this.booms.splice(k, 1); }
    }
  }

  // ---------- usar ----------
  use(R, back = false) {
    const race = this.race, A = race.ctx.audio;
    if (!R.item || R.roll > 0) return;
    const id = R.item;
    if (id === 'nitro' || id === 'nitro3') {
      R.boostT = Math.max(R.boostT, 1.5); R.nitroT = 1.6; R.v = Math.max(R.v, 27 * 1.2);
      if (!(R.you && A.sample && A.sample('nitro', { vol: 0.8, vary: 0.08 }))) race._fx('miniturbo', R, 0.8, 'dash'); if (R.you) race.ctx.input.rumble(140, 0.5);
    } else if (id === 'escudo') { R.shieldT = 8; race._fx('burbuja_on', R, 0.85, 'shieldUp'); }
    else if (id === 'bomba') this._fire(R, 'bomba', back);
    else if (id === 'cohete') this._fire(R, 'cohete', back);
    else if (id === 'guiado') this._fire(R, 'guiado', false);
    else if (id === 'estrella') { R.starT = 7; R.boostT = Math.max(R.boostT, 0.8); R.v = Math.max(R.v, 27 * 1.15); R.spin = 0; R.stunT = 0; race._fx('estrella_on', R, 0.9, 'unlock'); if (R.you) { race.ctx.input.rumble(200, 0.6); race._flash('🌟 ¡Estrella! Atropella a quien toques', '#fff27a'); } }
    else if (id === 'reloj') { this.slowAll(R); if (race.net) race.net.event({ t: 'slow', ep: race.ep, o: R.id }); }
    else if (id === 'rayo') { this.boltAll(R); if (race.net) race.net.event({ t: 'rayo', ep: race.ep, o: R.id }); }
    if (--R.uses <= 0) R.item = null;
  }
  // reloj: el tiempo va lento para todos los demás (cada equipo lo aplica a los suyos)
  slowAll(by) {
    const race = this.race;
    for (const R of race.racers) if (R !== by && !R.remote && !R.done && !(R.starT > 0)) { if (R.shieldT > 0) { this._glint(R); continue; } R.slowT = 3.2; if (R.you) { race._flash('⏳ ¡El tiempo va lento!', '#9ad8ff'); race.ctx.audio.play('crystal'); this._tint('rgba(120,170,255,.28)', 3.2); } }
    if (by.you) race._flash('⏳ ¡Los demás van en cámara lenta!', '#9ad8ff');
    { const me = race.racers.find(q => q.you); race._fx('reloj', me && me !== by && me.slowT > 0 ? me : by, 0.9, 'energy', { far: 999 }); } // todos lo oyen: el tiempo se estira
  }
  // rayo: cae a la vez sobre cada rival (se ve en todos; el daño lo cuenta cada uno para los suyos)
  boltAll(by) {
    const race = this.race, A = race.ctx.audio;
    for (const R of race.racers) { if (R === by || R.done) continue; this._bolt(R.pos);
      if (R.shieldT > 0) this._glint(R); else if (!R.remote) this.hit(R, by, true, 'rayo'); }
    this._tint('rgba(230,240,255,.6)', 0.12);
    if (!(A.sample && (A.sample('race/rayo', { vol: 0.95, vary: 0.05 }) || A.sample('canon', { vol: 0.8, rate: 1.35 })))) A.play('slam');
    if (by.you) race._flash('⚡ ¡Rayo para todos!', '#d8ecff');
  }
  _bolt(p) {
    const pts = []; for (let k = 0; k <= 7; k++) pts.push(new THREE.Vector3(p.x + (k && k < 7 ? (Math.random() - 0.5) * 1.6 : 0), p.y + 26 - k * 3.6, p.z + (k && k < 7 ? (Math.random() - 0.5) * 1.6 : 0)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 20, 0.18, 4), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.root.add(m); this.booms.push({ m, t: 0, dur: 0.35, r: 0.7, a: 1 }); this._pop(p.clone().setY(p.y + 1), 0xbfe0ff, 2.6);
  }
  _tint(col, dur) { const el = document.getElementById('raceTint') || (() => { const d = document.createElement('div'); d.id = 'raceTint'; d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;transition:opacity .25s;opacity:0'; document.body.appendChild(d); return d; })();
    el.style.background = col; el.style.opacity = 1; clearTimeout(this._tintT); this._tintT = setTimeout(() => { el.style.opacity = 0; }, dur * 1000); }
  _glint(R) { this._pop(R.pos.clone().setY(R.pos.y + 1), 0xcff4ff, 2.2); this.race._fx('burbuja_pop', R, 0.45, null, { rate: 1.3, gap: 0.2 }); if (R.you) { this.race.ctx.audio.play('reflect'); this.race._flash('🫧 ¡La burbuja te protegió!', '#9fe3ff'); } }
  _clockSprite() { // reloj de arena que flota sobre quien va lento
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.scale(64 / 24, 64 / 24); c.lineCap = c.lineJoin = 'round'; // reloj de arena propio (mismo dibujo que el icono del juego)
    const sand = new Path2D('M7 2.5c0 5 10 5 10 9.5s-10 4.5-10 9.5h10c0-5-10-5-10-9.5S17 7.5 17 2.5z'), line = new Path2D('M6 2.5h12M6 21.5h12M7 2.5c0 5 10 5 10 9.5s-10 4.5-10 9.5M17 2.5c0 5-10 5-10 9.5s10 4.5 10 9.5');
    c.fillStyle = '#ffd27a'; c.fill(sand); c.strokeStyle = 'rgba(20,24,40,.85)'; c.lineWidth = 3.4; c.stroke(line); c.strokeStyle = '#fff4d8'; c.lineWidth = 1.8; c.stroke(line);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.setScalar(1.3); s.position.y = 3.2; return s;
  }
  // estrella: brilla de colores, es intocable y atropella (lo decide el dueño del que brilla)
  _starTick(R, dt, time) {
    const race = this.race; R.starT -= dt;
    if (!R.star) { R.star = new THREE.Mesh(new THREE.SphereGeometry(1.75, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); R.star.position.y = 0.9; R.root.add(R.star); }
    R.star.material.color.setHSL((time * 1.6) % 1, 1, 0.6); R.star.scale.setScalar(1 + Math.sin(time * 14) * 0.08); R.star.material.opacity = R.starT < 1.2 && Math.sin(time * 30) > 0 ? 0.12 : 0.38;
    if ((R._sparkT = (R._sparkT || 0) - dt) <= 0) { R._sparkT = 0.05; this._pop(R.pos.clone().setY(R.pos.y + 0.6 + Math.random()), new THREE.Color().setHSL(Math.random(), 1, 0.65).getHex(), 0.5); }
    if (R.remote) return;
    for (const O of race.racers) { if (O === R || O.done || O.starT > 0 || O.inv > 0) continue;
      if (O.shieldT > 0) { if (Math.hypot(O.pos.x - R.pos.x, O.pos.z - R.pos.z) < 2.3 && !(O._glT > 0)) { O._glT = 0.6; this._glint(O); } continue; } // la burbuja aguanta la estrella
      if (Math.hypot(O.pos.x - R.pos.x, O.pos.z - R.pos.z) < 2.3 && Math.abs(O.pos.y - R.pos.y) < 2) {
        if (O.remote) { if (race.net && !O.gone) race.net.event({ t: 'hit', ep: race.ep, v: O.id, o: R.id, k: 'estrella' }); O.inv = 1; if (R.you) this._hitFx(O); }
        else this.hit(O, R, false, 'estrella');
        race._fx('estrella_golpe', R.you ? R : O, 0.9, 'slam', { gap: 0.1 });
        if (R.you) race.ctx.input.rumble(120, 0.5);
        this._pop(O.pos.clone().setY(O.pos.y + 1), 0xfff27a, 2); } }
  }
  // el villano de la misión: no necesita cajas; cuando te supera, va sembrando bombas detrás de él
  _bomber(R, dt) {
    const race = this.race, me = race.me, D = R.duel, lead = R.progress - me.progress;
    race.duelTick(R, lead > 0);
    if (race.phase !== 'race' || R.done || R.spin > 0 || R.stunT > 0) return;
    if (lead > 2 && lead < 110) {
      if ((R.bombT -= dt) > 0) return;
      R.bombT = D.rate * (0.65 + Math.random() * 0.7); R.shots = (R.shots || 0) + 1;
      if (D.rocket && R.shots % 3 === 0 && lead < 60) { this._fire(R, 'cohete', true); return; } // Vaelor también dispara hacia atrás
      this._fire(R, 'bomba', true, null, D.fx);
      const S = this.shots[this.shots.length - 1], r = race.track.r[R.i], lat = (Math.random() * 2 - 1) * race.track.hw * 0.55; // por doquier: a lo ancho de la pista
      S.pos.x += r.x * lat; S.pos.z += r.z * lat;
    } else R.bombT = Math.max(R.bombT, 0.8);
  }
  _cpuThink(R, dt) {
    if ((R.cpuWait -= dt) > 0) return;
    const race = this.race, L = race.track.L;
    const ahead = race.racers.filter(o => o !== R && o.progress > R.progress && o.progress - R.progress < 45);
    const behind = race.racers.filter(o => o !== R && o.progress < R.progress && R.progress - o.progress < 14);
    const id = R.item;
    let go = false, back = false;
    if (id === 'nitro' || id === 'nitro3' || id === 'guiado' || id === 'estrella' || id === 'reloj') go = true;
    else if (id === 'rayo') go = R.place > 1;
    else if (id === 'escudo') go = behind.length > 0 || Math.random() < 0.15;
    else if (id === 'bomba') { if (behind.length) { go = true; back = true; } else if (ahead.some(o => o.progress - R.progress < 22)) go = true; }
    else if (id === 'cohete') { go = ahead.some(o => { const d = Math.atan2(o.pos.x - R.pos.x, o.pos.z - R.pos.z); return Math.abs(angD(d, R.yaw)) < 0.18; }) || (behind.length && Math.random() < 0.3 && (back = true)); }
    if (!go && Math.random() < 0.08) go = true; // tarde o temprano lo usa
    if (go) { this.use(R, back); R.cpuWait = 0.5 + Math.random(); } else R.cpuWait = 0.3;
    void L;
  }

  // ---------- proyectiles ----------
  _fire(R, kind, back, spec = null, fx = null) {
    const race = this.race, A = race.ctx.audio, dir = R.yaw + (back ? Math.PI : 0);
    const g = new THREE.Group(); this.root.add(g);
    if (kind === 'bomba') {
      const BC = { congela: [0x8fd8ff, 0x2a6aa0], oscura: [0x3a1a5a, 0x9a5aff] }[fx] || [0x22222c, 0];
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshStandardMaterial({ color: BC[0], roughness: 0.4, metalness: 0.3, emissive: BC[1], emissiveIntensity: 0.4 })); b.castShadow = true; g.add(b);
      const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb040 })); fuse.position.y = 0.5; g.add(fuse);
      const sk = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 12), new THREE.MeshStandardMaterial({ color: 0xffc83a })); sk.rotation.x = Math.PI / 2; sk.position.y = 0.42; g.add(sk);
    } else {
      const col = kind === 'guiado' ? 0xb070ff : 0xe8483c;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.2, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, emissive: col, emissiveIntensity: 0.25 }));
      body.rotation.x = Math.PI / 2; g.add(body);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 12), new THREE.MeshStandardMaterial({ color: 0xf4f2ee })); nose.rotation.x = Math.PI / 2; nose.position.z = 0.82; g.add(nose);
      for (let k = 0; k < 4; k++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.36), new THREE.MeshStandardMaterial({ color: 0xffc83a })); fin.rotation.z = k * Math.PI / 2; fin.position.set(Math.sin(k * Math.PI / 2) * 0.2, Math.cos(k * Math.PI / 2) * 0.2, -0.5); g.add(fin); }
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 10), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
      fl.rotation.x = -Math.PI / 2; fl.position.z = -1.05; g.add(fl); g.userData.flame = fl;
    }
    const S = { kind, g, owner: R, yaw: dir, t: 0, i: R.i, pos: R.pos.clone(), vy: 0, y: 0.9, target: null, fx };
    S.pos.x += Math.sin(dir) * 2.4; S.pos.z += Math.cos(dir) * 2.4;
    if (kind === 'bomba') { S.speed = back ? 0 : 24; S.vy = back ? 0 : 7; S.y = back ? 0.5 : 1.2; S.life = back ? 12 : 6; }
    else if (kind === 'cohete') { S.speed = 64; S.life = 2.6; }
    else { S.speed = 52; S.life = 6; const ahead = race.racers.filter(o => o !== R && o.progress > R.progress).sort((a, b) => a.progress - b.progress); S.target = ahead[0] || null; }
    if (R.you) { if (kind === 'bomba') race._fx('bomba_suelta', R, 0.8, 'swing'); else if (!(A.sample && A.sample('cohete', { vol: 0.6, rate: kind === 'guiado' ? 0.85 : 1.1 }))) A.play('shoot'); }
    if (spec) { // copia de un disparo de otro jugador: solo se ve (quien disparó decide si acierta)
      S.remote = true; S.id = spec.id; S.fx = spec.fx || null; S.pos.set(+spec.x, R.pos.y, +spec.z); S.yaw = +spec.yw; S.target = spec.tg ? race.racers.find(o => o.id === spec.tg) || null : S.target;
    } else if (race.net) {
      S.id = race.me.id + ':' + (this.sid = (this.sid || 0) + 1);
      race.net.event({ t: 'shot', ep: race.ep, id: S.id, k: kind, b: back ? 1 : 0, o: R.id, x: Math.round(S.pos.x * 100) / 100, z: Math.round(S.pos.z * 100) / 100, yw: Math.round(S.yaw * 1000) / 1000, tg: S.target ? S.target.id : null });
    }
    this.shots.push(S);
  }
  remoteShot(ev, R) { if (R && ITEMS[ev.k === 'guiado' ? 'guiado' : ev.k]) this._fire(R, ev.k, !!ev.b, ev); }
  remoteBoom(ev) {
    const k = this.shots.findIndex(S => S.id === ev.id);
    if (k >= 0) { const S = this.shots[k]; S.g.position.x = +ev.x; S.g.position.z = +ev.z; this._explode(S, null, true); this.root.remove(S.g); this.shots.splice(k, 1); }
  }
  _shots(dt, time) {
    const race = this.race, T = race.track;
    for (let k = this.shots.length - 1; k >= 0; k--) {
      const S = this.shots[k]; S.t += dt;
      if (S.kind === 'guiado' && S.target && !S.target.done) { // gira hacia su presa
        const want = Math.atan2(S.target.pos.x - S.pos.x, S.target.pos.z - S.pos.z);
        S.yaw += clamp(angD(want, S.yaw), -3.2 * dt, 3.2 * dt);
      } else if (S.kind === 'guiado') { const t = T.t[S.i]; S.yaw += clamp(angD(Math.atan2(t.x, t.z), S.yaw), -2 * dt, 2 * dt); }
      S.pos.x += Math.sin(S.yaw) * S.speed * dt; S.pos.z += Math.cos(S.yaw) * S.speed * dt;
      S.i = T.near(S.pos, S.i); const F = T.frame(S.pos, S.i);
      if (S.kind === 'bomba') {
        if (S.speed > 0) { S.vy -= 22 * dt; S.y += S.vy * dt; if (S.y <= 0.45) { S.y = 0.45; S.vy = Math.abs(S.vy) * 0.35; S.speed *= 0.55; if (S.speed < 2) S.speed = 0; } }
        S.g.children[1].material.color.setHex(Math.sin(time * 24) > 0 ? 0xffffff : 0xff6020);
      }
      S.g.position.set(S.pos.x, F.y + S.y, S.pos.z); S.g.rotation.y = S.yaw;
      if (S.g.userData.flame) {
        S.g.userData.flame.scale.set(1, 0.8 + Math.random() * 0.5, 1);
        if ((S.puff = (S.puff || 0) - dt) <= 0) { S.puff = 0.025; this._smoke(S.g.position.clone().addScaledVector(new THREE.Vector3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), -1.2), S.kind === 'guiado' ? 0xd8c0ff : 0xf0e8e0); }
      }
      // un misil o una bomba que pasa por una caja también la rompe (sin dar objeto a nadie)
      for (const B of this.boxes) { if (B.t > 0) continue; const by = B.m.position.y, sy = S.g.position.y;
        if (Math.hypot(B.m.position.x - S.pos.x, B.m.position.z - S.pos.z) < 1.7 && Math.abs(by - sy) < 2.2) { B.t = B.gold ? 6 : 3; this._pop(B.m.position, 0xffd24a, 1.2); this._shards(B.m.position);
          const me = race.me, dd = me ? Math.hypot(me.pos.x - S.pos.x, me.pos.z - S.pos.z) : 99; if (dd < 70 || (S.owner && S.owner.you)) { const A = race.ctx.audio; if (!(A.sample && A.sample('caja' + (1 + Math.floor(Math.random() * 3)), { vol: Math.max(0.3, 0.8 * (1 - dd / 70)), vary: 0.1 }))) A.play('crack'); }
          const O = S.owner; if (!S.remote && O && !O.remote && !O.item && !(O.roll > 0)) { O.roll = O.you ? 1.0 : 0.4; O.rollFor = B.gold || race.opts.allGold ? rollGold() : roll(O.place, race.racers.length, race.opts.items); if (O.you) { race.ctx.audio.play('crystal'); race._flash(B.gold ? '¡Caja dorada!' : '¡Caja!', '#ffd24a'); } } } }
      let hit = null;
      if (T.tube) { if (Math.abs(F.lat) > T.hw) { const r = T.r[S.i], sh = -Math.sign(F.lat) * 2 * T.hw; S.pos.x += r.x * sh; S.pos.z += r.z * sh; } }
      else if (Math.abs(F.lat) > T.hw - 0.4) { if (S.kind === 'bomba') { const r = T.r[S.i], sg = Math.sign(F.lat); S.pos.x -= r.x * sg * 0.6; S.pos.z -= r.z * sg * 0.6; S.yaw = Math.atan2(T.t[S.i].x, T.t[S.i].z); } else hit = 'wall'; }
      if (!S.remote) for (const R of race.racers) {
        if (R === S.owner && S.t < 0.6) continue;
        if (Math.hypot(R.pos.x - S.pos.x, R.pos.z - S.pos.z) < (S.kind === 'bomba' ? 1.7 : 1.5)) { hit = R; break; }
      }
      if (S.remote && S.t > S.life + 1.5) { this.root.remove(S.g); this.shots.splice(k, 1); continue; } // el aviso de explosión no llegó
      if (S.remote) continue;
      if (hit || S.t > S.life) {
        this._explode(S, hit && hit !== 'wall' ? hit : null);
        if (race.net && S.id) race.net.event({ t: 'boom', ep: race.ep, id: S.id, x: Math.round(S.g.position.x * 100) / 100, z: Math.round(S.g.position.z * 100) / 100 });
        this.root.remove(S.g); this.shots.splice(k, 1);
      }
    }
  }
  _explode(S, direct, visual = false) {
    const race = this.race, A = race.ctx.audio, p = S.g.position.clone();
    const r = S.kind === 'bomba' ? 4 : 2.2, kind = S.fx || 'quema';
    this._pop(p, kind === 'congela' ? 0xbff0ff : kind === 'oscura' ? 0x9a5aff : S.kind === 'guiado' ? 0xc08aff : 0xffa040, r);
    const me = race.me, d = me.pos.distanceTo(p);
    // se oye siempre si es tuyo o te pega; si no, hasta lejos (los misiles vuelan rápido y explotan muy por delante)
    const mine = S.owner && S.owner.you, onMe = direct === me || d < r + 1;
    if (mine || onMe || d < 110) { const v = Math.max(mine || onMe ? 0.6 : 0.18, 1 - d / 110) * (S.kind === 'bomba' ? 1 : 0.85);
      if (!(A.sample && A.sample(Math.random() < 0.5 ? 'explosion' : 'explosion2', { vol: v, rate: S.kind === 'bomba' ? 0.95 : 1.15, vary: 0.1 }))) A.play(S.kind === 'bomba' ? 'slam' : 'fire');
      if (kind === 'congela') A.play('crystal'); if (onMe) try { race.ctx.input.rumble(220, 0.7); } catch (e) {} }
    if (visual) return;
    for (const R of race.racers) {
      const dd = Math.hypot(R.pos.x - p.x, R.pos.z - p.z);
      if (R === direct || dd < r) {
        const hk = kind === 'oscura' ? 'quema' : kind;
        if (R.remote) { if (race.net && !R.gone) race.net.event({ t: 'hit', ep: race.ep, v: R.id, o: S.owner.id, k: hk }); if (S.owner.you) this._hitFx(R); }
        else this.hit(R, S.owner, false, hk);
      }
    }
  }
  _hitFx(R) { const race = this.race; race._flash(`¡Le diste a ${R.name}!`, '#7affa0'); const sv = race.ctx.getSave(); if (sv) { sv.race = sv.race || {}; sv.race.hits = (sv.race.hits || 0) + 1; } }
  // kind: 'quema' (queda negro), 'aplasta' (queda plano un momento) o 'congela' (queda dentro de un bloque de hielo)
  hit(R, by, fromNet = false, kind = null) {
    const race = this.race;
    if (R.inv > 0 || R.starT > 0) return;
    if (R.shieldT > 0 && (kind === 'rayo' || kind === 'estrella')) { this._glint(R); return; } // la burbuja aguanta el rayo y la estrella sin romperse
    if (R.shieldT > 0) { R.shieldT = 0; R.inv = 0.8; this._pop(R.pos.clone().setY(R.pos.y + 1), 0x9fe3ff, 2.4); if (R.bubble) { R.root.remove(R.bubble); R.bubble = null; } race._fx('burbuja_pop', R, 0.95, 'reflect'); return; }
    R.inv = 2.2; R.drift = 0; R.charge = 0; R.boostT = 0;
    if (race.sparks) race.sparks.burst(R.pos.x, R.pos.y + 0.9, R.pos.z, 24, kind === 'congela' ? 0x9fe3ff : kind === 'rayo' ? 0xfff27a : 0xffb060, 8); // chispas del golpe
    if (kind === 'aplasta') { R.stunT = 0.9 * ((R.mods && R.mods.hit) || 1); R.v = 0; R.fx = kind; R.fxT = 1.0; }
    else if (kind === 'rayo') { R.spin = 0.8 * ((R.mods && R.mods.hit) || 1); R.v *= 0.35; R.inv = 1.2; R.fx = 'quema'; R.fxT = 0.8; }
    else if (kind === 'congela') { R.stunT = 1.5 * ((R.mods && R.mods.hit) || 1); R.v *= 0.2; R.fx = kind; R.fxT = 1.7; this._pop(R.pos.clone().setY(R.pos.y + 1), 0xbff0ff, 2.2); }
    else { R.spin = 1.1 * ((R.mods && R.mods.hit) || 1); R.v *= 0.25; if (kind === 'quema') { R.fx = kind; R.fxT = 2.4; } }
    if (R.spin > 0 && kind !== 'aplasta' && kind !== 'congela') race._fx('trompo', R, 0.75, null, { gap: 0.3 });
    if (R.you) { race.ctx.audio.play(kind === 'congela' ? 'crystal' : kind === 'aplasta' ? 'slam' : 'hurt'); race.ctx.input.rumble(260, 0.9); race._flash(kind === 'rayo' ? '⚡ ¡Te cayó un rayo!' : kind === 'congela' ? '¡Congelado!' : kind === 'aplasta' ? '¡Aplastado!' : kind === 'quema' ? '¡Quemado!' : '¡Te dieron!', '#ff8a7a'); }
    else if (by && by.you) { race._flash(`¡Le diste a ${R.name}!`, '#7affa0'); const sv = race.ctx.getSave(); if (sv) { sv.race = sv.race || {}; sv.race.hits = (sv.race.hits || 0) + 1; } }
  }
  // pedacitos de colores al romper una caja
  _shards(pos) {
    const cols = [0xff7ab8, 0xffd24a, 0x4cbcff, 0x8be36a];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(this._shGeo || (this._shGeo = new THREE.BoxGeometry(0.28, 0.28, 0.06)), new THREE.MeshBasicMaterial({ color: cols[i % 4], transparent: true }));
      m.position.copy(pos); this.root.add(m);
      const a = Math.random() * 6.28, v = 4 + Math.random() * 4;
      this.bits.push({ m, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 3 + Math.random() * 5, t: 0 });
    }
  }
  _smoke(pos, color) {
    const m = new THREE.Mesh(this._puffGeo || (this._puffGeo = new THREE.IcosahedronGeometry(0.22, 1)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
    m.position.copy(pos); this.root.add(m); this.booms.push({ m, t: 0, dur: 0.35, r: 1.1, keep: true, a: 0.5 });
  }
  _pop(pos, color, r) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.copy(pos); this.root.add(m); this.booms.push({ m, t: 0, dur: 0.45, r });
  }
}
