// Tienda de Gemas: la divisa propia de Aethra. Todo lo que se compra con Ecos también se puede comprar con Gemas,
// y algunas cosas que se desbloquean con retos se pueden adelantar. Lo de los eventos sigue siendo solo del evento.
import { KARTS, PARTS, STATS, UP_COST, PAINTS, TRAILS, RETOS, retoOk, garageOf, kartCfg, kartById, gemsOf, gemPrice } from './garage.js';
import { VEHICLES, UPGRADES, derbyGarage, upOf, vehicleOk } from './derby.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[<>&]/g, '');
const isEvent = lock => String(lock || '').startsWith('ev_');
const GEM = '💎';

// lo que se gana jugando (también lo muestra la tienda)
export const GEM_EARN = { podio: [3, 2, 1], derby: [3, 2, 1], copa: [10, 6, 4], logro: 5, diario: [5, 6, 7, 8, 10, 12, 15] };
// paquetes con dinero real: listos para cuando haya pasarela de pago
export const GEM_PACKS = [{ n: 80, usd: '0,99' }, { n: 450, usd: '4,99' }, { n: 1000, usd: '9,99', tag: '+10 %' }, { n: 2200, usd: '19,99', tag: '+20 %' }];
// cambiar Gemas por Ecos
const ECO_PACKS = [{ g: 10, e: 400 }, { g: 25, e: 1100 }, { g: 60, e: 3000 }];

export const ui = { tab: 'gratis', from: 'raceMenu' };
const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

export function addGems(sv, n) { if (!sv || !n) return 0; sv.gemas = gemsOf(sv) + n; return n; }

// premio diario: cada día seguido vale más (se reinicia si faltas un día)
export function dailyState(sv) {
  const g = sv.gemasDia || {}, today = dayKey(), yest = dayKey(Date.now() - 864e5);
  const streak = g.ult === today ? g.racha : g.ult === yest ? (g.racha || 0) : 0;
  return { done: g.ult === today, streak, next: GEM_EARN.diario[Math.min(streak, GEM_EARN.diario.length - 1)] };
}
export function claimDaily(sv) {
  const D = dailyState(sv); if (D.done) return 0;
  sv.gemasDia = { ult: dayKey(), racha: D.streak + 1 }; return addGems(sv, D.next);
}

export function renderTienda(ctx) {
  const sv = ctx.save(); if (!sv) return; const G = garageOf(sv), body = $('tiendaBody'), gems = gemsOf(sv);
  $('tiendaGems').innerHTML = `${GEM} <b>${gems}</b> Gemas · ✧ ${sv.ecos || 0} Ecos`;
  const TABS = [['gratis', '🎁 Gemas gratis'], ['karts', '🏎 Karts'], ['piezas', '🛞 Piezas'], ['mejoras', '⚙ Mejoras'], ['estilo', '🎨 Estilo'], ['destruccion', '💥 Destrucción'], ['ecos', '✧ Ecos'], ['paquetes', `${GEM} Paquetes`]];
  $('tiendaTabs').innerHTML = TABS.map(([k, t]) => `<button class="btn alt small${ui.tab === k ? ' sel' : ''}" data-k="${k}">${t}</button>`).join('');
  $('tiendaTabs').querySelectorAll('button').forEach(b => b.onclick = () => { ui.tab = b.dataset.k; renderTienda(ctx); });
  const buy = (price, what, then) => {
    if (gemsOf(sv) < price) { ctx.audio.play('powerFail'); ctx.toast(`Te faltan ${price - gemsOf(sv)} Gemas`); return; }
    sv.gemas = gemsOf(sv) - price; then(); ctx.audio.play('unlock'); ctx.toast(`✔ ${what}`); ctx.write(); renderTienda(ctx);
  };
  const card = (title, sub, price, owned, onBuy, extra = '') => {
    const el = document.createElement('div'); el.className = 'shopCard' + (owned ? ' owned' : '');
    el.innerHTML = `<div><b>${title}</b><small>${sub}</small>${extra}</div>`;
    const b = document.createElement('button'); b.className = 'btn small' + (owned || gemsOf(sv) < price ? ' alt' : '');
    b.textContent = owned ? '✔ Ya es tuyo' : `${GEM} ${price}`; b.disabled = !!owned; b.onclick = onBuy; el.appendChild(b); return el;
  };
  const grid = () => { const g = document.createElement('div'); g.className = 'shopGrid'; body.appendChild(g); return g; };
  const note = t => body.insertAdjacentHTML('beforeend', `<p class="shopNote">${t}</p>`);
  body.innerHTML = '';

  if (ui.tab === 'gratis') {
    const D = dailyState(sv);
    const box = document.createElement('div'); box.className = 'shopDaily';
    box.innerHTML = `<b>🎁 Premio del día</b><small>Entra cada día seguido y vale más: ${GEM_EARN.diario.join(' → ')} Gemas. Racha: <b>${D.streak}</b> ${D.streak === 1 ? 'día' : 'días'}.</small>`;
    const b = document.createElement('button'); b.className = 'btn' + (D.done ? ' alt' : ''); b.disabled = D.done;
    b.textContent = D.done ? '✔ Ya lo recogiste hoy (vuelve mañana)' : `Recoger ${GEM} ${D.next}`;
    b.onclick = () => { const n = claimDaily(sv); if (n) { ctx.audio.play('unlock'); ctx.toast(`${GEM} +${n} Gemas`); ctx.write(); renderTienda(ctx); } };
    box.appendChild(b); body.appendChild(box);
    note(`Más formas de ganar Gemas jugando:<br>🏁 Podio en una carrera: ${GEM_EARN.podio.join(' / ')} · 🏆 Copa: ${GEM_EARN.copa.join(' / ')} · 💥 Podio en Destrucción: ${GEM_EARN.derby.join(' / ')} · 🏅 Cada logro nuevo: ${GEM_EARN.logro}`);
  }
  else if (ui.tab === 'karts') {
    const g = grid();
    for (const K of KARTS) { if (K.event) continue; const own = G.owned.includes(K.id), sec = K.secret && !retoOk(sv, K.secret);
      const price = K.gems || (K.secret ? 60 : gemPrice(K.cost));
      g.appendChild(card(sec ? `🔒 ${K.name}` : K.name, sec ? `Secreto: ${RETOS[K.secret].text}. Con Gemas lo tienes ya.` : K.desc, price, own, () => buy(price, `${K.name} es tuyo`, () => G.owned.push(K.id)),
        `<em>${STATS.map(S => `${S.name.slice(0, 3)} ${K.stats[S.id] > 0 ? '+' : ''}${K.stats[S.id]}`).join(' · ')}</em>`)); }
    note('Los karts de los eventos solo se ganan mientras dura su evento.');
  }
  else if (ui.tab === 'piezas') {
    const K = kartById(G.kart), C = kartCfg(sv, K.id);
    note(`Piezas para tu <b>${esc(K.name)}</b> (cada kart tiene las suyas; cambia de kart en el Taller para comprarle a otro).`);
    for (const cat of Object.keys(PARTS)) { body.insertAdjacentHTML('beforeend', `<h3 class="shopH">${PARTS[cat].icon} ${PARTS[cat].name}</h3>`); const g = grid();
      for (const P of PARTS[cat].list) { if (P.id === 'std' || isEvent(P.lock)) continue; const key = cat + ':' + P.id, price = gemPrice(P.cost, P.gems);
        g.appendChild(card(P.name, P.desc + (P.lock && !retoOk(sv, P.lock) ? ` · 🔒 ${RETOS[P.lock].text} (con Gemas la tienes ya)` : ''), price, C.own.includes(key), () => buy(price, `${P.name} para el ${K.name}`, () => C.own.push(key)))); } }
  }
  else if (ui.tab === 'mejoras') {
    const K = kartById(G.kart), u = G.up[K.id];
    note(`Mejoras del <b>${esc(K.name)}</b>.`); const g = grid();
    for (const S of STATS) { const lv = u[S.id] || 0, cost = UP_COST[lv], price = cost == null ? 0 : gemPrice(cost);
      g.appendChild(card(`${S.icon} ${S.name} · nivel ${lv}/${UP_COST.length}`, S.desc, price, cost == null, () => buy(price, `${S.name} a nivel ${lv + 1}`, () => { u[S.id] = lv + 1; }))); }
  }
  else if (ui.tab === 'estilo') {
    const K = kartById(G.kart), C = kartCfg(sv, K.id);
    body.insertAdjacentHTML('beforeend', `<h3 class="shopH">🎨 Pinturas para tu ${esc(K.name)}</h3>`); let g = grid();
    for (const P of PAINTS) { if (P.id === 'original' || isEvent(P.lock)) continue; const price = gemPrice(P.cost);
      g.appendChild(card(P.name, `<i class="shopSw" style="background:#${P.color.toString(16).padStart(6, '0')}"></i>`, price, C.paints.includes(P.id), () => buy(price, `Pintura ${P.name}`, () => C.paints.push(P.id)))); }
    body.insertAdjacentHTML('beforeend', '<h3 class="shopH">🔥 Estelas del turbo</h3>'); g = grid();
    for (const T of TRAILS) { if (T.cost === 0 || isEvent(T.lock)) continue; const price = gemPrice(T.cost);
      g.appendChild(card(T.name, 'Sirve para todos tus karts.', price, G.trails.includes(T.id), () => buy(price, `Estela ${T.name}`, () => G.trails.push(T.id)))); }
  }
  else if (ui.tab === 'destruccion') {
    const d = derbyGarage(sv); d.owned = d.owned || []; let g = grid();
    for (const V of VEHICLES) { const ok = vehicleOk(sv, V); if (!V.price && !V.lock) continue;
      const price = V.gems || 45; g.appendChild(card(`${V.icon} ${V.name}`, V.desc + (V.lock && !ok ? ` · 🔒 ${V.lock.text} (con Gemas lo tienes ya)` : ''), price, ok, () => buy(price, `${V.name} es tuyo`, () => d.owned.push(V.id)))); }
    body.insertAdjacentHTML('beforeend', '<h3 class="shopH">🔧 Mejoras del vehículo elegido</h3>'); g = grid();
    const vid = ctx.vehicle(), VV = VEHICLES.find(v => v.id === vid) || VEHICLES[0], up = upOf(sv, VV.id);
    UPGRADES.forEach((U, i) => { const lv = up[i], cost = U.cost[lv], price = cost == null ? 0 : gemPrice(cost);
      g.appendChild(card(`${U.icon} ${U.name} · ${lv}/3`, `${VV.name}: ${U.desc}`, price, cost == null, () => buy(price, `${U.name} del ${VV.name} a nivel ${lv + 1}`, () => { const o = d.up[VV.id] = d.up[VV.id] || {}; o[U.id] = lv + 1; }))); });
  }
  else if (ui.tab === 'ecos') {
    const g = grid();
    for (const P of ECO_PACKS) g.appendChild(card(`✧ ${P.e.toLocaleString('es')} Ecos`, 'Para el Taller, la tienda de la aventura y todo lo que se paga con Ecos.', P.g, false, () => buy(P.g, `+${P.e} Ecos`, () => { sv.ecos = (sv.ecos || 0) + P.e; })));
  }
  else if (ui.tab === 'paquetes') {
    note('Paquetes de Gemas con dinero real. <b>Todavía no están a la venta</b>: falta conectar el pago seguro. Mientras tanto, todas las Gemas se ganan jugando.');
    const g = grid();
    for (const P of GEM_PACKS) { const el = document.createElement('div'); el.className = 'shopCard soon'; el.innerHTML = `<div><b>${GEM} ${P.n.toLocaleString('es')} Gemas</b><small>US$ ${P.usd}${P.tag ? ` · <b>${P.tag}</b>` : ''}</small></div><button class="btn small alt" disabled>Pronto</button>`; g.appendChild(el); }
  }
}
