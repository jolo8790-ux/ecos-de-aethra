// Anuncios con premio (solo dentro de Poki). Siempre los elige el jugador, con un botón que dice claro que es un anuncio.
// Fuera de un portal (o con bloqueador de anuncios) los botones no aparecen y el juego sigue igual.
import { portal } from './portal.js';
import { icon } from './icons.js';

export const AD = {
  dobleCarrera: true,   // ×2 Monedas al terminar una carrera o una partida de Destrucción (una vez por resultado)
  gemasVideo: 2,        // Gemas por anuncio en «Gemas gratis»
  gemasVideoDia: 5,     // anuncios con Gemas por día
  dobleDiario: true,    // ×2 en el premio del día
  prueba: true,         // probar un kart que no tienes durante una carrera
};
export const canAd = () => portal.canReward();
const PLAY = () => icon('img:e_play');

// botón «Ver un anuncio: …». onReward se llama solo si el anuncio se vio entero.
export function adButton({ label, done, onReward, small = false, onFail }) {
  if (!canAd()) return null;
  const b = document.createElement('button'); b.className = 'btn adBtn' + (small ? ' small' : '');
  b.innerHTML = `${PLAY()} ${label}`;
  b.onclick = () => {
    if (b.disabled) return; b.disabled = true; b.classList.add('alt');
    portal.rewarded().then(ok => {
      if (ok) { try { onReward(); } catch (e) { console.warn('premio del anuncio', e); } b.innerHTML = `✔ ${done}`; }
      else { b.disabled = false; b.classList.remove('alt'); if (onFail) onFail(); }
    });
  };
  return b;
}

// cuenta de anuncios por día (para los que tienen tope)
const dayKey = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
export function adsToday(sv, key) { const a = (sv.ads = sv.ads || {}); if (!a[key] || a[key].d !== dayKey()) a[key] = { d: dayKey(), n: 0 }; return a[key]; }

// al terminar una carrera o una partida: «ver un anuncio y duplicar las Monedas» (una vez). rew = 0 lo esconde.
export function offerDouble(rew, give) {
  const box = document.getElementById('raceAd'); if (!box) return; box.innerHTML = '';
  if (!AD.dobleCarrera || !rew || rew < 5) return;
  const b = adButton({ label: `Ver un anuncio: ×2 Monedas (+${rew})`, done: `+${rew} Monedas extra`, onReward: () => give(rew) });
  if (b) box.appendChild(b);
}
