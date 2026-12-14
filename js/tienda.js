// Tienda de Gemas. Monedas = progreso (todo el Taller). Gemas = lo especial: cosas exclusivas que solo se compran con Gemas,
// saltarse los retos de lo secreto y cambiarlas por Monedas. Lo de los eventos sigue siendo solo del evento.
import { KARTS, PARTS, STATS, UP_COST, UP_GEMS, DRIVERS, PAINTS, TRAILS, RETOS, retoOk, garageOf, kartCfg, kartById, gemsOf, gemPrice, gemOwn } from './garage.js';
import { AD, adButton, adsToday, canAd } from './rewards.js';
import { VEHICLES, UPGRADES, derbyGarage, upOf, vehicleOk, vehicleShown, tierOpen, buildVehicle, loadVehicleModelsDone } from './derby.js';
import * as THREE from 'three';
import { thumbInto, preInto, lookSig } from './thumbs.js';
import { makeKart, seatDriver, driverLook, rigWheel } from './race.js';
import { loadPropIds, hasProp } from './props.js';
import { kartPartThumb } from './kartparts.js';
import { preloadParts, partReady, PART_IDS, DERBY_PARTS } from './partmodels.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[<>&]/g, '');
const isEvent = lock => String(lock || '').startsWith('ev_');
const GEM = '<img class="curI" src="assets/ui/gema_s.webp" alt="Gemas">', ECO = '<img class="curI" src="assets/ui/moneda_s.webp" alt="Monedas">';

// ---------- la economía ----------
// Referencia: el 1.º gana de 100 (primera pista) a 220 Monedas (última); 2.º 60 %, 3.º 40 %, 4.º 25 % y del 5.º al 8.º del 18 al 10 %.
// Un jugador medio gana ~50 Monedas por carrera al empezar y ~100 al final (el doble a 5 vueltas). En Poki, un anuncio opcional las duplica.
//  · pieza básica ≈ 8 carreras (400–450) · media ≈ 18–25 (1.100–1.500) · tope ≈ 40–60 (2.400–3.600) · kart ≈ 10–60 carreras
//  · mejoras: 100/200/350/550/800 por estadística y kart (2.000 cada una al máximo)
// Gemas: 1 Gema = 50 Ecos al comprar con Gemas; cambiarlas por Ecos rinde un poco menos (40 a 45) para que convenga gastarlas directo.
// Se ganan despacio y con tope diario, para que tengan valor: ~60 por semana jugando seguido (premio diario + carreras),
// más los premios de los eventos.
export const GEM_EARN = { podio: [2, 1, 0], derby: [2, 1, 0], copa: [8, 5, 3], logro: 3, diario: [3, 3, 4, 4, 5, 6, 10], topeDia: 6 };
export const GEM_PACKS = []; // sin paquetes con dinero real
const ECO_PACKS = [{ g: 10, e: 400 }, { g: 30, e: 1300 }, { g: 80, e: 3600 }];
// al revés: Monedas por Gemas, a propósito caro (100 Monedas por Gema) para que las Gemas sigan siendo especiales
const GEM_BUYS = [{ e: 600, g: 5 }, { e: 1700, g: 15 }, { e: 4500, g: 40 }];
// Gemas ganadas jugando con tope por día (el premio diario y los de eventos no cuentan para el tope)
export function gemsFromPlay(sv, n) {
  const today = dayKey(), h = (sv.gemasHoy = sv.gemasHoy && sv.gemasHoy.d === today ? sv.gemasHoy : { d: today, n: 0 });
  const give = Math.max(0, Math.min(n, GEM_EARN.topeDia - h.n)); h.n += give; return give;
}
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
  $('tiendaGems').innerHTML = `${GEM} <b>${gems}</b> Gemas · ${ECO} <b>${sv.ecos || 0}</b> Monedas`;
  const TABS = [['gratis', '🎁 Gemas gratis'], ['exclusivos', '💎 Exclusivos'], ['secretos', '🔓 Secretos'], ['ecos', '💱 Cambio']]; // Gemas: lo exclusivo, saltar retos y cambiarlas por Monedas (el progreso normal es con Monedas en el Taller)
  if (!TABS.some(t => t[0] === ui.tab)) ui.tab = 'gratis';
  $('tiendaTabs').innerHTML = TABS.map(([k, t]) => `<button class="btn alt small${ui.tab === k ? ' sel' : ''}" data-k="${k}">${t}</button>`).join('');
  $('tiendaTabs').querySelectorAll('button').forEach(b => b.onclick = () => { ui.tab = b.dataset.k; renderTienda(ctx); });
  const buy = (price, what, then) => {
    if (gemsOf(sv) < price) { ctx.audio.play('powerFail'); ctx.toast(`Te faltan ${price - gemsOf(sv)} Gemas`); return; }
    sv.gemas = gemsOf(sv) - price; then(); ctx.audio.play('unlock'); ctx.toast(`✔ ${what}`); ctx.write(); renderTienda(ctx);
  };
  const card = (title, sub, price, owned, onBuy, extra = '', pic = null) => {
    const el = document.createElement('div'); el.className = 'shopCard' + (owned ? ' owned' : '');
    el.innerHTML = `<img class="shopPic${pic && pic.dark ? ' dark' : ''}" alt=""><div class="shopTxt"><b>${title}</b><small>${sub}</small>${extra}</div>`;
    if (pic) showPic(el.querySelector('img'), pic); else el.querySelector('img').remove();
    const b = document.createElement('button'); b.className = 'btn small' + (owned || gemsOf(sv) < price ? ' alt' : '');
    b.innerHTML = owned ? '✔ Ya es tuyo' : `${GEM} ${price}`; b.disabled = !!owned;
    // dos pasos: el primer toque pregunta, el segundo compra (se cancela solo a los 4 s)
    b.onclick = () => { if (b.dataset.ask) { clearTimeout(+b.dataset.ask); onBuy(); return; } b.innerHTML = `¿Comprar? ${GEM} ${price}`; b.classList.add('ask'); ctx.audio.play('uiMove');
      b.dataset.ask = setTimeout(() => { delete b.dataset.ask; b.classList.remove('ask'); b.innerHTML = `${GEM} ${price}`; }, 4000); };
    el.appendChild(b); return el;
  };
  const grid = () => { const g = document.createElement('div'); g.className = 'shopGrid'; body.appendChild(g); return g; };
  const note = t => body.insertAdjacentHTML('beforeend', `<p class="shopNote">${t}</p>`);
  body.innerHTML = '';

  if (ui.tab === 'gratis') {
    note('💎 Las Gemas son para lo especial: cosas <b>exclusivas</b>, desbloquear <b>secretos</b> sin esperar el reto y cambiarlas por <b>Monedas</b>. Las Monedas son para mejorar en el Taller.');
    const D = dailyState(sv);
    const box = document.createElement('div'); box.className = 'shopDaily';
    box.innerHTML = `<b>🎁 Premio del día</b><small>Entra cada día seguido y vale más: ${GEM_EARN.diario.join(' → ')} Gemas. Racha: <b>${D.streak}</b> ${D.streak === 1 ? 'día' : 'días'}.</small>`;
    const b = document.createElement('button'); b.className = 'btn' + (D.done ? ' alt' : ''); b.disabled = D.done;
    b.innerHTML = D.done ? '✔ Ya lo recogiste hoy (vuelve mañana)' : `Recoger ${GEM} ${D.next}`;
    b.onclick = () => { const n = claimDaily(sv); if (n) { ctx.audio.play('unlock'); ctx.toast(`💎 +${n} Gemas`); ctx.write(); renderTienda(ctx); } };
    box.appendChild(b); body.appendChild(box); { const im = document.createElement('img'); im.className = 'shopPic big'; box.prepend(im); showPic(im, { src: 'assets/ui/regalo.webp' }); }
    // anuncios con premio (solo en Poki): el premio del día al doble, y unas Gemas por video con tope diario
    if (!D.done && AD.dobleDiario) { const ab = adButton({ label: `Ver un anuncio: recoger el doble (${D.next * 2} Gemas)`, done: '¡Doble premio!', onReward: () => { const n = claimDaily(sv); if (n) { addGems(sv, n); ctx.audio.play('unlock'); ctx.toast(`💎 +${n * 2} Gemas`); ctx.write(); renderTienda(ctx); } } }); if (ab) b.after(ab); }
    { const A = adsToday(sv, 'gemas'), left = AD.gemasVideoDia - A.n;
      const ab = left > 0 ? adButton({ label: `Ver un anuncio: +${AD.gemasVideo} Gemas (quedan ${left} hoy)`, done: `+${AD.gemasVideo} Gemas`, onReward: () => { A.n++; addGems(sv, AD.gemasVideo); ctx.audio.play('unlock'); ctx.toast(`💎 +${AD.gemasVideo} Gemas`); ctx.write(); setTimeout(() => renderTienda(ctx), 900); } }) : null;
      if (ab || (canAd() && left <= 0)) { const vb = document.createElement('div'); vb.className = 'shopDaily'; vb.innerHTML = `<b>Gemas por video</b><small>${left > 0 ? `Mira un anuncio corto y gana ${AD.gemasVideo} Gemas. Hasta ${AD.gemasVideoDia} por día.` : 'Ya viste los de hoy. Vuelve mañana por más.'}</small>`; if (ab) vb.appendChild(ab); body.appendChild(vb); } }
    note(`Más formas de ganar Gemas jugando (hasta ${GEM_EARN.topeDia} por día):<br>🏁 Carrera: 1.º ${GEM_EARN.podio[0]} · 2.º ${GEM_EARN.podio[1]} · 🏆 Copa: ${GEM_EARN.copa.join(' / ')} · 💥 Destrucción: 1.º ${GEM_EARN.derby[0]} · 2.º ${GEM_EARN.derby[1]} · 🏅 Cada logro nuevo: ${GEM_EARN.logro}<br>🎉 Y los eventos especiales regalan Gemas aparte. Hoy llevas ${(sv.gemasHoy && sv.gemasHoy.d === dayKey() ? sv.gemasHoy.n : 0)} de ${GEM_EARN.topeDia}.`);
  }
  else if (ui.tab === 'exclusivos') { // lo que solo se consigue con Gemas
    const own = gemOwn(sv);
    note('Solo se consiguen con Gemas. Las pinturas y estelas sirven para todos tus karts.');
    body.insertAdjacentHTML('beforeend', '<h3 class="shopH">🏎 Karts legendarios</h3>'); let g = grid();
    for (const K of KARTS) { if (!K.gems || K.secret || K.event) continue;
      g.appendChild(card(K.name, K.desc, K.gems, G.owned.includes(K.id), () => buy(K.gems, `${K.name} es tuyo`, () => G.owned.push(K.id)),
        `<em>${STATS.map(S => `${S.name.slice(0, 3)} ${K.stats[S.id] > 0 ? '+' : ''}${K.stats[S.id]}`).join(' · ')}</em>`, { kart: K.id })); }
    { const K = kartById(G.kart), C = kartCfg(sv, K.id); body.insertAdjacentHTML('beforeend', `<h3 class="shopH">🛞 Piezas legendarias para tu ${esc(K.name)}</h3>`); g = grid();
      for (const cat of Object.keys(PARTS)) for (const P of PARTS[cat].list) { if (!P.gems || P.lock) continue; const key = cat + ':' + P.id;
        g.appendChild(card(P.name, P.desc, P.gems, C.own.includes(key), () => buy(P.gems, `${P.name} para el ${K.name}`, () => C.own.push(key)), '', { part: [cat, P.id] })); } }
    body.insertAdjacentHTML('beforeend', '<h3 class="shopH">🧑‍✈️ Pilotos exclusivos</h3>'); g = grid();
    for (const D of DRIVERS) { if (!D.gems) continue;
      g.appendChild(card(D.name, D.desc, D.gems, own.includes('d:' + D.id), () => buy(D.gems, `${D.name} es tuyo`, () => own.push('d:' + D.id)), '', { driver: D, lib: ctx.lib && ctx.lib(), sv })); }
    note(`⭐ Niveles Máster y Leyenda: en el Taller, cada mejora tiene un 6.º y un 7.º nivel que solo se compran con Gemas (💎 ${UP_GEMS[0]} y 💎 ${UP_GEMS[1]}).`);
    body.insertAdjacentHTML('beforeend', '<h3 class="shopH">🎨 Pinturas exclusivas</h3>'); g = grid();
    for (const P of PAINTS) { if (!P.gems) continue;
      g.appendChild(card(P.name, `<i class="shopSw" style="background:${P.sw || '#' + P.color.toString(16).padStart(6, '0')}"></i> para todos tus karts`, P.gems, own.includes('p:' + P.id), () => buy(P.gems, `Pintura ${P.name}`, () => own.push('p:' + P.id)), '', { kart: G.kart, paint: P.theme ? 'th:' + P.theme : P.color })); }
    body.insertAdjacentHTML('beforeend', '<h3 class="shopH">🔥 Estelas exclusivas</h3>'); g = grid();
    for (const T of TRAILS) { if (!T.gems) continue;
      g.appendChild(card(T.name, 'Sirve para todos tus karts.', T.gems, own.includes('t:' + T.id), () => buy(T.gems, `Estela ${T.name}`, () => own.push('t:' + T.id)), '', { trail: T.color })); }
    note('Pruébalas antes en el Taller: tócalas y mira cómo quedan en tu kart.');
  }
  else if (ui.tab === 'secretos') { // saltarse el reto de lo que se desbloquea jugando
    note('Esto se desbloquea jugando. Con Gemas lo tienes ya, sin esperar el reto.');
    let g = grid(), any = false;
    for (const K of KARTS) { if (!K.secret || K.event || retoOk(sv, K.secret)) continue; any = true; const price = 120;
      g.appendChild(card(`🔒 ${K.name}`, `Secreto: ${RETOS[K.secret].text}.`, price, G.owned.includes(K.id), () => buy(price, `${K.name} es tuyo`, () => G.owned.push(K.id)), '', { kart: K.id, dark: true })); }
    const K = kartById(G.kart), C = kartCfg(sv, K.id);
    for (const cat of Object.keys(PARTS)) for (const P of PARTS[cat].list) { if (!P.lock || isEvent(P.lock) || retoOk(sv, P.lock)) continue; any = true; const key = cat + ':' + P.id, price = gemPrice(P.cost, P.gems);
      g.appendChild(card(`🔒 ${P.name}`, `${P.desc} · ${RETOS[P.lock].text}. Para tu ${esc(K.name)}.`, price, C.own.includes(key), () => buy(price, `${P.name} para el ${K.name}`, () => C.own.push(key)), '', { part: [cat, P.id] })); }
    const d = derbyGarage(sv); d.owned = d.owned || [];
    for (const V of VEHICLES) { if (!V.lock || vehicleOk(sv, V) || !vehicleShown(sv, V)) continue; any = true; const price = V.gems || 80;
      g.appendChild(card(`🔒 ${V.icon} ${V.name}`, `${V.desc} · ${V.lock.text}.`, price, false, () => { if (!tierOpen(sv, V)) { ctx.audio.play('powerFail'); ctx.toast(`🔒 Primero desbloquea un vehículo de Nivel ${V.tier - 1}`); return; } buy(price, `${V.name} es tuyo`, () => d.owned.push(V.id)); }, '', { src: `assets/vehicles/${V.id}.webp` })); }
    if (!any) note('¡Ya desbloqueaste todos los secretos!');
  }
  else if (ui.tab === 'ecos') { // cambio: primero Monedas → Gemas (lo que más se busca), abajo Gemas → Monedas
    body.insertAdjacentHTML('beforeend', '<h3 class="shopH">💎 Cambia tus Monedas por Gemas</h3>'); const g2 = grid();
    GEM_BUYS.forEach((P, i) => { const el = card(`${P.g} Gemas`, `Por ${P.e.toLocaleString('es')} Monedas.`, 0, false, null, '', { src: `assets/ui/gemas_${i + 1}.webp` }), b = el.querySelector('button');
      const lbl = () => `${ECO} ${P.e.toLocaleString('es')}`; b.innerHTML = lbl(); b.className = 'btn small' + ((sv.ecos || 0) >= P.e ? '' : ' alt');
      b.onclick = () => { if ((sv.ecos || 0) < P.e) { ctx.audio.play('powerFail'); ctx.toast(`Te faltan ${P.e - (sv.ecos || 0)} Monedas`); return; }
        if (!b.dataset.ask) { b.dataset.ask = 1; b.innerHTML = `¿Cambiar? ${lbl()}`; b.classList.add('ask'); ctx.audio.play('uiMove'); setTimeout(() => { delete b.dataset.ask; b.classList.remove('ask'); b.innerHTML = lbl(); }, 4000); return; }
        sv.ecos -= P.e; addGems(sv, P.g); ctx.audio.play('unlock'); ctx.toast(`💎 +${P.g} Gemas`); ctx.write(); renderTienda(ctx); };
      g2.appendChild(el); });
    note('Cuesta 100 Monedas cada Gema: las Gemas son para lo especial.');
    body.insertAdjacentHTML('beforeend', '<h3 class="shopH">✧ ¿Te faltan Monedas? Cambia Gemas por Monedas</h3>'); const g = grid();
    ECO_PACKS.forEach((P, i) => g.appendChild(card(`${P.e.toLocaleString('es')} Monedas`, 'Para mejorar en el Taller.', P.g, false, () => buy(P.g, `+${P.e} Monedas`, () => { sv.ecos = (sv.ecos || 0) + P.e; }), '', { src: `assets/ui/monedas_${i + 1}.webp` })));
  }
  /* sin compras con dinero real: en los portales no se permiten */
}

// ---------- lo que se ve en cada tarjeta ----------
const STAT_PART = { vel: ['motor', 'rayo'], acc: ['llantas', 'todoterreno'], giro: ['llantas', 'agarre'], turbo: ['turbo', 'doble'] };
const UP_VIEW = [{ dir: [1.4, 0.45, 0.25], zoom: 1.3 }, { dir: [0.75, 0.6, -1.25], focus: [0, 0, -0.12], zoom: 1.35 }, { dir: [0.75, 0.45, 1.3], focus: [0, -0.05, 0.15], zoom: 1.35 }];
const PART_VIEW = { llantas: { dir: [1, 0.35, 0.5] }, motor: { dir: [0.9, 0.7, 1.1] }, turbo: { dir: [0.7, 0.45, -1.3] } };
const KART_VIEW = { dir: [1, 0.5, 1.25], zoom: 1.05 };
function showPic(img, P) {
  if (P.src) { img.src = P.src; img.classList.add('ok', 'flat'); return; }
  if (P.kart) { const K = KARTS.find(k => k.id === P.kart); if (!K) return; if (preInto(img, `sk:${K.id}:${P.paint ?? ''}`)) return; const go = () => thumbInto(img, `sk:${K.id}:${P.paint ?? ''}:${hasProp(K.model)}`, () => makeKart(K.id, P.paint ?? null).kart, KART_VIEW);
    if (hasProp(K.model)) go(); else loadPropIds([K.model]).then(go, go); return; }
  if (P.part) { const [cat, id] = P.part, pid = (PART_IDS[cat] || {})[id]; if (preInto(img, `kp:${cat}:${id}`)) return; const go = () => thumbInto(img, `kp:${cat}:${id}:${partReady(pid)}`, () => kartPartThumb(cat, id), PART_VIEW[cat]);
    if (!pid || partReady(pid)) go(); else preloadParts([pid]).then(go, go); return; }
  if (P.vehicle) { if (preInto(img, `dv:${P.vehicle.id}:null:${P.up.join('')}`)) return; const go = () => thumbInto(img, `dv:${P.vehicle.id}:null:${P.up.join('')}:${DERBY_PARTS.every(partReady)}`, () => buildVehicle(P.vehicle, null, P.up).root, P.view);
    if (loadVehicleModelsDone() && DERBY_PARTS.every(partReady)) go(); else { img.src = `assets/vehicles/${P.vehicle.id}.webp`; img.classList.add('ok', 'flat'); preloadParts(DERBY_PARTS).then(() => { if (loadVehicleModelsDone()) { img.classList.remove('flat'); go(); } }); } return; }
  if (P.driver) { if (!P.lib) { img.remove(); return; } // el piloto sentado en su kart (el gato en el Bólido, el perro en el Cohete, el robot en el Todoterreno)
    const kid = { gato: 'gatuno', perro: 'cohete', robot: 'tuerca' }[P.driver.look.split('_')[0]] || 'gatuno', K = KARTS.find(k => k.id === kid);
    const hat = (window.__xmasHats ? 'h' : '') + lookSig(P.sv, P.driver); if (preInto(img, 'drv:' + P.driver.id + ':' + hat)) return;
    const go = () => thumbInto(img, 'drv:' + P.driver.id + ':' + hat + ':' + hasProp(K.model), () => { const k = makeKart(kid).kart; rigWheel(seatDriver(k, P.lib, driverLook(P.sv, P.driver.id), true), k, k.userData.wheel); return k; }, { dir: [0.9, 0.55, 1.2], zoom: 1.15 });
    if (hasProp(K.model)) go(); else loadPropIds([K.model]).then(go, go); return; }
  if (P.trail) { thumbInto(img, 'tr:' + P.trail, () => trailModel(P.trail), { dir: [0.3, 0.55, 1], zoom: 1.1 }); return; }
  if (P.ecos) { thumbInto(img, 'ec2:' + P.ecos, () => pileModel('eco', P.ecos * 2 + 1), { dir: [0.6, 0.7, 1], zoom: 1.05 }); return; }
  if (P.gems) { thumbInto(img, 'gm:' + P.gems, () => pileModel('gema', [1, 3, 6, 10][P.gems - 1] || 1), { dir: [0.6, 0.7, 1], zoom: 1.05 }); return; }
}
// estela del turbo: una llama larga del color de la estela, con chispas
export { showPic };
export function trailModel(color) {
  if (color === 'rainbow') color = 0xff7ab8;
  const g = new THREE.Group(), c = new THREE.Color(color), hot = c.clone().lerp(new THREE.Color(0xffffff), 0.55);
  const mat = (col, o) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.3, transparent: true, opacity: o, roughness: 0.4, depthWrite: false });
  for (let k = 0; k < 7; k++) { const t = k / 6, m = new THREE.Mesh(new THREE.SphereGeometry(0.55 * (1 - t * 0.75), 14, 10), mat(k < 2 ? hot : c, 0.95 - t * 0.6)); m.scale.set(1, 0.8, 1.6); m.position.set(Math.sin(t * 5) * 0.18, 0.1 * Math.sin(t * 7), -t * 2.6); g.add(m); }
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4, 16), mat(0xffffff, 0.9)); core.rotation.x = Math.PI / 2; core.position.z = -0.3; g.add(core);
  const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.6, 18), new THREE.MeshStandardMaterial({ color: 0x3a3a46, metalness: 0.8, roughness: 0.3 })); nz.rotation.x = Math.PI / 2; nz.position.z = 0.55; g.add(nz);
  for (let k = 0; k < 14; k++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.06 + Math.random() * 0.05, 0), mat(hot, 1)); s.position.set((Math.random() - 0.5) * 1.4, (Math.random() - 0.3) * 1.0, -0.4 - Math.random() * 2.8); g.add(s); }
  return g;
}
// montoncito de Ecos (cristales celestes) o de Gemas (violetas, talladas)
function pileModel(kind, n) {
  const g = new THREE.Group(), gem = kind === 'gema';
  const geo = gem ? new THREE.OctahedronGeometry(0.5, 0) : new THREE.IcosahedronGeometry(0.42, 0);
  const mat = gem ? new THREE.MeshStandardMaterial({ color: 0xd88aff, emissive: 0x7a2ad8, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.2, flatShading: true })
    : new THREE.MeshStandardMaterial({ color: 0x4ad0ff, emissive: 0x0a5ac8, emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.1, flatShading: true });
  let seed = n * 97; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < n; k++) { const m = new THREE.Mesh(geo, mat), layer = k === 0 ? 0 : Math.floor(Math.sqrt(k)), a = k * 2.4, r = k === 0 ? 0 : 0.45 + layer * 0.32;
    m.position.set(Math.cos(a) * r, Math.max(0, 0.9 - layer * 0.35) * (k === 0 ? 1 : 0.6) + R() * 0.2, Math.sin(a) * r); m.rotation.set(R() * 0.6, R() * 3, R() * 0.6); if (gem) m.scale.set(1, 1.35, 1); g.add(m); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4 + Math.sqrt(n) * 0.45, 0.5 + Math.sqrt(n) * 0.45, 0.15, 28), new THREE.MeshStandardMaterial({ color: 0x2a3a6a, roughness: 0.6 })); base.position.y = -0.45; g.add(base);
  return g;
}
