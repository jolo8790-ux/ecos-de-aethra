// Motores de la arena hechos con sonido sintético: cada vehículo arma su propio ciclo de explosiones
// (cilindros, orden de encendido irregular, escape grueso o fino) y se acelera cambiando la velocidad del bucle.
// Nada grabado ni ajeno: se fabrica aquí mismo.
const PROFILES = {
  // cyl: explosiones por ciclo · idle/max: vueltas · body: grave del escape · grit: distorsión · lp: filtro abierto · lope: irregularidad (V8 americano)
  muscle: { cyl: 8, idle: 850, max: 6800, body: 0.9, grit: 2.6, lp: 2600, lope: 0.35, lvl: 1.6 },
  monster: { cyl: 8, idle: 700, max: 5200, body: 1.2, grit: 3.2, lp: 1900, lope: 0.22 },
  diesel: { cyl: 6, idle: 600, max: 2900, body: 1.4, grit: 2.2, lp: 1300, lope: 0.08, clatter: 0.5 },
  light: { cyl: 4, idle: 1100, max: 8200, body: 0.55, grit: 1.8, lp: 3600, lope: 0.05, rasp: 0.5, lvl: 2.2 },
  tank: { cyl: 6, idle: 650, max: 3000, body: 1.5, grit: 2.4, lp: 1100, lope: 0.06, whine: 0.35 },
};
export const engineOf = vid => ({ bolido: 'muscle', monstruo: 'monster', chatarra: 'light', pincho: 'light', buggy: 'light', ariete: 'diesel', cisterna: 'diesel', quitanieves: 'diesel', excavadora: 'tank', tanque: 'tank' })[vid] || 'monster';
const BASE = 1000, _buf = {};
function cycleBuffer(ac, P, key) { // 24 ciclos con pequeñas diferencias: no suena a máquina repetida
  if (_buf[key]) return _buf[key];
  const sr = ac.sampleRate, cycT = 120 / BASE, N = 24, len = Math.floor(cycT * N * sr), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < N; k++) for (let i = 0; i < P.cyl; i++) {
    const lope = P.lope * (i % 2 ? 1 : -1) * (0.6 + rnd() * 0.8), t0 = (k + (i + lope * 0.5) / P.cyl) * cycT, s0 = Math.floor(t0 * sr), amp = 0.65 + rnd() * 0.35 + (i === 0 ? P.lope * 0.6 : 0);
    const dec = 0.010 + P.body * 0.012, f = 55 + rnd() * 18 / P.body, n = Math.floor(dec * 5 * sr);
    let lp = 0;
    for (let j = 0; j < n && s0 + j < len; j++) { const t = j / sr, e = Math.exp(-t / dec);
      lp += (rnd() * 2 - 1 - lp) * 0.25; // ruido grave del escape
      d[s0 + j] += amp * e * (Math.sin(2 * Math.PI * f * t) * P.body * 0.8 + lp * 1.4 + (P.rasp ? (rnd() * 2 - 1) * P.rasp * e : 0) + (P.clatter && j < sr * 0.002 ? (rnd() * 2 - 1) * P.clatter : 0)); }
  }
  let m = 0; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= m || 1;
  return (_buf[key] = b);
}
export class EngineSynth {
  constructor(ac, kind) {
    const P = this.P = PROFILES[kind] || PROFILES.monster; this.ac = ac; this.rpm = P.idle;
    const src = this.src = ac.createBufferSource(); src.buffer = cycleBuffer(ac, P, kind); src.loop = true;
    const sh = ac.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * P.grit); } sh.curve = cv;
    const lp = this.lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = P.lp * 0.5; lp.Q.value = 0.8;
    const lows = ac.createBiquadFilter(); lows.type = 'lowshelf'; lows.frequency.value = 160; lows.gain.value = 6 * P.body;
    const g = this.g = ac.createGain(); g.gain.value = 0;
    src.connect(sh); sh.connect(lows); lows.connect(lp); lp.connect(g); g.connect(ac.destination);
    if (P.whine) { const o = this.wh = ac.createOscillator(), og = this.whg = ac.createGain(); o.type = 'triangle'; og.gain.value = 0; o.connect(og); og.connect(g); o.start(); }
    src.start(0, Math.random() * src.buffer.duration);
  }
  // k: velocidad 0..1 · thr: acelerador 0..1 · boost: nitro · vol: volumen general
  update(dt, k, thr, boost, vol, air) {
    const P = this.P, ac = this.ac, now = ac.currentTime;
    const GEARS = [0.25, 0.5, 0.78, 9], gi = GEARS.findIndex(x => k < x), g0 = gi ? GEARS[gi - 1] : 0, g1 = Math.min(GEARS[gi], 1.2), gf = Math.max(0, Math.min(1, (k - g0) / (g1 - g0)));
    let tgt = k < 0.03 && !thr ? P.idle : P.idle + (P.max - P.idle) * (0.3 + gf * 0.6 + (gi >= 3 ? 0.1 : 0)) * (0.75 + thr * 0.25);
    if (boost) tgt *= 1.12; if (air && thr) tgt = P.max * 0.95;
    this.rpm += (tgt - this.rpm) * Math.min(1, dt * (tgt > this.rpm ? 6 : 3.5));
    this.src.playbackRate.setTargetAtTime(this.rpm / BASE, now, 0.03);
    this.lp.frequency.setTargetAtTime(P.lp * (0.45 + thr * 0.55) + k * 600, now, 0.06);
    this.g.gain.setTargetAtTime(0.13 * (P.lvl || 1) * vol * (0.16 + thr * 0.1 + k * 0.06), now, 0.07);
    if (this.wh) { this.wh.frequency.setTargetAtTime(this.rpm * 0.9, now, 0.05); this.whg.gain.setTargetAtTime(P.whine * 0.08 * (0.3 + k), now, 0.1); }
  }
  stop() { try { this.g.gain.setTargetAtTime(0, this.ac.currentTime, 0.05); const s = this.src, w = this.wh, g = this.g; setTimeout(() => { try { s.stop(); if (w) w.stop(); g.disconnect(); } catch (e) {} }, 300); } catch (e) {} }
}
// golpe de chapa pesado: un «bum» grave con crujido metálico que se suma a los choques grabados
export function metalCrunch(ac, vol = 1) {
  if (!ac) return; const now = ac.currentTime, sr = ac.sampleRate, len = Math.floor(sr * 0.55), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0);
  let lp = 0; const f = 48 + Math.random() * 20, ring = [380 + Math.random() * 200, 1150 + Math.random() * 400, 2300 + Math.random() * 600];
  for (let i = 0; i < len; i++) { const t = i / sr; lp += (Math.random() * 2 - 1 - lp) * 0.3;
    d[i] = Math.sin(2 * Math.PI * f * t * (1 - t * 0.6)) * Math.exp(-t * 9) * 1.1 + lp * Math.exp(-t * 14) * 1.3 + ring.reduce((s, r, j) => s + Math.sin(2 * Math.PI * r * t + j) * Math.exp(-t * (16 + j * 9)) * 0.22, 0) + (Math.random() * 2 - 1) * Math.exp(-t * 40) * 0.5; }
  const s = ac.createBufferSource(), sh = ac.createWaveShaper(), cv = new Float32Array(512), g = ac.createGain();
  for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; cv[i] = Math.tanh(x * 2.2); } sh.curve = cv; s.buffer = b; s.playbackRate.value = 0.85 + Math.random() * 0.3; g.gain.value = 0.55 * vol;
  s.connect(sh); sh.connect(g); g.connect(ac.destination); s.start(now);
}
