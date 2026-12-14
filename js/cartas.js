// Cartas coleccionables de Kart Destruction: pilotos, héroes, villanos y karts en cuatro rarezas.
// Se consiguen en sobres de 3; el álbum muestra las que tienes y las que faltan (silueta).
// Las imágenes se dibujan con los modelos 3D del juego (las pide main.js con ctx.art), así una carta nueva sale sola.
import { KARTS, DRIVERS, PARTS, PAINTS, TRAILS, currentEvent } from './garage.js';
import { TRACKS, trackSvg } from './race.js';
import { ARENAS, VEHICLES } from './derby.js';
import { ITEMS } from './raceitems.js';
import { adButton, adsToday, canAd } from './rewards.js';

export const RAR = {
  bronce:   { n: 1, name: 'Bronce',   w: 52, dup: 10 },
  plata:    { n: 2, name: 'Plata',    w: 31, dup: 25 },
  oro:      { n: 3, name: 'Oro',      w: 14, dup: 60 },
  diamante: { n: 4, name: 'Diamante', w: 3,  dup: 150 },
};
const BASE_K = ['velero', 'gatuno', 'cohete', 'tuerca'];
export const SECTIONS = [
  { id: 'pilotos', name: 'Pilotos' }, { id: 'heroes', name: 'Héroes' }, { id: 'villanos', name: 'Villanos' }, { id: 'karts', name: 'Karts' },
  { id: 'destruccion', name: 'Destrucción' }, { id: 'pistas', name: 'Pistas' }, { id: 'piezas', name: 'Piezas' }, { id: 'estilo', name: 'Estilo' },
  { id: 'objetos', name: 'Objetos' }, { id: 'navidad', name: 'Navidad', limited: 'navidad' },
];
const UP = { bronce: 'plata', plata: 'oro', oro: 'diamante', diamante: 'diamante' };
const TRACK_RAR = { puerto: 'bronce', bosque: 'bronce', glaciar: 'bronce', canon: 'plata', cloaca: 'plata', forja: 'plata', vidrio: 'plata', engranajes: 'oro', faroles: 'oro', cumbre: 'oro', circo: 'oro', sombras: 'diamante', ovni: 'diamante', dorada: 'oro', corona: 'diamante' };
const ITEM_RAR = { nitro: 'bronce', bomba: 'bronce', cohete: 'plata', escudo: 'plata', nitro3: 'plata', guiado: 'oro', reloj: 'oro', rayo: 'diamante', estrella: 'diamante' };
const shopRar = (x, cheap) => x.lock ? 'diamante' : x.gems ? 'oro' : (x.cost || 0) <= cheap ? 'bronce' : 'plata';
let LIST = null;
export function cards() {
  if (LIST) return LIST; LIST = [];
  const add = (c) => LIST.push(c);
  const drv = DRIVERS.map(d => ({ d, sec: d.villain ? 'villanos' : d.hero ? 'heroes' : 'pilotos', rar: d.villain ? 'diamante' : d.gems || d.lock ? 'oro' : d.hero ? 'plata' : 'bronce' }));
  for (const x of drv) add({ id: 'd:' + x.d.id, kind: 'driver', ref: x.d.id, sec: x.sec, rar: x.rar, name: x.d.name, desc: x.d.desc });
  for (const k of KARTS) add({ id: 'k:' + k.id, kind: 'kart', ref: k.id, sec: 'karts', rar: k.secret ? 'diamante' : k.gems ? 'oro' : BASE_K.includes(k.id) ? 'bronce' : 'plata', name: k.name, desc: k.desc || '' });
  VEHICLES.forEach((V, i) => add({ id: 'v:' + V.id, kind: 'vehicle', ref: V.id, sec: 'destruccion', rar: V.season ? 'diamante' : i < 3 ? 'bronce' : i < 9 ? 'plata' : i < 14 ? 'oro' : 'diamante', name: V.name, desc: V.desc || '' }));
  ARENAS.forEach((A, i) => add({ id: 'a:' + A.id, kind: 'arena', ref: A.id, sec: 'destruccion', rar: A.season ? 'diamante' : i < 1 ? 'bronce' : i < 3 ? 'plata' : 'oro', name: A.name, desc: A.desc || '', icon: A.id === 'navidad' ? '🎁' : A.icon, sky: A.sky }));
  for (const [id, T] of Object.entries(TRACKS)) if (T && T.p && T.name) add({ id: 't:' + id, kind: 'track', ref: id, sec: 'pistas', rar: TRACK_RAR[id] || 'plata', name: T.name, desc: T.desc || '' });
  for (const [cat, C] of Object.entries(PARTS)) for (const P of C.list) if (P.id !== 'std' && !P.classic) add({ id: `p:${cat}:${P.id}`, kind: 'part', cat, ref: P.id, sec: 'piezas', rar: shopRar(P, 450), name: P.name, desc: P.desc || '', tag: C.name });
  for (const P of PAINTS) if (P.id !== 'original') add({ id: 'pi:' + P.id, kind: 'paint', ref: P.id, color: P.theme ? 'th:' + P.theme : P.color, sec: 'estilo', rar: shopRar(P, 150), name: P.name, desc: '', tag: 'Pintura' });
  for (const T of TRAILS) add({ id: 'e:' + T.id, kind: 'trail', ref: T.id, color: T.color, sec: 'estilo', rar: T.cost === 0 && !T.gems && !T.lock ? 'bronce' : shopRar(T, 300), name: T.name, desc: '', tag: 'Estela' });
  for (const [id, I] of Object.entries(ITEMS)) add({ id: 'o:' + id, kind: 'item', ref: id, sec: 'objetos', rar: ITEM_RAR[id] || 'plata', name: I.name, desc: '', icon: I.icon });
  for (const x of drv) add({ id: 'n:' + x.d.id, kind: 'driver', xmas: true, ref: x.d.id, sec: 'navidad', limited: 'navidad', rar: UP[x.rar], name: x.d.name, desc: 'Edición limitada de Navidad: solo sale en sobres mientras dura el evento.' });
  LIST.forEach((c, i) => c.no = i + 1);
  return LIST;
}
// las de edición limitada solo salen en sobres mientras dura su evento
const inPool = c => !c.limited || currentEvent().id === c.limited;
export const cardById = id => cards().find(c => c.id === id);

// estado guardado: { own: { id: cuántas }, packs: sobres sin abrir, seen: [ids ya vistas en el álbum] }
export function albumOf(sv) {
  if (!sv.cartas) sv.cartas = { own: {}, packs: 3, seen: [] }; // 3 sobres de bienvenida para estrenar el álbum
  const a = sv.cartas; a.own = a.own || {}; a.packs = a.packs || 0; a.seen = a.seen || []; return a;
}
export const PACK_GEMS = 10; // un sobre con Gemas
// premios por completar: cada sección (Gemas y sobres) y el álbum entero (Gemas y la pintura Holográfica).
// Las ediciones limitadas no cuentan para el álbum entero (no sería justo si alguien se perdió el evento).
export function secReward(id) { const n = cards().filter(c => c.sec === id).length; return { gems: id === 'navidad' ? 60 : 15 + Math.round(n * 0.8), packs: 2 }; }
export const FULL_REWARD = { gems: 250 };
export function checkRewards(sv, give) {
  const a = albumOf(sv), got = a.rew = a.rew || [], out = [];
  for (const S of SECTIONS) {
    if (got.includes('s:' + S.id)) continue;
    if (cards().filter(c => c.sec === S.id).every(c => a.own[c.id])) { got.push('s:' + S.id); const r = secReward(S.id); give(r); out.push({ title: S.name, r }); }
  }
  if (!got.includes('full') && cards().filter(c => !c.limited).every(c => a.own[c.id])) {
    got.push('full'); (sv.race = sv.race || {}).albumFull = true; give(FULL_REWARD); out.push({ title: 'Álbum completo', r: FULL_REWARD, full: true });
  }
  return out;
}
function rewardHTML(list) {
  return list.map(x => `<div class="albRew ${x.full ? 'full' : ''}"><b>${x.full ? '🏆' : '✅'} ${x.full ? '<span>¡Álbum completo!</span>' : `<span>¡Sección completa!</span> ${x.title}`}</b>
    <span>💎 +${x.r.gems}</span>${x.r.packs ? ` · <span>🃏 +${x.r.packs} <span>sobres</span></span>` : ''}${x.full ? ' · <span>🎨 <span>Pintura Holográfica para todos tus karts</span></span>' : ''}</div>`).join('');
}
export const ownedCount = sv => cards().filter(c => albumOf(sv).own[c.id]).length;

// abrir un sobre: 3 cartas al azar; la tercera es al menos de Plata
function rollRar(min = 1) {
  const pool = Object.entries(RAR).filter(([, R]) => R.n >= min), tot = pool.reduce((s, [, R]) => s + R.w, 0);
  let x = Math.random() * tot; for (const [id, R] of pool) { if ((x -= R.w) < 0) return id; } return pool[0][0];
}
export function openPack(sv) {
  const a = albumOf(sv); if (a.packs <= 0) return null; a.packs--;
  const out = [];
  for (let i = 0; i < 3; i++) {
    const r = rollRar(i === 2 ? 2 : 1), pool = cards().filter(c => c.rar === r && inPool(c) && !out.some(o => o.card.id === c.id));
    const c = pool[Math.floor(Math.random() * pool.length)], had = a.own[c.id] || 0;
    a.own[c.id] = had + 1; out.push({ card: c, isNew: !had, coins: had ? RAR[c.rar].dup : 0 });
  }
  return out;
}

// ---------- dibujo de una carta ----------
const stars = r => '★'.repeat(RAR[r].n);
export function cardHTML(c, { big = false, missing = false } = {}) {
  if (missing) return `<div class="kcard missing ${big ? 'big' : ''}" data-id="${c.id}"><div class="kcIn"><span class="kcNo">Nº ${c.no}</span><span class="kcQ">?</span></div></div>`;
  const total = cards().length;
  return `<div class="kcard r-${c.rar} ${big ? 'big' : ''}" data-id="${c.id}">
    <div class="kcIn">
      <div class="kcTop"><img class="kcLogo" src="assets/kd/logo_kd.webp" alt=""><span class="kcStars">${stars(c.rar)}</span></div>
      <div class="kcArt"><div class="kcRays"></div><img class="kcImg" alt=""></div>
      <div class="kcPlate">${c.tag ? `<small>${c.tag}</small>` : ''}<span>${c.name}</span></div>${c.limited ? '<div class="kcLtd"><span>Edición limitada</span></div>' : ''}
      <div class="kcFoot"><span class="kcRar"><span>${RAR[c.rar].name}</span></span><span class="kcNum">${c.no}/${total}</span></div>
      <div class="kcShine"></div>${c.rar === 'diamante' ? '<div class="kcHolo"></div><div class="kcSpark"></div>' : ''}
    </div></div>`;
}
// la imagen: pistas (su trazado), arenas y objetos (su ícono) se dibujan aquí; lo 3D lo dibuja main.js
const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
function artInto(ctx, c, root, big) {
  const img = root.querySelector('.kcImg'), art = root.querySelector('.kcArt'); if (!img || !art) return;
  if (c.kind === 'track') { img.remove(); art.insertAdjacentHTML('beforeend', `<div class="kcTrack">${trackSvg(TRACKS[c.ref], 'kcTrk')}</div>`); return; }
  if (c.kind === 'arena' || c.kind === 'item') {
    img.remove(); if (c.sky) art.style.background = `linear-gradient(${hex(c.sky.top)}, ${hex(c.sky.bottom)})`;
    art.insertAdjacentHTML('beforeend', `<div class="kcIcon">${c.icon.replace('🔥🔥🔥', '🔥')}</div>${c.ref === 'nitro3' ? '<b class="kcX3">x3</b>' : ''}`); return;
  }
  ctx.art(c, img, big);
}
// inclinar la carta grande con el dedo o el mouse (y el brillo sigue al dedo)
function tilt(el) {
  const mv = e => { const r = el.getBoundingClientRect(), p = e.touches ? e.touches[0] : e, x = (p.clientX - r.left) / r.width, y = (p.clientY - r.top) / r.height;
    el.style.setProperty('--rx', ((0.5 - y) * 22).toFixed(1) + 'deg'); el.style.setProperty('--ry', ((x - 0.5) * 26).toFixed(1) + 'deg');
    el.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); el.style.setProperty('--my', (y * 100).toFixed(0) + '%'); };
  const out = () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.style.setProperty('--mx', '50%'); el.style.setProperty('--my', '30%'); };
  el.addEventListener('pointermove', mv); el.addEventListener('touchmove', mv, { passive: true }); el.addEventListener('pointerleave', out); out();
}

// ---------- álbum ----------
let sec = 'pilotos', tabX = 0;
export function openAlbum(ctx) {
  closeAlbum();
  const sv = ctx.save, a = albumOf(sv), ov = document.createElement('div'); ov.id = 'albumPanel'; ov.className = 'albumPanel';
  document.body.appendChild(ov);
  const draw = () => {
    const all = cards(), mine = all.filter(c => a.own[c.id]).length;
    ov.innerHTML = `<div class="albHead"><button class="btn alt small" id="albBack">◀ Volver</button>
        <div class="albTitle"><h2>Álbum de cartas</h2><div class="albProg"><i style="width:${(mine / all.length * 100).toFixed(1)}%"></i><b>${mine}/${all.length}</b></div></div>
        <div class="albPackCol"><button class="btn ${a.packs ? '' : 'alt'} albPackBtn" id="albPack"><span class="albPackIc"></span><span>Abrir sobre</span> <b>${a.packs}</b></button>
        <div class="albGet"><span id="albAd"></span><button class="btn alt small" id="albBuy"><span>Comprar sobre</span> · 💎 ${PACK_GEMS}</button></div></div></div>
      ${a.rewNote ? `<div class="albRews">${a.rewNote}</div>` : ''}
      <div class="albTabs" id="albTabs">${SECTIONS.map(S => { const L = all.filter(c => c.sec === S.id), m = L.filter(c => a.own[c.id]).length;
        return `<button class="chipBtn ${S.id === sec ? 'on' : ''}" data-s="${S.id}"><span>${S.name}</span> <small>${m}/${L.length}</small></button>`; }).join('')}</div>
      ${SECTIONS.find(S => S.id === sec).limited ? `<p class="albLtd"><span>${inPool({ limited: SECTIONS.find(S => S.id === sec).limited }) ? 'Edición limitada: estas cartas salen en los sobres solo mientras dura el evento.' : 'Edición limitada: el evento terminó. Volverán a salir la próxima vez.'}</span></p>` : ''}
      <div class="albGrid">${all.filter(c => c.sec === sec).map(c => {
        const n = a.own[c.id] || 0, fresh = n && !a.seen.includes(c.id);
        return `<div class="albSlot">${cardHTML(c, { missing: !n })}${n > 1 ? `<span class="albX">x${n}</span>` : ''}${fresh ? '<span class="albNew">¡Nueva!</span>' : ''}</div>`; }).join('')}</div>`;
    a.rewNote = ''; // el aviso de premio se muestra una sola vez
    ov.querySelector('#albBack').onclick = () => { ctx.audio.play('back'); closeAlbum(); ctx.onClose && ctx.onClose(); };
    // sobre gratis viendo un anuncio (1 por día) y sobre con Gemas (dos toques para confirmar)
    const adD = adsToday(sv, 'sobre'); if (canAd() && adD.n < 1) { const b = adButton({ label: 'Sobre gratis', done: '+1 sobre', onReward: () => { adD.n++; a.packs++; ctx.writeSave(); ctx.audio.play('unlock'); setTimeout(draw, 500); } }); if (b) { b.classList.add('small'); ov.querySelector('#albAd').appendChild(b); } }
    const buy = ov.querySelector('#albBuy'); buy.onclick = () => {
      if (!ctx.spendGems || !ctx.gems || ctx.gems() < PACK_GEMS) { ctx.audio.play('powerFail'); ctx.toast && ctx.toast('💎 No tienes Gemas suficientes'); return; }
      if (buy.dataset.ok !== '1') { buy.dataset.ok = '1'; buy.innerHTML = `<span>¿Seguro? Toca otra vez para pagar</span> 💎 ${PACK_GEMS}`; return; }
      if (ctx.spendGems(PACK_GEMS)) { a.packs++; ctx.writeSave(); ctx.audio.play('unlock'); draw(); } };
    ov.querySelector('#albPack').onclick = () => { if (!a.packs) { ctx.audio.play('powerFail'); ctx.toast && ctx.toast('No tienes sobres. Gana copas, misiones y eventos para conseguir más.'); return; } packShow(ctx, draw); };
    const tb = ov.querySelector('#albTabs'); tb.scrollLeft = tabX; tb.onscroll = () => { tabX = tb.scrollLeft; };
    ov.querySelectorAll('.albTabs button').forEach(b => b.onclick = () => { ctx.audio.play('ui'); sec = b.dataset.s; draw(); });
    ov.querySelectorAll('.albGrid .kcard').forEach(el => {
      const c = cardById(el.dataset.id);
      if (!el.classList.contains('missing')) { artInto(ctx, c, el); if (!a.seen.includes(c.id)) a.seen.push(c.id); }
      el.onclick = () => { ctx.audio.play('ui'); zoom(ctx, c, !!a.own[c.id]); };
    });
    ctx.save && ctx.writeSave();
  };
  draw();
}
export function closeAlbum() { const o = document.getElementById('albumPanel'); if (o) o.remove(); const z = document.getElementById('cardZoom'); if (z) z.remove(); }

// carta en grande, con su descripción
function zoom(ctx, c, own) {
  const z = document.createElement('div'); z.id = 'cardZoom'; z.className = 'cardZoom';
  const n = albumOf(ctx.save).own[c.id] || 0;
  z.innerHTML = `<div class="czBox">${cardHTML(c, { big: true, missing: !own })}
    <div class="czInfo">${own ? `<h3>${c.name}</h3><p>${c.desc}</p><p class="czMeta"><span>${RAR[c.rar].name}</span> · <span>Tienes</span> <b>${n}</b></p>`
      : `<h3>Nº ${c.no}</h3><p><span>Todavía no tienes esta carta.</span></p><p class="czMeta"><span>${RAR[c.rar].name}</span></p>`}
    <button class="btn alt small">◀ Volver</button></div></div>`;
  document.body.appendChild(z);
  const el = z.querySelector('.kcard'); if (own) { artInto(ctx, c, el, true); tilt(el); }
  z.querySelector('.czInfo .btn').onclick = () => { ctx.audio.play('back'); z.remove(); };
  z.onclick = e => { if (e.target === z) z.remove(); };
}

// ---------- abrir un sobre ----------
function packShow(ctx, after) {
  const res = openPack(ctx.save); if (!res) return;
  const coins = res.reduce((s, r) => s + r.coins, 0); if (coins) ctx.addCoins(coins);
  const rews = checkRewards(ctx.save, r => { if (r.gems) ctx.addGems(r.gems); if (r.packs) albumOf(ctx.save).packs += r.packs; });
  albumOf(ctx.save).rewNote = rews.length ? rewardHTML(rews) : '';
  ctx.writeSave();
  const z = document.createElement('div'); z.id = 'cardZoom'; z.className = 'cardZoom packOpen';
  z.innerHTML = `<div class="packStage"><div class="kpack"><img src="assets/kd/logo_kd.webp" alt=""><span>Sobre de cartas</span><small>3</small></div>
    <p class="packHint"><span>Toca el sobre para abrirlo</span></p></div>`;
  document.body.appendChild(z); ctx.audio.play('ui');
  const pk = z.querySelector('.kpack');
  pk.onclick = () => {
    pk.onclick = null; pk.classList.add('rip'); ctx.audio.play('unlock');
    setTimeout(() => {
      const best = res.reduce((m, r) => Math.max(m, RAR[r.card.rar].n), 0);
      z.querySelector('.packStage').innerHTML = `<div class="packCards">${res.map((r, i) => `<div class="pcSlot" data-i="${i}"><div class="pcFlip"><div class="pcBack"><img src="assets/kd/logo_kd.webp" alt=""></div><div class="pcFront">${cardHTML(r.card)}</div></div>
          <div class="pcTag">${r.isNew ? '<b class="pcNew">¡Nueva!</b>' : `<span class="pcDup"><span>Repetida</span> +${r.coins} <span>Monedas</span></span>`}</div></div>`).join('')}</div>
        <p class="packHint"><span>Toca cada carta para darla vuelta</span></p>${rews.length ? `<div class="albRews">${rewardHTML(rews)}</div>` : ''}<div class="packBtns"><button class="btn alt small" id="pkDone">◀ Volver</button>${albumOf(ctx.save).packs ? `<button class="btn" id="pkMore"><span>Abrir otro</span> <b>${albumOf(ctx.save).packs}</b></button>` : ''}</div>`;
      z.querySelectorAll('.pcSlot').forEach(s => { const r = res[+s.dataset.i]; artInto(ctx, r.card, s);
        s.onclick = () => { if (s.classList.contains('open')) return; s.classList.add('open'); ctx.audio.play(RAR[r.card.rar].n >= 3 ? 'unlock' : 'ui'); if (r.card.rar === 'diamante') s.classList.add('wow'); }; });
      if (best >= 4) z.querySelector('.packCards').classList.add('hasDiamond');
      const done = () => { z.remove(); after && after(); };
      z.querySelector('#pkDone').onclick = () => { ctx.audio.play('back'); done(); };
      const m = z.querySelector('#pkMore'); if (m) m.onclick = () => { z.remove(); packShow(ctx, after); };
    }, 650);
  };
}
