// Desafíos del día y temporada del mes: tres retos nuevos cada día (iguales para todos ese día),
// sus puntos suben de nivel la temporada y cada nivel da un premio; algunos solo se consiguen aquí.
const POOL = [
  { id: 'dkill', ev: 'kill', goals: [5, 8, 12], text: n => `Destroza ${n} rivales en Destrucción`, ic: '💥' },
  { id: 'dwin', ev: 'dwin', goals: [1, 1, 2], text: n => n === 1 ? 'Gana una ronda de Destrucción' : `Gana ${n} rondas de Destrucción`, ic: '🏆' },
  { id: 'dram', ev: 'ram', goals: [2, 3, 4], text: n => `Destroza ${n} rivales embistiéndolos`, ic: '🐏' },
  { id: 'dmulti', ev: 'multi', goals: [1, 1, 2], text: n => n === 1 ? 'Logra una doble destrucción' : `Logra ${n} dobles destrucciones`, ic: '⚡' },
  { id: 'dgame', ev: 'dgame', goals: [2, 3, 4], text: n => `Juega ${n} rondas de Destrucción`, ic: '🎮' },
  { id: 'dspec', ev: 'special', goals: [1, 2, 3], text: n => `Destroza ${n === 1 ? 'a un rival' : n + ' rivales'} con el ataque especial`, ic: '✴' },
  { id: 'dbox', ev: 'box', goals: [8, 12, 16], text: n => `Recoge ${n} cajas ❓ en la arena`, ic: '📦' },
  { id: 'dstreak', ev: 'streak', goals: [3, 4, 5], text: n => `Destroza ${n} seguidos sin que te hagan chatarra`, ic: '🔥', max: true },
  { id: 'rwin', ev: 'rwin', goals: [1, 1, 2], text: n => n === 1 ? 'Gana una carrera' : `Gana ${n} carreras`, ic: '🏁' },
  { id: 'rpod', ev: 'rpod', goals: [2, 2, 3], text: n => `Termina ${n} carreras en el podio`, ic: '🥉' },
  { id: 'rplay', ev: 'rplay', goals: [2, 3, 5], text: n => `Termina ${n} carreras`, ic: '🏎' },
  { id: 'rbox', ev: 'rbox', goals: [6, 10, 15], text: n => `Recoge ${n} cajas ❓ en las carreras`, ic: '📦' },
  { id: 'rmini', ev: 'rmini', goals: [5, 10, 15], text: n => `Haz ${n} turbos derrapando`, ic: '🔥' },
];
export const REWARD = [80, 120, 180]; // Monedas por dificultad (como 1-2 carreras cada uno)
export const PTS = [100, 130, 170]; // puntos de temporada
export const SEASON_STEP = 250;
// premios de cada nivel de la temporada (lo exclusivo no se vende en el taller)
export const SEASON_TIERS = [
  { type: 'ecos', n: 150 }, { type: 'gems', n: 2 }, { type: 'decal', id: 'corona', name: 'Calcomanía Corona' }, { type: 'ecos', n: 250 },
  { type: 'rim', id: 'amatista', name: 'Llantas Amatista' }, { type: 'gems', n: 3 }, { type: 'trail', id: 'cometa', name: 'Estela Cometa' }, { type: 'ecos', n: 400 },
  { type: 'paint', id: 'metal_aurora', name: 'Pintura Aurora' }, { type: 'gems', n: 5 },
];
const MONTHS = ['Hielo', 'Tormenta', 'Chispas', 'Óxido', 'Volcán', 'Tornado', 'Chatarra', 'Relámpago', 'Arena', 'Niebla', 'Calavera', 'Nieve'];
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const seasonOf = (d = new Date()) => ({ id: `${d.getFullYear()}-${d.getMonth() + 1}`, name: `Temporada de ${MONTHS[d.getMonth()]}`, ends: new Date(d.getFullYear(), d.getMonth() + 1, 1) });
function rng(seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function pick(day) { // los mismos tres para todos ese día: uno de carreras, uno de Destrucción y uno libre
  const r = rng('kd' + day), rc = POOL.filter(p => p.id[0] === 'r'), dz = POOL.filter(p => p.id[0] === 'd'), out = [];
  out.push(rc[Math.floor(r() * rc.length)]);
  while (out.length < 2) { const p = dz[Math.floor(r() * dz.length)]; if (!out.includes(p)) out.push(p); }
  while (out.length < 3) { const p = POOL[Math.floor(r() * POOL.length)]; if (!out.includes(p)) out.push(p); }
  return out.map((p, k) => ({ id: p.id, lv: k, goal: p.goals[k], v: 0, done: false }));
}
export function dailyOf(sv) {
  const day = dayKey(); let D = sv.daily;
  if (!D || D.day !== day) { const prev = D; D = sv.daily = { day, list: pick(day), bonus: false, streak: prev ? prev.streak || 0 : 0, lastAll: prev ? prev.lastAll : null }; }
  const y = new Date(); y.setDate(y.getDate() - 1); if (D.lastAll && D.lastAll !== day && D.lastAll !== dayKey(y)) D.streak = 0; // se cortó la racha
  const S = seasonOf(); if (!sv.season || sv.season.id !== S.id) sv.season = { id: S.id, pts: 0, got: [] };
  return D;
}
export const infoOf = c => { const p = POOL.find(x => x.id === c.id); return { ic: p.ic, text: p.text(c.goal), reward: REWARD[c.lv], pts: PTS[c.lv] }; };
export const seasonLevel = sv => Math.min(SEASON_TIERS.length, Math.floor(((sv.season && sv.season.pts) || 0) / SEASON_STEP));
// suma progreso; devuelve los retos recién cumplidos para avisar y pagar
export function track(sv, ev, n = 1) {
  if (!sv) return []; const D = dailyOf(sv), done = [];
  for (const c of D.list) { const p = POOL.find(x => x.id === c.id); if (c.done || p.ev !== ev) continue;
    c.v = p.max ? Math.max(c.v, n) : c.v + n; if (c.v >= c.goal) { c.v = c.goal; c.done = true; done.push(c); sv.season.pts += PTS[c.lv]; } }
  if (done.length && !D.bonus && D.list.every(c => c.done)) { D.bonus = true; sv.season.pts += 60; D.streak = (D.streak || 0) + 1; D.lastAll = D.day; done.allDone = true; }
  return done;
}
// premios de temporada que aún no se cobraron (se cobran solos al subir de nivel)
export function pendingTiers(sv) { dailyOf(sv); const L = seasonLevel(sv), got = sv.season.got; const out = []; for (let k = 0; k < L; k++) if (!got.includes(k)) out.push(k); return out; }
