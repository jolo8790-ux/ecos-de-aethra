// Fondo del menú de carreras: una pista en perspectiva que corre hacia el horizonte,
// con los colores de la pista elegida (cielo, pianos y bordes), línea de meta y semáforo.
const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
const mix = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const c = s => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t); return '#' + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0'); };

export class RaceBackdrop {
  constructor(host) {
    this.cv = document.createElement('canvas'); this.cv.id = 'raceBg';
    this.cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
    host.prepend(this.cv); this.g = this.cv.getContext('2d'); this.t = 0; this.on = false; this.def = null; this._raf = null;
    this.stars = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random() * 0.45, r: Math.random() * 1.4 + 0.4 }));
  }
  setTrack(def) {
    const T = (def && def.theme) || {}, S = (def && def.sky) || {};
    this.pal = {
      top: hex(S.top ?? 0x3a5aa8), bottom: hex(S.bottom ?? 0xffc8a0),
      curbA: (T.curb && T.curb[0]) || '#f4f2ee', curbB: (T.curb && T.curb[1]) || '#e8483c',
      side: hex(T.side ?? 0x5a4a6a), rail: hex(T.rail ?? 0x8a8aa0), ground: hex((T.palette && T.palette.top) ?? 0x4a7a4a),
    };
    this.pal.road = mix(this.pal.side, '#2a2a34', 0.55);
  }
  show(on) {
    this.on = on; this.cv.style.display = on ? 'block' : 'none';
    if (on && !this._raf) { let last = performance.now(); const loop = now => { if (!this.on) { this._raf = null; return; } this.t += Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now); if (!document.body.classList.contains('racePv')) this.draw(); this._raf = requestAnimationFrame(loop); }; this._raf = requestAnimationFrame(loop); }
  }
  draw() {
    const cv = this.cv, dpr = Math.min(1.5, window.devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = this.g, P = this.pal || (this.setTrack(null), this.pal), t = this.t, hy = H * 0.5, cx = W * 0.5 + Math.sin(t * 0.25) * W * 0.06;
    // cielo y sol bajo
    let gr = g.createLinearGradient(0, 0, 0, hy); gr.addColorStop(0, mix(P.top, '#0a0f24', 0.35)); gr.addColorStop(1, P.bottom); g.fillStyle = gr; g.fillRect(0, 0, W, hy + 2);
    g.fillStyle = 'rgba(255,255,255,.55)'; for (const s of this.stars) { g.globalAlpha = 0.25 + 0.25 * Math.sin(t * 1.5 + s.x * 20); g.beginPath(); g.arc(s.x * W, s.y * hy, s.r * dpr, 0, 7); g.fill(); } g.globalAlpha = 1;
    gr = g.createRadialGradient(cx, hy, 0, cx, hy, W * 0.35); gr.addColorStop(0, 'rgba(255,240,200,.85)'); gr.addColorStop(0.15, 'rgba(255,220,170,.35)'); gr.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, hy);
    // islas flotando en el horizonte
    g.globalAlpha = 0.55; for (let k = 0; k < 7; k++) { const x = ((k * 0.153 + 0.04 + t * 0.003 * (k % 2 ? 1 : -1)) % 1.05) * W, w = W * (0.014 + (k % 3) * 0.008), y = hy - H * (0.06 + (k % 4) * 0.035);
      g.fillStyle = mix(P.top, '#141a34', 0.5); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.2, y + w * 1.1); g.lineTo(x - w * 0.3, y + w * 0.7); g.fill();
      g.fillStyle = mix(P.ground, P.bottom, 0.45); g.beginPath(); g.ellipse(x, y, w, w * 0.22, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    // suelo
    gr = g.createLinearGradient(0, hy, 0, H); gr.addColorStop(0, mix(P.ground, P.bottom, 0.5)); gr.addColorStop(1, mix(P.ground, '#000', 0.45)); g.fillStyle = gr; g.fillRect(0, hy, W, H - hy);
    // la pista: franjas en perspectiva (z = distancia), con curva suave que se mueve
    const N = 90, speed = 18, off = (t * speed) % 4, road = z => W * 0.62 / z, curve = z => Math.sin(t * 0.25) * W * 0.06 * 0 + Math.sin(t * 0.4 + z * 0.08) * W * 0.12 * (1 - 1 / z);
    for (let i = N; i >= 1; i--) {
      const z0 = 1 + (i - off / 4) * 0.5, z1 = z0 + 0.5, y0 = hy + H * 0.55 / z0, y1 = hy + H * 0.55 / z1, w0 = road(z0), w1 = road(z1), x0 = cx + curve(z0), x1 = cx + curve(z1);
      if (y1 > H + 40) continue; const band = Math.floor(z0 * 2 + (t * speed) / 2) % 2, fog = Math.min(0.85, z0 / 46);
      const quad = (a, b, c, d, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(a, y0 + 1); g.lineTo(b, y0 + 1); g.lineTo(d, y1 - 0.5); g.lineTo(c, y1 - 0.5); g.fill(); };
      quad(x0 - w0 * 1.5, x0 + w0 * 1.5, x1 - w1 * 1.5, x1 + w1 * 1.5, mix(band ? P.ground : mix(P.ground, '#000', 0.12), P.bottom, fog * 0.6)); // pasto
      quad(x0 - w0 * 1.12, x0 + w0 * 1.12, x1 - w1 * 1.12, x1 + w1 * 1.12, mix(band ? P.curbA : P.curbB, P.bottom, fog)); // pianos
      quad(x0 - w0, x0 + w0, x1 - w1, x1 + w1, mix(band ? P.road : mix(P.road, '#fff', 0.05), P.bottom, fog)); // asfalto
      if (band) quad(x0 - w0 * 0.03, x0 + w0 * 0.03, x1 - w1 * 0.03, x1 + w1 * 0.03, mix('#fff3c8', P.bottom, fog)); // línea del centro
      if (i % 6 === 0) for (const sd of [-1, 1]) { const px = x0 + sd * w0 * 1.35, ph = H * 0.12 / z0; g.fillStyle = mix(P.rail, P.bottom, fog); g.fillRect(px - 2 * dpr / z0 * 3, y0 - ph, 4 * dpr / z0 * 3, ph); } // postes de la baranda
    }
    // arco de meta con cuadros, que se acerca y vuelve a empezar
    const zf = 26 - ((t * speed * 0.5) % 25), yf = hy + H * 0.55 / zf, wf = road(zf) * 1.25, xf = cx + curve(zf), hf = H * 0.55 / zf, sq = Math.max(2, wf / 10);
    if (zf > 1.4) { const fog = Math.min(0.8, zf / 46); g.globalAlpha = 1 - fog * 0.8; g.fillStyle = '#20202a'; g.fillRect(xf - wf - sq * 0.5, yf - hf * 1.3, sq * 0.5, hf * 1.3); g.fillRect(xf + wf, yf - hf * 1.3, sq * 0.5, hf * 1.3);
      for (let r = 0; r < 2; r++) for (let c = 0; c < Math.ceil(2 * wf / sq); c++) { g.fillStyle = (r + c) % 2 ? '#111' : '#f6f6f6'; g.fillRect(xf - wf + c * sq, yf - hf * 1.3 + r * sq, sq, sq); } g.globalAlpha = 1; }
    // líneas de velocidad
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2 * dpr; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + 0.3, r0 = ((t * 0.9 + k * 0.37) % 1) * W * 0.7 + W * 0.15, r1 = r0 + W * 0.08; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, hy + Math.sin(a) * r0 * 0.6); g.lineTo(cx + Math.cos(a) * r1, hy + Math.sin(a) * r1 * 0.6); g.stroke(); }
    // viñeta para que se lea el menú
    gr = g.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.95); gr.addColorStop(0, 'rgba(6,10,26,.35)'); gr.addColorStop(1, 'rgba(6,10,26,.82)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
}
