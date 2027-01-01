// Estadísticas anónimas de juego (sin nombre, cuenta ni dirección): sirven para entender por qué la gente deja la
// primera carrera — si el juego va a tirones en su equipo, cuánto tarda en arrancar, hasta dónde llega y si vuelve a
// correr. Se mandan como mucho dos avisos por partida: al terminar (o abandonar) la primera carrera y al cerrar.
import { sendStat } from './report.js';
import { portal } from './portal.js';

const S = { races: 0, nexts: 0, autoNexts: 0, raceSecs: 0, r1: null, r1Sent: false, tStartTap: 0 };
let race = null, last = 0, frames = 0, secT = 0, fpsSec = [], phase = '', raceT0 = 0, maxProg = 0;
const dev = () => ({ dev: matchMedia('(pointer: coarse)').matches ? 'touch' : 'desk', mem: navigator.deviceMemory || null, cpu: navigator.hardwareConcurrency || null, pant: `${screen.width}x${screen.height}@${devicePixelRatio || 1}`, portal: portal.name || 'web', idioma: (navigator.language || '').slice(0, 5) });
const med = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };

function r1Data(end) {
  const R = race && race.me, tot = race && race.track && race.track.L ? race.laps * race.track.L : 1;
  return { ...dev(), pista: race && race.opts ? race.opts.track : '', vueltas: race ? race.laps : 0, fin: end === 'fin',
    puesto: end === 'fin' && R ? (race.results || []).indexOf(R) + 1 || null : null,
    avance: Math.round(Math.min(1, maxProg / tot) * 100), segCarrera: Math.round((performance.now() - raceT0) / 1000),
    fpsMed: med(fpsSec), fpsMin: fpsSec.length ? Math.min(...fpsSec) : null, lentos: fpsSec.filter(f => f < 25).length, muestras: fpsSec.length,
    tCarga: Math.round(S.r1.tPage / 100) / 10, tArranque: S.tStartTap ? Math.round((S.r1.t0 - S.tStartTap) / 100) / 10 : null };
}
function safeR1(end) { try { return r1Data(end); } catch (e) { return { ...dev(), err: String(e).slice(0, 80) }; } }
function sendR1(end) { if (S.r1Sent || !S.r1) return; S.r1Sent = true; sendStat(race.opts && race.opts.arena !== undefined || race.ARENA ? 'arena1' : 'carrera1', { ...safeR1(end), fase: end, destrozos: race && race.me ? race.me.kills || 0 : null }, end !== 'fin'); }
let sesKey = '';
function sendSes() { // al ocultar o cerrar la página (en celulares a veces no hay «cerrar»): se manda de nuevo solo si cambió algo
  const k = S.races + '|' + S.nexts; if (k === sesKey || !S.races) return; sesKey = k;
  if (S.r1 && !S.r1Sent) sendR1('cerro');
  sendStat('sesion', { ...dev(), carreras: S.races, siguiente: S.nexts, sola: S.autoNexts, minCarrera: Math.round(S.raceSecs / 6) / 10, minTotal: Math.round(performance.now() / 6000) / 10 }, true);
}

function loop(t) {
  requestAnimationFrame(loop);
  if (!race) return;
  let ph = race.active ? race.phase : ''; if (ph === 'fight') ph = race.over ? 'end' : 'race'; // la arena (Mohawk Speedway): «fight» cuenta como carrera y al terminar la ronda, como final
  if (ph === 'race' && phase !== 'race') { // empieza una carrera
    S.races++; raceT0 = performance.now(); maxProg = 0;
    if (!S.r1) { S.r1 = { t0: raceT0, tPage: raceT0 }; fpsSec = []; frames = 0; secT = t; }
  }
  if (phase === 'race' && ph !== 'race') S.raceSecs += (performance.now() - raceT0) / 1000;
  if (ph === 'end' && phase !== 'end' && S.r1 && !S.r1Sent) sendR1('fin');
  phase = ph;
  if (ph === 'race') {
    try { maxProg = Math.max(maxProg, race.me.progress || 0); } catch (e) {}
    if (S.r1 && !S.r1Sent && !document.hidden) { frames++; if (t - secT >= 1000) { if (fpsSec.length < 120) fpsSec.push(Math.round(frames * 1000 / (t - secT))); frames = 0; secT = t; } }
  }
  last = t;
}

export const stats = {
  init(r) { race = r; requestAnimationFrame(loop); addEventListener('pagehide', sendSes); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (phase === 'race' && S.r1 && !S.r1Sent) sendR1('oculto'); sendSes(); } }); },
  startTap() { if (!S.tStartTap) S.tStartTap = performance.now(); },
  next(auto) { S.nexts++; if (auto) S.autoNexts++; },
};
