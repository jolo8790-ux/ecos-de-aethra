// Taller de karts: karts para comprar, mejoras (velocidad, aceleración, giro, turbo),
// pintura y estela del turbo. Todo se paga con Ecos y queda guardado en la partida.

// hue: rango de tonos de la carrocería que se repinta (en grados); stats: puntos base (-2 … +2)
export const KARTS = [
  { id: 'velero', name: 'Velero del Puerto', model: 'kart', img: 'assets/karts/velero.jpg', cost: 0, hue: [[195, 260]],
    desc: 'El kart del puerto: madera azul, timón y vela. Equilibrado en todo.', stats: { vel: 0, acc: 0, giro: 0, turbo: 0 } },
  // Kart Destruction: los tres del banner (gratis desde el inicio)
  { id: 'gatuno', name: 'Bólido Gatuno', model: 'kart_gato', img: 'assets/karts/gato.jpg', cost: 0, hue: [[190, 245]],
    desc: 'El hot rod azul de Bigotes: motor a la vista y escapes cromados. Vuela en recta, cuesta en las curvas.', stats: { vel: 2, acc: 0, giro: -1, turbo: -1 } },
  { id: 'cohete', name: 'Cohete Perruno', model: 'kart_perro', img: 'assets/karts/perro.jpg', cost: 0, hue: [[345, 360], [0, 14]],
    desc: 'El cohete rojo de Turbo. Su turbo es el más largo de todos, pero frena las curvas.', stats: { vel: 1, acc: -1, giro: -2, turbo: 2 } },
  { id: 'tuerca', name: 'Todoterreno Tuerca', model: 'kart_robot', img: 'assets/karts/robot.jpg', cost: 0, hue: [[38, 62]],
    desc: 'El todoterreno amarillo de Tuerca: arranca al instante y gira cerrado, aunque su punta es baja.', stats: { vel: -2, acc: 2, giro: 1, turbo: -1 } },
  // hot rods especiales: motor a la vista y escapes de verdad
  { id: 'oxido', name: 'Rata Oxidada', model: 'kart_hr_oxido', img: 'assets/karts/oxido.jpg', cost: 1500, thHue: [[18, 110]], thLow: 1, hue: [[55, 110]],
    desc: 'Un hot rod viejo y oxidado con escapes laterales. Duro, arranca fuerte y nunca se rinde.', stats: { vel: 1, acc: 2, giro: 0, turbo: 1 } },
  { id: 'llamarada', name: 'Llamarada', model: 'kart_hr_llamas', img: 'assets/karts/llamarada.jpg', cost: 2000, hue: [[15, 48]],
    desc: 'Negro con llamas y seis escapes que escupen fuego. El más rápido en recta de todos.', stats: { vel: 3, acc: 1, giro: -2, turbo: 1 } },
  { id: 'menta', name: 'Crucero Menta', model: 'kart_hr_menta', img: 'assets/karts/menta.jpg', cost: 2500, hue: [[150, 190]],
    desc: 'Un clásico con aletas y dos escapes enormes atrás. Elegante, veloz y con turbo largo.', stats: { vel: 2, acc: 0, giro: 1, turbo: 2 } },
  { id: 'raiz', name: 'Raíz Veloz', model: 'kart_bosque', img: 'assets/karts/raiz.jpg', cost: 600, hue: [[60, 170]],
    desc: 'Tallado en madera viva del Árboles Gigantes. Arranca rápido y gira muy cerrado.', stats: { vel: -1, acc: 2, giro: 2, turbo: 0 } },
  { id: 'engranaje', name: 'Engranaje Turbo', model: 'kart_engranaje', img: 'assets/karts/engranaje.jpg', cost: 900, hue: [[340, 360], [0, 12]],
    desc: 'Cobre y engranajes de la Ciudad. El más rápido en recta y con el mejor turbo, pero gira peor.', stats: { vel: 2, acc: -1, giro: -1, turbo: 2 } },
  { id: 'cristal', name: 'Cristal de las Ruinas', model: 'kart_ruinas', img: 'assets/karts/cristal.jpg', cost: 1200, hue: [[160, 205]],
    desc: 'Paneles de cristal turquesa y arenisca de las Ruinas Cristalinas. Rápido y ágil.', stats: { vel: 1, acc: 1, giro: 1, turbo: -1 } },
  { id: 'trineo', name: 'Trineo del Glaciar', model: 'kart_glaciar', img: 'assets/karts/trineo.jpg', cost: 1300, hue: [[185, 230]],
    desc: 'Un trineo con motor del Glaciar Helado. Sus derrapes sobre hielo cargan el turbo volando.', stats: { vel: 0, acc: 1, giro: 0, turbo: 3 } },
  { id: 'concha', name: 'Concha de los Arrecifes', model: 'kart_mareth', img: 'assets/karts/concha.jpg', cost: 1400, hue: [[160, 200], [320, 355]],
    desc: 'Caparazón marino con hélice de la ciudad sumergida. El que mejor acelera.', stats: { vel: 0, acc: 3, giro: 1, turbo: -1 } },
  { id: 'obsidiana', name: 'Obsidiana del Volcán', model: 'kart_forja', img: 'assets/karts/obsidiana.jpg', cost: 1800, hue: [[12, 42]],
    desc: 'Forjado en la lava de la Forja. Una bala en recta, pero pesado en las curvas.', stats: { vel: 3, acc: -1, giro: -2, turbo: 1 } },
  { id: 'sombra', name: 'Sombra de la Fortaleza', model: 'kart_ciudadela', img: 'assets/karts/sombra.jpg', cost: 2400, hue: [[255, 300]],
    desc: 'El kart de los villanos de la Fortaleza Oscura. Muy bueno en todo.', stats: { vel: 2, acc: 1, giro: 1, turbo: 1 } },
  // nuevos (modelos de Artlist): con Ecos o con Gemas en la tienda
  { id: 'abisal', name: 'Rape Abisal', model: 'kart_abisal', img: 'assets/karts/abisal.jpg', cost: 2800, gems: 100, hue: [[170, 215]],
    desc: 'Pez de las profundidades con farolito propio. Gira como nadie y acelera ligero.', stats: { vel: 0, acc: 2, giro: 3, turbo: 1 } },
  { id: 'reloj', name: 'Cuerda de Relojería', model: 'kart_reloj', img: 'assets/karts/reloj.jpg', cost: 3000, gems: 120, hue: [[22, 48]],
    desc: 'Latón, engranajes y una llave gigante: cada derrape le da cuerda a su turbo.', stats: { vel: 1, acc: 1, giro: 1, turbo: 3 } },
  { id: 'solar', name: 'Carroza Solar', model: 'kart_solar', img: 'assets/karts/solar.jpg', cost: 3600, gems: 150, thLow: 1, hue: [[18, 50]],
    desc: 'Oro pulido y aletas de sol: el más completo de los karts que se compran.', stats: { vel: 2, acc: 2, giro: 1, turbo: 2 } },
  // legendarios exclusivos de Gemas
  { id: 'fenix', name: 'Fénix de Fuego', model: 'kart_fenix', img: 'assets/karts/fenix.jpg', cost: 0, gems: 160, thHue: [[0, 42]], thLow: 1, hue: [[0, 30]],
    desc: 'Exclusivo: un ave de fuego con alas y plumas de llamas. El turbo sale de sus dos toberas ardientes.', stats: { vel: 3, acc: 1, giro: 2, turbo: 3 } },
  { id: 'nave', name: 'Nave Estelar', model: 'kart_nave', img: 'assets/karts/nave.jpg', cost: 0, gems: 140, hue: [[195, 240]],
    desc: 'Exclusivo: un kart espacial con propulsores de verdad. Turbo de cohete y luces que brillan.', stats: { vel: 3, acc: 2, giro: 1, turbo: 3 } },
  { id: 'tiburon', name: 'Tiburón Turbo', model: 'kart_tiburon', img: 'assets/karts/tiburon.jpg', cost: 0, gems: 120, hue: [[190, 225]],
    desc: 'Exclusivo: muerde el asfalto con su sonrisa de tiburón. Arranca rapidísimo y dobla como si nadara.', stats: { vel: 2, acc: 3, giro: 2, turbo: 1 } },
  // secretos: se ven oscurecidos hasta cumplir su reto (luego se compran)
  { id: 'dragon', name: 'Dragón de Ascuas', model: 'kart_dragon', img: 'assets/karts/dragon.jpg', cost: 1600, hue: [[345, 360], [0, 15]], secret: 'wins5',
    desc: 'Un pequeño dragón con ruedas. Escupe un turbo enorme.', stats: { vel: 2, acc: 1, giro: 0, turbo: 3 } },
  { id: 'espectro', name: 'Espectro del Faro', model: 'kart_espectro', img: 'assets/karts/espectro.jpg', cost: 1600, hue: [[150, 200]], secret: 'five',
    desc: 'El fantasma del viejo farero. Atraviesa las curvas como si no existieran.', stats: { vel: 1, acc: 2, giro: 3, turbo: 0 } },
  { id: 'ecos', name: 'Carro Legendario', model: 'kart_ecos', img: 'assets/karts/ecos.jpg', cost: 3000, hue: [[175, 200]], secret: 'alltracks',
    desc: 'La leyenda: mármol, oro y runas que brillan. El mejor kart que existe.', stats: { vel: 3, acc: 2, giro: 2, turbo: 2 } },
  // de los eventos por tiempo limitado: solo se ganan mientras dura su evento (y después quedan para siempre)
  { id: 'dorado', name: 'Relámpago Dorado', model: 'kart_engranaje', img: 'assets/karts/engranaje.jpg', cost: 0, hue: [[340, 360], [0, 12]], secret: 'ev_oro10', tint: 0xffc83a, event: 'oro',
    desc: 'Edición de la Fiebre del Oro: engranajes bañados en oro. Vuela en recta y su turbo no se acaba.', stats: { vel: 3, acc: 1, giro: 1, turbo: 3 } },
  { id: 'nocturno', name: 'Espectro Nocturno', model: 'kart_espectro', img: 'assets/karts/espectro.jpg', cost: 0, hue: [[150, 200]], secret: 'ev_fantasma10', tint: 0x8a5aff, event: 'fantasma',
    desc: 'Edición de la Noche de Fantasmas: el farero se volvió violeta. Gira como un fantasma.', stats: { vel: 2, acc: 2, giro: 3, turbo: 1 } },
  { id: 'cometa', name: 'Cometa de Plata', model: 'kart_ruinas', img: 'assets/karts/cristal.jpg', cost: 0, hue: [[160, 205]], secret: 'ev_estrella10', tint: 0xeaf2ff, event: 'estrella',
    desc: 'Edición de la Carrera de las Estrellas: cristal plateado que brilla como un cometa.', stats: { vel: 3, acc: 2, giro: 1, turbo: 2 } },
  { id: 'navidad', name: 'Trineo de Regalos', model: 'kart_navidad', img: 'assets/karts/navidad.jpg', cost: 0, hue: [[350, 360], [0, 14]], secret: 'ev_navidad10', event: 'navidad',
    desc: 'Edición de Navidad: bastón de caramelo, acebo, cascabeles y regalos en la cola. Rápido y con mucho turbo.', stats: { vel: 2, acc: 2, giro: 2, turbo: 3 } },
];
// retos para desbloquear (karts secretos, piezas y pilotos)
export const RETOS = {
  album_full: { text: 'Completa el álbum de cartas', ok: r => !!r.albumFull },
  wins1: { text: 'Gana una carrera', ok: r => (r.wins || 0) >= 1 },
  wins3: { text: 'Gana 3 carreras', ok: r => (r.wins || 0) >= 3 },
  wins5: { text: 'Gana 5 carreras', ok: r => (r.wins || 0) >= 5 },
  podium3: { text: 'Sube 3 veces al podio', ok: r => (r.podiums || 0) >= 3 },
  podium8: { text: 'Sube 8 veces al podio', ok: r => (r.podiums || 0) >= 8 },
  races10: { text: 'Termina 10 carreras', ok: r => (r.races || 0) >= 10 },
  five: { text: 'Gana una carrera a 5 vueltas', ok: r => (r.won5 || 0) >= 1 },
  bosque: { text: 'Sube al podio en el Árboles Gigantes', ok: r => !!(r.podiumAt || {}).bosque },
  glaciar: { text: 'Gana en el Glaciar Helado', ok: r => !!(r.wonAt || {}).glaciar },
  canon: { text: 'Gana en el Cañón del Ocaso', ok: r => !!(r.wonAt || {}).canon },
  cloaca: { text: 'Gana en las Cloacas Neblinosas', ok: r => !!(r.wonAt || {}).cloaca },
  forja: { text: 'Gana en el Volcán de las Forjas', ok: r => !!(r.wonAt || {}).forja },
  vidrio: { text: 'Gana en el Espejismo de Vidrio', ok: r => !!(r.wonAt || {}).vidrio },
  engranajes: { text: 'Gana en la Fábrica de Engranajes', ok: r => !!(r.wonAt || {}).engranajes },
  faroles: { text: 'Gana en la Noche de los Faroles', ok: r => !!(r.wonAt || {}).faroles },
  cumbre: { text: 'Gana en la Cumbre de las Nubes', ok: r => !!(r.wonAt || {}).cumbre },
  circo: { text: 'Gana en el Gran Circo', ok: r => !!(r.wonAt || {}).circo },
  sombras: { text: 'Gana en el Reino de las Sombras', ok: r => !!(r.wonAt || {}).sombras },
  alltracks: { text: 'Gana en las tres pistas', ok: r => ['puerto', 'bosque', 'glaciar'].every(t => (r.wonAt || {})[t]) },
  hits10: { text: 'Acierta 10 objetos a tus rivales', ok: r => (r.hits || 0) >= 10 },
};
// ---------- eventos por tiempo limitado ----------
// Cada uno dura 3 días y se repiten en ronda. Cada carrera del evento da fichas (1.º: 3 · 2.º y 3.º: 2 · los demás: 1)
// y con 3, 6 y 10 fichas se ganan sus premios exclusivos. Las fichas de cada evento se guardan para la próxima vez que vuelva.
export const EVENTS = [
  { id: 'neon', name: 'Noche de Neón', icon: '🌈', tracks: ['faroles', 'circo', 'ovni'], rule: 'Solo salen nitros, cohetes y estrellas.',
    items: { nitro: 1, nitro3: 1, cohete: 1, guiado: 1, estrella: 2 }, prizes: [[3, 'trail', 'neon'], [6, 'paint', 'neon'], [8, 'gems', 12], [10, 'driver', 'kael_neon']] },
  { id: 'oro', name: 'Fiebre del Oro', icon: '🪙', tracks: ['vidrio', 'canon', 'engranajes'], rule: 'Todas las cajas son doradas y las Monedas valen el doble.',
    allGold: true, ecos2: true, prizes: [[3, 'paint', 'oro24'], [6, 'part', 'turbo:dorado'], [8, 'gems', 12], [10, 'kart', 'dorado']] },
  { id: 'tormenta', name: 'Gran Tormenta', icon: '⚡', tracks: ['puerto', 'cumbre', 'glaciar'], rule: 'Llueven rayos: salen en muchas cajas. ¡Guarda la burbuja!',
    items: { rayo: 4, nitro: 1, escudo: 1.5, bomba: 1, cohete: 1 }, prizes: [[3, 'trail', 'electrica'], [6, 'part', 'llantas:tormenta'], [8, 'gems', 12], [10, 'driver', 'marta_tormenta']] },
  { id: 'fantasma', name: 'Noche de Fantasmas', icon: '👻', tracks: ['sombras', 'faroles', 'cloaca'], rule: 'Rivales más rápidos y muchos relojes que frenan el tiempo.',
    cpuSkill: 1.06, items: { reloj: 3, nitro: 1, nitro3: 1, bomba: 1, cohete: 1, guiado: 1, escudo: 1 }, prizes: [[3, 'paint', 'fantasma'], [6, 'part', 'motor:espectral'], [8, 'gems', 12], [10, 'kart', 'nocturno']] },
  { id: 'fuego', name: 'Festival de Fuego', icon: '🔥', tracks: ['forja', 'canon', 'cloaca'], rule: 'Solo salen bombas, cohetes y estrellas.',
    items: { bomba: 2, cohete: 2, guiado: 1, estrella: 1.5 }, prizes: [[3, 'trail', 'lava'], [6, 'paint', 'magma'], [8, 'gems', 12], [10, 'driver', 'tomas_oro']] },
  { id: 'estrella', name: 'Carrera de las Estrellas', icon: '⭐', tracks: ['ovni', 'cumbre', 'circo'], rule: 'Las estrellas salen en casi todas las cajas.',
    items: { estrella: 5, nitro: 1, nitro3: 1, rayo: 1 }, prizes: [[3, 'trail', 'cometa'], [6, 'part', 'turbo:cosmico'], [8, 'gems', 12], [10, 'kart', 'cometa']] },
];
// eventos de ocasiones especiales: tienen fechas fijas y, mientras duran, reemplazan a la ronda de 3 días.
// Premios extra: 'gems' (Gemas de regalo), 'vehicle' (vehículo de Destrucción) y 'trophy' (trofeo para la vitrina).
export const SPECIAL_EVENTS = [
  { id: 'lanzamiento', name: 'Gran Lanzamiento', icon: '🚀', special: true, from: [2026, 12, 1], to: [2026, 12, 8], tracks: ['puerto', 'bosque', 'canon'],
    rule: '¡Celebramos el estreno! Los Monedas valen el doble y cada carrera da una ficha más.', ecos2: true, bonusPts: 1,
    prizes: [[4, 'gems', 15], [8, 'paint', 'estreno'], [12, 'trail', 'confeti'], [16, 'trophy', 'lanzamiento']] },
  { id: 'navidad', name: 'Navidad en el Desguace', icon: '🎄', special: true, yearly: true, from: [0, 12, 9], to: [0, 1, 6], tracks: ['glaciar', 'cumbre', 'faroles'],
    rule: 'Cajas de regalo con nitros y estrellas, nieve en las pistas y en la Destrucción se abre la Aldea Navideña.', snow: true, items: { nitro: 2, nitro3: 1.5, estrella: 1.5, escudo: 1, bomba: 1, cohete: 1 },
    prizes: [[4, 'trail', 'nieve'], [8, 'paint', 'navidad'], [12, 'gems', 25], [16, 'kart', 'navidad'], [22, 'vehicle', 'jengibre'], [28, 'trophy', 'navidad']] },
];
const dayOf = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 864e5);
export function specialEvent(now = Date.now()) {
  const day = Math.floor((now - 3 * 36e5) / 864e5), Y = new Date(now).getUTCFullYear(); // las fechas cambian a medianoche de Paraguay/Argentina (UTC-3)
  for (const E of SPECIAL_EVENTS) {
    const spans = E.yearly ? [Y - 1, Y].map(y => [dayOf(y + (E.from[1] > E.to[1] ? 0 : 0), E.from[1], E.from[2]), dayOf(E.from[1] > E.to[1] ? y + 1 : y, E.to[1], E.to[2])]) : [[dayOf(...E.from), dayOf(...E.to)]];
    for (const [a, b] of spans) if (day >= a && day <= b) return { ...E, ends: (b + 1) * 864e5 + 3 * 36e5 };
  }
  return null;
}
const EV_DAYS = 3, EV_EPOCH = 20770; // día (desde 1970) en que empezó la primera ronda
export function currentEvent(now = Date.now()) {
  const sp = specialEvent(now); if (sp) return { ...sp, next: EVENTS[0] };
  const day = Math.floor(now / 864e5), k = Math.floor((day - EV_EPOCH) / EV_DAYS), E = EVENTS[((k % EVENTS.length) + EVENTS.length) % EVENTS.length];
  return { ...E, ends: (EV_EPOCH + (k + 1) * EV_DAYS) * 864e5, next: EVENTS[(((k + 1) % EVENTS.length) + EVENTS.length) % EVENTS.length] };
}
export const evPoints = (sv, id) => (((sv && sv.race) || {}).evPts || {})[id] || 0;
for (const E of [...EVENTS, ...SPECIAL_EVENTS]) for (const [n] of E.prizes) RETOS[`ev_${E.id}${n}`] = { text: `Evento «${E.name}»: consigue ${n} fichas (solo mientras dura el evento)`, ok: r => ((r.evPts || {})[E.id] || 0) >= n };
export const retoOk = (sv, id) => !id || !!(RETOS[id] && RETOS[id].ok((sv && sv.race) || {}));
// piezas: cada una suma puntos a las estadísticas y cambia algo que se ve o se oye
export const PARTS = {
  llantas: { icon: '🛞', name: 'Llantas', list: [
    { id: 'std', name: 'Estándar', desc: 'Las de fábrica.', cost: 0, add: {}, spark: 0x6ad0ff },
    { id: 'agarre', name: 'Agarre', desc: '+2 giro. Rozar las barandas casi no te frena. Chispas verdes.', cost: 400, add: { giro: 2 }, perk: { wall: 0.35 }, spark: 0x7aff6a },
    { id: 'todoterreno', name: 'Todoterreno', desc: '+2 aceleración. El barro, el agua y las trampas te frenan la mitad. Chispas doradas.', cost: 450, add: { acc: 2 }, perk: { trap: 0.5 }, spark: 0xffd24a },
    { id: 'hielo', name: 'Clavos de hielo', desc: '+2 giro y +1 aceleración. No patinas en el hielo ni en el vidrio. Chispas de escarcha.', cost: 900, add: { giro: 2, acc: 1 }, perk: { slide: 0.35, wall: 0.6 }, spark: 0xd8f4ff, lock: 'glaciar' },
    { id: 'tormenta', name: 'Llantas de tormenta', desc: 'Evento: +2 giro y +2 aceleración. El derrape carga un 20 % más rápido. Chispas eléctricas.', cost: 0, add: { giro: 2, acc: 2 }, perk: { mini: 1.2, wall: 0.6 }, spark: 0x9ad8ff, lock: 'ev_tormenta6' },
    { id: 'oro', name: 'Llantas de oro', desc: '+2 giro y +2 aceleración. Las barandas no te frenan y el derrape carga un 20 % más rápido. Chispas doradas.', cost: 1700, add: { giro: 2, acc: 2 }, perk: { wall: 0.3, mini: 1.2 }, spark: 0xffd24a },
    { id: 'neon', name: 'Llantas de neón', desc: '+3 giro y +1 aceleración. No patinas nunca y el derrape carga un 25 % más rápido. Chispas rosas.', cost: 2000, gems: 40, add: { giro: 3, acc: 1 }, perk: { slide: 0.3, mini: 1.25, wall: 0.5 }, spark: 0xff5ad8 },
    { id: 'diamante', name: 'Llantas de diamante', desc: 'Exclusivas: +3 giro y +2 aceleración. No patinas nunca y las barandas no te frenan. Chispas de cristal.', cost: 0, gems: 45, add: { giro: 3, acc: 2 }, perk: { slide: 0.3, wall: 0.3, mini: 1.25 }, spark: 0xbff6ff },
    { id: 'magma', name: 'Llantas de magma', desc: 'Exclusivas: +2 giro, +2 aceleración y +1 turbo. El derrape carga un 35 % más rápido y las trampas casi no te frenan. Chispas de lava.', cost: 0, gems: 50, add: { giro: 2, acc: 2, turbo: 1 }, perk: { mini: 1.35, trap: 0.5, wall: 0.4 }, spark: 0xff4a10 },
    { id: 'garras', name: 'Garras de dragón', desc: '+3 giro y +1 turbo. El derrape carga un 30 % más rápido y las barandas no te frenan. Chispas de fuego.', cost: 1400, add: { giro: 3, turbo: 1 }, perk: { mini: 1.3, wall: 0.3, trap: 0.7 }, spark: 0xff7030, lock: 'podium8' },
    // juego clásico: solo para los karts de ruedas de fábrica con banda blanca (Rusty Rat, Mint Cruiser); se cambia el color del rin
    { id: 'cl_cromo', classic: true, name: 'Rin cromado', desc: '+2 giro. Rozar las barandas casi no te frena. Chispas verdes.', cost: 400, add: { giro: 2 }, perk: { wall: 0.35 }, spark: 0x7aff6a },
    { id: 'cl_oro', classic: true, name: 'Rin dorado', desc: '+2 aceleración. El barro, el agua y las trampas te frenan la mitad. Chispas doradas.', cost: 450, add: { acc: 2 }, perk: { trap: 0.5 }, spark: 0xffd24a },
    { id: 'cl_negro', classic: true, name: 'Rin negro mate', desc: '+2 giro y +1 aceleración. No patinas en el hielo ni en el vidrio. Chispas de escarcha.', cost: 900, add: { giro: 2, acc: 1 }, perk: { slide: 0.35, wall: 0.6 }, spark: 0xd8f4ff },
    { id: 'cl_fuego', classic: true, name: 'Rin de fuego', desc: '+3 giro y +1 turbo. El derrape carga un 30 % más rápido y las barandas no te frenan. Chispas de fuego.', cost: 1400, add: { giro: 3, turbo: 1 }, perk: { mini: 1.3, wall: 0.3, trap: 0.7 }, spark: 0xff7030 },
    { id: 'cl_neon', classic: true, name: 'Rin de neón', desc: '+3 giro y +1 aceleración. No patinas nunca y el derrape carga un 25 % más rápido. Chispas rosas.', cost: 2000, add: { giro: 3, acc: 1 }, perk: { slide: 0.3, mini: 1.25, wall: 0.5 }, spark: 0xff5ad8 },
    { id: 'cl_pintada', classic: true, name: 'Gomas pintadas', desc: '+2 aceleración y +1 giro. El barro y las trampas te frenan menos. Chispas rojas.', cost: 800, add: { acc: 2, giro: 1 }, perk: { trap: 0.6 }, spark: 0xff4a4a },
    { id: 'cl_rayos', classic: true, name: 'Rayos antiguos', desc: '+2 giro y +1 aceleración. Rozar las barandas casi no te frena y el derrape carga un 15 % más rápido. Chispas plateadas.', cost: 1100, add: { giro: 2, acc: 1 }, perk: { wall: 0.4, mini: 1.15 }, spark: 0xe8eef6 },
    { id: 'cl_marca', classic: true, name: 'Gomas de marca', desc: '+2 giro y +2 aceleración. Las barandas casi no te frenan y el derrape carga un 20 % más rápido. Chispas blancas.', cost: 1600, add: { giro: 2, acc: 2 }, perk: { wall: 0.35, mini: 1.2 }, spark: 0xffffff },
  ] },
  motor: { icon: '⚙', name: 'Motor', list: [
    { id: 'std', name: 'Estándar', desc: 'El de fábrica.', cost: 0, add: {}, sound: 1 },
    { id: 'vapor', name: 'Caldera de vapor', desc: '+2 velocidad. Recupera la velocidad más rápido tras un golpe. Suena grave.', cost: 450, add: { vel: 2 }, perk: { push: 1.35 }, sound: 0.8 },
    { id: 'rayo', name: 'Motor de rayo', desc: '+2 velocidad y +1 aceleración. Recupera la velocidad mucho más rápido. Zumba agudo.', cost: 1100, add: { vel: 2, acc: 1 }, perk: { push: 1.6 }, sound: 1.35 },
    { id: 'lava', name: 'Corazón de lava', desc: '+3 velocidad. Los objetos te hacen girar menos tiempo. Ruge.', cost: 1500, add: { vel: 3 }, perk: { hit: 0.6, push: 1.3 }, sound: 0.65, lock: 'wins3' },
    { id: 'eco', name: 'Motor del Tesoro', desc: '+3 velocidad y +2 aceleración. Aguanta los golpes y se recupera al instante. Canta.', cost: 2600, add: { vel: 3, acc: 2 }, perk: { hit: 0.6, push: 1.8 }, sound: 1.6, lock: 'alltracks' },
    { id: 'solar', name: 'Motor solar', desc: '+3 velocidad y +1 aceleración. Recupera la velocidad muy rápido tras un golpe. Brilla.', cost: 1900, add: { vel: 3, acc: 1 }, perk: { push: 1.6 }, sound: 1.2 },
    { id: 'cuantico', name: 'Motor cuántico', desc: '+4 velocidad y +2 aceleración. Los golpes casi no te frenan y te recuperas al instante. Vibra.', cost: 3200, gems: 60, add: { vel: 4, acc: 2 }, perk: { hit: 0.5, push: 2 }, sound: 1.75 },
    { id: 'estelar', name: 'Motor estelar', desc: 'Exclusivo: +4 velocidad, +1 aceleración y +1 giro. Te recuperas al instante y las trampas casi no te frenan. Suena a nave.', cost: 0, gems: 55, add: { vel: 4, acc: 1, giro: 1 }, perk: { push: 1.9, trap: 0.5 }, sound: 1.5 },
    { id: 'dragon', name: 'Corazón de dragón', desc: 'Exclusivo: +5 velocidad y +1 aceleración. El motor más rápido; los golpes casi no te frenan. Ruge como un dragón.', cost: 0, gems: 65, add: { vel: 5, acc: 1 }, perk: { hit: 0.5, push: 1.8 }, sound: 0.55 },
    { id: 'espectral', name: 'Motor espectral', desc: 'Evento: +2 aceleración, +1 velocidad y +1 giro. Las trampas casi no te frenan. Susurra.', cost: 0, add: { acc: 2, vel: 1, giro: 1 }, perk: { trap: 0.4, push: 1.4 }, sound: 1.9, lock: 'ev_fantasma6' },
  ] },
  turbo: { icon: '🔥', name: 'Turbo', list: [
    { id: 'std', name: 'Estándar', desc: 'El de fábrica.', cost: 0, add: {}, flame: 1 },
    { id: 'doble', name: 'Doble escape', desc: '+2 turbo. Las placas de impulso te lanzan más lejos. Llamas más largas.', cost: 450, add: { turbo: 2 }, perk: { pad: 1.3 }, flame: 1.3 },
    { id: 'cristal', name: 'Turbo de cristal', desc: '+3 turbo. Placas de impulso y turbos mucho más largos. Llamas enormes.', cost: 1100, add: { turbo: 3 }, perk: { pad: 1.5 }, flame: 1.6 },
    { id: 'nitro', name: 'Nitro infinito', desc: '+4 turbo y +1 velocidad. Cada turbo va más rápido. Un cohete.', cost: 2000, add: { turbo: 4, vel: 1 }, perk: { pad: 1.6, kick: 1.06 }, flame: 2, lock: 'five' },
    { id: 'plasma', name: 'Turbo de plasma', desc: '+4 turbo. Placas de impulso larguísimas y cada turbo va más rápido. Llamas celestes.', cost: 2400, add: { turbo: 4 }, perk: { pad: 1.7, kick: 1.05 }, flame: 1.9 },
    { id: 'arcoiris', name: 'Turbo arcoíris', desc: '+5 turbo y +1 velocidad. El turbo más potente que existe. Llamas de colores.', cost: 3600, gems: 60, add: { turbo: 5, vel: 1 }, perk: { pad: 1.8, kick: 1.08 }, flame: 2.4 },
    { id: 'supernova', name: 'Turbo supernova', desc: 'Exclusivo: +5 turbo y +1 aceleración. Placas de impulso larguísimas y cada turbo va más rápido. Llamas blancas.', cost: 0, gems: 60, add: { turbo: 5, acc: 1 }, perk: { pad: 1.8, kick: 1.07 }, flame: 2.3 },
    { id: 'agujero', name: 'Turbo agujero negro', desc: 'Exclusivo: +6 turbo. El turbo más fuerte del juego: cada turbo te lanza como un cohete. Llamas violetas.', cost: 0, gems: 70, add: { turbo: 6 }, perk: { pad: 2, kick: 1.1 }, flame: 2.6 },
    { id: 'dorado', name: 'Turbo dorado', desc: 'Evento: +3 turbo y +1 velocidad. Placas de impulso más largas. Llamas de oro.', cost: 0, add: { turbo: 3, vel: 1 }, perk: { pad: 1.5, kick: 1.03 }, flame: 1.8, lock: 'ev_oro6' },
    { id: 'cosmico', name: 'Turbo cósmico', desc: 'Evento: +4 turbo y +1 aceleración. Cada turbo va más rápido. Polvo de estrellas.', cost: 0, add: { turbo: 4, acc: 1 }, perk: { pad: 1.6, kick: 1.06 }, flame: 2.2, lock: 'ev_estrella6' },
  ] },
};
export const CLASSIC_KARTS = new Set(['oxido', 'menta']); // ruedas fundidas con la carrocería: solo aceptan el juego clásico
export const partFits = (cat, P, kartId) => cat !== 'llantas' || P.id === 'std' || !!P.classic === CLASSIC_KARTS.has(kartId);
export const partOf = (sv, cat, kartId) => { const g = garageOf(sv), L = PARTS[cat].list, k = kartId || g.kart, P = kartCfg(sv, k).parts, f = L.find(p => p.id === P[cat]); return f && partFits(cat, f, k) ? f : L[0]; };
export const STATS = [
  { id: 'vel', icon: '💨', name: 'Velocidad', desc: 'Velocidad máxima' },
  { id: 'acc', icon: '⚡', name: 'Aceleración', desc: 'Qué tan rápido arranca' },
  { id: 'giro', icon: '↪', name: 'Giro', desc: 'Curvas más cerradas' },
  { id: 'turbo', icon: '🔥', name: 'Turbo', desc: 'El derrape carga antes y el turbo dura más' },
];
export const UP_COST = [100, 200, 350, 550, 800];
export const UP_GEMS = [15, 30]; // niveles 6 (Máster) y 7 (Leyenda): solo con Gemas, por estadística y por kart // por estadística y por kart: 2.000 Ecos para llevar una al máximo
export const paintVal = P => P ? (P.theme ? 'th:' + P.theme : P.color) : null; // lo que se le pasa al kart: un color o un diseño
export const PAINTS = [
  { id: 'original', name: 'Original', color: null, cost: 0 },
  { id: 'rojo', name: 'Rojo', color: 0xe8483c, cost: 150 }, { id: 'verde', name: 'Verde', color: 0x4ac85a, cost: 150 },
  { id: 'dorado', name: 'Dorado', color: 0xffc83a, cost: 150 }, { id: 'violeta', name: 'Violeta', color: 0x9a5aff, cost: 150 },
  { id: 'rosa', name: 'Rosa', color: 0xff7ab8, cost: 150 }, { id: 'turquesa', name: 'Turquesa', color: 0x2ad0c0, cost: 150 },
  { id: 'azul', name: 'Azul', color: 0x3a7aff, cost: 150 }, { id: 'blanco', name: 'Blanco', color: 0xf4f2ee, cost: 220 }, { id: 'negro', name: 'Noche', color: 0x2a2a3a, cost: 220 },
  // temáticas: un diseño sobre la carrocería (se ajusta al largo y alto de cada kart)
  { id: 'th_llamas', name: 'Llamas', theme: 'llamas', color: 0xff7a1a, sw: 'linear-gradient(100deg,#15151c 38%,#e8301a 48%,#ff9a2a 62%,#ffe35a)', cost: 700 },
  { id: 'th_carreras', name: 'Franjas de carrera', theme: 'carreras', color: 0x1f4fd0, sw: 'linear-gradient(90deg,#1f4fd0 30%,#fff 30%,#fff 44%,#1f4fd0 44%,#1f4fd0 56%,#fff 56%,#fff 70%,#1f4fd0 70%)', cost: 600 },
  { id: 'th_ajedrez', name: 'Bandera a cuadros', theme: 'ajedrez', color: 0xf2f2f2, sw: 'repeating-conic-gradient(#111 0 25%,#f2f2f2 0 50%) 0 0/50% 50%', cost: 650 },
  { id: 'th_camuflaje', name: 'Camuflaje', theme: 'camuflaje', color: 0x5a6a3a, sw: 'radial-gradient(circle at 30% 30%,#36421f 22%,transparent 23%),radial-gradient(circle at 70% 65%,#7a6040 20%,transparent 21%),#5c6b38', cost: 650 },
  { id: 'th_relampago', name: 'Relámpago', theme: 'relampago', color: 0x1f3f9a, sw: 'linear-gradient(160deg,#14306e 45%,#ffd820 45%,#ffd820 55%,#2a5ad8 55%)', cost: 800 },
  { id: 'th_retro', name: 'Dos tonos retro', theme: 'retro', color: 0x2ac7b5, sw: 'linear-gradient(180deg,#f7eed2 48%,#fff 48%,#fff 54%,#1ab8a8 54%)', cost: 550 },
  { id: 'th_nebulosa', name: 'Nebulosa', theme: 'nebulosa', color: 0x3a1a7a, sw: 'radial-gradient(circle at 70% 30%,#fff 2%,transparent 3%),radial-gradient(circle at 30% 70%,#1a8ad8 0,transparent 45%),radial-gradient(circle at 60% 50%,#7a1a9a 0,transparent 60%),#120a30', cost: 0, gems: 30 },
  // exclusivas: solo con Gemas (y sirven para todos tus karts)
  { id: 'cromo', name: 'Cromo', color: 0xcfd8e4, cost: 0, gems: 20 }, { id: 'perla', name: 'Perla', color: 0xfff1e0, cost: 0, gems: 20 }, { id: 'galaxia', name: 'Galaxia', color: 0x4a2aa8, cost: 0, gems: 25 }, { id: 'caramelo', name: 'Caramelo', color: 0xff3a6a, cost: 0, gems: 25 },
  // de eventos
  { id: 'estreno', name: 'Estreno', color: 0x8a4aff, cost: 0, lock: 'ev_lanzamiento8' }, { id: 'navidad', name: 'Navidad', color: 0xd8202a, cost: 0, lock: 'ev_navidad8' },
  { id: 'neon', name: 'Neón', color: 0x39ff88, cost: 0, lock: 'ev_neon6' }, { id: 'oro24', name: 'Oro de 24', color: 0xffb800, cost: 0, lock: 'ev_oro3' },
  { id: 'fantasma', name: 'Fantasma', color: 0xcfeeff, cost: 0, lock: 'ev_fantasma3' }, { id: 'magma', name: 'Magma', color: 0xff4a10, cost: 0, lock: 'ev_fuego6' },
  { id: 'coleccion', name: 'Holográfica', color: 0xc8a8ff, cost: 0, lock: 'album_full' }, // premio por completar el álbum de cartas
];
export const TRAILS = [
  { id: 'fuego', name: 'Fuego', color: 0xffa040, cost: 0 },
  { id: 'hielo', name: 'Hielo', color: 0x6ad0ff, cost: 300 },
  { id: 'veneno', name: 'Veneno', color: 0x7aff6a, cost: 300 },
  { id: 'dorada', name: 'Dorada', color: 0xffe070, cost: 450 },
  { id: 'arcoiris', name: 'Arcoíris', color: 'rainbow', cost: 650 },
  // exclusivas: solo con Gemas
  { id: 'plasma', name: 'Plasma', color: 0x40fff0, cost: 0, gems: 30 }, { id: 'sakura', name: 'Sakura', color: 0xffa6d0, cost: 0, gems: 30 }, { id: 'supernova', name: 'Supernova', color: 0xfffbe8, cost: 0, gems: 40 },
  // de eventos
  { id: 'confeti', name: 'Confeti', color: 'rainbow', cost: 0, lock: 'ev_lanzamiento12' }, { id: 'nieve', name: 'Nieve', color: 0xf4fbff, cost: 0, lock: 'ev_navidad4' },
  { id: 'neon', name: 'Neón', color: 0xff3af0, cost: 0, lock: 'ev_neon3' }, { id: 'electrica', name: 'Eléctrica', color: 0x9ad8ff, cost: 0, lock: 'ev_tormenta3' },
  { id: 'lava', name: 'Lava', color: 0xff4010, cost: 0, lock: 'ev_fuego3' }, { id: 'cometa', name: 'Cometa', color: 0xfff6c0, cost: 0, lock: 'ev_estrella3' },
];

export function garageOf(sv) {
  const g = sv.garage = sv.garage || {};
  g.kart = g.kart || 'gatuno'; g.driver = (!g.driver || g.driver === 'hero') ? 'gato' : g.driver; g.owned = g.owned || ['velero']; // Kart Destruction: se empieza con Bigotes y su Bólido
  for (const id of ['gatuno', 'cohete', 'tuerca']) if (!g.owned.includes(id)) g.owned.push(id); // Kart Destruction: los del banner vienen de regalo
  g.up = g.up || {}; for (const k of KARTS) g.up[k.id] = g.up[k.id] || { vel: 0, acc: 0, giro: 0, turbo: 0 };
  g.trail = g.trail || 'fuego'; g.trails = g.trails || ['fuego'];
  // cada kart tiene su ficha: piezas puestas, piezas compradas y pintura (lo que se le hace a uno no pasa a los demás)
  g.kc = g.kc || {};
  if (!g.kcMig) { // partidas de antes: lo que había (que servía para todos) queda en el kart que se estaba usando
    const d = Object.getOwnPropertyDescriptor;
    g.kc[g.kart] = { parts: (!d(g, 'parts') || !d(g, 'parts').get) && g.parts || newCfg().parts, own: g.ownParts || newCfg().own, paint: (d(g, 'paint') && !d(g, 'paint').get && g.paint) || 'original', paints: g.paints || ['original'] };
    for (const k of ['parts', 'ownParts', 'paint', 'paints']) if (d(g, k) && !d(g, k).get) delete g[k];
    g.kcMig = 1;
  }
  if (!Object.getOwnPropertyDescriptor(g, 'parts')) { // atajos al kart en uso (no se guardan: los datos viven en g.kc)
    const cfg = () => g.kc[g.kart] || (g.kc[g.kart] = newCfg());
    Object.defineProperty(g, 'parts', { get: () => cfg().parts, set: v => { cfg().parts = v; }, enumerable: false, configurable: true });
    Object.defineProperty(g, 'ownParts', { get: () => cfg().own, set: v => { cfg().own = v; }, enumerable: false, configurable: true });
    Object.defineProperty(g, 'paint', { get: () => cfg().paint, set: v => { cfg().paint = v; }, enumerable: false, configurable: true });
    Object.defineProperty(g, 'paints', { get: () => cfg().paints, set: v => { cfg().paints = v; }, enumerable: false, configurable: true });
  }
  g.driver = g.driver || null; g.drivers = g.drivers || [];
  return g;
}
export const kartById = id => KARTS.find(k => k.id === id) || KARTS[0];
const newCfg = () => ({ parts: { llantas: 'std', motor: 'std', turbo: 'std' }, own: ['llantas:std', 'motor:std', 'turbo:std'], paint: 'original', paints: ['original'] });
// la ficha de un kart (piezas y pintura propias)
export function kartCfg(sv, id) { const g = garageOf(sv); return g.kc[id] || (g.kc[id] = newCfg()); }
// puntos de cada estadística: base del kart + mejoras compradas
export function kartPoints(sv, id) {
  const g = garageOf(sv), K = kartById(id || g.kart), u = g.up[K.id], out = {};
  for (const S of STATS) out[S.id] = K.stats[S.id] + (u[S.id] || 0);
  for (const cat of Object.keys(PARTS)) { const P = partOf(sv, cat, K.id); for (const [k, v] of Object.entries(P.add)) out[k] += v; }
  return out;
}
// multiplicadores que usa la carrera (perks: ventajas especiales de las piezas puestas)
export function kartMods(p, pk = {}) {
  return {
    vel: 1 + 0.025 * p.vel, acc: 1 + 0.07 * p.acc, giro: 1 + 0.045 * p.giro,
    charge: (1 + 0.08 * p.turbo) * (pk.mini || 1), boost: 1 + 0.06 * p.turbo,
    wall: pk.wall ?? 1, trap: pk.trap ?? 1, slide: pk.slide ?? 1, pad: pk.pad || 1, kick: pk.kick || 1, push: pk.push || 1, hit: pk.hit || 1,
  };
}
// ventajas de las piezas de un kart: de cada una se queda la mejor
export function kartPerks(sv, id) {
  const out = {}, low = ['wall', 'trap', 'slide', 'hit'];
  for (const cat of Object.keys(PARTS)) for (const [k, v] of Object.entries(partOf(sv, cat, id || garageOf(sv).kart).perk || {})) out[k] = out[k] == null ? v : low.includes(k) ? Math.min(out[k], v) : Math.max(out[k], v);
  return out;
}

// pilotos: tus héroes y los villanos (los villanos y algunos héroes se ganan corriendo)
export const DRIVERS = [
  { id: 'gato', name: 'Bigotes', look: 'gato', desc: 'Gato gruñón: no sonríe ni cuando gana.' },
  { id: 'perro', name: 'Turbo', look: 'perro', desc: 'Perro feliz con casco: corre con la lengua afuera.' },
  { id: 'robot', name: 'Tuerca', look: 'robot', desc: 'Robot mecánico: arregla su kart en plena carrera.' },
  // exclusivos de Gemas
  { id: 'gato_oro', name: 'Bigotes de Oro', look: 'gato_oro', desc: 'Exclusivo: el gato gruñón, ahora de oro puro. Sigue sin sonreír.', gems: 50 },
  { id: 'gato_noche', name: 'Bigotes Medianoche', look: 'gato_noche', desc: 'Exclusivo: un gato negro que corre de noche.', gems: 50 },
  { id: 'perro_astro', name: 'Turbo Galáctico', look: 'perro_astro', desc: 'Exclusivo: casco de astronauta violeta, listo para el espacio.', gems: 50 },
  { id: 'perro_nieve', name: 'Turbo Ártico', look: 'perro_nieve', desc: 'Exclusivo: un perro de las nieves, blanco como el hielo.', gems: 50 },
  { id: 'robot_oro', name: 'Tuerca Cromado', look: 'robot_oro', desc: 'Exclusivo: el robot pulido como un espejo.', gems: 60 },
  { id: 'robot_neon', name: 'Tuerca Neón', look: 'robot_neon', desc: 'Exclusivo: luces verdes que brillan en la oscuridad.', gems: 60 },
  { id: 'kael', name: 'Max', look: 'kael', desc: 'El más rápido del puerto.', hero: true },
  { id: 'marta', name: 'Capitana Vera', look: 'marta', desc: 'Nadie conoce el viento como ella.', hero: true },
  { id: 'tomas', name: 'Bruno', look: 'tomas', desc: 'Fuerte como una roca.', hero: true },
  { id: 'nerea', name: 'Marina', look: 'nerea', desc: 'Buceadora de los arrecifes: nada como corre.', hero: true },
  { id: 'brasa', name: 'Chispa', look: 'brasa', desc: 'Herrera del volcán: arregla todo a martillazos.', hero: true },
  { id: 'ilan', name: 'Abuelo Tito', look: 'ilan', desc: 'El abuelo más veloz del desguace.', hero: true },
  { id: 'kael_neon', name: 'Max Neón', look: 'kael_neon', desc: 'Evento Noche de Neón: Max vestido de luz.', hero: true, lock: 'ev_neon10' },
  { id: 'marta_tormenta', name: 'Vera Tormenta', look: 'marta_tormenta', desc: 'Evento Gran Tormenta: la capitana del rayo.', hero: true, lock: 'ev_tormenta10' },
  { id: 'tomas_oro', name: 'Bruno Dorado', look: 'tomas_oro', desc: 'Evento Festival de Fuego: armadura de oro.', hero: true, lock: 'ev_fuego10' },
  { id: 'vaelor', name: 'Barón Negro', look: 'vaelor_piloto', desc: 'El caballero oscuro de la Fortaleza.', villain: true, lock: 'wins3' },
  { id: 'brumanegra', name: 'Capitán Niebla', look: 'brumanegra', desc: 'Pirata del cielo que roba los vientos.', villain: true, lock: 'podium3' },
  { id: 'escarcha', name: 'Reina Escarcha', look: 'escarcha', desc: 'Gobierna el hielo del Glaciar.', villain: true, lock: 'glaciar' },
  { id: 'sombra', name: 'Sombra Oscura', look: 'sombra', desc: 'La sombra que imita a los pilotos.', villain: true, lock: 'hits10' },
];

// todo lo que se desbloquea con retos (para avisar al terminar una carrera)
export function unlockables() {
  const out = [];
  for (const k of KARTS) if (k.secret) out.push({ key: 'k:' + k.id, name: `el kart secreto ${k.name}`, kind: 'Kart secreto', nm: k.name, reto: k.secret });
  for (const [cat, C] of Object.entries(PARTS)) for (const p of C.list) if (p.lock) out.push({ key: 'p:' + cat + p.id, name: `${C.name.toLowerCase()} «${p.name}»`, kind: C.name, nm: p.name, reto: p.lock });
  for (const d of DRIVERS) if (d.lock) out.push({ key: 'd:' + d.id, name: `el piloto ${d.name}`, kind: 'Piloto', nm: d.name, reto: d.lock });
  for (const P of PAINTS) if (P.lock) out.push({ key: 'c:' + P.id, name: `la pintura ${P.name}`, kind: 'Pintura', nm: P.name, reto: P.lock });
  for (const T of TRAILS) if (T.lock) out.push({ key: 'e:' + T.id, name: `la estela ${T.name}`, kind: 'Estela', nm: T.name, reto: T.lock });
  out.push({ key: 't:glaciar', name: 'la pista del Glaciar Helado', kind: 'Pista', track: 'glaciar', reto: 'bosque' });
  out.push({ key: 't:canon', name: 'la pista del Cañón del Ocaso', kind: 'Pista', track: 'canon', reto: 'glaciar' });
  out.push({ key: 't:cloaca', name: 'las Cloacas Neblinosas', kind: 'Pista', track: 'cloaca', reto: 'canon' });
  out.push({ key: 't:forja', name: 'el Volcán de las Forjas', kind: 'Pista', track: 'forja', reto: 'cloaca' });
  out.push({ key: 't:vidrio', name: 'el Espejismo de Vidrio', kind: 'Pista', track: 'vidrio', reto: 'forja' });
  out.push({ key: 't:engranajes', name: 'la Fábrica de Engranajes', kind: 'Pista', track: 'engranajes', reto: 'vidrio' });
  out.push({ key: 't:faroles', name: 'la Noche de los Faroles', kind: 'Pista', track: 'faroles', reto: 'engranajes' });
  out.push({ key: 't:cumbre', name: 'la Cumbre de las Nubes', kind: 'Pista', track: 'cumbre', reto: 'faroles' });
  out.push({ key: 't:circo', name: 'el Gran Circo', kind: 'Pista', track: 'circo', reto: 'cumbre' });
  out.push({ key: 't:sombras', name: 'el Reino de las Sombras', kind: 'Pista', track: 'sombras', reto: 'circo' });
  out.push({ key: 't:ovni', name: 'la Base de los Ovnis', kind: 'Pista', track: 'ovni', reto: 'sombras' });
  return out;
}
export function newUnlocks(sv) {
  const r = sv.race = sv.race || {}; const seen = r.seen = r.seen || [];
  const fresh = unlockables().filter(u => !seen.includes(u.key) && retoOk(sv, u.reto));
  for (const u of fresh) seen.push(u.key);
  return fresh;
}

// ---------- Gemas: la divisa propia de Aethra (se ganan jugando; los paquetes con dinero real llegarán más adelante) ----------
// lo exclusivo de Gemas se guarda aparte y sirve para todos los karts ('p:' pinturas, 't:' estelas)
export const gemOwn = sv => { const g = garageOf(sv); return (g.gemOwn = g.gemOwn || []); };
export const gemsOf = sv => Math.max(0, (sv && sv.gemas) | 0);
// precio en Gemas de algo que se compra con Ecos (si no trae uno propio)
export const GEM_ECOS = 50; // 1 Gema vale 50 Ecos al comprar (al cambiarla por Ecos rinde menos: 40)
export const gemPrice = (ecos, own) => own || Math.max(3, Math.ceil((ecos || 0) / GEM_ECOS));
