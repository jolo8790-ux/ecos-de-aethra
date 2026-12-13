// Nivel del jugador: cada carrera, misión y partida de Destrucción da experiencia (XP).
// Al subir de nivel hay premios, y cada 5 niveles se gana una medalla nueva (10 en total).
// Algunas copas solo se abren desde cierto nivel (ver CUPS en main.js).
export const MEDALS = [
  { from: 1,  name: 'Novato' },
  { from: 5,  name: 'Piloto' },
  { from: 10, name: 'Corredor' },
  { from: 15, name: 'Veterano' },
  { from: 20, name: 'Experto' },
  { from: 25, name: 'Maestro' },
  { from: 30, name: 'Campeón' },
  { from: 35, name: 'Élite' },
  { from: 40, name: 'Leyenda' },
  { from: 50, name: 'Mítico' },
];
export const MAX_LV = 99;
// XP para pasar del nivel L al L+1
export const need = L => 60 + L * 25;
export const medalIdx = L => { let k = 0; MEDALS.forEach((M, i) => { if (L >= M.from) k = i; }); return k; };
export const medalImg = L => `assets/medallas/m${medalIdx(L) + 1}.webp`;
export const medalOf = L => MEDALS[medalIdx(L)];

export function lvOf(sv) {
  if (!sv.nivel) sv.nivel = { lv: 1, xp: 0, total: 0 };
  return sv.nivel;
}
// premio por llegar al nivel L
export function lvReward(L) {
  const r = { coins: 80 + L * 10, gems: 0, packs: 0 };
  if (L % 5 === 0) { r.gems = 15; r.packs = 1; }
  if (L % 10 === 0) { r.gems = 25; r.packs = 3; }
  return r;
}
// XP por una carrera según el puesto (n = cuántos corrieron)
export function raceXP(place, n, { duelWin = false, cup = false } = {}) {
  const k = n > 1 ? 1 - (place - 1) / (n - 1) : 1;
  return Math.round(25 + 45 * k + (duelWin ? 40 : 0) + (cup ? 10 : 0));
}

// suma XP; devuelve los niveles nuevos (con sus premios) para mostrarlos
export function addXP(sv, n, give) {
  const S = lvOf(sv), ups = [];
  S.xp += n; S.total += n;
  while (S.lv < MAX_LV && S.xp >= need(S.lv)) {
    S.xp -= need(S.lv); S.lv++;
    const r = lvReward(S.lv); give && give(r); ups.push({ lv: S.lv, r, medal: S.lv === MEDALS[medalIdx(S.lv)].from ? medalOf(S.lv) : null });
  }
  return ups;
}

// insignia: medalla + número de nivel (+ barra de XP si se pide)
export function badgeHTML(sv, { bar = false, cls = '' } = {}) {
  const S = lvOf(sv), pct = S.lv >= MAX_LV ? 100 : Math.min(100, S.xp / need(S.lv) * 100);
  return `<span class="lvBadge ${cls}"><span class="lvMed"><img src="${medalImg(S.lv)}" alt=""><b>${S.lv}</b></span>`
    + (bar ? `<span class="lvInfo"><span class="lvName"><span>Nivel</span> ${S.lv} · <span>${medalOf(S.lv).name}</span></span><span class="lvBar"><i style="width:${pct.toFixed(1)}%"></i></span><small class="lvXp">${S.xp}/${need(S.lv)} XP</small></span>` : '') + '</span>';
}

// ventana de «¡Subiste de nivel!» (una por cada nivel nuevo, en orden)
export function showLevelUps(ups, audio, onDone) {
  if (!ups || !ups.length) { onDone && onDone(); return; }
  const u = ups[0], ov = document.createElement('div'); ov.className = 'lvUp';
  const r = u.r, items = [`<span class="lvRw">✧ +${r.coins} <span>Monedas</span></span>`];
  if (r.gems) items.push(`<span class="lvRw">💎 +${r.gems} <span>Gemas</span></span>`);
  if (r.packs) items.push(`<span class="lvRw">🃏 +${r.packs} <span>${r.packs > 1 ? 'sobres de cartas' : 'sobre de cartas'}</span></span>`);
  ov.innerHTML = `<div class="lvUpBox ${u.medal ? 'newMedal' : ''}"><div class="lvUpRays"></div>
      <div class="lvMed big"><img src="${medalImg(u.lv)}" alt=""><b>${u.lv}</b></div>
      <h2>¡Subiste a nivel ${u.lv}!</h2>
      ${u.medal ? `<p class="lvNewMed"><span>Nueva medalla:</span> <b>${u.medal.name}</b></p>` : ''}
      <div class="lvRws">${items.join('')}</div>
      ${u.feats ? `<p class="lvFeats"><b>🔓 <span>Se abrió en el menú:</span></b> ${u.feats.map(f => `<span class="lvFeat">${f}</span>`).join(' ')}</p>` : ''}
      <button class="btn">✔ Genial</button></div>`;
  document.body.appendChild(ov); audio && audio.play('unlock');
  ov.querySelector('.btn').onclick = () => { audio && audio.play('ui'); ov.remove(); showLevelUps(ups.slice(1), audio, onDone); };
}

// partidas que ya existían antes de los niveles: se calcula un nivel según lo que ya jugaron (sin premios, para no regalar de más)
export function retroXP(sv) {
  const r = sv.race || {}, logros = Object.keys((sv.logros && sv.logros.got) || {}).length, cups = Object.keys(r.cups || {}).length;
  const karts = ((sv.garage && sv.garage.owned) || []).length;
  return Math.round((r.races || 0) * 45 + (r.wins || 0) * 20 + logros * 40 + cups * 80 + Math.max(0, karts - 4) * 30);
}
export function applyRetro(sv) {
  if (sv.nivelRetro || sv.menuProg) return null; sv.nivelRetro = 1;
  const xp = retroXP(sv); if (xp < 60) return null;
  const S = lvOf(sv), was = S.lv; addXP(sv, xp, null);
  return S.lv > was ? S.lv : null;
}
