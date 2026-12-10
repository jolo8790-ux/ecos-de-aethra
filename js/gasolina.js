// Gasolina: los retos especiales (eventos, Copa Hot Rod, copas de campeonato y torneo) gastan bidones.
// Las carreras libres, la Destrucción, los duelos y las copas de la historia siguen siendo gratis.
// Los bidones se recargan solos con el tiempo; también se pueden llenar viendo un anuncio (con tope diario) o con Gemas.
import { adButton, adsToday, canAd } from './rewards.js';
import { gemsOf } from './garage.js';

const FI = '<img class="fuelIc" src="assets/emoji/gasolina.webp" alt="">';
export const FUEL = {
  max: 10,         // bidones con el tanque lleno
  regenMin: 20,    // minutos para recargar 1 bidón
  adGive: 3,       // bidones por anuncio
  adsDay: 3,       // anuncios de gasolina por día
  gemFull: 10,     // Gemas para llenar el tanque
  trackChance: 0.35, // probabilidad de que una carrera traiga un bidón en la pista
  trackDay: 3,     // bidones de pista por día
};
const REGEN = FUEL.regenMin * 60000;

// estado guardado: { n: bidones, t: momento de la última recarga }
export function fuelOf(sv, now = Date.now()) {
  if (!sv) return { n: FUEL.max, t: now };
  let f = sv.fuel; if (!f || typeof f.n !== 'number') f = sv.fuel = { n: FUEL.max, t: now };
  if (f.n >= FUEL.max) f.t = now;
  else { const k = Math.floor((now - f.t) / REGEN); if (k > 0) { f.n = Math.min(FUEL.max, f.n + k); f.t = f.n >= FUEL.max ? now : f.t + k * REGEN; } }
  return f;
}
export const fuelNext = (sv, now = Date.now()) => { const f = fuelOf(sv, now); return f.n >= FUEL.max ? 0 : Math.max(0, f.t + REGEN - now); };
export function spendFuel(sv, k) { const f = fuelOf(sv); if (f.n < k) return false; if (f.n >= FUEL.max) f.t = Date.now(); f.n -= k; return true; }
export function addFuel(sv, k) { const f = fuelOf(sv); f.n = Math.min(FUEL.max, f.n + k); if (f.n >= FUEL.max) f.t = Date.now(); }

// cuánto cuesta lo elegido en el menú de carreras
// eventos 2 · copas especiales 3 · las copas más difíciles y el torneo 5
const HARD = ['tormenta', 'leyenda', 'corona'];
export function fuelCost(mode, cup) {
  if (mode === 'evento') return 2;
  if (mode === 'torneo') return 5;
  if (mode === 'copa' && cup && (cup.hotrod || cup.skill)) return HARD.includes(cup.id) ? 5 : 3;
  return 0;
}
const mmss = ms => { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };

// cartel con los bidones (va en el menú de carreras cuando el modo elegido gasta gasolina)
export function fuelBadge(sv, cost) {
  const f = fuelOf(sv), nx = fuelNext(sv);
  const tanks = Array.from({ length: FUEL.max }, (_, i) => `<i class="${i < f.n ? 'on' : ''}"></i>`).join('');
  return `<span class="fuelBadge"><img src="assets/emoji/gasolina.webp" alt=""><span class="fuelTanks">${tanks}</span><b>${f.n}/${FUEL.max}</b>`
    + (nx ? `<small class="fuelNext"><span>+1 en</span> <span class="fuelClock">${mmss(nx)}</span></small>` : `<small><span>Tanque lleno</span></small>`)
    + `<small class="fuelCost"><span>Este reto gasta</span> <b>${cost}</b>${FI}</small></span>`;
}

// ventana «Sin gasolina»: esperar, ver un anuncio o llenar con Gemas. onReady se llama cuando ya alcanza.
let tick = null;
export function openFuelPanel(sv, cost, { onReady, spendGems, save, audio, toast }) {
  closeFuelPanel();
  const ov = document.createElement('div'); ov.id = 'fuelPanel'; ov.className = 'fuelPanel';
  const box = document.createElement('div'); box.className = 'fuelBox'; ov.appendChild(box);
  const draw = () => {
    const f = fuelOf(sv), nx = fuelNext(sv), ad = adsToday(sv, 'gasolina'), adLeft = Math.max(0, FUEL.adsDay - ad.n);
    if (f.n >= cost) { closeFuelPanel(); onReady && onReady(); return; }
    box.innerHTML = `<img class="fuelBig" src="assets/emoji/gasolina.webp" alt=""><h3>Sin gasolina</h3>
      <p><span>Este reto gasta</span> <b>${cost}</b>${FI} · <span>tienes</span> <b>${f.n}</b>${FI}</p>
      <p class="fuelWait"><span>Se recarga 1 bidón cada ${FUEL.regenMin} minutos. El próximo llega en</span> <b class="fuelClock">${mmss(nx)}</b></p>
      <p class="fuelFree"><span>Las carreras libres y la Destrucción no gastan gasolina.</span></p><div class="fuelBtns"></div>`;
    const btns = box.querySelector('.fuelBtns');
    if (canAd() && adLeft > 0) {
      const b = adButton({ label: `Ver un anuncio: +${FUEL.adGive} ${FI}`, done: `+${FUEL.adGive} ${FI}`, onReward: () => { ad.n++; addFuel(sv, FUEL.adGive); save(); audio && audio.play('unlock'); setTimeout(draw, 400); } });
      if (b) { btns.appendChild(b); btns.insertAdjacentHTML('beforeend', `<small class="fuelAdLeft"><span>Anuncios de gasolina que quedan hoy:</span> <b>${adLeft}</b></small>`); }
    }
    const g = document.createElement('button'); g.className = 'btn'; const enough = gemsOf(sv) >= FUEL.gemFull;
    g.innerHTML = `<span>Llenar el tanque</span> · 💎 <b>${FUEL.gemFull}</b>`; g.classList.toggle('alt', !enough);
    g.onclick = () => { if (!enough) { audio && audio.play('powerFail'); toast && toast('💎 No tienes Gemas suficientes'); return; }
      if (g.dataset.ok !== '1') { g.dataset.ok = '1'; g.innerHTML = `<span>¿Seguro? Toca otra vez para pagar</span> 💎 <b>${FUEL.gemFull}</b>`; return; }
      if (!spendGems(FUEL.gemFull)) return; addFuel(sv, FUEL.max); save(); audio && audio.play('unlock'); draw(); };
    btns.appendChild(g);
    const c = document.createElement('button'); c.className = 'btn alt small'; c.textContent = '◀ Volver'; c.onclick = () => { audio && audio.play('back'); closeFuelPanel(); }; btns.appendChild(c);
  };
  document.body.appendChild(ov); draw();
  tick = setInterval(() => { const el = ov.querySelector('.fuelClock'); if (!document.body.contains(ov)) return closeFuelPanel(); if (fuelOf(sv).n >= cost) return draw(); if (el) el.textContent = mmss(fuelNext(sv)); }, 1000);
}
export function closeFuelPanel() { if (tick) { clearInterval(tick); tick = null; } const o = document.getElementById('fuelPanel'); if (o) o.remove(); }
// reloj del cartel en el menú
setInterval(() => { for (const el of document.querySelectorAll('.fuelBadge .fuelClock')) { const sv = window.__fuelSave; if (sv) { const nx = fuelNext(sv); el.textContent = mmss(nx); if (!nx && window.__fuelRefresh) window.__fuelRefresh(); } } }, 1000);
