import * as THREE from 'three';
import { AD, adButton, adsToday } from './rewards.js';
import { FUEL, addFuel, fuelOf, fuelCost, fuelBadge, spendFuel, openFuelPanel, closeFuelPanel } from './gasolina.js';
import { LANG, setLang, t as tr } from './i18n.js';
import { portal } from './portal.js';
import { isBad, clean as cleanBad } from './badwords.js'; // Poki (anuncios y avisos de juego); fuera del portal no hace nada // inglés / español (traduce lo que se ve; ver i18n.js)
import { Input } from './input.js';
import { trophyUrl } from './assetver.js';
import { RaceBackdrop } from './racebg.js';
import { renderTienda, ui as tiendaUI, addGems as addGemsSv, GEM_EARN, gemsFromPlay } from './tienda.js';
import { Physics } from './physics.js';
import { Player, angleDiff, buildStaff } from './player.js';
import { FollowCamera } from './camera.js';
import { World } from './world.js';
import { Audio } from './audio.js';
import { Music } from './music.js';
import { AutoNav } from './autonav.js';
import { DESAFIOS, medalFor, BASE_DESAFIOS } from './zones/desafios.js';
// Modo desafío: mientras está activo, nada se guarda en la partida de la historia.
let challenge = null;
const writeSave = s => challenge ? true : writeSaveRaw(s);
import { FX } from './fx.js';
import { loadCharacterLibrary, addHDChars, lookReady, waitLooks, setHDBusy, createCharacter, blinkTick, customLook, CUSTOM, DEFAULT_CUSTOM, auraOf } from './characters.js';
import { loadProps } from './props.js';
import { Race, TRACKS, RACE_LAPS, driverLook, recKey, trackSvg, makeKart, seatDriver, rigWheel, poseDriver } from './race.js';
import { decalTex } from './derbyfx.js';
import { dailyOf, infoOf, track as trackDaily, seasonOf, seasonLevel, pendingTiers, SEASON_TIERS, SEASON_STEP } from './desafios.js';
import { Derby, ARENAS, arenaOn, arenasOn, arenaById, arenaFromCode, publicArena, ROUND_ON, VEHICLES, UPGRADES, DPAINTS, STYLE, styleBy, DMODES, derbyGarage, upOf, loadVehicleModels, loadVehicleModelsDone, vehicleOk, buildVehicle, vehicleShown, TIERS, tierOpen } from './derby.js';
import { generalTabla, comMia, comCrear, comUnirse, comSalir, comEditar, comExpulsar, comLista } from './cuenta.js';
import { escudoSVG, randomEscudo, ESC_COLORS, ESC_EMBLEMS, ESC_SHAPES, ESC_PATTERNS, COM_COST } from './comunidad.js';
import { Cuenta, amigosInvitar, invitaciones, codeOf, conectar, recuperar, guardarDatos, usar, bajarDatos, marcarSubido, entrarConPin, crearPin, subirTraspaso, bajarTraspaso, copaInicio, copaFin, apuestaEntrar, apuestaFin, apuestaEstado, fromServer, setNick, amigosLista, amigosPedir, amigosResponder, amigosQuitar, amigosVitrina, setSala, setAvatar } from './cuenta.js';
import { AVATARS, AVATAR_LOCKS, avatarOk, avatarSrc } from './avatars.js';
import { TROPHIES, MEDALS, trophyById, trophiesOf, addTrophy, trophyLabel, TrophyViewer } from './trophies.js';
import { paintVal } from './garage.js'; import { THEME_KARTS } from './kartthemes.js';
import { KARTS, STATS, UP_COST, PAINTS, TRAILS, PARTS, DRIVERS, RETOS, retoOk, newUnlocks, garageOf, kartById, kartPoints, kartCfg, EVENTS, currentEvent, evPoints, gemOwn, gemsOf, UP_GEMS } from './garage.js';
import { loadPropIds, loadPropSeq, hasProp, setLoadBusy } from './props.js';
import { initNavidad, xmasSeason } from './navidad.js';
const ARENA = true; document.body.classList.add('arenaOnly'); // Mohawk Speedway: solo la arena de destrucción (sin carreras ni online)
const KD = true; document.body.classList.add('kd'); // Kart Destruction: solo carreras y destrucción (sin la aventura) // adornos de temporada (se pueden apagar en Ajustes)
import { Showroom } from './showroom.js';
import { thumbInto, preInto, thumbsIdle, lookSig } from './thumbs.js';
import { trailModel, showPic } from './tienda.js';
import { openAlbum, albumOf, cards as allCards } from './cartas.js';
import { lvOf, addXP as addXPsv, badgeHTML, showLevelUps, medalImg, applyRetro, medalOf as lvMedal } from './nivel.js';
import { kartPartThumb } from './kartparts.js'; import { CLASSIC_WHEELS } from './kartparts.js'; import { partFits } from './garage.js';
import { preloadParts, partReady, PART_IDS, DERBY_PARTS, onPartLoaded } from './partmodels.js';
import { newSave, loadSave, peekSave, getSlot, setSlot, SLOTS, freeSlot, listSaves, writeSlot, deleteSave, writeSave as writeSaveRaw, loadSettings, writeSettings, exportCode, importCode } from './save.js';
import puertoBruma from './zones/puerto_bruma.js';
import bosqueColgante from './zones/bosque_colgante.js';
import ruinasVidrio from './zones/ruinas_vidrio.js';
import ciudadEngranajes from './zones/ciudad_engranajes.js';
import glaciarEco from './zones/glaciar_eco.js';
import ciudadelaOrden from './zones/ciudadela_orden.js';
import ecoOlvidado from './zones/eco_olvidado.js';
import forjaIgnis from './zones/forja_ignis.js';
import abismoMareth from './zones/abismo_mareth.js';
import { Combat, DIFF } from './combat.js';
import { LOGROS, storeOf, unlock, bump as bumpL, addTo as addToL } from './logros.js';
import { runCredits } from './credits.js';
import { applySenderos, SENDEROS } from './zones/senderos.js';
import { installIcons, icon } from './icons.js';
import { installReporting, openReport, crumb, reportError, maybeAskOpinion } from './report.js';
import { stats } from './stats.js';
installIcons();
import { HEROES, heroById, heroLook, heroUnlocked } from './heroes.js';
import { ZONE_PIECES, MISIONES, PIECE_TOTAL, piecesOf, pieceCount, pieceHearts, pieceBreakable, newlyDone, givePiece, bumpMax as bumpMaxL } from './piezas.js';
import { Arena, ARENA_MODES, wireChat } from './arena.js';
import { WorldNet } from './worldnet.js';
import { Powers, POWERS, loadout, powerUnlocked, powerPoints, powerById, ENERGY_MAX } from './powers.js';
import { Net, SERVER } from './net.js';
import { Endless, ENDLESS_ZONE } from './endless.js';
import { runIntro } from './intro.js';
import { HD, patchRim, upgradeSky, GradeShader, InkShader, warmZone, skyEnvironment } from './hd.js';
import { VFX } from './vfx.js';
import { Reef } from './reef.js';
patchRim();
import { WEAPONS, ARMORS, weaponById, armorById, gearOf, mergeMods, ECO_REWARD, buildWeapon, buildArmor } from './gear.js';

const ZONES_BASE = { puerto_bruma: puertoBruma, bosque_colgante: bosqueColgante, ruinas_vidrio: ruinasVidrio, ciudad_engranajes: ciudadEngranajes, glaciar_eco: glaciarEco, ciudadela_orden: ciudadelaOrden, eco_olvidado: ecoOlvidado, forja_ignis: forjaIgnis, abismo_mareth: abismoMareth };
applySenderos(ZONES_BASE); // cada zona de la historia gana su Sendero
const ZONES = { ...ZONES_BASE }; for (const L of DESAFIOS) ZONES[L.id] = L;
ZONES.infinito = ENDLESS_ZONE;
const GHOST = new Map(); // Kart Destruction: los botones y paneles de la aventura ya no existen; quien los busque recibe uno suelto, invisible
const $ = id => document.getElementById(id) || GHOST.get(id) || (GHOST.set(id, Object.assign(document.createElement('div'), { id: '_' + id })), GHOST.get(id));
// partidas vacías sin nombre (la escena de fondo del título que una versión guardó por error): se borran solas
for (const { n, s: sv } of listSaves()) if (typeof sv.name !== 'string' && !(sv.playTime > 0) && !(sv.fragments || []).length && !Object.keys(sv.flags || {}).length) deleteSave(n);
// ---------- mudanza: llegan las partidas desde la dirección vieja (#traspaso=CÓDIGO) ----------
const NEW_HOME = 'https://kart-destruction.rocketrip-jolo8790.workers.dev/';
addEventListener('hashchange', () => { if (/traspaso=/i.test(location.hash)) location.reload(); }); // si la pestaña ya estaba abierta, el enlace solo cambia el #: se recarga para traer la partida
{ const m = (location.hash + ' ' + location.search).match(/traspaso=([A-Z0-9]{10})/i);
  if (m) {
    try { $('loading').textContent = 'Trayendo tus partidas…'; } catch (e) {}
    const r = await bajarTraspaso(m[1]);
    const L = r.ok && r.datos && r.datos.ls;
    if (L && typeof L === 'object') {
      const K = 'aethra_save_v1', slotOf = k => k === K ? 1 : +((k.match(/^aethra_save_v1_(\d+)$/) || [])[1] || 0);
      const srcTok = L.aethra_tok || null, srcPid = L.aethra_pid || null, tokSlot = String(L.aethra_tok_slot || L.aethra_slot || '1');
      let moved = 0, first = 0;
      for (const [k, v] of Object.entries(L)) {
        const n = slotOf(k); if (!n || typeof v !== 'string') continue;
        let sv; try { sv = JSON.parse(v); } catch (e) { continue; } if (!sv || sv.v !== 1) continue;
        if (!sv.cta && srcTok && String(n) === tokSlot) sv.cta = { tok: srcTok, id: srcPid };
        if (sv.cta && listSaves().some(x => x.s.cta && x.s.cta.id === sv.cta.id)) continue; // ya estaba aquí
        const to = !peekSave(n) ? n : freeSlot(); if (!to) continue;
        writeSlot(to, sv); moved++; if (!first) first = to;
      }
      if (L.aethra_settings_v1 && !localStorage.getItem('aethra_settings_v1')) try { localStorage.setItem('aethra_settings_v1', L.aethra_settings_v1); } catch (e) {}
      if (first) setSlot(first);
      try { sessionStorage.setItem('aethra_moved', String(moved)); } catch (e) {}
    }
    history.replaceState(null, '', location.pathname + location.search.replace(/[?&]traspaso=[A-Z0-9]+/i, '').replace(/^&/, '?'));
    if (L) { location.reload(); await new Promise(() => {}); }
    else try { $('loading').textContent = (r && r.error) || 'No se pudo traer la partida (revisa la conexión)'; } catch (e) {}
  }
}

// ---------- motor ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
// Gráficas integradas (Intel/UHD, móviles): menos píxeles y sombras más pequeñas para no saturar la GPU.
// celulares con poca memoria o pocos núcleos (los Android baratos) arrancan ya en «baja»: la primera impresión tiene que ir fluida
const WEAK = (() => { try { const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8; return (/Android/i.test(navigator.userAgent) && (mem <= 3 || cores <= 4)) || mem <= 2; } catch (e) { return false; } })();
const LOW_GPU = (() => {
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    return /intel|uhd|hd graphics|iris|mali|adreno|powervr|swiftshader|llvmpipe/i.test(name) || /Android|iPhone|iPad/i.test(navigator.userAgent);
  } catch (e) { return false; }
})();
const IOS_PORTAL = (!!window.__CG_BUILD || /crazygames/i.test(location.hostname)) && /iPhone|iPad|iPod/.test(navigator.userAgent); // CrazyGames pide resolución 1 en iPhone/iPad
if (portal.name) document.body.classList.add('inPortal');
renderer.setPixelRatio(IOS_PORTAL ? 1 : Math.min(devicePixelRatio, LOW_GPU ? 1 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 600);
const hemi = new THREE.HemisphereLight(0xdff1ff, 0x5c6a50, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.6);
sun.castShadow = true; sun.shadow.mapSize.set(LOW_GPU ? 1024 : 2048, LOW_GPU ? 1024 : 2048);
if (LOW_GPU) renderer.shadowMap.type = THREE.PCFShadowMap;
const QUALITY = {
  alta: { ratio: 2, shadows: true, soft: true, map: 2048, fx: 1, bloom: true, grade: true },
  media: { ratio: 1, shadows: true, soft: false, map: 1024, fx: 1, grade: true },
  baja: { ratio: 0.75, shadows: false, soft: false, map: 512, fx: 0.5 },
};
// en el celular la pantalla tiene muchos píxeles: con 1 o menos la imagen se ve borrosa y estirada
const PHONE = /Android|iPhone|iPad/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
const PHONE_RATIO = { alta: 1.8, media: 1.4, baja: 1.1 }; // un poco menos de píxeles: casi igual de nítido y bastante más liviano
let qualityNow = '', inkPass = null;
let composer = null, bloomLoading = false, bloomPass = null; // resplandor (bloom) en calidad Alta
const aq = { t: 0, n: 0, slow: 0 };

// Si la tarjeta gráfica se reinicia (pasa en algunas integradas), el juego no se queda en blanco:
// avisa, espera a que vuelva y, si no vuelve, ofrece recargar desde el último punto guardado.
let glLost = false;
renderer.domElement.addEventListener('webglcontextlost', e => {
  e.preventDefault(); glLost = true;
  const m = document.getElementById('glLost'); if (m) m.classList.remove('hidden');
  try { persist(); } catch (err) {}
  setTimeout(() => { if (glLost) { const b = document.getElementById('glReload'); if (b) b.classList.remove('hidden'); } }, 4000);
}, false);
renderer.domElement.addEventListener('webglcontextrestored', () => {
  glLost = false; const m = document.getElementById('glLost'); if (m) m.classList.add('hidden');
}, false);
Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 140 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const SH_D = new THREE.Vector3(-18, -30, -10).normalize(), SH_R = new THREE.Vector3().crossVectors(SH_D, new THREE.Vector3(0, 1, 0)).normalize(), SH_U = new THREE.Vector3().crossVectors(SH_R, SH_D), _shq = new THREE.Vector3();

// cielo con degradado
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.4+0.25,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, h),1.0); }',
});
upgradeSky(skyMat);
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMat); scene.add(sky);

const physics = new Physics();
const input = new Input(renderer.domElement);
const audio = new Audio();
const music = new Music(audio);
// Música de cada zona y de cada jefe; ambiente de fondo
const ZONE_MUSIC = { abismo_mareth: 'mareth', forja_ignis: 'forja', eco_olvidado: 'eco', puerto_bruma: 'puerto', bosque_colgante: 'bosque', ruinas_vidrio: 'ruinas', ciudad_engranajes: 'ciudad', glaciar_eco: 'glaciar', ciudadela_orden: 'ciudadela' };
const BOSS_MUSIC = { eco_olvidado: 'boss_eco', bosque_colgante: 'boss_raiz', ruinas_vidrio: 'boss_escorpion', ciudad_engranajes: 'boss_coloso', glaciar_eco: 'boss_sierpe', ciudadela_orden: 'vaelor' };
const CH_MUSIC = { desafio_1: 'desafio', desafio_2: 'desafio', desafio_3: 'desafio_noche', desafio_4: 'ruinas', desafio_5: 'desafio_noche', desafio_6: 'forja', desafio_7: 'forja' };
for (let n = 8; n <= DESAFIOS.length; n++) CH_MUSIC['desafio_' + n] = ['desafio', 'desafio', 'desafio_noche', 'glaciar', 'forja', 'ruinas', 'desafio_noche'][(n - 8) % 7];
const ZONE_AMB = { abismo_mareth: 'sea', forja_ignis: 'desert', eco_olvidado: 'ice', desafio_1: 'sea', desafio_2: 'desert', desafio_3: 'ice', desafio_4: 'desert', desafio_5: 'city', desafio_6: 'desert', desafio_7: 'desert',  puerto_bruma: 'sea', bosque_colgante: 'forest', ruinas_vidrio: 'desert', ciudad_engranajes: 'city', glaciar_eco: 'ice', ciudadela_orden: 'dark' };
// los navegadores solo dejan sonar audio después de un gesto: el primero enciende todo
for (let n = 8; n <= DESAFIOS.length; n++) ZONE_AMB['desafio_' + n] = ['sea', 'desert', 'ice', 'ice', 'desert', 'city', 'sea'][(n - 8) % 7];
const wakeAudio = () => { audio.unlock(); if (music.init() && state === 'title') music.play('title'); };
addEventListener('pointerdown', wakeAudio); addEventListener('keydown', wakeAudio); addEventListener('touchstart', wakeAudio);
let padWoke = false;
let duckNow = 1;
function updateMusic() {
  const d = state === 'pause' ? 0.35 : state === 'dialog' ? 0.6 : 1;
  if (d !== duckNow) { duckNow = d; music.duck(d); }
  if (state !== 'play' && state !== 'dialog' || !zone) return;
  const b = combat.boss, fighting = b && (b.state === 'intro' || b.fighting);
  music.play(fighting ? (BOSS_MUSIC[zone.id] || 'boss') : endless.active && endless.inZone ? ZONE_MUSIC.infinito : (ZONE_MUSIC[zone.id] || CH_MUSIC[zone.id]), { fade: fighting ? 0.8 : 2.5 });
}
const world = new World(scene, physics);
const fx = new FX(scene, 240, HD.on);
const player = new Player(scene, physics, audio, fx);
const cam = new FollowCamera(camera, physics);
// pantalla dividida (dos jugadores en un mismo dispositivo): segunda cámara para el Jugador 2
const camera2 = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
const cam2 = new FollowCamera(camera2, physics);
let splitView = false;
function setSplit(on) {
  splitView = !!on; document.body.classList.toggle('split', splitView);
  if (!splitView) { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setViewport(0, 0, innerWidth, innerHeight); }
}
const combat = new Combat(scene, physics, fx, audio);
combat.world = world;
// color de las motas de luz que flotan en cada isla
const ZONE_MOTES = { puerto_bruma: 0xffe2a8, bosque_colgante: 0xb8ff9a, ruinas_vidrio: 0xffd27a, ciudad_engranajes: 0xffb36a, glaciar_eco: 0xbfeaff, ciudadela_orden: 0xc89aff, abismo_mareth: 0x8fe8ff, forja_ignis: 0xff8a3a, eco_olvidado: 0xd8c8ff };
const vfx = HD.on ? new VFX(scene) : null;
let reef = null; // efectos de cine (círculos mágicos, destellos, chispas, motas de luz)
combat.vfx = vfx; fx.vfx = vfx;
const powers = new Powers({ scene, physics, fx, audio, combat, vfx });
// un enemigo como objetivo de los poderes: fuego y golpes lo dañan, el hielo lo congela y la telequinesis lo levanta
function enemyTarget(e) {
  return { pos: e.pos, radius: e.radius || 0.6, enemy: e, hit(dmg, kind, from, x = {}) {
    if (!e.alive) return;
    const canStun = e.state !== undefined && !e.flying;
    if (kind === 'ice' && canStun) {
      e.state = 'stagger'; e.stagger = x.t || 2.5;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), new THREE.MeshStandardMaterial({ color: 0xcff4ff, emissive: 0x3a8ad0, emissiveIntensity: 0.5, transparent: true, opacity: 0.55, flatShading: true, depthWrite: false }));
      m.position.y = 0.6; m.userData.noFlash = true; e.group.add(m); audio.play('freeze', e.pos);
      powers.fx.push({ t: 0, update: (dt, f) => { f.t += dt; if (e.alive && e.state === 'stagger') e.stagger = Math.max(e.stagger, 0.1); if (f.t > (x.t || 2.5) || !e.alive) { e.group.remove(m); if (e.alive) { e.stagger = 0.05; fx.sparkle(e.pos.clone().setY(e.pos.y + 0.6), 14, 0xd8f6ff); } return true; } } });
    }
    if (kind === 'lift') {
      if (!canStun) { e.hurt(x.slam || 2, from, 4); return; }
      const y0 = e.pos.y + 3;
      powers.fx.push({ t: 0, update: (dt, f) => { f.t += dt; if (!e.alive) return true; e.state = 'stagger'; e.stagger = 0.3; e.vel.x *= 0.9; e.vel.z *= 0.9; e.vel.y = (y0 - e.pos.y) * 4 + 26 * dt; if (f.t > (x.t || 2.3)) { e.vel.y = -16; e.hurt(x.slam || 2, from, 2); combat.shake(0.2, 0.2); return true; } } });
      return;
    }
    if (dmg > 0) e.hurt(dmg, from, x.push || 3);
  } };
}
const storyFoes = () => combat.enemies.filter(e => e.alive).map(enemyTarget);
let hookTarget = null;
let bossActive = false, deadT = 0, hintClang = false, hintStun = false, hintAura = false, lastHp = -1, endNext = null, pendingFinale = null;
const pulseFx = [];

let settings = loadSettings();
if (settings.aqv !== 2) { delete settings.autoQ; settings.aqv = 2; writeSettings(settings); } // la bajada automática se activaba de más (30 fps del iPhone): se reinicia una vez
settings.debug = /[?&]debug\b/.test(location.search); // los datos técnicos sólo con ?debug en la dirección
let save = null;
let navI = 0, navSig = ''; // navegación de menús con mando
let lossStreak = 0; // rondas de vidas perdidas sin avanzar (para ofrecer bajar la dificultad)
let state = 'title'; let protectSec = 0; // segundos jugados en esta sesión (para pedir nick + PIN en el momento justo)
let zone = null;
let time = 0;
let dialog = null;
let focus = null;
let talkCooldown = 0;
const lookTarget = new THREE.Vector3();
let lastGoalZone = null;
let pendingWarp = null, pendingChapterEnd = false, pendingEnding = false, cutscene = null, lastGoal = '';

// Estado de la historia que ven los datos de la zona (objetivos y diálogos).
const S = {
  has: f => !!(save && save.flags[f]),
  set: f => { save.flags[f] = true; writeSave(save); applyAbilities(); },
  frags: () => zone.fragments.filter(f => save.fragments.includes(f.id)).length,
  give: name => { toast(`Obtuviste: ${name}`); audio.play('fragment'); player.gesture('Cheer', { speed: 1.2, fadeOut: 0.3 }); },
  ending: () => { pendingEnding = true; },
  chapterEnd: () => { pendingChapterEnd = true; },
  warp: cp => { pendingWarp = cp; },
  enterSub: () => setSub(true), exitSub: () => setSub(false), inSub: () => !!player.inSub,
  logro: id => logro(id),
  finale: kind => { pendingFinale = kind; },
  endingDialog: kind => startDialog(zone.story.endings[kind], '', null, () => S.finale(kind)),
  dispel: id => { const B = world.darkBarriers.find(b => b.id === id); if (B) { world.dispelBarrier(B); fx.sparkle(B.pos, 30, 0xfff2a8); if (B.flag) save.flags[B.flag] = true; } },
  get bossActive() { return bossActive; },
  effect: (kind, id) => {
    const it = world.interactables.find(o => o.id === id);
    if (kind === 'vanish' && it) { fx.sparkle(it.pos.clone().setY(it.pos.y + 1), 24, 0xb98cff); audio.play('djump'); }
  },
};

// Marcador del objetivo: un haz de luz y una flecha sobre el destino.
const marker = new THREE.Group(); scene.add(marker);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
beam.position.y = 20; marker.add(beam);
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 4), new THREE.MeshBasicMaterial({ color: 0xffd27a })); arrow.rotation.x = Math.PI; marker.add(arrow);
// faro: una columna de luz suave sobre el objetivo que se ve desde lejos
const beacon = new THREE.Group(); scene.add(beacon);
const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const beaconCol = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.1, 60, 20, 1, true), beaconMat); beaconCol.position.y = 30; beacon.add(beaconCol);
const beaconCore = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })); beaconCore.position.y = 30; beacon.add(beaconCore);
beacon.visible = false;
// meta cumplida: columna de luz que sube, anillo en el suelo, destellos y un rótulo
const goalFx = [];
function celebrateGoal(pos, big = false) {
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const colM = new THREE.MeshBasicMaterial({ color: big ? 0xffe08a : 0xbff4ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 40, 24, 1, true), colM); col.position.y = 20; col.scale.y = 0.01; g.add(col);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 48), colM.clone()); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring);
  goalFx.push({ g, col, ring, t: 0, big });
  fx.rainbow(pos.clone().setY(pos.y + 1), big ? 60 : 30); fx.sparkle(pos.clone().setY(pos.y + 1.5), big ? 50 : 25, big ? 0xffe08a : 0xbff4ff);
  audio.play('unlock'); if (big) { music.stinger('hallazgo'); combat.shake(0.25, 0.4); }
  const el = $('goalDone'); el.textContent = big ? '✦ ¡Gran meta alcanzada! ✦' : '✦ ¡Meta alcanzada!'; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}
function goalFxTick(dt) {
  for (let i = goalFx.length - 1; i >= 0; i--) {
    const e = goalFx[i]; e.t += dt;
    e.col.scale.y = Math.min(1, e.t * 2.5); e.col.material.opacity = 0.6 * Math.max(0, 1 - Math.max(0, e.t - 0.8) / 1.6);
    const r = 1 + e.t * (e.big ? 9 : 6); e.ring.scale.setScalar(r); e.ring.material.opacity = 0.7 * Math.max(0, 1 - e.t / 1.4);
    e.g.rotation.y += dt;
    if (e.t > 0.3 && e.t < 1.6 && Math.random() < 0.5) fx.sparkle(e.g.position.clone().setY(e.g.position.y + Math.random() * 10), 1, e.big ? 0xffe08a : 0xffffff);
    if (e.t > 2.6) { scene.remove(e.g); goalFx.splice(i, 1); }
  }
}
marker.visible = false;

applySettings();

// ---------- vuelo de cámara sobre la isla al llegar (mientras se narra la introducción) ----------
let flyover = null;
function startFlyover() {
  const isl = (zone.islands || []).slice(0, zone._baseIslands || (zone.islands || []).length);
  if (!isl.length || splitView) return;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, top = 0;
  for (const I of isl) { x0 = Math.min(x0, I.x - I.w / 2); x1 = Math.max(x1, I.x + I.w / 2); z0 = Math.min(z0, I.z - I.d / 2); z1 = Math.max(z1, I.z + I.d / 2); top = Math.max(top, I.top || 0); }
  const R = Math.min(90, Math.max(18, Math.hypot(x1 - x0, z1 - z0) / 2));
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const a0 = Math.atan2(player.pos.x - cx, player.pos.z - cz) + Math.PI * 0.85; // empieza al otro lado y gira hacia la heroína
  flyover = { t: 0, e: 0, ending: false, cx, cz, top, R, a0, pos: new THREE.Vector3(), look: new THREE.Vector3() };
  document.body.classList.add('cine');
}
function flyoverTick(dt) {
  const f = flyover; f.t += dt;
  if (state !== 'dialog' && !f.ending) f.ending = true;
  if (f.t > 14 && !f.ending) f.ending = true; // si se queda leyendo mucho, vuelve igual
  const k = Math.min(1, f.t / 12), ease = k * k * (3 - 2 * k);
  const ang = f.a0 - ease * Math.PI * 0.85;
  const r = f.R * (1.25 - 0.55 * ease) + 6, h = f.top + f.R * (0.55 - 0.35 * ease) + 6;
  f.pos.set(f.cx + Math.sin(ang) * r, h, f.cz + Math.cos(ang) * r);
  f.look.set(f.cx, f.top + 2, f.cz).lerp(player.pos.clone().setY(player.pos.y + 1.2), ease * 0.8);
  if (f.ending) f.e = Math.min(1, f.e + dt / 1.3);
  const b = f.e * f.e * (3 - 2 * f.e);
  const normPos = camera.position.clone(), normLook = player.pos.clone().setY(player.pos.y + 1.2);
  camera.position.copy(f.pos).lerp(normPos, b);
  camera.lookAt(f.look.clone().lerp(normLook, b));
  if (f.e >= 1) { flyover = null; document.body.classList.remove('cine'); cam.snap && cam.snap(player); }
}

// ---------- presentación ----------
let introRun = null;
function showIntro() {
  introRun = { done: false };
  const r = runIntro({
    sfx: n => audio.play(n),
    onStart: () => { audio.unlock(); music.init(); music.play('title'); music.duck(0.4); },
    onLogo: () => music.duck(1),
    onEnd: () => { introRun.done = true; },
  });
  Object.assign(introRun, { skip: r.skip, finish: r.finish });
}
if (!KD && !navigator.webdriver && !/[?&]nointro/.test(location.search)) showIntro(); // la apertura del estudio sale al tocar «Comenzar» (ver intro.js)

// ---------- carga de personajes animados ----------
let charsReady = false;
$('bContinue').disabled = $('bNew').disabled = true;
let pChars = 0, pProps = 0, charLib = null;
const showLoad = () => { $('loading').textContent = `Cargando personajes y escenarios… ${Math.round((pChars * 0.4 + pProps * 0.6) * 100)}%`; };
Promise.all([
  loadCharacterLibrary(p => { pChars = p; showLoad(); }, { deferHD: KD })
    .then(lib => { charLib = lib; player.useModel(lib, customLook(((loadSave() || {}).custom) || settings.custom || {})); world.chars = lib; combat.chars = lib; })
    .catch(e => { console.warn('No se pudieron cargar los personajes animados; se usan los de formas simples.', e); }),
  (KD ? loadPropIds(['barril', 'caja', 'cristales', 'roca', 'seta']).then(() => { pProps = 1; }) /* Kart Destruction: solo lo que usan pistas y arenas (el resto se baja cuando haga falta) */
    : loadProps(p => { pProps = p; showLoad(); })).catch(e => console.warn('Sin modelos de escenario', e)),
]).finally(() => { charsReady = true; $('loading').classList.add('hidden'); $('bContinue').disabled = $('bNew').disabled = false; $('bKdStart').disabled = false; $('bKdStart').textContent = 'START'; portal.loaded(); });

// ---------- zonas ----------
function loadZone(id, checkpointId) {
  crumb('zona ' + id);
  if (flyover) { flyover = null; document.body.classList.remove('cine'); }
  zone = ZONES[id];
  audio.surface = surfaceOf(zone);
  removeReturnWind();
  player.inSub = false; player.swimming = false; clearSeaFx(); powers.clear(); player.iceT = player.liftT = player.levT = 0; player.frozen = false;
  if (zone.sea && save && save.flags.mr_sub && !save.flags.mr_fosa) delete save.flags.mr_sub; // el submarino vuelve a su amarre
  if (zone.boss && zone.boss.type === 'eco') { // el Eco Sombrío es una copia oscura de la protagonista tal como la vistió el jugador
    const base = customLook((save && save.custom) || settings.custom || {});
    zone.boss.look = { model: base.model, scale: 1.05, recolor: [{ from: [0, 360], minSat: 0, to: 268, setSat: 0.4, light: 0.55 }] };
  }
  skyMat.uniforms.top.value.setHex(zone.sky.top);
  skyMat.uniforms.bottom.value.setHex(zone.sky.bottom);
  scene.fog = new THREE.Fog(zone.sky.fog, zone.sky.fogNear, zone.sky.fogFar);
  const li = zone.light || {};
  hemi.color.setHex(li.hemiSky || 0xdff1ff); hemi.groundColor.setHex(li.hemiGround || 0x5c6a50); sun.color.setHex(li.sun || 0xfff1d6);
  if (vfx) { vfx.clear(); vfx.setMotes(ZONE_MOTES[zone.id] ?? 0xbfe4ff); }
  if (reef) { reef.dispose(); reef = null; }
  if (HD.on) { warmZone(zone, skyMat, scene, hemi, sun); hemi.intensity = 0.45; try { skyEnvironment(renderer, scene, skyMat); } catch (e) { console.warn(e); } }
  world.build(zone, save); music.ambient(ZONE_AMB[zone.id]);
  if (HD.on && zone.id === 'abismo_mareth') reef = new Reef(world.root, scene, world.physics); // corales, cardúmenes, tortugas, mantas
  player.updrafts = world.updrafts;
  combat.spawnZone(zone, save); combat.breakables = world.breakables;
  pieceBk = save && !zone.challenge ? pieceBreakable(zone) : null;
  bossActive = false; hintClang = false; hintStun = false; hintAura = false; $('bossbar').classList.add('hidden');
  applyAbilities(); player.hp = player.maxHp;
  respawn(checkpointId);
  updateHUD();
  banner(zone.subtitle, zone.title);
}

// Habilidades y vida según el progreso guardado.
function applyAbilities() {
  if (!save) return;
  player.setFight(!!save.flags.baston);
  player.canAirDash = !!save.flags.impulso;
  player.canGlide = !!save.flags.planeador;
  player.canGrapple = !!save.flags.garfio;
  player.canShield = !!save.flags.escudo;
  player.canPulse = !!save.flags.pulso;
  $('tY').classList.toggle('off', !player.canShield);
  $('tZ').classList.toggle('off', !(player.canGrapple || player.canPulse));
  // 5 corazones en todos los niveles; más solo comprándolos en la Tienda (o con armaduras)
  player.maxHp = 5 + Math.min(5, save.extraHearts || 0) + (player.mods.hp || 0);
  $('hudPieza').textContent = `⚙ ${pieceCount(save)}`;
  applyPowers();
}
// poderes especiales de la partida (después de conseguir el bastón)
function applyPowers() {
  if (!save) return;
  player.powerSlots = save.flags.baston && !challenge ? loadout(save) : null;
  player.aura = auraOf(save.custom);
  if (player.energy === undefined) player.energy = ENERGY_MAX;
  player.pcd = player.pcd || {};
  ['tP1', 'tP2', 'tP3'].forEach((id, i) => { const P = player.powerSlots && powerById(player.powerSlots[i]); $(id).textContent = P ? P.icon : ''; $(id).classList.toggle('hidden', !P); });
  powerHudSig = '';
}
let powerHudSig = '';
function updatePowerHUD() {
  const show = (state === 'play' || state === 'dialog' || state === 'arena') && player.powerSlots && player.powerSlots.length;
  $('powerBar').classList.toggle('hidden', !show);
  if (!show) return;
  $('energyFill').style.width = `${Math.round((player.energy ?? ENERGY_MAX) / ENERGY_MAX * 100)}%`;
  const sig = player.powerSlots.join(',');
  if (sig !== powerHudSig) {
    powerHudSig = sig;
    $('pSlots').innerHTML = player.powerSlots.map((id, i) => { const P = powerById(id); return `<div class="pslot" id="ps${i}" title="${P.name}"><span class="k">${i + 1}</span>${P.icon}<span class="cd"></span></div>`; }).join('');
  }
  player.powerSlots.forEach((id, i) => {
    const P = powerById(id), el = $('ps' + i); if (!el) return;
    const cd = (player.pcd && player.pcd[id]) || 0, low = (player.energy ?? 0) < P.cost;
    el.classList.toggle('ok', !cd && !low); el.classList.toggle('low', low);
    el.lastChild.style.height = `${Math.min(100, cd / P.cd * 100)}%`;
  });
}

// Entrar en una zona (al empezar, al continuar o al cambiar de capítulo), con su introducción la primera vez.
function enterZone(id, checkpointId) {
  save.zone = id; save.checkpoint = checkpointId; writeSave(save);
  loadZone(id, checkpointId);
  state = 'play'; lastGoal = '';
  const flag = id === 'puerto_bruma' ? 'intro' : 'intro_' + id;
  if (zone.story && zone.story.intro && !save.flags[flag]) {
    save.flags[flag] = true; writeSave(save);
    setTimeout(() => { if (state === 'play') { startDialog(zone.story.intro, '', null, () => zone.story.onIntroEnd && zone.story.onIntroEnd(S), 'intro'); startFlyover(); } }, 900);
  }
}

function respawn(checkpointId) {
  if (endless.active) { const s = endless.respawnPoint(); player.teleport(s.x, s.y, s.z, s.f); cam.snap(player); return; }
  const cp = world.checkpoints[checkpointId] || world.checkpoints[zone.start.id];
  player.teleport(cp.pos.x, cp.pos.y + 0.05, cp.pos.z, cp.facing);
  cam.snap(player);
}

function persist() {
  const ok = writeSave(save);
  toast(ok ? 'Partida guardada' : 'No se pudo guardar en este navegador: usa el código de exportación');
}

// ---------- interacción ----------
function updateInteractions() {
  focus = null;
  let best = Infinity;
  for (const it of world.interactables) {
    if (it.active === false) continue;
    const dx = player.pos.x - it.pos.x, dz = player.pos.z - it.pos.z, dy = player.pos.y - it.pos.y;
    const d = Math.hypot(dx, dz);
    if (d > it.radius || Math.abs(dy) > 2.2) continue;
    if (it.type === 'fragment') { collectFragment(it); continue; }
    if (it.type === 'relic') { collectRelic(it); continue; }
    if (it.type === 'pieza') { collectPieza(it); continue; }
    if (it.type === 'lantern') {
      if (save.checkpoint !== it.id) lightLantern(it);
      continue;
    }
    if (d < best) { best = d; focus = it; }
  }
  if (focus) {
    $('prompt').innerHTML = `<b>${input.usingGamepad ? input.padIcon('interact') : input.isTouch ? 'X' : 'E'}</b>${focus.verb}`;
    $('prompt').classList.remove('hidden');
    if (input.pressed('interact') && talkCooldown <= 0) openDialog(focus);
  } else $('prompt').classList.add('hidden');
}

// ---------- objetos rompibles y reliquias ----------
const RELIC_TOTAL = 8;
let pieceBk = null, pieceHintT = 0; // vasija o geoda que guarda la Pieza especial de la zona
combat.onBreak = B => {
  world.breakObject(B);
  audio.play('shatter'); fx.sparkle(B.pos, 18, B.kind === 'cofre' ? 0xc8a8ff : 0xffc890); combat.shake(0.08, 0.15); input.rumble(90, 0.4);
  if (B.loot === 'reliquia') world.spawnRelic(B.id, B.pos.clone().setY(B.pos.y - 0.45));
  else if (B.loot === 'corazon') combat.spawnHeal(B.pos.x, B.pos.y - 0.45, B.pos.z);
  else if (B.loot === 'reloj' && challenge) { challenge.t = Math.max(0, challenge.t - 3); audio.play('unlock'); toast('⏳ ¡Reloj de arena! −3 segundos'); }
  if (!challenge && save && !isAutoMode()) { bump('rotos'); addEcos(ECO_REWARD.roto); }
  // a veces, dentro de una vasija hay un Portal de rescate (uno, y con suerte dos)
  if (!challenge && save && !isAutoMode() && !B.loot && Math.random() < 0.13) {
    const n = Math.random() < 0.2 ? 2 : 1; items().portal = (items().portal || 0) + n; writeSave(save);
    audio.play('unlock'); fx.sparkle(B.pos.clone().setY(B.pos.y + 0.6), 24, 0x9a7aff); toast(`🌀 ¡Encontraste ${n === 2 ? 'dos Portales' : ''} de rescate! Úsalo cuando caigas (${input.isTouch ? 'botón 🌀' : input.usingGamepad ? 'salto sin saltos restantes' : 'tecla B'})`); updatePortalHUD();
  }
  const pid = zone && 'pz_' + zone.id;
  if (B.id === pieceBk && save && !piecesOf(save).includes(pid)) { world.spawnPieza(pid, B.pos.clone().setY(B.pos.y - 0.45)); fx.sparkle(B.pos, 30, 0xffe08a); toast('¡Algo dorado brilla entre los pedazos!'); }
};
// Pieza especial: beneficios para toda la partida
function collectPieza(it) {
  world.interactables.splice(world.interactables.indexOf(it), 1);
  world.root.remove(it.mesh);
  if (!givePiece(save, it.id)) return;
  addEcos(ECO_REWARD.pieza);
  music.stinger('hallazgo'); fx.sparkle(it.pos.clone().setY(it.pos.y + 1), 34, 0xffe08a); audio.play('fragment');
  player.gesture('Cheer', { speed: 1.2, fadeOut: 0.3 });
  announcePiece(`${ZONE_PIECES[zone.id] || 'Pieza especial'}`);
  writeSave(save);
}
// avisa de la pieza y de lo que desbloquea
function announcePiece(name) {
  const n = pieceCount(save), before = player.maxHp;
  applyAbilities(); if (player.maxHp > before) player.hp = player.maxHp;
  const extra = [];
  const h = HEROES.find(x => x.need === n); if (h) extra.push(`¡${h.name} se une a tu equipo!`);
  toast(`⚙ ${name} (${n}/${PIECE_TOTAL})${extra.length ? ' · ' + extra.join(' ') : ''}`);
  if (h) achvQ.push({ icon: '☺', title: `${h.name}`, desc: `${h.perk}. Cámbialo con H o desde la pausa.`, kicker: '' });
}
// misiones cumplidas: cada una da una pieza
function checkMissions() {
  if (!save || challenge || isAutoMode()) return;
  for (const M of newlyDone(save)) {
    givePiece(save, 'pz_' + M.id);
    achvQ.push({ icon: M.icon, title: M.title, desc: '+1 Pieza especial', kicker: 'Misión cumplida' });
    announcePiece(`Misión «${M.title}»`);
    writeSave(save);
  }
}
function collectRelic(it) {
  world.interactables.splice(world.interactables.indexOf(it), 1);
  world.root.remove(it.mesh);
  save.relics = save.relics || [];
  if (!save.relics.includes(it.id)) { save.relics.push(it.id); addEcos(ECO_REWARD.reliquia); }
  music.stinger('hallazgo'); fx.sparkle(it.pos.clone().setY(it.pos.y + 1), 26, 0xffd27a);
  player.gesture('Cheer', { speed: 1.2, fadeOut: 0.3 });
  const n = save.relics.length, before = player.maxHp;
  applyAbilities(); if (player.maxHp > before) player.hp = player.maxHp;
  logro('primera_reliquia'); if (n >= RELIC_TOTAL) logro('todas_reliquias');
  toast(n === RELIC_TOTAL ? '' : `Reliquia (${n}/${RELIC_TOTAL}) · +${ECO_REWARD.reliquia} ✧`);
  writeSave(save);
}

function collectFragment(it) {
  world.interactables.splice(world.interactables.indexOf(it), 1);
  world.root.remove(it.mesh);
  fx.sparkle(it.pos.clone().setY(it.pos.y + 0.8)); fx.rainbow(it.pos.clone().setY(it.pos.y + 0.8), 26);
  save.fragments.push(it.id); addEcos(ECO_REWARD.fragmento);
  audio.play('fragment');
  updateHUD();
  const total = zone.fragments.length, got = zone.fragments.filter(f => save.fragments.includes(f.id)).length;
  toast(got === total ? '' : `Fragmento encontrado (${got}/${total})`);
  logro('primer_fragmento'); if (got === total) logro('zona_completa');
  if (STORY_FRAGS.every(f => save.fragments.includes(f))) logro('todos_fragmentos');
  writeSave(save);
}

function lightLantern(it) {
  for (const o of world.interactables) if (o.type === 'lantern' && o !== it && !(save.flags.lit || []).includes(o.id)) o.light(false);
  save.flags.lit = [...new Set([...(save.flags.lit || []), it.id])];
  save.checkpoint = it.id; lossStreak = 0;
  it.light(true);
  fx.sparkle(it.pos.clone().setY(it.pos.y + 2), 10, 0xffd27a);
  for (const o of world.interactables) if (o.type === 'lantern' && save.flags.lit.includes(o.id)) o.light(true);
  audio.play('checkpoint');
  persist();
}

// ---------- diálogos ----------
// Tocar un Sello: estalla en luz (círculo de runas, ondas, columna de luz con espiral de chispas) y luego habla
function selloFx(it) {
  const p = it.pos.clone(), col = (/^sello_/.test(it.id) && SENDEROS[zone.id] && SENDEROS[zone.id].crystal) || 0xbff4ff;
  audio.play('unlock'); music.stinger('hallazgo'); combat.shake(0.35, 1.2); input.rumble(400, 0.6);
  fx.rainbow(p.clone().setY(p.y + 1.5), 40); fx.sparkle(p.clone().setY(p.y + 1.2), 40, col);
  if (vfx) {
    vfx.circle(p, col, 4.2, 2.6); vfx.flash(p.clone().setY(p.y + 1.4), 0xffffff, 6, 0.5); vfx.burst(p.clone().setY(p.y + 1.4), col, 40, 1.6, 0.24);
    vfx.ascend(p, col, 2.6, 1.7);
    [0, 350, 700].forEach((ms, i) => setTimeout(() => { vfx.shock(p, i % 2 ? 0xffe7a0 : col, 7 + i * 2, 0.8); audio.play('crystal', p); }, ms));
  }
  if (it.crystal) { const m = it.crystal; let k = 0; const tick = () => { k += 1 / 60; m.userData.spin = (m.userData.spin || 0) + 0.25 + k * 0.4; m.userData.lift = k * 2.2; m.scale.setScalar(Math.max(0.01, 1 + k * 0.6 - k * k * 1.2)); if (k < 1.3) requestAnimationFrame(tick); else m.visible = false; }; tick(); }
  player.gesture('Cheer', { speed: 1.1 });
}
function openDialog(it) {
  const t = zone.story && zone.story.talk && zone.story.talk[it.id];
  if (it._fx) return; // el Sello todavía está brillando
  if (it.type === 'item' && (it.model === 'bigshard' || /^sello_/.test(it.id)) && !it._fxDone) { // Sellos y grandes fragmentos: estallido de luz antes de hablar
    it._fx = true; selloFx(it); player.frozen = true;
    setTimeout(() => { player.frozen = false; it._fx = false; it._fxDone = true; if (state === 'play') openDialog(it); else it._fxDone = false; }, 1700);
    return;
  }
  if (it._fxDone) { it._fxDone = false; const res = (t && t(S)) || { lines: it.lines }; startDialog(res.lines, it.who, it, res.then); return; }
  const res = (t && t(S)) || { lines: it.lines };
  if (it.type === 'item') player.gesture('PickUp', { speed: 1.3 });
  else if (it.type === 'trigger') player.gesture('Interact', { speed: 1.2 });
  startDialog(res.lines, it.who, it, res.then);
}
// --- diálogos adaptados al personaje con el que juegas ---
// La historia está escrita para Lía. Si juegas con otro héroe, ese héroe ocupa su lugar en los diálogos y Lía pasa a
// ocupar el suyo (si su personaje aparece en la escena); también se ajustan las palabras de género.
const HERO_SWAP = {
  kael: { name: 'Max', labels: ['Max'], male: true },
  marta: { name: 'Vera', labels: ['Capitana Vera'], cap: true },
  tomas: { name: 'Bruno', labels: ['Bruno'], male: true },
  nerea: { name: 'Marina', labels: [''] },
  brasa: { name: 'Chispa', labels: [''] },
  ilan: { name: 'Tito', labels: ['Abuelo Tito', ''], male: true },
};
function adaptLine(l) {
  const H = save && save.hero && HERO_SWAP[save.hero]; if (!H || !l || typeof l.text !== 'string') return l;
  const NAME = '\u0001', LIA = '\u0002';
  let who = l.who, text = l.text;
  const swapIn = str => { // intercambia Lía <-> el héroe elegido, sin pisarse
    if (!str) return str;
    str = str.replace(/Lía/g, NAME);
    for (const lab of H.labels) str = str.split(lab).join(LIA);
    str = str.replace(new RegExp('\\b' + H.name + '\\b', 'g'), LIA);
    return str.split(NAME).join(H.name).split(LIA).join('Lila');
  };
  who = swapIn(who); text = swapIn(text);
  // títulos y parentescos que eran de Lía
  const heir = H.male ? 'heredero' : 'heredera', art = H.male ? 'el' : 'la';
  text = text.replace(/La nieta/g, (H.male ? 'El ' : 'La ') + heir).replace(/la nieta/g, art + ' ' + heir)
    .replace(new RegExp('capitana ' + H.name, 'g'), (H.male ? 'capitán ' : 'capitana ') + H.name);
  if (H.male) text = text.replace(/ya estás lista/g, 'ya estás listo').replace(/Ve tranquila/g, 'Ve tranquilo');
  return { ...l, who, text };
}
// Cada personaje habla a su manera: una muletilla al empezar a hablar y frases propias al llegar a una isla,
// antes y después de cada jefe y al tocar un Sello.
const PERSONA = {
  kael: { inter: ['Hmph.', 'Vale.', '', ''],
    intro: ['Silencioso... demasiado silencioso. Me gusta.', '', ''],
    boss: ['', '', ''],
    win: ['', '', 'Siguiente.'],
    sello: [''] },
  marta: { inter: ['', '', '', '¡Ja!'],
    intro: ['', '', ''],
    boss: ['', '', 'Ninguna bestia detiene a esta capitana.'],
    win: ['', '', ''],
    sello: [''] },
  tomas: { inter: ['¡Uau!', '¡Ala!', '', ''],
    intro: ['', '', ''],
    boss: ['', '', ''],
    win: ['', '', ''],
    sello: [''] },
  nerea: { inter: ['Tranquila...', 'Respira hondo.', 'Mmm.', ''],
    intro: ['', '', ''],
    boss: ['', '', ''],
    win: ['', '', ''],
    sello: [''] },
  brasa: { inter: ['', '¡Ja!', '', '¡Fuego!'],
    intro: ['', '', ''],
    boss: ['', '', ''],
    win: ['', '', ''],
    sello: [''] },
  ilan: { inter: ['Ah...', '', 'Ay, ay, ay.', 'Paciencia.'],
    intro: ['', '', ''],
    boss: ['', '', ''],
    win: ['', '', ''],
    sello: [''] },
  // estilos de tu heroína
  encapuchado: { inter: ['Shh...', 'Mmm.', '', 'Bien.'],
    intro: ['', '', ''],
    boss: ['', '', ''],
    win: ['', 'Silencio otra vez. Perfecto.', ''],
    sello: [''] },
  maga: { inter: ['Interesante...', '', 'Fascinante.', '¡Oh!'],
    intro: ['', '', ''],
    boss: ['', '', ''],
    win: ['', '', ''],
    sello: [''] },
  caballero: { inter: ['', '', 'Firme.', ''],
    intro: ['', '', ''],
    boss: ['', '', ''],
    win: ['', '', 'Descansa, criatura. Has luchado bien.'],
    sello: [''] },
};
const STYLE_PERSONA = { kael: 'encapuchado', marta: 'maga', tomas: 'caballero' };
function heroPersona() {
  if (!save) return null;
  if (save.hero && save.hero !== 'lia') return PERSONA[save.hero] ? { p: PERSONA[save.hero], name: HERO_SWAP[save.hero] ? HERO_SWAP[save.hero].name : 'Lila' } : null;
  const st = save.custom && save.custom.estilo, k = STYLE_PERSONA[st];
  return k ? { p: PERSONA[k], name: 'Lila' } : null;
}
const hashStr = str => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); };
function flavorDialog(norm, ctx) {
  const P = heroPersona(); if (!P || !norm.length) return norm;
  const me = P.name, seed = hashStr(norm.map(l => l.text).join('|') + zone.id), pick = a => a[seed % a.length];
  const out = norm.slice(), mine = out.findIndex(l => l.who === me);
  if (mine >= 0 && seed % 3 !== 0) out[mine] = { ...out[mine], text: `${pick(P.p.inter)} ${out[mine].text}` };
  const pool = ctx === 'intro' ? P.p.intro : ctx === 'boss' ? P.p.boss : ctx === 'win' ? P.p.win : ctx === 'sello' ? P.p.sello : null;
  if (pool) { const line = { who: me, text: pick(pool) }; if (ctx === 'intro' && mine >= 0) out.splice(mine + 1, 0, line); else out.push(line); }
  return out;
}
function startDialog(lines, defaultWho, it, then, ctx) {
  if (!ctx && it && /^sello_/.test(it.id || '')) ctx = 'sello';
  const norm = flavorDialog(lines.map(l => adaptLine(typeof l === 'string' ? { who: defaultWho, text: l } : l)), ctx);
  dialog = { lines: norm, i: 0, shown: 0, full: '', it, then };
  state = 'dialog';
  player.frozen = true;
  if (it) it.talking = true;
  $('dialog').classList.remove('hidden'); document.body.classList.add('dlg'); // en el teléfono, los botones se ocultan mientras se lee
  $('prompt').classList.add('hidden');
  audio.play('open');
  showLine();
}
function showLine() {
  const d = dialog, l = d.lines[d.i];
  d.full = l.text; d.shown = 0;
  const box = $('dialog');
  box.classList.toggle('narr', l.who === '' && !l.system);
  box.classList.toggle('letter', !!l.letter);
  box.classList.toggle('system', !!l.system);
  box.classList.toggle('memory', !!l.memory);
  document.body.classList.toggle('memory', !!l.memory);
  $('dWho').textContent = l.who || '';
  $('dText').textContent = '';
  $('dChoices').innerHTML = ''; $('dChoices').classList.add('hidden');
  d.sel = 0;
  if (l.system) audio.play('checkpoint');
}
function updateDialog(dt) {
  const d = dialog;
  if (d.shown < d.full.length) {
    const before = Math.floor(d.shown);
    d.shown = Math.min(d.full.length, d.shown + dt * 55);
    if (Math.floor(d.shown) !== before && before % 3 === 0) audio.play('talk');
    $('dText').textContent = d.full.slice(0, Math.floor(d.shown));
  }
  const line = d.lines[d.i];
  if (line.choices && d.shown >= d.full.length) { // elección: botones, 1/2, flechas + E
    const box = $('dChoices');
    if (box.classList.contains('hidden')) {
      box.classList.remove('hidden');
      box.innerHTML = line.choices.map((c, i) => `<button class="choice" data-i="${i}"><b>${i + 1}</b>${c.label}</button>`).join('');
      box.querySelectorAll('.choice').forEach(b => b.onclick = e => { e.stopPropagation(); choose(+b.dataset.i); });
      $('dNext').textContent = input.isTouch ? 'toca una opción' : 'elige con 1 / 2, o con las flechas y E';
    }
    if (input.pressed('choiceUp')) d.sel = (d.sel + line.choices.length - 1) % line.choices.length;
    if (input.pressed('choiceDown')) d.sel = (d.sel + 1) % line.choices.length;
    box.querySelectorAll('.choice').forEach((b, i) => b.classList.toggle('sel', i === d.sel));
    if (input.pressed('choice1')) return choose(0);
    if (input.pressed('choice2') && line.choices.length > 1) return choose(1);
    if (input.pressed('interact')) return choose(d.sel);
    return;
  }
  if (input.pressed('interact') || input.pressed('jump') || input.pressed('click')) {
    if (d.shown < d.full.length) { d.shown = d.full.length; $('dText').textContent = d.full; return; }
    d.i++;
    if (d.i >= d.lines.length) { closeDialog(true); return; }
    showLine();
  }
  if (dialog) $('dNext').textContent = `${d.i + 1}/${d.lines.length} · ${input.usingGamepad ? input.padIcon('jump') + ' / ' + input.padIcon('interact') : input.isTouch ? 'toca' : 'E / clic'} para continuar`;
}
function choose(i) {
  const d = dialog; if (!d) return;
  const c = d.lines[d.i].choices[i]; if (!c) return;
  audio.play('checkpoint');
  closeDialog(false);
  if (c.then) c.then();
}
function closeDialog(finished) {
  $('dialog').classList.add('hidden'); document.body.classList.remove('dlg');
  document.body.classList.remove('memory');
  const d = dialog;
  if (d && d.it) d.it.talking = false;
  dialog = null; state = 'play'; talkCooldown = 0.35;
  setTimeout(() => { player.frozen = false; }, 120);
  player.buffer = 0;
  if (finished && d && d.then) d.then();
  if (pendingEnding) { pendingEnding = false; startEnding(); }
  if (pendingChapterEnd) { pendingChapterEnd = false; showChapterEnd(); }
  if (pendingWarp) { const cp = pendingWarp; pendingWarp = null; warpTo(cp); }
  if (pendingFinale) { const k = pendingFinale; pendingFinale = null; startFinale(k); }
}
$('dialog').addEventListener('touchstart', () => input._pressed.add('click'), { passive: true });
$('dialog').addEventListener('click', () => input._pressed.add('click'));

// ---------- objetivo y brújula ----------
function updateGoal(dt) {
  if (endless.active && endless.inZone) { $('objective').classList.add('hidden'); marker.visible = false; beacon.visible = false; returnWindTick(dt, zone.story && zone.story.goal(S)); return; }
  if (!zone.story) { $('objective').classList.add('hidden'); marker.visible = false; beacon.visible = false; return; }
  const g0 = zone.story.goal(S);
  let g = g0;
  if (g0 && /^(Prólogo|Capítulo)[^.]*completado\.\s*/i.test(g0.text)) {
    const nx = zone.chapterEnd && zone.chapterEnd.next && ZONES[zone.chapterEnd.next.zone];
    const rest = g0.text.replace(/^(Prólogo|Capítulo)[^.]*completado\.\s*/i, '');
    const t = zone.id === 'puerto_bruma' ? '' : nx ? `${nx.title}` : (rest.charAt(0).toUpperCase() + rest.slice(1));
    g = { ...g0, text: t };
  }
  $('objective').classList.toggle('hidden', state === 'title');
  if (g.text !== lastGoal) {
    if (lastGoal && lastGoalZone === zone.id && state === 'play' || lastGoal && state === 'dialog') {
      const o = $('objective'); o.classList.remove('flash'); void o.offsetWidth; o.classList.add('flash');
      const big = /vuelve con marta|zarpar|os espera/i.test(g.text); // se cerró la historia de la isla
      celebrateGoal(player.pos.clone(), big);
    }
    lastGoalZone = zone.id;
    lastGoal = g.text; $('objText').textContent = g.text; lossStreak = 0;
  }
  returnWindTick(dt, g);
  if (g.at) {
    const d = Math.hypot(player.pos.x - g.at[0], player.pos.z - g.at[2]);
    $('objDist').textContent = d > 3 ? `${Math.round(d)} m` : '';
    marker.visible = d > 3 && state === 'play';
    marker.position.set(g.at[0], g.at[1], g.at[2]);
    beacon.visible = d > 12 && state === 'play'; beacon.position.set(g.at[0], g.at[1], g.at[2]);
    beaconMat.opacity = 0.1 + Math.min(0.14, d / 600) + Math.sin(time * 2) * 0.03;
    arrow.position.y = 2.7 + Math.sin(time * 3) * 0.18; arrow.rotation.y = time * 2;
  } else { $('objDist').textContent = ''; marker.visible = false; beacon.visible = false; }

  // brújula: apunta al fragmento más cercano, relativo a la cámara
  const hasCompass = S.has('brujula');
  $('compass').classList.toggle('hidden', !hasCompass || state === 'title');
  if (hasCompass) {
    let best = null, bd = Infinity;
    for (const it of world.interactables) if (it.type === 'fragment') {
      const d = Math.hypot(it.pos.x - player.pos.x, it.pos.z - player.pos.z);
      if (d < bd) { bd = d; best = it; }
    }
    let ang;
    if (best) {
      const dx = best.pos.x - player.pos.x, dz = best.pos.z - player.pos.z;
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
      ang = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz) + Math.sin(time * 23) * Math.min(0.12, 1.5 / Math.max(bd, 1));
      $('compassDist').textContent = `${Math.round(bd)} m`;
    } else { ang = time * 1.5; $('compassDist').textContent = 'completo'; }
    $('needle').style.transform = `rotate(${ang}rad)`;
  }
}

// ---------- escena final: el dirigible zarpa ----------
function startEnding() {
  const ship = world.airships.dirigible;
  if (!ship) return;
  state = 'cutscene';
  document.body.classList.add('cine');
  $('fade').style.opacity = 1;
  cutscene = { t: 0, ship, placed: false };
}
// ---------- finales del juego ----------
function startFinale(kind) {
  state = 'cutscene'; document.body.classList.add('cine');
  save.flags['final_' + kind] = true; save.flags.juego_completado = true; writeSave(save);
  logro('un_final'); if (Object.keys(save.flags).filter(k => k.startsWith('final_')).length >= 2) logro('dos_finales');
  if (save.difficulty === 'dificil') logro('leyenda');
  const F = zone.finale[kind];
  cutscene = { t: 0, finale: true, kind, F, top0: skyMat.uniforms.top.value.clone(), bot0: skyMat.uniforms.bottom.value.clone(), fog0: scene.fog.color.clone() };
  player.frozen = true;
  audio.play('unlock'); music.play('finale', { fade: 3 });
}
function updateFinale(dt) {
  const c = cutscene, F = c.F; c.t += dt;
  const k = Math.min(1, c.t / 4);
  skyMat.uniforms.top.value.copy(c.top0).lerp(new THREE.Color(F.sky.top), k);
  skyMat.uniforms.bottom.value.copy(c.bot0).lerp(new THREE.Color(F.sky.bottom), k);
  scene.fog.color.copy(c.fog0).lerp(new THREE.Color(F.sky.fog), k);
  const at = zone.finaleAt, a = c.t * 0.18 + 0.4, r = 9 + c.t * 0.6;
  camera.position.set(at[0] + Math.sin(a) * r, at[1] + 3 + c.t * 0.5, at[2] + Math.cos(a) * r);
  camera.lookAt(at[0], at[1] + 1.5, at[2]);
  if (Math.random() < dt * 30) fx.sparkle(new THREE.Vector3(at[0] + (Math.random() - 0.5) * 16, at[1] + Math.random() * 8, at[2] + (Math.random() - 0.5) * 16), 2, F.mote);
  player.anim.update(dt, { vel: new THREE.Vector3(), grounded: true, facing: player.facing, input: { x: 0, z: 0 }, lookAt: null });
  if (c.t > 8 && !c.faded) { c.faded = true; $('fade').style.opacity = 1; }
  if (c.t > 9) {
    cutscene = null; state = 'end';
    let all = 0; for (const z of Object.values(ZONES_BASE)) all += z.fragments.length;
    const other = c.kind === 'a' ? 'b' : 'a';
    $('fade').style.opacity = 0;
    if (maybeCredits(() => showFinaleCard(c, F, all, other))) return;
    showFinaleCard(c, F, all, other);
  }
}
function showFinaleCard(c, F, all, other) {
  {
    showEndCard({
      kicker: 'Final', title: F.title,
      stats: `${fmtTime(save.playTime)}${save.fragments.length}${all}${['a', 'b'].filter(x => save.flags['final_' + x]).length}`,
      sub: (save.flags['final_' + other] ? '' : '') + 'Gracias por jugar Mohawk Speedway.',
      next: { label: '', zone: 'eco_olvidado', cp: 'llegada' },
    });
    $('fade').style.opacity = 0;
  }
}
// ---------- si se pierden dos rondas de vidas sin avanzar, ofrecer una dificultad más baja ----------
const LOWER = { dificil: 'normal', normal: 'facil' };
function offerLowerDifficulty() {
  lossStreak = 0;
  const cur = save.difficulty || 'normal', low = LOWER[cur]; if (!low) return;
  state = 'offer'; player.frozen = true;
  $('diffOfferText').textContent = `Este tramo se está resistiendo: ya perdiste todas tus vidas dos veces. ¿Quieres seguir en ${diffName(low)} en vez de ${diffName(cur)}? Podrás seguir igual que ahora, solo será un poco más fácil.`;
  $('bDiffLower').textContent = `Bajar a ${diffName(low)}`; $('bDiffKeep').textContent = `Seguir en ${diffName(cur)}`;
  $('diffOffer').classList.remove('hidden'); navSig = '';
  const close = lower => {
    $('diffOffer').classList.add('hidden'); player.frozen = false; state = 'play';
    if (lower) { save.difficulty = low; applyPartida(); writeSave(save); toast(`Dificultad: ${diffName(low)}`); }
  };
  $('bDiffLower').onclick = () => close(true); $('bDiffKeep').onclick = () => close(false);
  $('bDiffMenu').onclick = () => { close(false); $('bTitle').onclick(); }; // volver al menú de inicio (la partida queda guardada)
}
// ---------- créditos finales: al terminar la historia y los dos capítulos extra ----------
function maybeCredits(then) {
  if (!save || challenge || save.flags.creditos) return false;
  if (!(save.flags.juego_completado && save.flags.fragmento_eco && save.flags.corazon_forja && save.flags.perla_mareth)) return false;
  playCredits(save, then); return true;
}
let creditsRun = null;
function playCredits(sv, then) {
  const nick = escapeHtml(slotName(sv, getSlot()));
  const got = Object.keys(storeOf(sv).got).length;
  let all = 0; for (const z of Object.values(ZONES_BASE)) all += z.fragments.length;
  $('creditsRoll').innerHTML = `${nick}${fmtTime(sv.playTime || 0)}${sv.fragments.length}${all}${got}${LOGROS.length}${nick}`;
  const prev = state; state = 'credits';
  $('credits').classList.remove('hidden'); $('bCreditsSkip').classList.add('hidden');
  setTimeout(() => $('bCreditsSkip').classList.remove('hidden'), 2500);
  music.play('creditos', { fade: 1 });
  const looks = [customLook(sv.custom || {}), 'marta', 'kael', 'tomas', 'ilan', 'brasa', 'nerea'];
  const finish = () => {
    if (!creditsRun) return; creditsRun = null;
    $('credits').classList.add('hidden'); sv.flags.creditos = true;
    if (sv === save) writeSave(save); else writeSlot(getSlot(), sv);
    state = prev === 'credits' ? 'end' : prev; music.play('finale', { fade: 2 });
    then && then();
  };
  if (!charLib) { creditsRun = { stop() {} }; setTimeout(finish, 20000); return; }
  creditsRun = runCredits({ canvas: $('creditsCanvas'), roll: $('creditsRoll'), lib: charLib, looks, duration: 60, onDone: finish });
}
$('bCreditsSkip').onclick = () => { if (creditsRun) creditsRun.stop(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && creditsRun && !$('bCreditsSkip').classList.contains('hidden')) creditsRun.stop(); });
function updateCutscene(dt) {
  if (cutscene.finale) return updateFinale(dt);
  const c = cutscene; c.t += dt;
  const ship = c.ship;
  if (!c.placed && c.t > 0.7) {
    c.placed = true;
    ship.group.add(player.mesh);
    player.mesh.position.copy(ship.seat); player.mesh.rotation.set(0, Math.PI, 0);
    player.shadow.visible = false;
    $('fade').style.opacity = 0;
  }
  if (c.placed) {
    // primero sube y gira para poner la proa hacia donde va; luego avanza con el morro por delante
    const k = Math.max(0, c.t - 1.6), turn = Math.min(1, k / 2.2), e = turn * turn * (3 - 2 * turn);
    ship.yaw = Math.PI * e;
    const go = Math.max(0, k - 1.6);
    ship.offset.set(Math.sin(k * 0.4) * 1.5, Math.min(9, k * k * 0.45), go * go * 0.9);
    ship.spin = 3 + Math.min(25, k * 8);
    player.anim.update(dt, { vel: new THREE.Vector3(), grounded: true, facing: Math.PI, input: { x: 0, z: 0 }, lookAt: null });
    const sp = ship.group.position;
    camera.position.set(7 - k * 0.3, 3.2 + k * 0.25, 26 + k * 0.4);
    camera.lookAt(sp.x, sp.y + 2.5, sp.z);
  }
  if (c.t > 7.6 && !c.faded) { c.faded = true; $('fade').style.opacity = 1; }
  if (c.t > 8.4 && !c.voy) {
    c.voy = true; cutscene = null;
    voyage({ zone: 'bosque_colgante', cp: 'llegada' });
    return;
  }
  if (false) {
    const total = zone.fragments.length;
    showEndCard({
      kicker: 'Fin del prólogo', title: 'Rumbo al Árboles Gigantes', sub: '',
      stats: `${fmtTime(save.playTime)}${S.frags()}${total}${S.has('kael_visto') ? 'lo conociste en los islotes' : 'no lo encontraste'}`,
      next: { label: '', zone: 'bosque_colgante', cp: 'llegada' },
    });
    $('fade').style.opacity = 0;
  }
}
// viaje al siguiente destino: un fundido con el nombre de la isla y la historia continúa allí
function voyage(next) {
  const Z = ZONES[next.zone]; if (!Z) return;
  const done = zone && zone.fragments ? `${zone.title.replace(/^(El|La|Las|Los) /, '')}${S.frags()}${zone.fragments.length}` : '';
  state = 'voyage'; player.frozen = true; document.body.classList.add('cine');
  music.stinger('capitulo'); audio.play('glide');
  $('fade').style.opacity = 1;
  setTimeout(() => {
    $('voyageKicker').textContent = next.zone === 'abismo_mareth' ? '' : '';
    $('voyageTitle').textContent = Z.title; $('voyageSub').textContent = done;
    const v = $('voyage'); v.classList.add('hidden'); void v.offsetWidth; v.classList.remove('hidden');
  }, 500);
  setTimeout(() => {
    $('voyage').classList.add('hidden');
    const ship = world.airships && world.airships.dirigible;
    if (ship && player.mesh.parent === ship.group) { scene.add(player.mesh); ship.offset.set(0, 0, 0); ship.yaw = 0; }
    document.body.classList.remove('cine'); player.frozen = false; player.shadow.visible = true;
    enterZone(next.zone, next.cp);
    $('fade').style.opacity = 0;
  }, 3200);
}
function showEndCard({ kicker, title, stats, sub, next }) {
  $('endKicker').textContent = kicker; $('endTitle').textContent = title; $('endStats').innerHTML = stats; $('endSub').textContent = sub || '';
  endNext = next || null; $('bKeepExploring').classList.remove('hidden');
  $('bNextChapter').classList.toggle('hidden', !next);
  if (next) $('bNextChapter').textContent = next.label;
  $('endcard').classList.remove('hidden');
}
function showChapterEnd() {
  if (maybeCredits(showChapterEnd)) return;
  const ce0 = zone.chapterEnd || {};
  if (ce0.next && !challenge) { voyage(ce0.next); return; }
  state = 'end'; document.body.classList.add('cine');
  music.stinger('capitulo'); music.play('finale', { fade: 2.5 });
  const total = zone.fragments.length, ce = zone.chapterEnd || {};
  const big = ['gran_fragmento_1', 'gran_fragmento_2', 'gran_fragmento_3', 'gran_fragmento_4', 'gran_fragmento_5'].filter(f => save.flags[f]).length;
  showEndCard({
    kicker: ce.kicker || '', title: ce.title || zone.title,
    stats: `${fmtTime(save.playTime)}${zone.title.replace(/^(El|La|Las|Los) /, '')}${S.frags()}${total}${big}${player.maxHp}`,
    sub: ce.sub || '', next: ce.next,
  });
}
function leaveEnding(toTitle, quiet = false) {
  const ship = world.airships.dirigible;
  if (ship && player.mesh.parent === ship.group) { scene.add(player.mesh); ship.offset.set(0, 0, 0); ship.yaw = 0; ship.spin = 3; }
  document.body.classList.remove('cine');
  $('endcard').classList.add('hidden');
  player.frozen = false;
  if (toTitle) { if (quiet) return; endChallenge(); writeSave(save); state = 'title'; showOverlay('title'); refreshTitle(); music.play('title'); music.ambient(null); return; }
  if (zone.id === 'puerto_bruma') { player.teleport(0, 0.05, 31.5, 0); cam.snap(player); }
  state = 'play';
}
$('bNextChapter').onclick = () => { const n = endNext; leaveEnding(n && n.fn ? true : false, !!(n && n.fn)); if (n && n.fn) n.fn(); else if (n) enterZone(n.zone, n.cp); };
const fmtTime = t => `${Math.floor(t / 60)} min ${String(Math.floor(t % 60)).padStart(2, '0')} s`;
$('bKeepExploring').onclick = () => leaveEnding(false);
$('bEndTitle').onclick = () => leaveEnding(true);

// ---------- combate: vida, muerte, jefe ----------
// rocas que se desploman, chorros de fuego, péndulos
const sdr = { on: false, hurt: false, hp: 0 }; // «Sin un rasguño»: recorrer un Sendero sin perder corazones
function senderoTick() {
  const Sd = zone && zone._sendero; if (!Sd || !save || isAutoMode()) { sdr.on = false; return; }
  if (save.flags[Sd.flag]) { if (sdr.on && !sdr.hurt) logro('sin_rasguno'); sdr.on = false; return; }
  const f = Sd.first; if (f && Math.hypot(player.pos.x - f[0], player.pos.z - f[2]) < 2.2 && Math.abs(player.pos.y - f[1]) < 1.5) { sdr.on = true; sdr.hurt = false; sdr.hp = player.hp; }
  if (sdr.on) { if (player.hp < sdr.hp) sdr.hurt = true; sdr.hp = player.hp; }
}
function handleHazards(dt) {
  if (!world.hz) return;
  senderoTick();
  const hits = world.hz.update(dt, player);
  for (const ev of world.hz.events.splice(0)) {
    const near = ev.pos.distanceTo(player.pos) < 28;
    if (ev.type === 'crack') { if (near) audio.play('crack'); if (!isAutoMode() && bump('rocas') >= 25) logro('pies_ligeros'); fx.dust(new THREE.Vector3(ev.pos.x, ev.pos.y, ev.pos.z), 10, 1.2, 0xd08a5a); input.rumble(60, 0.2); }
    else if (ev.type === 'crumble') { if (near) audio.play('crumble'); fx.debris(ev.pos); }
    else if (ev.type === 'crumbleBack') fx.sparkle(new THREE.Vector3(ev.pos.x, ev.pos.y + 0.3, ev.pos.z), 8, 0xffb070);
    else if (ev.type === 'fire' && near) { audio.play('fire'); fx.flare(ev.pos); }
    else if (ev.type === 'pendulum' && ev.pos.distanceTo(player.pos) < 20) audio.play('pendulum', ev.pos);
    else if (ev.type === 'spin') audio.play('pendulum', ev.pos);
    else if (ev.type === 'blinkOff' && near) { audio.play('crystal', ev.pos); fx.sparkle(new THREE.Vector3(ev.pos.x, ev.pos.y + 0.2, ev.pos.z), 10, 0xbfefff); }
    else if (ev.type === 'blinkOn' && ev.pos.distanceTo(player.pos) < 14) audio.play('tele', ev.pos);
    else if (ev.type === 'spikes') { audio.play('block', ev.pos); fx.dust(new THREE.Vector3(ev.pos.x, ev.pos.y, ev.pos.z), 6, 1, 0xbbbbbb); }
    else if (ev.type === 'gust') { fx.wind(ev.pos, ev.dir.x, ev.dir.z); audio.play('glide'); }
    else if (ev.type === 'orb') { audio.play('crystal', ev.pos); fx.sparkle(ev.pos, 12, 0x9fe8ff); if (save && !isAutoMode() && !challenge) { (save.orbs = save.orbs || []).push(ev.id); addEcos(1, ev.pos); if (bump('orbes') >= 60) logro('cazaecos'); } }
  }
  if (state !== 'play') return;
  for (const h of hits) {
    if (h.kind === 'fire' && player.mods.fire && Math.random() > player.mods.fire) { player.vel.copy(h.push); player.invuln = 0.6; continue; } // Brasa: el fuego a veces no le quema
    if (player.damage(h.dmg, h.from)) {
      player.vel.copy(h.push); player.grounded = false; player.gliding = false;
      if (h.kind === 'fire') { fx.flare(player.pos); toast('¡Fuego! Espera a que se apague el chorro'); } else combat.shake(0.12, 0.2);
      if (h.kind === 'spinner') toast('¡La barra giratoria! Sáltala justo cuando llegue'); else if (h.kind === 'spikes') toast('¡Pinchos! Pasa cuando se escondan');
    }
  }
}
function handlePlayerEvents() {
  for (const ev of player.events) {
    if (ev.type === 'gustWarn') { fx.wind(player.pos, ev.dir.x, ev.dir.z); audio.play('glide'); input.rumble(120, 0.25); }
    if (ev.type === 'tired') toast('');
    if (ev.type === 'hurt') { if (bossActive) bossHurt = true; combat.shake(0.25, 0.25); input.rumble(220, 0.7); $('hudHearts').classList.remove('hit'); void $('hudHearts').offsetWidth; $('hudHearts').classList.add('hit'); }
    if (ev.type === 'dead') startDeath();
    if (ev.type === 'pulse') doPulse(ev.pos, ev.radius);
    if (ev.type === 'swing' && ev.idx === 2 && player.gear && player.gear.w === 'eco' && state === 'play') { doPulse(player.pos.clone(), 4.5); audio.play('beam'); }
    if (ev.type === 'power' && state === 'play') { const r = powers.cast(player, ev.id, storyFoes); if (r === 'none') { toast('No hay nadie al alcance'); audio.play('powerFail'); } else if (r === false) audio.play('powerFail'); }
  }
  player.events = player.events.filter(e => e.type === 'hitcheck' || e.type === 'swing');
}
// Pulso de luz: enciende cristales, deshace barreras de sombra y afecta a enemigos y al jefe.
function doPulse(pos, r) {
  const sph = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  sph.position.copy(pos).setY(pos.y + 0.9); scene.add(sph); pulseFx.push({ m: sph, t: 0, r });
  combat.pulse(pos, r);
  if (vfx) { vfx.shock(pos, 0xfff2a8, r, 0.55, 0.15); vfx.circle(pos, 0xfff2a8, 1.6, 0.7); }
  for (const C of world.lightCrystals) if (!C.on && C.pos.distanceTo(pos) < r + 0.5) { C.set(true); if (C.flag) S.set(C.flag); audio.play('unlock'); toast('¡El cristal de luz se enciende!'); }
  for (const B of world.darkBarriers) if (!B.gone && B.pos.distanceTo(pos) < r + B.half) { world.dispelBarrier(B); fx.sparkle(B.pos, 30, 0xfff2a8); if (B.flag) S.set(B.flag); audio.play('unlock'); }
}
// ---------- nivel submarino: nadar, aire, ahogo y submarino ----------
const drown = { t: 0, on: false, beatT: 0 }; let underFog = null, aboveFog = null, inkT = 0;
let kingCardShown = false; const toastSeen = new Set(); const onceToast = (k, m) => { if (!toastSeen.has(k)) { toastSeen.add(k); toast(m); } };
function seaBefore(dt) {
  const sea = world.sea, p = player.pos;
  player.seaY = sea.surface;
  const dome = sea.inDome(p), was = player.swimming;
  player.swimming = player.inSub || (!dome && p.y + 1.1 < sea.surface);
  if (player.swimming && !was && !player.inSub) { audio.play('splash'); fx.dust(p.clone().setY(sea.surface), 10, 1.2, 0xdff6ff); player.vel.multiplyScalar(0.35); }
  player.flow = sea.currentAt(p);
  if (player.air == null) player.air = 1;
}
function seaAfter(dt) {
  const sea = world.sea, p = player.pos, cap = ((player.diff && player.diff.air) || 22) * (player.mods.air || 1);
  const head = p.y + 1.55 < sea.surface && !sea.inDome(p);
  if (player.inSub) player.air = Math.min(1, player.air + dt);
  else if (head && player.swimming) player.air = Math.max(0, player.air - dt / cap);
  else player.air = Math.min(1, player.air + dt * 0.7);
  if (state === 'play') {
    const got = player.inSub ? 0 : sea.takeBubble(p);
    if (got) { player.air = Math.min(1, player.air + got); audio.play('bubble'); if (!isAutoMode() && bump('burbujas') >= 15) logro('pulmones'); fx.sparkle(p.clone().setY(p.y + 1), 10, 0xcff6ff); }
    for (const h of sea.update(dt, player, camera, !!player.inSub)) if (player.damage(1, h.from)) { player.vel.copy(h.push); audio.play('fire'); toast(''); }
    // criaturas: tiburones, pulpos, erizos y medusas eléctricas
    const HIT_MSG = { shark: '', octo: '¡Un tentáculo! Si brilla, aléjate de ese lado', urchin: '¡Erizo! Sus púas no se tocan', zap: '' };
    { const K = sea.foes.king(); if (K && !kingCardShown && !isAutoMode() && K.pos.distanceTo(player.pos) < 13) { kingCardShown = true; sea.foes.hold = true; showBossCard('pulpo', '', () => { sea.foes.hold = false; }); } }
    for (const h of sea.foes.update(dt, player, { inDome: !!sea.inDome(p), auto: isAutoMode(), surface: sea.surface })) if (player.damage(1, h.from)) { player.vel.copy(h.push); audio.play(h.kind === 'zap' ? 'zap' : h.kind === 'urchin' ? 'fire' : 'hitHeavy'); combat.shake(0.2, 0.25); onceToast('mr_' + h.kind, HIT_MSG[h.kind]); }
    for (const ev of sea.foes.events.splice(0)) {
      if (ev.type === 'sharkAim') { audio.play('growl', ev.pos); onceToast('mr_shark_aim', `${keyOf('attack')}`); }
      else if (ev.type === 'sharkCharge') { audio.play('roar', ev.pos); input.rumble(160, 0.5); }
      else if (ev.type === 'octoWind') audio.play('windup', ev.pos);
      else if (ev.type === 'octoSlam') { audio.play('stomp', ev.pos); combat.shake(0.15, 0.2); }
      else if (ev.type === 'inkShot') audio.play('bubble', ev.pos);
      else if (ev.type === 'ink') { inkT = 2.6; audio.play('gulp'); onceToast('mr_ink', '¡Tinta! No ves nada por un momento: aléjate nadando'); }
      else if (ev.type === 'zap') { audio.play('zap', ev.pos); if (vfx) vfx.shock(ev.pos, 0xfff27a, 4, 0.4); }
      else if (ev.type === 'foeHurt') { audio.play(ev.kind === 'shark' ? 'enemyHurt' : 'hitHeavy', ev.pos); fx.sparkle(ev.pos, 12, 0xffffff); if (vfx) vfx.impact(ev.pos, 0xcff4ff, true); combat.hitstop = 0.06; }
      else if (ev.type === 'foeDie') {
        audio.play('enemyDie', ev.pos); fx.sparkle(ev.pos, 24, 0xbff4ff); if (vfx) vfx.burst(ev.pos, 0x9fe8ff, 30, 1.4, 0.2);
        if (!isAutoMode()) addEcos(ev.kind === 'king' ? 10 : ev.kind === 'shark' ? 4 : 3, ev.pos);
        if (ev.kind === 'king') { S.set(ev.flag || 'mr_pulpo'); music.stinger('hallazgo'); toast(''); world.refreshItems && world.refreshItems(); }
      }
    }
    if (player.events.some(e => e.type === 'swimdash')) { fx._spawn(player.pos.clone().setY(player.pos.y + 1), new THREE.Vector3(0, 0.6, 0), { life: 0.6, size: 0.3, grow: 1.5, color: 0xe8fbff, opacity: 0.5, grav: 0 }); }
    for (const ev of sea.events.splice(0)) if (ev.type === 'coral') { audio.play('crumble'); combat.shake(0.25, 0.3); fx.debris(ev.pos); input.rumble(200, 0.6); toast('¡Coral roto!'); }
    if (player.inSub) {
      sea.ram(p, player.vel);
      sea.sub.position.set(p.x, p.y - 0.4, p.z);
      sea.sub.rotation.y += Math.atan2(Math.sin(player.facing - sea.sub.rotation.y), Math.cos(player.facing - sea.sub.rotation.y)) * Math.min(1, dt * 5);
      sea.sub.rotation.z = Math.max(-0.2, Math.min(0.2, -player.vel.x * 0.01));
      // Lía a los mandos, dentro de la cabina de cristal
      sea.sub.updateMatrixWorld(); const seat = sea.sub.localToWorld(sea.sub.userData.seat.clone());
      player.mesh.visible = true; player.mesh.position.copy(seat); player.mesh.rotation.set(0, sea.sub.rotation.y, 0); player.mesh.scale.setScalar(0.55);
      // estela de burbujas de la hélice
      const sp = Math.hypot(player.vel.x, player.vel.y, player.vel.z);
      if (sp > 1 && Math.random() < dt * 30) { const pp = sea.sub.localToWorld(new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.0 + (Math.random() - 0.5) * 0.6, 2.9)); fx._spawn(pp, new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.8 + Math.random(), (Math.random() - 0.5) * 0.6), { life: 1.4, size: 0.05 + Math.random() * 0.05, grow: 0.6, color: 0xe8fbff, opacity: 0.8, grav: 2.5 }); }
    } else if (player.mesh.scale.x !== 1) player.mesh.scale.setScalar(1);
    // burbujas que suelta Lía al nadar
    if (player.swimming && !player.inSub && Math.random() < dt * 1.6) fx._spawn(new THREE.Vector3(player.pos.x, player.pos.y + 1.5, player.pos.z), new THREE.Vector3((Math.random() - 0.5) * 0.3, 1.2, (Math.random() - 0.5) * 0.3), { life: 1.6, size: 0.05, grow: 0.5, color: 0xe8fbff, opacity: 0.75, grav: 2 });
    // ahogo: sin aire, Lía deja de nadar y se hunde; al final pierde un corazón
    if (player.air <= 0 && !drown.on) { drown.on = true; drown.t = 0; player.drowning = true; audio.play('gulp'); }
    if (drown.on && player.air > 0.15) { drown.on = false; player.drowning = false; }
    if (drown.on) { drown.t += dt; if (drown.t > 3.4) drownDeath(); }
  }
  seaFx(dt);
}
function seaFx(dt) {
  const sea = world.sea; if (!sea) return;
  const a = player.air ?? 1, danger = Math.max(0, Math.min(1, (0.35 - a) / 0.35)), d = drown.on ? Math.min(1, drown.t / 3.4) : 0;
  const showAir = (player.swimming && !player.inSub) || a < 0.999;
  $('airBar').classList.toggle('hidden', !showAir || state === 'title');
  $('airFill').style.width = (a * 100).toFixed(1) + '%'; $('airBar').classList.toggle('low', a < 0.3);
  { const cap = ((player.diff && player.diff.air) || 22) * (player.mods.air || 1), secs = Math.ceil(a * cap), el = $('airSecs'); if (el) { el.textContent = player.inSub ? '' : `${secs} s`; el.classList.toggle('urgent', a < 0.35); } }
  $('drownFx').style.opacity = Math.min(1, danger * 0.85 + d * 0.4).toFixed(3);
  const blur = (danger > 0.5 ? (danger - 0.5) * 8 : 0) + d * 9, bright = 1 - danger * 0.3 - d * 0.7;
  renderer.domElement.style.filter = blur > 0.05 || bright < 0.99 ? `blur(${blur.toFixed(1)}px) brightness(${bright.toFixed(2)})` : '';
  inkT = Math.max(0, inkT - dt);
  $('blackout').style.opacity = Math.max(d > 0.6 ? (d - 0.6) / 0.4 : 0, Math.min(1, inkT / 1.2) * 0.82).toFixed(2);
  if (danger > 0 || d > 0) { // latidos cada vez más lentos
    drown.beatT -= dt;
    if (drown.beatT <= 0) { drown.beatT = 0.42 + danger * 0.7 + d * 1.6; audio.play('heart'); input.rumble(90, 0.35 + danger * 0.4); const v = $('drownFx'); v.classList.remove('beat'); void v.offsetWidth; v.classList.add('beat'); }
  } else drown.beatT = 0;
  // bajo el agua: niebla azul y tinte
  const under = camera.position.y < sea.surface - 0.05;
  if (!aboveFog) aboveFog = scene.fog;
  if (under) { if (!underFog) underFog = new THREE.Fog(0x0e5a7a, 3, 48); scene.fog = underFog; } else scene.fog = aboveFog;
  $('underTint').classList.toggle('hidden', !under);
  music.ambient(under ? 'underwater' : ZONE_AMB[zone.id]); // bajo el agua: burbujas y corrientes
}
function clearSeaFx() {
  renderer.domElement.style.filter = ''; for (const id of ['drownFx', 'blackout']) $(id).style.opacity = 0;
  $('airBar').classList.add('hidden'); $('underTint').classList.add('hidden'); if (zone) music.ambient(ZONE_AMB[zone.id]);
  drown.on = false; player.drowning = false; player.air = 1; underFog = null; aboveFog = null;
}
function drownDeath() {
  drown.on = false; player.drowning = false;
  player.hp -= 1; $('hudHearts').classList.remove('hit'); void $('hudHearts').offsetWidth; $('hudHearts').classList.add('hit');
  if (player.hp <= 0) { player.hp = 0; startDeath(); return; }
  setSub(false, true); respawn(save.checkpoint); player.air = 1; player.vel.set(0, 0, 0);
  toast('');
}
function restartSeaLevel() {
  const pre = zone.flagPrefix || 'mr_';
  for (const k of Object.keys(save.flags)) if (k.startsWith(pre)) delete save.flags[k];
  save.checkpoint = zone.start.id; player.hp = player.maxHp; player.invuln = 1.5;
  setSub(false, true); clearSeaFx(); writeSave(save);
  $('fade').style.opacity = 0; state = 'play';
  enterZone(zone.id, zone.start.id);
  toast('');
}
function setSub(on, silent) {
  const sea = world.sea; if (!sea) { player.inSub = false; return; }
  if (on) {
    player.inSub = true; sea.parked = null; sea.sub.visible = true; player.swimming = true; player.air = 1;
    if (!silent) { audio.play('dash'); toast('A bordo: muévete, Espacio para subir y K para bajar. ¡Embiste los corales!'); }
  } else if (player.inSub) {
    player.inSub = false; sea.parked = sea.sub.position.clone(); player.mesh.visible = true;
    if (!silent) audio.play('splash');
  }
}
// el viento del Sello: fundido, aparecer junto al farol de vuelta y guardar allí
function warpTo(cp) {
  $('fade').style.opacity = 1; player.frozen = true; fx.rainbow(player.pos.clone().setY(player.pos.y + 1), 30);
  setTimeout(() => { save.checkpoint = cp; respawn(cp); writeSave(save); player.frozen = false; $('fade').style.opacity = 0; toast(''); fx.sparkle(player.pos.clone().setY(player.pos.y + 1), 30, 0xbff4ff); if (vfx) { vfx.circle(player.pos, 0xbff4ff, 2.6, 1.6); vfx.ascend(player.pos, 0xbff4ff, 1.4, 1); } }, 700);
}
function startDeath() {
  if (state === 'dead') return;
  state = 'dead'; deadT = 0;
  player.gesture('Death_A', { speed: 1.2, fadeIn: 0.05, fadeOut: 0.01 });
  audio.play('ko'); music.stinger('derrota');
}
function updateDeath(dt) {
  deadT += dt;
  player.update(dt, { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, pressed: () => false, held: () => false, walk: false }, cam.yaw);
  if (deadT > 1.0) $('fade').style.opacity = 1;
  if (deadT > 1.7 && endless.active) { endlessOver(); return; } // sin corazones en Aethra sin fin: fin de la carrera
  if (deadT > 1.7 && world.sea) { restartSeaLevel(); return; } // sin corazones bajo el mar: el nivel empieza de nuevo
  if (deadT > 1.7) {
    combat.spawnZone(zone, save); bossActive = false; $('bossbar').classList.add('hidden');
    player.hp = player.maxHp; player.invuln = 1.5;
    respawn(save.checkpoint);
    $('fade').style.opacity = 0; state = 'play';
    toast('');
    if (!challenge && !isAutoMode() && ++lossStreak >= 2) offerLowerDifficulty();
  }
}
// Garfio: elige el anillo más cercano delante de la cámara y lo marca en pantalla.
const _v = new THREE.Vector3();
function updateGrapple() {
  hookTarget = null;
  const hint = $('hookHint');
  if (!player.canGrapple || state !== 'play' || player.grapple) { hint.style.display = 'none'; return; }
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  let best = Infinity;
  for (const g of [...world.grapplePoints, ...combat.grapplePoints]) {
    if (g.active === false) continue;
    const dx = g.pos.x - player.pos.x, dy = g.pos.y - player.pos.y, dz = g.pos.z - player.pos.z;
    const d = Math.hypot(dx, dy, dz), dh = Math.hypot(dx, dz);
    if (d > 20 || d < 1.8) continue;
    const facing = dh < 2 ? 1 : (dx * fx + dz * fz) / dh;
    if (facing < 0.35) continue;
    const score = d * (1.6 - facing);
    if (score < best) { best = score; hookTarget = g; }
  }
  for (const g of world.grapplePoints) g.highlight = g === hookTarget;
  if (hookTarget) {
    _v.copy(hookTarget.pos).project(camera);
    if (_v.z < 1) {
      hint.style.display = 'block';
      hint.style.left = `${(_v.x * 0.5 + 0.5) * innerWidth}px`; hint.style.top = `${(-_v.y * 0.5 + 0.5) * innerHeight}px`;
      $('hookKey').textContent = input.usingGamepad ? input.padIcon('grapple') : input.isTouch ? 'GARFIO' : 'G';
    } else hint.style.display = 'none';
    if (input.pressed('grapple')) player.startGrapple(hookTarget);
  } else hint.style.display = 'none';
}
function inBox(p, b) { return p.x >= b[0] && p.y >= b[1] && p.z >= b[2] && p.x <= b[3] && p.y <= b[4] && p.z <= b[5]; }
function checkRegions() {
  if (state !== 'play') return;
  for (const r of zone.regions || []) if (!save.flags[r.flag] && inBox(player.pos, r.box)) S.set(r.flag);
  const B = zone.boss;
  if (B && combat.boss && combat.boss.state === 'sleep' && !bossCardCb && inBox(player.pos, B.region)) {
    bossActive = true;
    startDialog(zone.story.bossIntro, '', null, () => showBossCard(zone.boss.type, combat.boss.name, () => { combat.boss.wake(); bossHurt = false; }), 'boss');
  }
}
combat.onBossDefeated = () => {
  if (!bossHurt) logro('jefe_intacto');
  if (zone.id === 'eco_olvidado') logro('eco_secreto');
  else if (!isAutoMode() && addTo('guardianes', zone.id) >= 5) logro('cinco_guardianes');
  music.stinger('victoria'); addEcos(ECO_REWARD.jefe);
  bossActive = false;
  setTimeout(() => { startDialog(zone.story.bossDefeated, '', null, () => { zone.story.onBossDefeated && zone.story.onBossDefeated(S); player.gesture('Cheer', { speed: 1.2 }); }, 'win'); }, 300);
};
combat.onBossClang = () => { if (!hintClang) { hintClang = true; toast({ bosque_colgante: '', ruinas_vidrio: 'Su caparazón es irrompible. Haz que choque contra un pilar.', ciudad_engranajes: 'El latón es demasiado duro. Espera a que se atasque tras el puñetazo.', glaciar_eco: '', ciudadela_orden: '' }[zone.id] || 'Demasiado duro'); } };
combat.onKill = e => {
  if (arena.active) { arena.onKill(e); return; }
  if (!isAutoMode() && !challenge) { bump('enemigos'); addEcos(ECO_REWARD.enemigo, e.pos); }
  if (e.constructor.name === 'Avispa' && !isAutoMode() && bump('avispas') >= 10) logro('cazavispas');
};
// efectos especiales de las espadas de la Armería
combat.onWeaponHit = (e, pl) => {
  if (pl !== player || !player.gear) return;
  const W = weaponById(player.gear.w);
  if (W.fx === 'burn' && e.alive) {
    let n = 0; powers.fx.push({ t: 0, update: (dt, f) => { f.t += dt; if (!e.alive) return true; if (Math.random() < 0.4) fx.sparkle(e.pos.clone().setY(e.pos.y + 0.5 + Math.random() * 0.6), 1, 0xff8a3a); if (f.t > 0.9 * (n + 1)) { n++; e.hurt(1, e.pos.clone().add(new THREE.Vector3(0, 0, 0.01)), 0); audio.play('fire', e.pos); } return n >= 2; } });
  }
  if (W.fx === 'freeze' && e.alive && Math.random() < 0.25) enemyTarget(e).hit(0, 'ice', player.pos, { t: 1.5 });
};
combat.onBossPhase = b => toast((b && b.phaseMsg) || '');
combat.onLockHit = L => { world.openLock(L); if (L.flag) S.set(L.flag); audio.play('unlock'); fx.sparkle(L.pos, 30, 0xbff4ff); toast('¡La cerradura de hielo se rompe!'); };
combat.onAuraClang = () => { if (!hintAura) { hintAura = true; toast(player.canPulse ? '' : 'Un aura de sombra lo protege.'); } };
combat.onBonus = pos => { if (!isAutoMode() && !challenge && save) addEcos(1, pos); };
combat.onBossStun = () => { if (!hintStun) { hintStun = true; toast({ ruinas_vidrio: '¡Está aturdido! Golpea el cristal de su cola', ciudad_engranajes: '', glaciar_eco: '¡Cayó al suelo! Golpea el cuerno de cristal', ciudadela_orden: '¡Su barrera se rompió! Golpéalo ahora' }[zone.id] || '¡Ahora!'); } };
// Guía del jefe: qué hacer en cada momento + una flecha sobre lo que hay que golpear o alcanzar
const keyOf = a => input.usingGamepad ? input.padIcon(a) : input.isTouch ? { attack: 'GOLPE', dodge: 'ESQUIVA', jump: 'SALTO', grapple: 'GARFIO', shield: 'ESCUDO', pulse: 'PULSO' }[a] : { attack: 'J / clic', dodge: 'K', jump: 'Espacio', grapple: 'G', shield: 'V (mantén)', pulse: 'Z' }[a];
let guideArrow = null;
function bossGuide(b) {
  const K = a => `[${keyOf(a)}]`, type = zone.boss && zone.boss.type, st = b.state;
  if (b.seaKing) {
    const O = b.seaKing, head = O.pos.clone().setY(O.pos.y + 1.2 * O.s);
    if (st === 'windup') return { now: true, text: '¡Levanta un tentáculo brillante! Apártate de su lado antes de que golpee.' };
    return { now: st === 'slam' || st === 'hurt', text: `Nada hasta su cabeza y dale una estocada ${K('attack')} justo después de que golpee. Esquiva la tinta.`, at: head };
  }
  if (st === 'intro' || st === 'dying' || st === 'dead') return null;
  if (type === 'raiz') {
    const r = (b.roots || []).find(x => x.hittable);
    return r ? { now: true, text: `${K('attack')}`, at: r.pos.clone().setY(r.pos.y + 1.2) }
      : { text: '' };
  }
  if (type === 'escorpion') {
    if (st === 'stunned') return { now: true, text: `¡Está aturdido! Corre a su cola y golpea el cristal ${K('attack')}`, at: b.weak.pos.clone() };
    if (st === 'sweep') return { now: true, text: `¡Rayo láser! Sáltalo ${K('jump')}` };
    const P = (combat.world && combat.world.pillars || world.pillars || []).filter(p => p.alive);
    let near = null, d = Infinity; for (const p of P) { const q = Math.hypot(p.pos.x - player.pos.x, p.pos.z - player.pos.z); if (q < d) { d = q; near = p; } }
    return { text: `Ponte delante de un pilar de cristal. Cuando embista, esquiva ${K('dodge')} y chocará contra el pilar.`, at: near ? near.pos.clone().setY(near.pos.y + 3.2) : null };
  }
  if (type === 'coloso') {
    if (st === 'stuck') {
      const onTop = player.pos.y - b.pos.y > 4;
      return onTop ? { now: true, text: `¡Golpea el núcleo azul de su pecho! ${K('attack')}`, at: b.weak.pos.clone() }
        : { now: true, text: `${K('grapple')}`, at: b.gp.pos.clone() };
    }
    if (st === 'stomp') return { text: `¡Ondas de choque! Sáltalas ${K('jump')} cuando lleguen.` };
    if (st === 'raise' || st === 'slam') return { now: true, text: `¡Va a dar un puñetazo! Sal del círculo rojo ${K('dodge')}` };
    return { text: '' };
  }
  if (type === 'sierpe') {
    if (st === 'downed') return { now: true, text: `¡Cayó! Golpea el cuerno de cristal ${K('attack')}`, at: b.weak.pos.clone() };
    return { text: `${K('shield')}` };
  }
  if (type === 'vaelor' || type === 'eco') {
    if (st === 'exposed') return { now: true, text: `¡Sin barrera! Golpéalo ahora ${K('attack')}`, at: b.pos.clone().setY(b.pos.y + 2.6) };
    return { text: `${K('pulse')}${K('shield')}` };
  }
  return null;
}
// Tarjeta «Cómo vencerlo»: sale ANTES de la pelea, con el jefe quieto; al tocar (o a los 15 s) desaparece y empieza el combate
const BOSS_HOW = {
  raiz: ['', '', ''],
  escorpion: ['', '', '', ''],
  coloso: ['', '', '', ''],
  sierpe: ['', ''],
  vaelor: ['', ''],
  eco: ['', ''],
  pulpo: ['', '', ''],
};
let bossCardCb = null, bossCardT = 0;
function showBossCard(type, name, done) {
  const steps = BOSS_HOW[type]; if (!steps || isAutoMode() || window.__aethraNoCard) { done(); return; }
  let el = $('bossCard');
  if (!el) { el = document.createElement('div'); el.id = 'bossCard'; document.body.appendChild(el); el.addEventListener('pointerdown', () => closeBossCard()); }
  el.innerHTML = `<b>CÓMO VENCER ${name ? 'A ' + name.toUpperCase() : ''}</b><ol>${steps.map(t => `<li>${t.replace(/\{(\w+)\}/g, (m, a) => `<span class="k">${keyOf(a)}</span>`)}</li>`).join('')}</ol><small>${input.isTouch ? 'Toca' : 'Pulsa cualquier botón'} para empezar</small>`;
  el.classList.add('on'); bossCardCb = done; bossCardT = 0; player.frozen = true; audio.play('open');
}
function closeBossCard() {
  if (!bossCardCb || bossCardT < 0.6) return;
  $('bossCard').classList.remove('on'); const cb = bossCardCb; bossCardCb = null; player.frozen = false; audio.play('uiMove'); cb();
}
function tickBossCard(dt) {
  if (!bossCardCb) return; bossCardT += dt;
  if (bossCardT > 15 || (bossCardT > 0.6 && ['jump', 'attack', 'interact', 'click', 'dodge'].some(a => input.pressed(a)))) closeBossCard();
}
function updateBossGuide(b, show, dt) {
  const g = show && state === 'play' ? bossGuide(b) : null;
  $('bossGuide').style.display = 'none'; // durante la pelea, sin texto encima: solo la flecha sobre el objetivo (las instrucciones salen antes, en la tarjeta)
  if (!guideArrow) {
    guideArrow = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.95, depthTest: false });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 4), m); cone.rotation.x = Math.PI; cone.position.y = 0.45; cone.renderOrder = 999; guideArrow.add(cone);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 24), m); ring.rotation.x = Math.PI / 2; ring.position.y = -0.2; ring.renderOrder = 999; guideArrow.add(ring);
    guideArrow.userData.ring = ring; scene.add(guideArrow);
  }
  if (guideArrow.parent !== scene) scene.add(guideArrow);
  guideArrow.visible = !!(g && g.at);
  if (guideArrow.visible) {
    const t = performance.now() / 1000;
    guideArrow.position.copy(g.at).setY(g.at.y + 1.1 + Math.abs(Math.sin(t * 4)) * 0.45); guideArrow.rotation.y = t * 2;
    guideArrow.children.forEach(c => c.material.color.setHex(g.now ? 0x9ff0ff : 0xffe27a));
    guideArrow.userData.ring.scale.setScalar(1 + (t * 1.5 % 1) * 0.8);
  }
}
function updateCombatHUD() {
  if (player.hp !== lastHp || player._lastMax !== player.maxHp) {
    lastHp = player.hp; player._lastMax = player.maxHp;
    $('hudHearts').innerHTML = '♥'.repeat(Math.max(0, player.hp)) + `<span class="e">${'♥'.repeat(Math.max(0, player.maxHp - player.hp))}</span>`;
  }
  let b = combat.boss;
  let show = b && (b.state === 'intro' || b.fighting || b.state === 'dying');
  if (!show && world.sea && world.sea.foes && state === 'play') { // el Pulpo Rey de Mareth también tiene barra y guía
    const K = world.sea.foes.king(); if (K && K.pos.distanceTo(player.pos) < 16 * K.s / 1.8) { b = { name: K.name, hp: K.hp, maxHp: K.maxHp, state: K.state, seaKing: K, pos: K.pos }; show = true; }
  }
  $('bossbar').classList.toggle('hidden', !show);
  if (show) { $('bossName').textContent = b.name; $('bossFill').style.width = `${Math.max(0, b.hp / b.maxHp) * 100}%`; }
  updateBossGuide(b, show);
}

// ---------- UI ----------
function updateGlideBar() { // aguante del planeador
  const show = state === 'play' && player.canGlide && !player.grounded && (player.gliding || player.stamina < player.glideMax - 0.05);
  $('glideBar').classList.toggle('hidden', !show);
  if (!show) return;
  const k = player.stamina / player.glideMax;
  $('glideFill').style.width = (k * 100).toFixed(1) + '%';
  $('glideBar').classList.toggle('low', k < 0.28);
}
function updateHUD() {
  updateGlideBar();
  const total = zone.fragments.length, got = zone.fragments.filter(f => save.fragments.includes(f.id)).length;
  $('hudFrag').textContent = `◆ ${got}/${total}`;
  $('hudEcos').textContent = `✧ ${save.ecos || 0}`; updatePortalHUD();
}
// Ecos (✧): la moneda de la Armería
let ecoPopT = 0;
// ---------- Portal de rescate ----------
// Se encuentra en vasijas (o se compra en la Tienda). Al caer al vacío, se activa: un portal se abre debajo,
// la protagonista lo atraviesa y sale por otro portal en el aire, sobre el siguiente lugar seguro del camino.
const items = () => (save.items = save.items || {});
let lastGround = null, portalFx = null;
function updatePortalHUD() {
  let c = $('hudPortal');
  if (!c) { c = document.createElement('div'); c.className = 'chip'; c.id = 'hudPortal'; c.title = ''; $('hud').appendChild(c); }
  const n = save ? (items().portal || 0) : 0; c.textContent = `🌀 ${n}`; c.style.display = n ? '' : 'none';
}
function falling() {
  return lastGround && !player.grounded && !player.swimming && !player.gliding && player.vel.y < -5 && player.pos.y < lastGround.y - 2.5 && !player.dead;
}
function portalSafePoint() {
  const from = lastGround || player.pos, SD = zone._sendero, sdef = SENDEROS[zone.id];
  // en un Sendero el camino avanza en línea: «adelante» es hacia el Sello, no hacia el objetivo de la historia
  const inRoute = SD && sdef && (from.x - sdef.start[0]) * sdef.dir > 1;
  const g = !inRoute && zone.story && zone.story.goal(S), goal = inRoute ? new THREE.Vector3(...SD.altar) : g && g.at ? new THREE.Vector3(...g.at) : null;
  // la plataforma de la que caíste no cuenta: se aparece en la siguiente
  const src = world.physics.boxes.find(b => from.x > b.minX - 0.6 && from.x < b.maxX + 0.6 && from.z > b.minZ - 0.6 && from.z < b.maxZ + 0.6 && Math.abs(b.maxY - from.y) < 0.8);
  const ahead = (x, z) => inRoute ? (x - from.x) * sdef.dir : goal ? Math.hypot(from.x - goal.x, from.z - goal.z) - Math.hypot(x - goal.x, z - goal.z) : 0;
  const srcAhead = src ? Math.max(ahead(src.minX, (src.minZ + src.maxZ) / 2), ahead(src.maxX, (src.minZ + src.maxZ) / 2)) : 0;
  let best = null, bs = Infinity;
  for (const b of world.physics.boxes) {
    if (b === src || b.off || b.crumble || b.blink || b.delta || b.noPortal) continue;
    const w = b.maxX - b.minX, d = b.maxZ - b.minZ; if (w < 2.4 || d < 2.4 || b.maxY - b.minY < 0.25) continue;
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, top = b.maxY;
    if (top > from.y + 8 || top < from.y - 25) continue;
    const dist = Math.hypot(cx - from.x, cz - from.z); if (dist > 55 || dist < 1) continue;
    // que no haya otra caja encima (casas, rocas): hace falta sitio para aparecer
    if (world.physics.boxes.some(q => q !== b && cx > q.minX && cx < q.maxX && cz > q.minZ && cz < q.maxZ && q.minY < top + 2.2 && q.maxY > top + 0.1)) continue;
    let score;
    // el siguiente lugar seguro: el más cercano a donde estabas que quede más cerca del objetivo (si no hay, el más cercano)
    score = dist; if (goal && ahead(cx, cz) < srcAhead + 0.5) score += 1000;
    if (score < bs) { bs = score; best = new THREE.Vector3(cx, top, cz); }
  }
  return best;
}
function portalRing(pos, color) {
  const g = new THREE.Group(); g.position.copy(pos);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 12, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.05, 40), new THREE.MeshBasicMaterial({ color: 0x1a0a3a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  const swirl = new THREE.Mesh(new THREE.RingGeometry(0.2, 1.0, 40, 1, 0, Math.PI * 1.4), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = disc.rotation.x = swirl.rotation.x = -Math.PI / 2; g.add(ring, disc, swirl); g.userData.swirl = swirl; g.scale.setScalar(0.01);
  scene.add(g); return g;
}
function usePortal() {
  if (portalFx || !save || (items().portal || 0) <= 0 || !falling()) return false;
  const dest = portalSafePoint(); if (!dest) { toast(''); return false; }
  items().portal--; writeSave(save); updatePortalHUD(); bump('portales');
  const inP = portalRing(player.pos.clone().setY(player.pos.y - 0.6), 0x9a6aff);
  portalFx = { t: 0, inP, outP: null, dest, phase: 'in', s0: player.mesh.scale.x };
  player.frozen = true; player.vel.set(0, 0, 0); audio.play('tele'); music.stinger('hallazgo'); input.rumble(200, 0.5);
  if (vfx) vfx.flash(player.pos.clone().setY(player.pos.y + 0.5), 0xb08aff, 4, 0.4);
  return true;
}
function tickPortal(dt) {
  if (player.grounded && !player.swimming && player.pos.y > -200) { if (!lastGround) lastGround = new THREE.Vector3(); lastGround.copy(player.pos); }
  $('tPortal') && $('tPortal').classList.toggle('show', !!(save && (items().portal || 0) > 0 && falling() && !portalFx && state === 'play'));
  if (!portalFx && state === 'play' && falling() && (input.pressed('portal') || (input.usingGamepad && input.pressed('jump') && player.jumps >= 2))) usePortal();
  const P = portalFx; if (!P) return;
  P.t += dt; const sw = q => q && (q.userData.swirl.rotation.z += dt * 6);
  sw(P.inP); sw(P.outP);
  if (P.phase === 'in') { // el portal se abre debajo y la traga
    P.inP.scale.setScalar(Math.min(1, P.t * 4));
    player.mesh.scale.setScalar(P.s0 * Math.max(0.01, 1 - Math.max(0, P.t - 0.2) * 3)); player.pos.y -= dt * 2;
    if (P.t > 0.55) {
      P.phase = 'out'; P.t = 0; player.mesh.visible = false;
      P.outP = portalRing(P.dest.clone().setY(P.dest.y + 4.2), 0x6ae8ff); P.outP.rotation.x = Math.PI; // boca abajo: se cae de él
      player.teleport(P.dest.x, P.dest.y + 3.6, P.dest.z, player.facing); cam.snap(player);
      audio.play('tele', P.dest); fx.sparkle(P.dest.clone().setY(P.dest.y + 4), 30, 0x9fe8ff);
    }
  } else if (P.phase === 'out') {
    P.outP.scale.setScalar(Math.min(1, P.t * 5)); P.inP.scale.setScalar(Math.max(0.01, 1 - P.t * 3));
    if (P.t > 0.25 && !P.shown) { P.shown = true; player.mesh.visible = true; player.frozen = false; player.vel.set(0, -2, 0); player.invuln = 1.2; } // (otra parte del juego puede volver a mostrarla antes: por eso la marca propia)
    player.mesh.scale.setScalar(P.s0 * Math.min(1, Math.max(0.01, (P.t - 0.25) * 4)));
    if (P.t > 1.2) { P.outP.scale.setScalar(Math.max(0.01, 1 - (P.t - 1.2) * 3)); }
    if (P.t > 1.6) { scene.remove(P.inP); scene.remove(P.outP); player.mesh.scale.setScalar(P.s0); player.mesh.visible = true; player.frozen = false; portalFx = null; }
  }
}
function addEcos(n, pos) {
  if (!save || isAutoMode() || !n) return;
  save.ecos = (save.ecos || 0) + n;
  const el = $('hudEcos'); el.textContent = `✧ ${save.ecos}`; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  if (pos && n >= 3) fx.sparkle(pos.clone().setY(pos.y + 1), Math.min(16, 4 + n), 0xffe9a8);
  if (n >= 10) toast(`✧ +${n} Monedas`);
}
let toastT = 0;
function toast(msg) { $('toast').textContent = msg; $('toast').style.opacity = 1; toastT = 2.4; }
// ---------- logros ----------
const isAutoMode = () => !!(player.diff && player.diff.auto);
const achvQ = []; let achvT = 0, glideRun = 0, bossHurt = false;
// los logros son de la partida en juego (durante un desafío, de la partida desde la que se abrió)
const partida = () => (challenge ? challenge.owner : save);
function persistPartida() { const sv = partida(); if (!sv) return; if (challenge) writeSlot(getSlot(), sv); else writeSave(save); }
function logro(id) { const L = unlock(partida(), id, isAutoMode()); if (L) { achvQ.push(L); persistPartida(); setTimeout(() => addGems(GEM_EARN.logro, 'logro nuevo'), 2500); } }
const bump = (k, by) => bumpL(partida(), k, by), addTo = (k, v) => addToL(partida(), k, v);
let misT = 0;
function logrosTick(dt) {
  if ((misT -= dt) <= 0) { misT = 1; if (state === 'play' || state === 'arena') checkMissions(); }
  glideRun = player.gliding && !player.grounded ? glideRun + dt : 0;
  if (glideRun >= 12) logro('ave');
  if (achvT > 0 && (achvT -= dt) <= 0) $('achv').classList.remove('show');
  if (achvT <= -0.5 && achvQ.length) {
    const L = achvQ.shift(); achvT = 3.4;
    $('achvIcon').textContent = L.icon; $('achvTitle').textContent = L.title; $('achvDesc').textContent = L.desc; $('achv').querySelector('small').textContent = L.kicker || 'Logro conseguido';
    $('achv').classList.add('show'); audio.play('unlock');
  }
  if (achvT <= 0) achvT = Math.max(-1, achvT - dt);
}
const STORY_FRAGS = Object.entries(ZONES_BASE).flatMap(([, Z]) => (Z.fragments || []).map(f => f.id));

let bannerT = 0;
function banner(a, b) { $('zbT1').textContent = a; $('zbT2').textContent = b; $('zoneBanner').style.opacity = 1; bannerT = 2.8; }

function showOverlay(id) {
  for (const o of ['title', 'pause']) $(o).classList.toggle('hidden', o !== id);
  $('hud').classList.toggle('hidden', id === 'title');
  document.body.classList.toggle('atTitle', id === 'title'); // en el título no se ve el HUD del juego
  if (id === 'title') clearSeaFx();
}
function showPausePanel(p) {
  $('pauseMain').classList.toggle('hidden', p !== 'main');
  $('controlsPanel').classList.toggle('hidden', p !== 'controls');
  $('settingsPanel').classList.toggle('hidden', p !== 'settings');
  $('savePanel').classList.toggle('hidden', p !== 'save');
}

// ---------- pantalla de título: Continuar / Nueva partida ----------
const DIFF_INFO = [
  ['facil', 'Cuento', '', '☁'],
  ['normal', 'Aventura', '', '⚔'],
  ['dificil', 'Leyenda', '', '♜'],
  ['auto', 'Automático', '', '★'],
];
const diffName = k => (DIFF_INFO.find(d => d[0] === k) || DIFF_INFO[1])[1];
const lookColor = sv => { const look = { ...DEFAULT_CUSTOM, ...((sv && sv.custom) || {}) }; return '#' + ((CUSTOM.ropa.find(o => o[0] === look.ropa) || CUSTOM.ropa[0])[3]).toString(16).padStart(6, '0'); };
const slotName = (sv, n) => (sv && sv.name) || `Partida ${n}`;
function slotCard(n, sv, onclick) {
  const b = document.createElement('button'); b.className = 'slot';
  const Z = ZONES_BASE[sv.zone] || ZONES[sv.zone], got = Object.keys(storeOf(sv).got).length;
  b.innerHTML = `<span class="dot" style="background:${lookColor(sv)}"></span><span style="flex:1"><b>${escapeHtml(slotName(sv, n))}</b><small>${Z ? Z.subtitle + ' · ' + Z.title : ''}</small>`
    + `<span class="meta"><span>⏱ ${fmtTime(sv.playTime || 0)}</span><span>◆ ${sv.fragments.length}</span><span>✦ ${(sv.relics || []).length}</span><span>🏆 ${got}/${LOGROS.length}</span></span></span><span class="dd">${diffName(sv.difficulty || settings.difficulty)}</span>`;
  b.onclick = onclick; return b;
}
function escapeHtml(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const TITLE_PANELS = ['loginPanel', 'namePanel', 'replacePanel', 'diffPanel', 'slotsPanel', 'hubPanel', 'challengesPanel'];
function titlePanel(id) {
  for (const p of TITLE_PANELS) $(p).classList.toggle('hidden', p !== id);
  $('titleMain').classList.toggle('hidden', !!id);
  navSig = '';
  const f = id && $(id).querySelector('input, button:not(:disabled)'); if (f && !input.isTouch) setTimeout(() => f.focus(), 30);
}
// cada partida guarda su propio aspecto de personaje
function applySlotLook() {
  if (!charLib) return;
  const sv = loadSave(); const cfg = (sv && sv.custom) || {};
  player.useModel(charLib, heroLook(sv && sv.hero, cfg)); player.setFight(player.canFight);
}
// héroe elegido: aspecto y ventajas
function applyHero() {
  if (!save) return;
  const h = heroUnlocked(heroById(save.hero), pieceCount(save)) ? heroById(save.hero) : HEROES[0];
  save.hero = h.id; world.heroId = h.id;
  { // voz propia de cada personaje (y de cada estilo de tu heroína)
    const STYLE_V = { lia: '', kael: 'gloom', marta: 'grace', tomas: 'grounded' };
    const HERO_VOICE = { kael: ['mild', 1], marta: ['grace', 1], tomas: ['curiosity', 1], nerea: ['grounded', 1.05], brasa: ['flair', 1], ilan: ['mild', 0.82] };
    const v = h.id === 'lia' ? [STYLE_V[(save.custom && save.custom.estilo) || 'lia'] ?? '', 1] : HERO_VOICE[h.id] || ['', 1];
    audio.setVoice(v[0], v[1]);
  } world.heroLook = customLook(save.custom || {}); const gg = gearOf(save); player.gear = { w: gg.arma, a: gg.armadura }; player.mods = mergeMods(h.mods, save);
  if (!charLib) player.equip(gg.arma, gg.armadura);
  if (charLib) { player.useModel(charLib, heroLook(h.id, save.custom)); player.setFight(player.canFight); }
  if (!isAutoMode() && !challenge) addTo('heroes', h.id);
}
function refreshTitle() {
  $('bContinue').classList.toggle('hidden', listSaves().length === 0);
  { const sv = loadSave() || (listSaves()[0] || {}).s; $('titleWho').textContent = sv ? `Juegas como ${slotName(sv, getSlot())} · se cambia en «Continuar»` : 'Carreras, Destrucción y Arena: te pedimos solo tu nombre para empezar'; }
  titlePanel(null);
}
refreshTitle();

// --- Nueva partida: nombre → dificultad → personaje ---
const nueva = { name: '', slot: 0, diff: 'normal' };
$('bNew').onclick = () => { if (!portal.name && !listSaves().length && !$('bNew').dataset.asked) { askPlayedBefore(); return; } nueva.quick = null; $('namePanel').querySelector('.stepTag').textContent = 'Nueva partida · paso 1 de 3'; audio.unlock(); $('nickInput').value = ''; $('nameMsg').textContent = ''; titlePanel('namePanel'); };
$('bNameBack').onclick = () => { nueva.quick = null; titlePanel(null); };
$('nickInput').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('bNameOk').click(); };
$('bNameOk').onclick = () => {
  const name = $('nickInput').value.trim().replace(/\s+/g, ' ');
  if (!name && !input.usingGamepad) { $('nameMsg').textContent = 'Escribe un nombre para tu partida.'; return; }
  if (isBad(name)) { $('nameMsg').textContent = 'Ese nombre no está permitido. Prueba con otro.'; return; }
  nueva.name = (name || `Jugador ${freeSlot() || 1}`).slice(0, 16); // con mando no se puede escribir: nombre por defecto
  nueva.slot = freeSlot();
  if (nueva.quick && nueva.slot) { const mode = nueva.quick; nueva.quick = null;
    const sv = newSave({ name: nueva.name, difficulty: 'normal', custom: settings.custom || null }); storeOf(sv); sv.logros = { got: {}, n: {} };
    setSlot(nueva.slot); writeSlot(nueva.slot, sv); refreshTitle(); quickMode(mode); return; }
  if (!nueva.slot) { // no queda sitio: elegir una para reemplazar
    const list = $('replaceList'); list.innerHTML = '';
    for (const { n, s: sv } of listSaves()) {
      const b = slotCard(n, sv, () => {
        if (!b.dataset.ok) { b.dataset.ok = '1'; b.querySelector('b').textContent = `¿Reemplazar «${slotName(sv, n)}»? Pulsa otra vez`; return; }
        nueva.slot = n; showDiffPanel();
      });
      list.appendChild(b);
    }
    titlePanel('replacePanel'); return;
  }
  showDiffPanel();
};
$('bReplaceBack').onclick = () => titlePanel('namePanel');
function showDiffPanel() {
  const box = $('diffCards'); box.innerHTML = '';
  for (const [k, name, desc, ic] of DIFF_INFO) {
    const b = document.createElement('button');
    b.className = 'modeCard' + (k === 'normal' ? ' rec' : ''); b.innerHTML = `<span class="mi">${ic}</span><span><b>${name}${k === 'normal' ? ' <em class="recTag">Recomendado</em>' : ''}</b><small>${desc}</small></span>`;
    b.onclick = () => { nueva.diff = k; audio.play('open'); openCustom('new'); };
    box.appendChild(b);
  }
  titlePanel('diffPanel');
}
$('bDiffBack').onclick = () => titlePanel('namePanel');
function createPartida(custom) {
  const sv = newSave({ name: nueva.name, difficulty: nueva.diff, custom });
  storeOf(sv); // logros vacíos de la partida (hereda los antiguos solo si los había)
  sv.logros = { got: {}, n: {} };
  setSlot(nueva.slot); writeSlot(nueva.slot, sv);
  startGame(sv);
}

// --- Continuar: lista de partidas y menú de cada una ---
$('bContinue').onclick = () => {
  audio.unlock();
  const list = $('slotList'); list.innerHTML = '';
  for (const { n, s: sv } of listSaves()) list.appendChild(slotCard(n, sv, () => { setSlot(n); applySlotLook(); audio.play('open'); openHub(); }));
  titlePanel('slotsPanel');
};
$('bSlotsBack').onclick = () => titlePanel(null);
function openHub() {
  if (KD) { titlePanel(null); return; } // Kart Destruction no tiene el panel de la aventura
  setTimeout(() => { try { if ($('hubPanel').classList.contains('hidden')) return; const sv = loadSave(); if (sv) { save = sv; storeOf(save); checkAmigos(); updPinHint(); } } catch (e) {} }, 400);
  const sv = loadSave(); if (!sv) { refreshTitle(); return; }
  const Z = ZONES_BASE[sv.zone] || ZONES[sv.zone];
  $('hubHead').innerHTML = `<span class="dot" style="background:${lookColor(sv)}"></span><span><b>${escapeHtml(slotName(sv, getSlot()))}</b><small>${Z ? Z.subtitle + ' · ' + Z.title : ''} · ${diffName(sv.difficulty || settings.difficulty)} · ⏱ ${fmtTime(sv.playTime || 0)}</small></span>`;
  $('bHubDelete').textContent = 'Borrar partida'; delete $('bHubDelete').dataset.ok;
  const ex = $('hubExtras'); ex.innerHTML = '';
  if (sv.flags.juego_completado) {
    for (const [id, label] of [['eco_olvidado', ''], ['forja_ignis', ''], ['abismo_mareth', '']]) {
      const b = document.createElement('button'); b.className = 'btn alt small'; b.textContent = label;
      b.onclick = () => { audio.unlock(); music.init(); goFull(); save = sv; applyPartida(); showOverlay(null); enterZone(id); };
      ex.appendChild(b);
    }
  }
  if (sv.flags.creditos) { const b = document.createElement('button'); b.className = 'btn alt small'; b.textContent = ''; b.onclick = () => playCredits(sv, () => { showOverlay('title'); openHub(); }); ex.appendChild(b); }
  ex.classList.toggle('hidden', !ex.children.length);
  titlePanel('hubPanel');
}
$('bHubPlay').onclick = () => startGame(loadSave() || newSave());
$('bHubBack').onclick = () => $('bContinue').click();
$('bHubLogros').onclick = () => openTrophies('title');
$('bHubCustom').onclick = () => openCustom('title');
$('bHubDelete').onclick = () => {
  const b = $('bHubDelete');
  if (!b.dataset.ok) { b.dataset.ok = '1'; b.textContent = (Cuenta.ok && !Cuenta.tienePin) ? '⚠ Sin PIN no se podrá recuperar. Pulsa otra vez para borrarla' : '¿Seguro? Pulsa otra vez para borrarla'; if (Cuenta.ok && !Cuenta.tienePin) maybeProtect('borrar', true); return; }
  deleteSave(getSlot()); audio.play('open'); toast('Partida borrada');
  if (listSaves().length) $('bContinue').click(); else refreshTitle();
};

// En el teléfono: pantalla completa y horizontal al empezar a jugar
function goFull() {
  if (!input.isTouch) return;
  try { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (r && r.then) r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (e) {}
}
// dificultad y aspecto de la partida en juego
function applyPartida() {
  const dk = DIFF[save && save.difficulty] ? save.difficulty : (DIFF[settings.difficulty] ? settings.difficulty : 'normal');
  if (save && !save.difficulty) save.difficulty = dk;
  player.diff = DIFF[dk]; combat.difficulty = dk; lossStreak = 0;
}
function startGame(s) {
  audio.unlock(); music.init(); goFull();
  if (!s.custom && settings.custom) s.custom = settings.custom; // partidas antiguas: el aspecto que había elegido
  save = s; storeOf(save); applyPartida();
  applyHero();
  writeSave(save);
  showOverlay(null);
  enterZone(save.zone, save.checkpoint);
}
// ---------- modo automático: Lía supera los retos sola ----------
// Camina hacia el objetivo; si hay un hueco, una subida o se atasca, vuela con el planeador hasta él.
// Al llegar habla, recoge, enciende cristales, rompe cerraduras o barreras, y en los jefes los derrota poco a poco.
const auto = { stats: { flights: 0, edges: 0, fails: 0, kinds: {} }, fly: null, stuckT: 0, last: new THREE.Vector3(), nearT: 0, goalKey: '', bossT: 0, atkT: 0, readT: 0, endT: 0 };
function nearestFragment() {
  let best = null, bd = Infinity;
  for (const it of world.interactables) if (it.type === 'fragment') { const d = it.pos.distanceTo(player.pos); if (d < bd) { bd = d; best = it; } }
  if (!best) return null; const v = best.pos.clone(); v.precise = true; return v;
}
function autoTarget() {
  if (window.__forceT) { const v = new THREE.Vector3(...window.__forceT); v.precise = false; return v; } // pruebas: objetivo forzado
  if (challenge) { const f = nearestFragment(); if (f) return f; if (world.portal && world.portal.open) { const v = world.portal.pos.clone(); v.precise = true; return v; } return null; } // cristales y luego el portal
  if (!zone.story) return null;
  const b = combat.boss;
  if (b && b.fighting) return null; // en la pelea se queda en su sitio
  const g = zone.story.goal(S); if (!g) return null;
  if (g.auto) return new THREE.Vector3(...g.auto); // pista para el modo automático (p. ej. adónde lleva una seta)
  return g.at ? new THREE.Vector3(...g.at) : nearestFragment(); // sin lugar marcado: busca fragmentos
}
function autoSolveNear(p, r) { // mecanismos cerca del objetivo
  for (const L of world.locks) if (!L.open && L.pos && L.pos.distanceTo(p) < r) combat.onLockHit(L);
  for (const C of world.lightCrystals) if (!C.on && C.pos.distanceTo(p) < r) { C.set(true); if (C.flag) S.set(C.flag); audio.play('unlock'); }
  for (const B of world.darkBarriers) if (!B.gone && B.pos.distanceTo(p) < r + (B.half || 0)) { world.dispelBarrier(B); if (B.flag) S.set(B.flag); audio.play('unlock'); }
}
function autoPilot(dt) {
  input.autoJump = false; input.autoDown = false;
  // diálogos: deja leer y avanza solo; en las elecciones toma la primera opción
  if (state === 'dialog' && dialog) {
    auto.readT += dt;
    const line = dialog.lines[dialog.i];
    if (dialog.shown >= dialog.full.length && auto.readT > 1.2 + dialog.full.length * 0.03) { auto.readT = 0; if (line && line.choices) choose(0); else input._pressed.add('interact'); }
    return;
  }
  auto.readT = 0;
  if (state === 'end') { auto.endT += dt; if (auto.endT > 6) { auto.endT = 0; const b = $('bNextChapter'); if (b && !b.classList.contains('hidden')) b.click(); } return; }
  auto.endT = 0;
  if (state !== 'play' || auto.fly) return;
  // enemigos cercanos: los golpea
  auto.atkT -= dt;
  for (const e of combat.enemies) if (e.alive && e.pos.distanceTo(player.pos) < 2.4 && auto.atkT <= 0) {
    player.facing = Math.atan2(-(e.pos.x - player.pos.x), -(e.pos.z - player.pos.z)); input._pressed.add('attack'); auto.atkT = 0.45;
    if (e.dispel) e.dispel();
  }
  // jefe: cada pocos segundos le acierta en su punto débil
  const b = combat.boss;
  if (b && b.fighting) {
    auto.bossT += dt; input.move.x = input.move.y = 0;
    const want = Math.atan2(-(b.pos.x - player.pos.x), -(b.pos.z - player.pos.z)); cam.yaw += angleDiff(want, cam.yaw) * Math.min(1, dt * 2);
    if (auto.bossT > 2.6) { auto.bossT = 0; input._pressed.add('attack'); combat.autoWound(); }
    return;
  }
  const T = autoTarget(); if (!T) { input.move.x = input.move.y = 0; return; }
  const dx = T.x - player.pos.x, dz = T.z - player.pos.z, dh = Math.hypot(dx, dz), up = T.y - player.pos.y;
  const key = `${zone.id}|${lastGoal}|${T.x.toFixed(1)},${T.z.toFixed(1)}`;
  if (key !== auto.goalKey) { auto.goalKey = key; auto.nearT = 0; auto.stuckT = 0; }
  if (dh < (T.precise ? 0.45 : 1.6) && Math.abs(up) < 2.2) { // llegó
    input.move.x = 0; input.move.y = auto.nearT > 1.5 && auto.nearT < 3.5 && !focus ? 1 : 0; auto.nearT += dt; // si no pasa nada, sigue un poco hacia delante
    if (focus && auto.nearT > 0.4 && talkCooldown <= 0) input._pressed.add('interact');
    autoSolveNear(T, 6);
    if (auto.nearT > 5) { // si nada cambia, prueba con todo lo que hay alrededor
      for (const it of world.interactables) if (it.pos.distanceTo(player.pos) < 6 && it.type !== 'fragment' && it.type !== 'relic' && it.active !== false) { openDialog(it); break; }
      autoSolveNear(player.pos, 12); auto.nearT = 0;
    }
    return;
  }
  // bajo el mar: nadar en línea recta (subiendo o bajando), buscando aire cuando falta
  if (world.sea) {
    const sea = world.sea, inD = sea.inDome(player.pos), tD = sea.inDome(T);
    if (player.swimming) { seaSwimPilot(T, dt); return; }
    if (inD ? tD !== inD : T.y < sea.surface - 0.5) { walkTo(T.x, T.z, dt, 1, true); return; } // salir de la cúpula o tirarse al agua
  }
  // recorrido de verdad: camino por las superficies (andar, saltar, planear, corrientes, setas, garfio)
  if (navLog.length > 300) navLog.splice(0, 150);
  if (autoNavStep(dt, T, key)) { auto.noPathT = 0; return; }
  auto.noPathT = (auto.noPathT || 0) + dt; // puede que el camino aparezca enseguida (una corriente que se activa)
  // sin camino posible: camina hacia el objetivo y, si se atasca, vuela (último recurso)
  const want = Math.atan2(-dx, -dz);
  steerTo(want, dt);
  auto.stuckT = player.pos.distanceTo(auto.last) < dt * 1.2 ? auto.stuckT + dt : Math.max(0, auto.stuckT - dt);
  auto.last.copy(player.pos);
  const ax = player.pos.x - Math.sin(want) * 1.2, az = player.pos.z - Math.cos(want) * 1.2;
  const ground = physics.raycast(ax, player.pos.y + 0.5, az, 0, -1, 0, 3);
  const noGround = player.grounded && ground > 2.5 && dh > 2;
  if (player.grounded && auto.noPathT > 2.5 && (auto.stuckT > 1.2 || up > 1.3 || noGround)) startAutoFly(T, want, '');
  if (noGround) input.move.x = input.move.y = 0;
}
function seaSwimPilot(T, dt) {
  const sea = world.sea, p = player.pos;
  auto.airSeek = !player.inSub && (player.air < 0.38 || (auto.airSeek && player.air < 0.95));
  const tgt = auto.airSeek ? sea.nearestAir(p) : T;
  const dx = tgt.x - p.x, dy = tgt.y - (p.y + 0.4), dz = tgt.z - p.z, dh = Math.hypot(dx, dz);
  const moved = p.distanceTo(auto.last); auto.last.copy(p);
  auto.swimStuck = moved < dt * 0.6 && dh > 1.5 ? (auto.swimStuck || 0) + dt : Math.max(0, (auto.swimStuck || 0) - dt);
  if (auto.swimStuck > 1.4) { auto.swimStuck = 0; auto.unstickT = 1.1; auto.unstickA = (auto.unstickA || 0) + 1; }
  const want = Math.atan2(-dx, -dz);
  if (auto.unstickT > 0) { auto.unstickT -= dt; input.autoJump = true; steerTo(want + (auto.unstickA % 2 ? 1.2 : -1.2), dt, 0.7); return; }
  steerTo(want, dt, dh > 1 ? 1 : Math.max(0.2, dh));
  input.autoJump = dy > 0.5; input.autoDown = dy < -0.5;
}
function steerTo(want, dt, speed = 1) {
  cam.yaw += angleDiff(want, cam.yaw) * Math.min(1, dt * 4);
  const rel = angleDiff(want, cam.yaw);
  input.move.x = -Math.sin(rel) * speed; input.move.y = Math.cos(rel) * speed;
}
const navAI = new AutoNav();
const navLog = []; const nd = n => `${n.ramp ? 'R' : ''}[${((n.minX + n.maxX) / 2).toFixed(1)},${n.top.toFixed(1)},${((n.minZ + n.maxZ) / 2).toFixed(1)} ${(n.maxX - n.minX).toFixed(1)}x${(n.maxZ - n.minZ).toFixed(1)}]`;
const nav = { path: null, i: 0, phase: 'go', t: 0, key: '', L: null, wasHooked: false, dj: false, failsHere: 0 };
function onNode(n) { // ¿Lía está de pie sobre esta superficie?
  if (!player.grounded) return false;
  const p = player.pos;
  if (p.x < n.minX - 0.3 || p.x > n.maxX + 0.3 || p.z < n.minZ - 0.3 || p.z > n.maxZ + 0.3) return false;
  if (n.ramp) return Math.abs(p.y - physics.rampHeight(n.ramp, Math.max(n.minX, Math.min(n.maxX, p.x)), Math.max(n.minZ, Math.min(n.maxZ, p.z)))) < 0.5;
  return Math.abs(p.y - n.top) < 0.6;
}
// andar esquivando: tantea direcciones libres alrededor (muros, cajas, casas) y elige la más cercana al destino
const walkAv = { best: Infinity, prog: 0, detour: 0, dAng: 0, jumpCd: 0 };
function wallAt(x, z, y) {
  for (const b of physics.boxes) {
    if (b.off) continue;
    if (x + 0.42 <= b.minX || x - 0.42 >= b.maxX || z + 0.42 <= b.minZ || z - 0.42 >= b.maxZ) continue;
    if (b.maxY > y + 0.45 && b.minY < y + 1.6) return true;
  }
  return false;
}
function groundAhead(x, z, y) { const g = physics.groundAt(x, z, 0.3, y + 1.6); return g.y > y - 1.2; } // alto de sondeo 1.6: las rampas suben
function freeDir(a, y) {
  const here = player.pos;
  for (const r of [0.7, 1.4, 2.1]) { const x = here.x - Math.sin(a) * r, z = here.z - Math.cos(a) * r; if (wallAt(x, z, y) || !groundAhead(x, z, y)) return false; }
  return true;
}
// ¿una maza de péndulo está a punto de cruzar el camino hacia W?
function pendulumAhead(here, W) {
  if (!world.hz || !world.hz.pends.length) return false;
  let dx = W.x - here.x, dz = W.z - here.z; const l = Math.hypot(dx, dz); if (l < 0.01) return false; dx /= l; dz /= l;
  for (const Pd of world.hz.pends) {
    const ahead = (Pd.x - here.x) * dx + (Pd.z - here.z) * dz;
    if (ahead < 0.9 || ahead > 2.8) continue;
    const px = here.x + dx * ahead, pz = here.z + dz * ahead;
    if (Math.abs(Pd.ball.y - (here.y + 0.9)) < 2.2 && Math.hypot(Pd.ball.x - px, Pd.ball.z - pz) < 2.1) return true;
  }
  return false;
}
function walkTo(x, z, dt, speed = 1, noAvoid = false) {
  const here = player.pos, d = Math.hypot(x - here.x, z - here.z);
  if (Math.hypot(x - (walkAv.tx ?? 1e9), z - (walkAv.tz ?? 1e9)) > 0.3) { walkAv.tx = x; walkAv.tz = z; walkAv.best = Infinity; walkAv.prog = 0; walkAv.detour = 0; } // destino nuevo
  let want = Math.atan2(-(x - here.x), -(z - here.z));
  // progreso: si en 0.8 s no se acerca, rodea
  walkAv.jumpCd -= dt;
  if (d < walkAv.best - 0.3) { walkAv.best = d; walkAv.prog = 0; } else walkAv.prog += dt;
  if (walkAv.detour > 0) { walkAv.detour -= dt; want = walkAv.dAng; if (walkAv.detour <= 0) walkAv.best = Infinity; }
  else if (player.grounded && !noAvoid && d > 1.5 && (walkAv.prog > 0.8 || !freeDir(want, here.y))) {
    let pick = null;
    for (const off of [0.5, -0.5, 1.0, -1.0, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7]) if (freeDir(want + off, here.y)) { pick = want + off; break; }
    if (pick != null) { walkAv.dAng = pick; walkAv.detour = 0.7; want = pick; }
    else if (walkAv.jumpCd <= 0) { input._pressed.add('jump'); walkAv.jumpCd = 1; }
    walkAv.prog = 0;
  }
  if (d < 0.6) walkAv.best = Infinity;
  steerTo(want, dt, speed);
}
function autoNavStep(dt, T, key) {
  const caps = { glide: player.canGlide, grapple: player.canGrapple, dash: player.canAirDash };
  const extras = { updrafts: world.updrafts, grapples: [...world.grapplePoints, ...combat.grapplePoints] };
  if (nav.key !== key || !nav.path) {
    if (!player.grounded) return nav.path != null; // planifica con los pies en el suelo
    nav.key = key; nav.path = navAI.plan(physics, player.pos, T, caps, extras); nav.i = 0; nav.phase = 'go'; nav.t = 0; nav.run = false;
    navLog.push(`PLAN a ${T.x.toFixed(0)},${T.y.toFixed(0)},${T.z.toFixed(0)}: ${nav.path ? nav.path.map(e => e.kind + nd(e.to)).join(' ') : ''}`);
    if (!nav.path) { nav.path = null; return false; }
  }
  const P = nav.path;
  if (nav.i >= P.length) { // ya en el suelo del objetivo: andar hasta él
    const lastN = P.length ? P[P.length - 1].to : null;
    if (lastN && player.grounded && !onNode(lastN)) { nav.path = null; nav.key = ''; return true; } // no está donde creía: replanificar
    if (lastN && player.grounded && !lastN.ramp) { // el objetivo flota fuera de esta isla (un cristal sobre el vacío): replanificar hacia otra isla y cogerlo al saltar
      const out = Math.hypot(Math.max(0, lastN.minX - T.x, T.x - lastN.maxX), Math.max(0, lastN.minZ - T.z, T.z - lastN.maxZ));
      if (out > 1 && (nav.floatT = (nav.floatT || 0) + dt) > 0.3) { nav.floatT = 0; nav.path = null; nav.key = ''; return true; }
    }
    const upT = T.y - player.pos.y, dT = Math.hypot(T.x - player.pos.x, T.z - player.pos.z);
    if (upT > 1.2 && dT < 1.6 && (nav.hopT = (nav.hopT || 0) + dt) < 12) { // objetivo en lo alto: salto doble y, si hay corriente, planear dentro
      if (player.grounded || (player.vel.y < 0.5 && player.jumps < 2)) input._pressed.add('jump');
      input.autoJump = true;
      if (dT > 0.3) steerTo(Math.atan2(-(T.x - player.pos.x), -(T.z - player.pos.z)), dt, 0.4); else input.move.x = input.move.y = 0;
      return true;
    }
    if (player.grounded && upT < 1.2) nav.hopT = 0;
    const want = Math.atan2(-(T.x - player.pos.x), -(T.z - player.pos.z)); walkTo(T.x, T.z, dt);
    auto.stuckT = player.pos.distanceTo(auto.last) < dt * 1.2 ? auto.stuckT + dt : Math.max(0, auto.stuckT - dt); auto.last.copy(player.pos);
    if (auto.stuckT > 6) { auto.stuckT = 0; nav.path = null; startAutoFly(T, want, 'atasco final'); }
    return true;
  }
  const e = P[nav.i]; nav.t += dt; input.autoJump = false;
  const B = e.to, here = player.pos;
  const fail = () => {
    input.autoJump = false;
    const n = navAI.fail(e); nav.path = null; nav.key = ''; auto.stats.fails++; navLog.push(`FALLA ${e.kind} ${nd(e.from)}->${nd(e.to)} fase ${nav.phase} pos ${here.x.toFixed(1)},${here.y.toFixed(1)},${here.z.toFixed(1)} t${nav.t.toFixed(1)}`);
    if (n >= 2 && player.grounded) { const L = navAI.landing(e, player.pos); startAutoFly(new THREE.Vector3(L.x, B.top, L.z), Math.atan2(-(L.x - here.x), -(L.z - here.z)), '2 fallas'); }
    return true;
  };
  if (nav.t > 12) return fail();
  if (nav.phase === 'go') {
    if (!player.grounded) { if (here.y < Math.min(e.from.low ?? e.from.top, B.low ?? B.top) - 5) return fail(); return true; }
    if (e.kind === 'walk') { // andar hasta la otra superficie, por sus puntos de paso
      if (!nav.wp || nav.wpE !== e) { nav.wp = navAI.walkPoints(e, T); nav.wpE = e; nav.wpI = 0; }
      while (nav.wpI < nav.wp.length - 1 && Math.hypot(nav.wp[nav.wpI].x - here.x, nav.wp[nav.wpI].z - here.z) < 0.6) nav.wpI++;
      const W = nav.wp[nav.wpI];
      if (!e.from.crumble && !(player.ground && player.ground.crumble) && pendulumAhead(here, W)) { input.move.x = input.move.y = 0; nav.t -= dt * 0.7; return true; } // deja pasar la maza
      const nar = e.from.narrow || (B.narrow && Math.hypot(W.x - here.x, W.z - here.z) < 2.2); walkTo(W.x, W.z, dt, nar ? 0.6 : 1, nar); // en la escalera, sin rodeos
      if (onNode(B) && (!B.ramp || nav.wpI >= 1) && (!e.from.ramp || nav.wpI >= 1)) { nav.i++; nav.t = 0; auto.stats.edges++; auto.stats.kinds.walk = (auto.stats.kinds.walk || 0) + 1; }
      return true;
    }
    const Pt = navAI.takeoff(e, here), dx = Pt.x - here.x, dz = Pt.z - here.z, d = Math.hypot(dx, dz);
    // plataforma móvil: espera a que se acerque
    const moverFar = () => { if (!B.moving) return false; const gap = Math.hypot(Math.max(0, e.from.minX - B.maxX, B.minX - e.from.maxX), Math.max(0, e.from.minZ - B.maxZ, B.minZ - e.from.maxZ)); if (gap > (player.canGlide ? 6 : 5)) { input.move.x = input.move.y = 0; nav.t -= dt * 0.6; nav.waitT = (nav.waitT || 0) + dt; if (nav.waitT > 6) { nav.waitT = 0; fail(); } return true; } nav.waitT = 0; return false; }; // si nunca se acerca, otro camino
    // fuego en el salto o roca de destino caída: esperar (pero nunca encima de una roca que se desploma)
    const hazardWait = () => {
      if (e.from.crumble || !world.hz) return false;
      const L1 = navAI.landing(e, Pt, T), mx = (Pt.x + L1.x) / 2, mz = (Pt.z + L1.z) / 2;
      const busy = (B.crumble && B.b.off) || world.hz.fireNear(mx, mz, 1.3) || world.hz.fireNear(L1.x, L1.z, 1.3, 0.6);
      if (!busy) { nav.hazT = 0; return false; }
      nav.hazT = (nav.hazT || 0) + dt; if (nav.hazT > 7) { nav.hazT = 0; return false; }
      input.move.x = input.move.y = 0; nav.t -= dt * 0.8; return true;
    };
    if (e.kind === 'jump' && !e.climb && !e.from.crumble) { // salto con carrerilla: se coge impulso y se salta en el borde
      const L0 = navAI.landing(e, Pt, T); let ux = L0.x - Pt.x, uz = L0.z - Pt.z; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
      const A = e.from, cl = (v, lo, hi) => Math.max(lo + 0.3, Math.min(hi - 0.3, v));
      if (!nav.run) {
        const R = { x: cl(Pt.x - ux * 2.6, A.minX, A.maxX), z: cl(Pt.z - uz * 2.6, A.minZ, A.maxZ) }, dr = Math.hypot(R.x - here.x, R.z - here.z);
        if (dr > 0.5) { walkTo(R.x, R.z, dt, dr < 1.5 ? 0.6 : 1); return true; }
        if (moverFar() || hazardWait()) return true;
        nav.run = true;
      }
      const along = (here.x - Pt.x) * ux + (here.z - Pt.z) * uz;
      if (along < -0.3) { steerTo(Math.atan2(-(Pt.x + ux * 2 - here.x), -(Pt.z + uz * 2 - here.z)), dt, 1); return true; }
    } else {
      const quick = e.from.crumble; // sobre una roca que se desploma: sin frenar
      if (d > (quick ? 0.6 : 0.45)) { walkTo(Pt.x, Pt.z, dt, quick || d >= 1.5 ? 1 : 0.6, quick); return true; }
      if (moverFar() || hazardWait()) return true;
    }
    nav.run = false;
    nav.L = navAI.landing(e, here, T); nav.dj = false; nav.wasHooked = false; nav.phase = 'air'; nav.airT = 0;
    if (e.kind !== 'grapple') { input._pressed.add('jump'); input.autoJump = true; }
    return true;
  }
  // en el aire
  nav.airT += dt;
  if (B.moving) nav.L = navAI.landing(e, here, T); // la plataforma se mueve: seguirla
  const L = nav.L, lx = L.x - here.x, lz = L.z - here.z, ld = Math.hypot(lx, lz);
  if (e.kind === 'grapple') {
    const g = e.g; cam.yaw += angleDiff(Math.atan2(-(g.pos.x - here.x), -(g.pos.z - here.z)), cam.yaw) * Math.min(1, dt * 8);
    if (!player.grapple && !nav.wasHooked) { input.move.x = input.move.y = 0; if (hookTarget === g || hookTarget) input._pressed.add('grapple'); if (nav.airT > 3) return fail(); return true; }
    if (player.grapple) { nav.wasHooked = true; input.move.x = 0; input.move.y = 1; return true; }
  }
  if (e.kind === 'updraft' && here.y < e.u.y1 - 1.5 && nav.airT < 6) { // subir en la corriente, quieta en el centro
    const ux = e.u.x - here.x, uz = e.u.z - here.z; const ud = Math.hypot(ux, uz);
    if (ud > 0.5) steerTo(Math.atan2(-ux, -uz), dt, 0.5); else input.move.x = input.move.y = 0;
    if (!nav.dj && player.vel.y < 1 && player.jumps < 2) { input._pressed.add('jump'); nav.dj = true; }
    input.autoJump = true; return true;
  }
  if (e.kind === 'bounce' && nav.airT < 0.5 && player.vel.y < 6) { input.move.x = input.move.y = 0; input.autoJump = true; return true; } // espera el rebote
  if (e.kind === 'bounce' && !nav.dj) { // sube avanzando; en la cima, salto doble
    steerTo(Math.atan2(-lx, -lz), dt, 1); input.autoJump = true;
    if (player.vel.y < 1.2) { input._pressed.add('jump'); nav.dj = true; }
    return true;
  }
  // aterrizar en una seta elástica la hace rebotar: cuenta como llegada y encadena el siguiente tramo en el aire
  if (B.bounce && player.bounced && player.vel.y > B.bounce * 0.7 && here.x > B.minX - 0.5 && here.x < B.maxX + 0.5 && here.z > B.minZ - 0.5 && here.z < B.maxZ + 0.5 && here.y < B.top + 2.5) {
    nav.i++; auto.stats.edges++; auto.stats.kinds[e.kind] = (auto.stats.kinds[e.kind] || 0) + 1;
    const N = P[nav.i];
    if (N && N.kind === 'bounce' && N.from === B) { nav.L = navAI.landing(N, here, T); nav.dj = false; nav.airT = 0.5; nav.t = 0; }
    else { nav.phase = 'go'; nav.t = 0; }
    return true;
  }
  // si el objetivo es un cristal que flota en medio del salto, pasar por él
  let ax = lx, az = lz;
  if (ld > 1) { const tx = T.x - here.x, tz = T.z - here.z, along = (tx * lx + tz * lz) / ld, side = Math.abs(tx * lz - tz * lx) / ld;
    if (along > 0.3 && along < ld - 0.5 && side < 2.2 && T.y > here.y - 1.5 && T.y < here.y + 3.5) { ax = tx; az = tz; } }
  steerTo(Math.atan2(-ax, -az), dt, ld < 0.8 ? 0.2 : 1);
  if (!nav.dj && player.vel.y < 0.5 && e.kind !== 'walk') { input._pressed.add('jump'); nav.dj = true; }
  // impulso aéreo cuando el planeo no alcanza el borde
  if (player.canAirDash && !player.airDashUsed && player.jumps >= 2 && player.vel.y < -0.5 && e.kind !== 'walk') {
    const gx = Math.max(0, B.minX - here.x, here.x - B.maxX), gz = Math.max(0, B.minZ - here.z, here.z - B.maxZ), gd = Math.hypot(gx, gz);
    if (gd > 0.8 && (here.y - B.top) < gd / 1.4 + 0.3) {
      const a = Math.atan2(-lx, -lz); cam.yaw = a; input.move.x = 0; input.move.y = 1; input._pressed.add('dodge');
    }
  }
  // planear mientras falte distancia; soltar encima del sitio de aterrizaje
  input.autoJump = player.vel.y > 0 || (player.canGlide && ld > 1.0); // mantener el salto: más altura y planeo
  if (player.grounded && nav.airT > 0.15) {
    input.autoJump = false;
    if (onNode(B)) { nav.i++; nav.phase = 'go'; nav.t = 0; auto.stats.edges++; auto.stats.kinds[e.kind] = (auto.stats.kinds[e.kind] || 0) + 1; return true; }
    return fail();
  }
  if (here.y < Math.min(e.from.low ?? e.from.top, B.low ?? B.top) - 5) return fail();
  return true;
}
function startAutoFly(T, want, why = '') {
  const from = player.pos.clone(), d = Math.hypot(T.x - from.x, T.z - from.z);
  // aterriza en el objetivo (o un poco más allá si justo ahí no hay suelo), sobre lo que haya
  let to = null;
  for (const k of [0, 1.2, 2.4, -1.2]) {
    const x = T.x - Math.sin(want) * k, z = T.z - Math.cos(want) * k;
    const hit = physics.raycast(x, T.y + 3, z, 0, -1, 0, 8);
    if (hit < 8) { to = new THREE.Vector3(x, T.y + 3 - hit + 0.05, z); break; }
  }
  if (!to) to = new THREE.Vector3(T.x, T.y + 0.05, T.z);
  const apex = Math.max(from.y, to.y) + 2.5 + d * 0.08;
  auto.fly = { from, to, apex, t: 0, dur: Math.max(0.9, d / 9) }; auto.stats.flights++; navLog.push(`VUELO (${why}) desde ${from.x.toFixed(1)},${from.y.toFixed(1)},${from.z.toFixed(1)} a ${to.x.toFixed(1)},${to.y.toFixed(1)},${to.z.toFixed(1)}`);
  player.facing = want; audio.play('glide'); auto.stuckT = 0;
}
function autoFly(dt) {
  const F = auto.fly; F.t += dt; const k = Math.min(1, F.t / F.dur);
  const x = F.from.x + (F.to.x - F.from.x) * k, z = F.from.z + (F.to.z - F.from.z) * k;
  const y = (1 - k) * (1 - k) * F.from.y + 2 * (1 - k) * k * (F.apex * 2 - (F.from.y + F.to.y) / 2) + k * k * F.to.y;
  player.vel.set(0, 0, 0); player.pos.set(x, y, z); player.grounded = false;
  const was = player.canGlide; player.canGlide = true; player.gliding = k > 0.15 && k < 0.95;
  player.update(dt, { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, pressed: () => false, held: () => false, walk: false }, cam.yaw, []);
  player.pos.set(x, y, z); player.vel.set(0, 0, 0); player.canGlide = was;
  if (k >= 1) { auto.fly = null; player.gliding = false; player.teleport(F.to.x, F.to.y, F.to.z, player.facing); }
}

// ---------- menús con el mando: cruceta para elegir, ✕/A para aceptar, ○/B para volver ----------
let navOv = null, navKey = '';
// la opción más cercana en esa dirección: primero la fila más próxima, después la más alineada
function navSpatial(items, cur, d) {
  const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2, vert = d === 'up' || d === 'down';
  const cand = [];
  items.forEach((e, i) => { if (e === cur) return; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return;
    const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, tol = Math.max(8, Math.min(c.height, r.height) * 0.5);
    if (d === 'up' && dy < -tol) cand.push({ i, a: -dy, b: Math.abs(dx) });
    else if (d === 'down' && dy > tol) cand.push({ i, a: dy, b: Math.abs(dx) });
    else if (d === 'left' && dx < -4 && Math.abs(dy) <= tol) cand.push({ i, a: -dx, b: Math.abs(dy) });
    else if (d === 'right' && dx > 4 && Math.abs(dy) <= tol) cand.push({ i, a: dx, b: Math.abs(dy) }); });
  if (!cand.length) return -1;
  if (vert) { const near = Math.min(...cand.map(o => o.a)); const row = cand.filter(o => o.a <= near + 24); row.sort((p, q) => p.b - q.b); return row[0].i; }
  cand.sort((p, q) => p.a - q.a); return cand[0].i;
}
// que la opción elegida se vea: en filas con desplazamiento lateral queda centrada; en vertical, sin taparse con la barra de abajo
function navShow(el) {
  const row = el.closest('.trackRow, .raceOpts, .modeGrid'); 
  if (row && row.scrollWidth > row.clientWidth + 2) { const r = row.getBoundingClientRect(), b = el.getBoundingClientRect(); row.scrollTo({ left: row.scrollLeft + (b.left + b.width / 2) - (r.left + r.width / 2), behavior: 'smooth' }); }
  el.scrollIntoView && el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function menuNav() {
  if (introRun && !introRun.done) return;
  if (!input.usingGamepad) { document.querySelectorAll('.padFocus').forEach(e => e.classList.remove('padFocus')); return; }
  if (state === 'play' || state === 'dialog' || state === 'dead' || state === 'cutscene') return;
  // en la Arena solo cuentan sus cuadros de pausa y de final de ronda
  const ov0 = state === 'arena' ? [...document.querySelectorAll('#arenaEnd:not(.hidden), #arenaPauseBox:not(.hidden)')].pop() : state === 'race' || state === 'derby' ? [...document.querySelectorAll('#raceEnd:not(.hidden), #racePause:not(.hidden)')].pop() : [...document.querySelectorAll('.overlay:not(.hidden)')].pop();
  const gp = document.querySelector('#genPanel:not(.hidden)'); // la clasificación general, encima de todo
  const ov = gp || ov0;
  if (!ov) return;
  const items = [...ov.querySelectorAll('button, select')].filter(el => !el.disabled && el.offsetParent !== null);
  if (!items.length) return;
  const keyOf = e => e.id || e.textContent.trim().slice(0, 40);
  const sig = items.map(keyOf).join('|');
  if (sig !== navSig) { // el menú cambió: se mantiene el cursor en la misma opción si sigue ahí
    const same = navKey ? items.findIndex(e => keyOf(e) === navKey) : -1;
    navI = ov !== navOv ? 0 : same >= 0 ? same : Math.min(navI, items.length - 1);
    navSig = sig; navOv = ov;
  }
  let cur = items[Math.min(navI, items.length - 1)];
  const isSel = cur && cur.tagName === 'SELECT';
  // ↑↓ pasan a la fila de arriba o de abajo (la opción más cercana); ←→ se mueven dentro de la fila
  // (en una lista desplegable, ←→ cambian su valor)
  const go = d => { const j = navSpatial(items, cur, d); if (j >= 0) navI = j; }; // al final de una fila se queda ahí
  if (cur && input.pressed('choiceUp')) go('up');
  if (cur && input.pressed('choiceDown')) go('down');
  if (cur && !isSel && input.pressed('navLeft')) go('left');
  if (cur && !isSel && input.pressed('navRight')) go('right');
  navI = Math.min(navI, items.length - 1);
  const el = items[navI]; if (keyOf(el) !== navKey && navKey) audio.play('uiMove'); navKey = keyOf(el);
  document.querySelectorAll('.padFocus').forEach(e => e !== el && e.classList.remove('padFocus'));
  if (!el.classList.contains('padFocus')) { el.classList.add('padFocus'); navShow(el); if (el.onmouseenter) el.onmouseenter(); }
  if (el.tagName === 'SELECT' && (input.pressed('navLeft') || input.pressed('navRight'))) {
    el.selectedIndex = Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + (input.pressed('navRight') ? 1 : -1)));
    el.dispatchEvent(new Event('change'));
  }
  // ✕ (PlayStation) o A (Xbox) acepta
  if (input.pressed('jump') && el.tagName === 'BUTTON') el.click(); // el clic ya suena (una vez)
  if (input.pressed('dodge')) { const back = items.find(b => /Volver|Listo|Continuar|Seguir|Mis partidas|Back|Done|Continue|Resume|My saves/.test(b.textContent) && b.tagName === 'BUTTON'); if (back && (state !== 'title' || /Volver|Back/.test(back.textContent))) back.click(); else audio.press('back'); }
}

// ---------- desafíos: Cristales del Cielo ----------
const CH_KEY = 'aethra_desafios_v1'; // récords antiguos (comunes); ahora cada partida guarda los suyos
const loadChOld = () => { try { return JSON.parse(localStorage.getItem(CH_KEY)) || {}; } catch (e) { return {}; } };
function chOwner() { return challenge ? challenge.owner : loadSave(); }
function loadCh() { const sv = chOwner(); if (!sv) return {}; if (!sv.desafios) sv.desafios = { ...loadChOld() }; return sv.desafios; }
function saveCh(rec) { const sv = chOwner(); if (!sv) return; sv.desafios = rec; writeSlot(getSlot(), sv); }
const fmtT = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const MEDAL = { oro: '🥇 Oro', plata: '🥈 Plata', bronce: '🥉 Bronce' };
function startChallenge(i) {
  const L = DESAFIOS[i];
  const owner = (challenge && challenge.owner) || loadSave();
  challenge = { i, L, t: 0, done: false, owner };
  save = newSave(); save.zone = L.id;
  player.diff = DIFF[owner && owner.difficulty === 'auto' ? 'auto' : 'normal']; combat.difficulty = owner && owner.difficulty === 'auto' ? 'auto' : 'normal'; // los desafíos se juegan en Aventura (o solos en Automático)
  Object.assign(save.flags, { baston: true, impulso: true, brujula: true }, L.abilities);
  audio.unlock(); music.init(); goFull();
  showOverlay(null); titlePanel(null);
  loadZone(L.id);
  state = 'play'; lastGoal = '';
  $('chTimer').classList.remove('hidden');
}
function endChallenge() { if (!challenge) return; writeSlot(getSlot(), challenge.owner); challenge = null; $('chTimer').classList.add('hidden'); save = loadSave() || newSave(); applyPartida(); }
function updateChallenge(dt) {
  const C = challenge; if (C.done) return;
  C.t += dt;
  const got = zone.fragments.filter(f => save.fragments.includes(f.id)).length, all = got === zone.fragments.length;
  { const el = $('chTimer'); let tv = el.querySelector('.tv'); if (!tv) { el.innerHTML = icon('reloj') + ' <span class="tv"></span>'; tv = el.querySelector('.tv'); } tv.textContent = fmtT(C.t); }
  const P = world.portal; if (!P) return;
  if (all && !P.open) { P.setOpen(true); audio.play('unlock'); toast(''); }
  if (P.open && Math.hypot(player.pos.x - P.pos.x, player.pos.z - P.pos.z) < 1.3 && Math.abs(player.pos.y - P.pos.y) < 2) finishChallenge();
}
function finishChallenge() {
  const C = challenge; C.done = true;
  const rec = loadCh(), prev = rec[C.L.id], isAuto = !!(player.diff && player.diff.auto), best = !isAuto && (!prev || prev.t == null || C.t < prev.t);
  if (best) { rec[C.L.id] = { t: C.t }; saveCh(rec); }
  else if (isAuto && !prev) { rec[C.L.id] = { t: null }; saveCh(rec); } // desbloquea el siguiente, sin tiempo
  const m = isAuto ? null : medalFor(C.L, C.t), next = DESAFIOS[C.i + 1];
  if (m === 'oro') logro('oro');
  if (save && !isAuto) { save.ecos = (save.ecos || 0) + ECO_REWARD.desafio + (m === 'oro' ? 10 : 0); writeSave(save); }
  if (DESAFIOS.slice(0, BASE_DESAFIOS).every(L => rec[L.id] && rec[L.id].t != null && medalFor(L, rec[L.id].t) === 'oro')) logro('todo_oro');
  state = 'end'; document.body.classList.add('cine'); player.frozen = true;
  music.stinger('victoria'); fx.sparkle(player.pos.clone().setY(player.pos.y + 1.2), 30, 0xc8b8ff);
  const [o, p, b] = C.L.medals;
  showEndCard({
    kicker: `Desafío ${C.i + 1} superado`, title: C.L.title,
    stats: `Tiempo: <b>${fmtT(C.t)}</b>${isAuto ? ' · modo automático (no cuenta como récord)' : best ? ' · ¡nuevo récord!' : prev && prev.t != null ? ` · récord: ${fmtT(prev.t)}` : ''}<br>${m ? MEDAL[m] : 'Sin medalla'} · oro ${o} s · plata ${p} s · bronce ${b} s`,
    sub: next ? (C.i + 1 === BASE_DESAFIOS ? '¡Y esto no termina! Desde aquí cada desafío es nuevo, más largo y más difícil.' : '') : '',
    next: { label: next ? `Siguiente: ${next.title}` : 'Repetir este desafío', fn: () => startChallenge(next ? C.i + 1 : C.i) },
  });
  $('bKeepExploring').classList.add('hidden');
}
$('bHubCh').onclick = () => {
  const rec = loadCh(), list = $('challengeList'); list.innerHTML = '';
  let shownLocked = 0;
  DESAFIOS.forEach((L, i) => {
    const r = rec[L.id], open = i === 0 || rec[DESAFIOS[i - 1].id], m = r && r.t != null && medalFor(L, r.t);
    if (!open && i >= BASE_DESAFIOS && shownLocked++ >= 1) return; // de los desafíos nuevos solo se ve el siguiente bloqueado
    const b = document.createElement('button');
    b.innerHTML = `<span>${i + 1}. ${L.title}${i >= BASE_DESAFIOS ? ' ✦' : ''}${L.abilities.garfio ? ' · garfio' : L.abilities.planeador ? ' · planeador' : ''}</span><span>${!open ? '🔒' : r && r.t != null ? `${m ? MEDAL[m].split(' ')[0] + ' ' : ''}${fmtT(r.t)}` : r ? '✓' : '—'}</span>`;
    b.disabled = !open; b.onclick = () => startChallenge(i);
    list.appendChild(b);
  });
  const done = DESAFIOS.filter(L => rec[L.id]).length;
  const more = document.createElement('div'); more.className = 'sub'; more.style.cssText = 'margin:8px 0 0;font-size:14px;text-align:center';
  more.textContent = `${done} de ${DESAFIOS.length} desafíos superados · cada uno que superas abre uno nuevo`;
  list.appendChild(more);
  setTimeout(() => { const firstOpen = [...list.querySelectorAll('button')].filter(x => !x.disabled).pop(); if (firstOpen) firstOpen.scrollIntoView({ block: 'center' }); }, 30);
  titlePanel('challengesPanel');
};
$('bChallengesBack').onclick = () => openHub();
$('bRestartCh').onclick = () => { if (challenge) { const i = challenge.i; resume(); startChallenge(i); } };

// ---------- personalizar a la protagonista ----------
const cust = { cfg: null, from: null, prev: null };
function openCustom(from) {
  if (!charLib) return;
  const sv = from === 'title' ? loadSave() : from === 'new' ? null : save;
  cust.from = from; cust.cfg = { ...DEFAULT_CUSTOM, ...((sv && sv.custom) || (from === 'new' ? {} : settings.custom) || {}) };
  $('custStep').classList.toggle('hidden', from !== 'new');
  const host = from === 'new' ? 'title' : from;
  $(host).classList.add('hidden'); $('customize').classList.remove('hidden');
  $('bCustomOk').textContent = from === 'new' ? '¡A jugar!' : 'Listo'; $('bCustomBack').classList.toggle('hidden', from !== 'new');
  buildCustomOpts(); startPreview();
}
function closeCustom(ok = true) {
  if (cust.from === 'new') { // último paso de la partida nueva
    stopPreview(); $('customize').classList.add('hidden');
    if (ok) { player.useModel(charLib, customLook(cust.cfg)); createPartida({ ...cust.cfg }); }
    else { $('title').classList.remove('hidden'); showDiffPanel(); }
    return;
  }
  if (ok) {
    settings.custom = cust.cfg; writeSettings(settings);
    const sv = cust.from === 'title' ? loadSave() : (challenge ? null : save);
    if (sv) {
      const old = { ...DEFAULT_CUSTOM, ...(sv.custom || {}) };
      const looks = ['estilo', 'ropa', 'pelo', 'piel', 'planeador'].some(k => old[k] !== cust.cfg[k]);
      sv.custom = cust.cfg; if (looks) sv.hero = 'lia'; // cambiar el aspecto es para tu heroína; el aura y el título valen para todos
      if (cust.from === 'title') { unlock(sv, 'estilo', sv.difficulty === 'auto'); writeSaveRaw(sv); } else { logro('estilo'); writeSave(sv); }
      if (sv === save) { applyHero(); applyAbilities(); } else applySlotLook();
    } else { player.useModel(charLib, customLook(cust.cfg)); player.setFight(player.canFight); }
    if (cust.from === 'title') openHub();
  }
  stopPreview(); $('customize').classList.add('hidden'); $(cust.from).classList.remove('hidden');
  if (cust.from === 'arenaMenu') refreshArenaMenu();
}
function buildCustomOpts() {
  const box = $('cOpts'); box.innerHTML = '';
  const group = (key, label, list, swatchIdx) => {
    const g = document.createElement('div'); g.innerHTML = `<div class="lbl">${label}</div>`;
    const row = document.createElement('div'); row.className = 'row';
    for (const o of list) {
      const b = document.createElement('button');
      if (swatchIdx != null) { b.className = 'sw'; b.style.background = '#' + o[swatchIdx].toString(16).padStart(6, '0'); b.title = o[1]; b.setAttribute('aria-label', o[1]); }
      else b.textContent = o[1];
      if (cust.cfg[key] === o[0]) b.classList.add('sel');
      b.onclick = () => { cust.cfg[key] = o[0]; buildCustomOpts(); refreshPreview(); audio.play('open'); };
      row.appendChild(b);
    }
    g.appendChild(row); box.appendChild(g);
  };
  group('estilo', 'Estilo', CUSTOM.estilos);
  group('ropa', 'Ropa', CUSTOM.ropa, 3);
  group('pelo', 'Pelo', CUSTOM.pelo, 3);
  group('piel', 'Piel', CUSTOM.piel, 3);
  group('planeador', 'Planeador', CUSTOM.planeador, 2);
  group('aura', 'Aura de poder', CUSTOM.aura, 2);
  group('titulo', 'Título en la Arena', CUSTOM.titulo);
}
// vista previa: un renderizador pequeño solo mientras el panel está abierto
let pv = null;
function startPreview() {
  // lienzo nuevo cada vez: el anterior quedó con su contexto WebGL liberado y ya no dibuja (se veía en blanco)
  const old = $('cPreview'), cv = old.cloneNode(false); old.replaceWith(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(cv.clientWidth || 240, cv.clientHeight || 304, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x556070, 1.6)); const d = new THREE.DirectionalLight(0xfff1d6, 1.8); d.position.set(2, 4, 3); sc.add(d);
  const cam = new THREE.PerspectiveCamera(30, (cv.clientWidth || 240) / (cv.clientHeight || 304), 0.1, 50); cam.position.set(0, 1.0, 6.2); cam.lookAt(0, 0.82, 0);
  pv = { r, sc, cam, ch: null, rot: 0.4, drag: null, clock: new THREE.Clock(), raf: 0 };
  cv.onpointerdown = e => { pv.drag = e.clientX; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (pv && pv.drag != null) { pv.rot += (e.clientX - pv.drag) * 0.012; pv.drag = e.clientX; } };
  cv.onpointerup = () => { if (pv) pv.drag = null; };
  refreshPreview();
  const loop = () => { if (!pv) return; pv.raf = requestAnimationFrame(loop); const dt = pv.clock.getDelta(); if (pv.drag == null) pv.rot += dt * 0.5; if (pv.ch) { pv.ch.root.rotation.y = pv.rot; pv.ch.mixer.update(dt); } pv.r.render(pv.sc, pv.cam); };
  loop();
}
function refreshPreview() {
  if (!pv) return;
  if (pv.ch) { pv.sc.remove(pv.ch.root); pv.ch.root.traverse(o => { if (o.isMesh && o.material.map && o.material.map.isCanvasTexture) o.material.map.dispose(); }); }
  const look = customLook(cust.cfg); pv.ch = createCharacter(charLib, look); pv.sc.add(pv.ch.root);
  // también con el arma y la armadura de la Armería
  const gsv = cust.from === 'title' ? loadSave() : cust.from === 'new' ? null : save;
  const gg = gsv && gearOf(gsv), hand = pv.ch.model.getObjectByName('handslotr');
  const w = gg && buildWeapon(gg.arma); if (w && hand) { hand.add(w); w.rotation.y = Math.PI; }
  if (gg) buildArmor(gg.armadura, pv.ch.model);
  const a = pv.ch.actions.Idle || Object.values(pv.ch.actions)[0]; if (a) { a.setEffectiveWeight(1); a.play(); }
}
function stopPreview() { if (!pv) return; cancelAnimationFrame(pv.raf); pv.r.dispose(); pv.r.forceContextLoss(); pv = null; }
$('bCustomPause').onclick = () => openCustom('pause');
$('bCustomOk').onclick = () => closeCustom(true);
$('bCustomReset').onclick = () => { cust.cfg = { ...DEFAULT_CUSTOM }; buildCustomOpts(); refreshPreview(); };
$('bCustomBack').onclick = () => closeCustom(false);
$('customize').addEventListener('keydown', e => { if (e.key === 'Escape') closeCustom(false); });

function pause() {
  if (state === 'play' || state === 'dialog') {
    state = 'pause'; showOverlay('pause'); showPausePanel('main'); setTimeout(() => { try { checkAmigos(); } catch (e) {} }, 300);
    $('bRestartCh').classList.toggle('hidden', !challenge); $('bSaveMenu').classList.toggle('hidden', !!challenge);
    writeSave(save);
  } else if (state === 'pause') resume();
}
function resume() { state = dialog ? 'dialog' : 'play'; showOverlay(null); }
$('bResume').onclick = resume;
$('bSettings').onclick = () => showPausePanel('settings');
$('bReportPause').onclick = () => openReport(m => m && toast(m));
$('bRaceReport').onclick = () => openReport(m => m && toast(m));
// pide opinión tras 12 minutos de juego (y al terminar una carrera, ver la carrera)
setInterval(() => { if (state === 'play' && performance.now() > 12 * 60000) maybeAskOpinion('tiempo'); }, 60000);
installReporting({
  getCtx: () => ({ estado: state, zona: zone && zone.id, fps, calidad: settings.quality, enLinea: settings.online !== false, carrera: race && race.active ? { pista: race.def && race.def.name, fase: race.phase, vuelta: race.me && race.me.lap, rivales: race.racers.length, red: !!race.net } : null }),
  shot: () => { try { renderer.render(scene, camera); } catch (e) {} return renderer.domElement; },
});
$('bControls').onclick = () => showPausePanel('controls');
// ---------- pantalla completa ----------
const FS = (() => {
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen, standalone = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches);
  const ok = !!req && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), on = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const ios = /iP(hone|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && !ok);
  const label = () => { for (const b of document.querySelectorAll('.bFull')) b.textContent = on() ? '⛶ Salir de pantalla completa' : '⛶ Pantalla completa'; };
  const help = () => { toast(ios ? 'En iPhone: abre el juego en Safari, toca Compartir → "Agregar a inicio" y entra desde ese ícono.' : 'Tu navegador no deja usar pantalla completa aquí: abre el juego en Chrome o Safari.'); toastT = 7; };
  const toggle = () => {
    if (on()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (!ok) return help();
    try { const p = req.call(el, { navigationUI: 'hide' }); const lock = () => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
      if (p && p.then) p.then(lock).catch(help); else lock(); } catch (e) { help(); }
  };
  document.addEventListener('fullscreenchange', label); document.addEventListener('webkitfullscreenchange', label);
  for (const b of document.querySelectorAll('.bFull')) { if (standalone) b.classList.add('hidden'); b.onclick = () => { audio.play('uiMove'); toggle(); }; }
  return { toggle };
})();
// ---------- app instalable (PC y teléfono) ----------
(() => {
  const host = location.hostname, real = /github\.io$|workers\.dev$|^localhost$|^127\./.test(host) && !(window.claude && window.claude.use);
  const standalone = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches);
  if (real && 'serviceWorker' in navigator) setTimeout(() => navigator.serviceWorker.register('sw.js').catch(e => console.warn('app', e)), 3000); // después de la carga inicial
  const B = $('bInstall'), H = $('installHelp'); if (!B || standalone || portal.name) return; /* en los portales no se ofrece instalar ni se nombra otra dirección */
  const ua = navigator.userAgent, ios = /iP(hone|od|ad)/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1);
  const show = () => { B.classList.remove('hidden'); };
  let prompt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; show(); }); // Chrome, Edge, Android
  addEventListener('appinstalled', () => { B.classList.add('hidden'); H.classList.add('hidden'); toast('📲 ¡App instalada! Ábrela desde su ícono'); });
  const where = !real ? `Para instalarla, abre el juego en la página pública: <b>kart-destruction.rocketrip-jolo8790.workers.dev</b>` : '';
  if (ios || !real) show(); // en iPhone se instala a mano; dentro de Claude, se explica dónde
  B.onclick = async () => {
    audio.play('uiMove');
    if (prompt) { prompt.prompt(); try { await prompt.userChoice; } catch (e) {} prompt = null; return; }
    H.classList.toggle('hidden');
    H.innerHTML = where ? where + (ios ? '<br>Luego en Safari: <b>Compartir ⬆</b> → <b>Agregar a inicio</b>.' : '<br>Luego toca <b>📲 Instalar app</b> (o el ícono ⊕ de la barra de direcciones).')
      : ios ? '📲 En iPhone: toca <b>Compartir ⬆</b> (abajo en Safari) → <b>Agregar a inicio</b> → <b>Agregar</b>. Después abre Mohawk Speedway desde ese ícono: se juega a pantalla completa.'
      : '📲 En la barra de direcciones toca el ícono <b>⊕ Instalar</b> (Chrome/Edge en la PC) o el menú <b>⋮ → Instalar app</b> (Android).';
  };
})();
$('bControlsBack').onclick = () => showPausePanel('main');
$('bLogrosPause').onclick = () => openTrophies('pause');

// ---------- vitrina de logros de la partida ----------
const TIER = { trofeo: 'Trofeo', medalla: 'Medalla', insignia: 'Insignia' };
function prizeSVG(tier, got) {
  const g1 = got ? '#fff3b0' : '#ddd', g2 = got ? '#f0b400' : '#999', g3 = got ? '#a86f00' : '#555';
  const id = `g_${tier}_${got ? 1 : 0}`;
  const grad = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g1}"/><stop offset=".55" stop-color="${g2}"/><stop offset="1" stop-color="${g3}"/></linearGradient></defs>`;
  if (tier === 'trofeo') return `<svg class="cup" viewBox="0 0 70 78">${grad}<path d="M18 8h34v14c0 13-7 22-17 22S18 35 18 22z" fill="url(#${id})"/><path d="M18 12H8c0 12 5 17 12 18M52 12h10c0 12-5 17-12 18" stroke="url(#${id})" stroke-width="5" fill="none"/><rect x="31" y="44" width="8" height="12" fill="url(#${id})"/><rect x="20" y="56" width="30" height="8" rx="2" fill="url(#${id})"/><rect x="16" y="64" width="38" height="8" rx="3" fill="${got ? '#7a3d1a' : '#444'}"/></svg>`;
  if (tier === 'medalla') return `<svg class="cup" viewBox="0 0 70 78">${grad}<path d="M20 2h12l6 22H26zM50 2H38l-6 22h12z" fill="${got ? '#e0475e' : '#666'}"/><circle cx="35" cy="48" r="22" fill="url(#${id})"/><circle cx="35" cy="48" r="16" fill="none" stroke="${got ? '#fff6' : '#fff2'}" stroke-width="2"/></svg>`;
  return `<svg class="cup" viewBox="0 0 70 78">${grad}<path d="M35 6l24 10v20c0 18-12 30-24 36C23 66 11 54 11 36V16z" fill="url(#${id})"/></svg>`;
}
const trophyFrom = { from: null };
function openTrophies(from) {
  const sv = from === 'title' ? loadSave() : partida(); if (!sv) return;
  const d = storeOf(sv), shelf = $('trophyShelf'); shelf.innerHTML = '';
  let n = 0;
  const order = { trofeo: 0, medalla: 1, insignia: 2 };
  for (const L of [...LOGROS].sort((a, b) => order[a.tier] - order[b.tier])) {
    const got = !!d.got[L.id]; if (got) n++;
    const el = document.createElement('div'); el.className = 'tro' + (got ? ' got' : '');
    let prog = '';
    if (!got && L.goal) { const v = Array.isArray(d.n[L.key]) ? d.n[L.key].length : (d.n[L.key] || 0); prog = `<span class="bar"><i style="width:${Math.min(100, v / L.goal * 100)}%"></i></span><small>${Math.min(v, L.goal)} / ${L.goal}</small>`; }
    const sparks = got ? [0, 1, 2].map(i => `<span class="spark" style="left:${18 + i * 26}%;top:${10 + (i % 2) * 30}%;animation-delay:${i * 0.6}s"></span>`).join('') : '';
    el.innerHTML = `<span class="kind">${TIER[L.tier]}</span><span class="prize">${prizeSVG(L.tier, got)}<span class="gl">${L.icon}</span></span><b>${L.title}</b><small>${L.desc}</small>${prog}${got ? '<span class="shine"></span>' + sparks : '<span class="lock">🔒</span>'}`;
    shelf.appendChild(el);
  }
  $('trophyTitle').textContent = `Logros de ${slotName(sv, getSlot())}`;
  $('trophyCount').textContent = `${n} de ${LOGROS.length} conseguidos`;
  // medallas de los desafíos de esta partida
  const rec = sv.desafios || {}, row = $('medalRow'); row.innerHTML = '';
  DESAFIOS.forEach((L, i) => {
    const r = rec[L.id], m = r && r.t != null ? medalFor(L, r.t) : null;
    if (i >= BASE_DESAFIOS && !m) return; // de los nuevos, solo los que tienen medalla
    const el = document.createElement('div'); el.className = 'md ' + (m || 'none');
    el.innerHTML = `<div class="disc">${i + 1}</div>${m ? m[0].toUpperCase() + m.slice(1) : 'Desafío ' + (i + 1)}`;
    row.appendChild(el);
  });
  trophyFrom.from = from;
  $(from).classList.add('hidden'); $('trophies').classList.remove('hidden');
}
$('bTrophyBack').onclick = () => { $('trophies').classList.add('hidden'); $(trophyFrom.from).classList.remove('hidden'); };
$('bSettingsBack').onclick = () => { if (kdSetFrom) { $('pause').classList.add('hidden'); $(kdSetFrom).classList.remove('hidden'); kdSetFrom = null; $('pauseTitle').textContent = 'Pausa'; showPausePanel('main'); return; } showPausePanel('main'); };
$('bSaveMenu').onclick = () => { $('exportCode').value = exportCode(save); $('importCode').value = ''; $('saveMsg').textContent = ''; showPausePanel('save'); };
$('bSaveBack').onclick = () => showPausePanel('main');
$('bTitle').onclick = () => { if (endless.active) { if (endless.inZone) stopEndlessInZone(true); else stopEndless(); } writeSave(save); if (dialog) closeDialog(false); endChallenge(); state = 'title'; music.play('title'); music.ambient(null); $('objective').classList.add('hidden'); $('compass').classList.add('hidden'); marker.visible = false; showOverlay('title'); refreshTitle(); if (loadSave()) openHub(); };
$('bCopy').onclick = async () => {
  try { await navigator.clipboard.writeText($('exportCode').value); $('saveMsg').textContent = 'Código copiado.'; }
  catch (e) { $('exportCode').select(); $('saveMsg').textContent = 'No se pudo copiar solo: selecciona el texto y cópialo a mano.'; }
};
$('bImport').onclick = () => {
  try {
    const s = importCode($('importCode').value);
    if (!ZONES[s.zone]) throw new Error('Esa partida es de una zona que esta versión aún no tiene.');
    save = s; writeSave(save); loadZone(save.zone, save.checkpoint); resume(); toast('Partida cargada');
  } catch (e) { $('saveMsg').textContent = e.message; }
};

function applySettings() {
  cam.settings.sens = settings.sens; cam.settings.invert = settings.invert; audio.volume = settings.volume; music.setVolume(settings.music ?? 0.6);
  if (!challenge) applyPartida();
  $('sSens').value = settings.sens; $('sInv').checked = settings.invert; if ($('sOnline')) $('sOnline').checked = settings.online !== false; $('sChat').checked = settings.chat !== false; $('sChatRow').classList.toggle('hidden', portal.chatOff()); if ($('sXmas')) { $('sXmas').checked = settings.xmas !== false; $('sXmas').parentElement.classList.toggle('hidden', !xmasSeason()); } $('sVol').value = settings.volume; $('sMus').value = settings.music ?? 0.6; if ($('sDbg')) $('sDbg').checked = settings.debug;
  $('debug').classList.toggle('hidden', !settings.debug);
  $('sQual').value = settings.quality || 'auto'; applyQuality();
}
$('sSens').oninput = e => { settings.sens = +e.target.value; writeSettings(settings); applySettings(); };
$('sInv').onchange = e => { settings.invert = e.target.checked; writeSettings(settings); applySettings(); };
$('sXmas').onchange = e => { settings.xmas = e.target.checked; writeSettings(settings); initNavidad(settings); const sn = music.song && music.song.name; if (sn === 'title' || sn === 'navidad') music.play('title'); };
window.__chatOn = () => settings.chat !== false && !portal.chatOff();
$('sChat').onchange = e => { settings.chat = e.target.checked; writeSettings(settings); if (!settings.chat) { $('chatBtn').classList.add('hidden'); const b = $('chatBox'); if (b) b.classList.remove('open'); } };
$('sOnline').onchange = e => { settings.online = e.target.checked; writeSettings(settings); if (!settings.online) worldNet.setZone(null); };
$('sVol').oninput = e => { settings.volume = +e.target.value; writeSettings(settings); applySettings(); };
// ---------- calidad gráfica ----------
// alta: resolución nítida y sombras suaves · media: resolución normal y sombras simples · baja: sin sombras, menos resolución y partículas

function qualityLevel() { const q = settings.quality || 'auto'; return q === 'auto' ? (settings.autoQ || (WEAK ? 'baja' : LOW_GPU ? 'media' : 'alta')) : q; }
function applyQuality() {
  const k = qualityLevel(); if (k === qualityNow) return; qualityNow = k;
  const Q = { ...QUALITY[k] }; if (PHONE && k !== 'alta') Q.grade = false; // en el celular, la corrección de color va por un filtro liviano (una pasada de pantalla completa menos)
  renderer.setPixelRatio(IOS_PORTAL ? 1 : Math.min(devicePixelRatio, PHONE ? PHONE_RATIO[k] : Q.ratio)); renderer.setSize(innerWidth, innerHeight); if (window.__fitView) window.__fitView(true);
  renderer.domElement.style.filter = Q.grade ? '' : 'saturate(1.55) contrast(1.24) brightness(.92)'; // sin la corrección de color, la imagen se ve deslavada: un filtro barato la compensa
  const typ = Q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  if (renderer.shadowMap.enabled !== Q.shadows || renderer.shadowMap.type !== typ) {
    renderer.shadowMap.enabled = Q.shadows; renderer.shadowMap.type = typ;
    scene.traverse(o => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => x.needsUpdate = true); });
  }
  if (sun.shadow.mapSize.x !== Q.map) { sun.shadow.mapSize.set(Q.map, Q.map); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  fx.density = Q.fx; world.detail = k === 'alta' ? 1 : k === 'media' ? 0.55 : 0.25;
  if (Q.bloom || Q.grade) ensureBloom(); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); if (bloomPass) bloomPass.enabled = !!Q.bloom; }
}
// Resplandor (bloom) en calidad Alta: el fuego, los cristales y los fragmentos brillan de verdad.
async function ensureBloom() {
  if (composer || bloomLoading) return; bloomLoading = true;
  try {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { ShaderPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/OutputPass.js'),
      import('three/addons/postprocessing/ShaderPass.js')]);
    // el búfer de la escena guarda también la profundidad, para dibujar los contornos de tinta
    const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType });
    rt.depthTexture = new THREE.DepthTexture(innerWidth, innerHeight); rt.depthTexture.type = THREE.UnsignedIntType;
    const c = new EffectComposer(renderer, rt);
    { c.renderTarget2.depthTexture = new THREE.DepthTexture(innerWidth, innerHeight); c.renderTarget2.depthTexture.type = THREE.UnsignedIntType; } // cada búfer, su propia profundidad (un clon compartiría la misma en la GPU)
    c.addPass(new RenderPass(scene, camera));
    inkPass = new ShaderPass(InkShader);
    const inkRender = inkPass.render.bind(inkPass);
    inkPass.render = (r, w, rd, dt, mask) => { const U = inkPass.uniforms; U.tDepth.value = rd.depthTexture; U.near.value = camera.near; U.far.value = camera.far; const pr = renderer.getPixelRatio(); U.texel.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr)); U.thick.value = Math.max(1, pr * 0.9); inkRender(r, w, rd, dt, mask); };
    inkPass.enabled = settings.ink === true; // contornos de tinta: apagados (se veía demasiado «dibujado»)
    c.addPass(inkPass);
    bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), HD.on ? 0.85 : 0.55, HD.on ? 0.55 : 0.5, HD.on ? 0.9 : 0.84); // HD: más resplandor en hechizos y brillos
    bloomPass.enabled = !!(QUALITY[qualityNow] && QUALITY[qualityNow].bloom);
    c.addPass(bloomPass);
    c.addPass(new OutputPass());
    c.addPass(new ShaderPass(GradeShader)); // corrección de color «HD»
    c.setPixelRatio(renderer.getPixelRatio()); c.setSize(innerWidth, innerHeight);
    composer = c;
  } catch (e) { console.warn('Sin resplandor', e); }
  bloomLoading = false;
}
// Preparar (compilar) los gráficos de una pista o arena ANTES de largar, en tandas chicas y —donde el navegador lo
// permite— en otro hilo. Compilarlos todos de golpe congelaba el juego de 5 a 20 s en celulares y PCs modestas
// (era la causa principal de abandonos en la primera carrera). Mientras tanto no se dibuja la escena.
let warmHold = false;
async function warmUp() {
  if (!renderer.compileAsync) { try { renderer.compile(scene, camera); } catch (e) {} return; }
  warmHold = true; const msg = $('warmMsg'); const t0 = performance.now(), sleep = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(() => r()));
  const showT = setTimeout(() => msg && msg.classList.remove('hidden'), 250); // si es rapidísimo, ni se ve
  try {
    const parts = []; const walk = (o, d) => { if (d < 3 && o.children.length > 12) o.children.forEach(c => walk(c, d + 1)); else parts.push(o); }; scene.children.forEach(c => walk(c, 0));
    let budget = performance.now();
    for (const o of parts) {
      try { await Promise.race([renderer.compileAsync(o, camera, scene), sleep(5000)]); } catch (e) {}
      if (performance.now() - budget > 30) { await frame(); budget = performance.now(); } // cada ~30 ms de trabajo, un respiro: la animación del aviso sigue y nada se «cuelga»
      if (performance.now() - t0 > 25000) break;
    }
    try { await Promise.race([renderer.compileAsync(scene, camera), sleep(6000)]); } catch (e) {} // lo que haya quedado (luces, cielo, sombras)
  } finally { clearTimeout(showT); warmHold = false; if (msg) msg.classList.add('hidden'); crumb('gráficos listos en ' + Math.round(performance.now() - t0) + 'ms'); }
}
function renderScene() {
  if (window.__noRender || warmHold) return; // pruebas automáticas con muchos jugadores simulados: sin dibujar
  if (splitView) { // cada jugador ve su mitad: lado a lado en horizontal, arriba y abajo en vertical
    const w = innerWidth, h = innerHeight, tall = h > w;
    const views = tall ? [[0, h / 2, w, h / 2, camera], [0, 0, w, h / 2, camera2]] : [[0, 0, w / 2, h, camera], [w / 2, 0, w / 2, h, camera2]];
    renderer.setScissorTest(true);
    for (const [x, y, vw, vh, c] of views) {
      c.fov = camera.fov; c.aspect = vw / vh; c.updateProjectionMatrix();
      renderer.setViewport(x, y, vw, vh); renderer.setScissor(x, y, vw, vh); renderer.render(scene, c);
    }
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
    return;
  }
  if (bloomPass) { const bt = window.__trackBloomT || (HD.on ? 0.9 : 0.84); if (bloomPass.threshold !== bt) bloomPass.threshold = bt; }
  if (composer && QUALITY[qualityNow] && (QUALITY[qualityNow].bloom || (QUALITY[qualityNow].grade && !(PHONE && qualityNow !== 'alta')))) composer.render(); else renderer.render(scene, camera);
}
// En «Automática», si el juego va lento un buen rato, baja un nivel (y lo recuerda para la próxima vez).

function autoQualityTick(realDt) {
  if ((settings.quality || 'auto') !== 'auto' || !(state === 'play' || state === 'arena' || state === 'race' || state === 'derby') || document.hidden) { aq.t = aq.n = 0; return; }
  aq.t += Math.min(realDt, 0.5); aq.n++;
  if (aq.t < 2) return;
  const f = aq.n / aq.t; aq.t = aq.n = 0;
  aq.slow = f < 27 ? aq.slow + 1 : 0; // el iPhone en ahorro de batería va a 30 fps fijos: eso no es «lento»
  if (aq.slow >= 2) { // 4 segundos lentos seguidos: un escalón menos
    const cur = qualityLevel(), down = cur === 'alta' ? 'media' : cur === 'media' ? 'baja' : null;
    aq.slow = 0;
    if (down) { settings.autoQ = down; writeSettings(settings); applyQuality(); toast(`Calidad gráfica ajustada a ${down} para que el juego vaya más fluido`); }
  }
}
$('sQual').onchange = e => { settings.quality = e.target.value; if (e.target.value === 'auto') delete settings.autoQ; writeSettings(settings); applyQuality(); };
$('sMus').oninput = e => { settings.music = +e.target.value; writeSettings(settings); applySettings(); };
if ($('sDbg')) $('sDbg').onchange = e => { settings.debug = e.target.checked; writeSettings(settings); applySettings(); };

// ---------- bucle ----------
const clock = new THREE.Clock();
let fpsAcc = 0, fpsN = 0, fps = 0;

let frameErrors = 0;
function frame() {
  if (portal.name) portal.tick(!document.hidden && ((race.active && !race.paused && (race.phase === 'race' || race.phase === 'count')) || (derby.active && !derby.paused && !derby.over)));
  if ((frame.n = (frame.n || 0) + 1) % 15 === 0 && window.__fitView) window.__fitView();
  if (state === 'play' || state === 'race' || state === 'derby' || state === 'arena') protectSec += Math.min(0.1, clock.elapsedTime - (frame.e || 0)); frame.e = clock.elapsedTime;
  { const nowF = performance.now(); if (frame.t && nowF - frame.t > 450 && !document.hidden && slowN++ < 30) crumb('cuadro lento ' + Math.round(nowF - frame.t) + 'ms ' + state + (window.__lastLoad ? ' · cargó ' + window.__lastLoad : '')); }
  { const ig = state === 'play' || state === 'arena' || (state === 'race' && race.active) || (state === 'derby' && derby.active); if (ig !== frame.ig) { frame.ig = ig; document.body.classList.toggle('inGame', ig); } } // los adornos solo en los menús
  frame.t = performance.now(); frame.raf = requestAnimationFrame(frame);
  const realDt = Math.min(clock.getDelta(), 0.25);
  if (glLost) return;
  if (paused4test) { renderScene(); return; }
  autoQualityTick(realDt);
  const steps = Math.min(3, Math.max(1, Math.ceil(realDt / (1 / 30) - 0.05))), dt = Math.min(realDt / steps, 1 / 30);
  try {
    for (let i = 0; i < steps; i++) { simulate(dt); if (i < steps - 1) input.endFrame(); } // las pulsaciones cuentan una sola vez
    if (state !== 'credits') renderScene();
  } catch (e) { // un error en un fotograma no debe congelar el juego
    if (frameErrors++ < 5) console.error('Error en el fotograma', e);
    reportError('fotograma:' + state, e);
    if (state === 'race' && $('raceErr').classList.contains('hidden')) { $('raceErrMsg').textContent = 'Algo falló en la carrera. Ya nos llegó el aviso.'; $('raceErr').classList.remove('hidden'); }
    if (frameErrors === 3) toast('Algo falló; si se queda quieto, pulsa Esc y carga la partida');
  }
  input.endFrame();
}
let paused4test = false;

function simulate(dt) {
  time += dt;
  input.poll();
  // botón Z (táctil) / acción especial: garfio si hay un anillo a la vista, si no, pulso de luz
  if (input.pressed('special')) input._pressed.add(hookTarget && player.canGrapple ? 'grapple' : 'pulse');
  menuNav();
  if (player.diff && player.diff.auto) autoPilot(dt); else input.autoJump = false;
  updateMusic();
  if (challenge && state === 'play') updateChallenge(dt);
  if (input.pressed('pause') && (state === 'play' || state === 'dialog' || state === 'pause')) pause();
  else if (input.pressed('pause') && state === 'arena') arena.togglePause();
  if (input.pressed('heroes') && state === 'play' && !challenge) openHeroes('play');
  if (state === 'arena') arena.update(dt);
  if (state === 'race') { if (input.pressed('pause')) race.togglePause(); race.update(dt); }
  if (state === 'derby') { if (input.pressed('pause')) derby.togglePause(); derby.update(dt); }
  tickBossCard(dt);
  { // mundo compartido: sala de la isla actual (no en desafíos, Aethra sin fin, modo Automático ni pantalla dividida)
    const zid = save && zone && state !== 'title' && state !== 'arena' && state !== 'race' && state !== 'derby' && !challenge && !isAutoMode() && !splitView && !(endless.active && endless.inZone) ? zone.id : null;
    worldNet.setZone(zid); // la sala solo cambia al cambiar de isla (no en cada diálogo o pausa)
    if (zid && (state === 'play' || state === 'dialog' || state === 'pause')) worldNet.update(dt, state === 'play');
  }

  if (state === 'play' || state === 'dialog') {
    save.playTime += dt; talkCooldown -= dt;
    if (combat.hitstop > 0) { combat.hitstop -= dt; return; } // pausa de impacto
    world.applyConditions(S);
    world.playerPos.copy(player.pos);
    const lookIt = dialog ? dialog.it : focus;
    player.lookAt = lookIt ? lookTarget.copy(lookIt.pos).setY(lookIt.pos.y + (lookIt.headY || 1.1)) : null;
    if (state === 'dialog' && dialog && dialog.it && dialog.it.type === 'npc') { // Lía se gira hacia quien le habla
      const want = Math.atan2(-(dialog.it.pos.x - player.pos.x), -(dialog.it.pos.z - player.pos.z));
      player.facing += Math.atan2(Math.sin(want - player.facing), Math.cos(want - player.facing)) * Math.min(1, dt * 6);
    }
    if (world.sea) seaBefore(dt);
    if (auto.fly) autoFly(dt); else player.update(dt, input, cam.yaw, state === 'play' ? combat.targets : []);
    powers.tick(player, dt, 8);
    if (world.sea) seaAfter(dt);
    if (player.dodge && player.dodge.air) fx.trail(player.pos, 0.5 + player.dodge.t * 2); // estela de colores del impulso
    combat.handlePlayer(player);
    if (state === 'play') combat.update(dt, player);
    handleHazards(dt);
    handlePlayerEvents();
    checkRegions();
    updateGrapple();
    if (state === 'dialog') updateDialog(dt); else updateInteractions();
    cam.update(dt, state === 'dialog' ? { look: { x: 0, y: 0 }, zoom: 0, move: { x: 0, y: 0 } } : input, player);
    if (flyover) flyoverTick(dt);
    world.updateFade(camera.position, cam.target, dt);
    const floor = world.sea ? -75 : world.water ? world.water.y + 0.3 : -20;
    const fallMsg = () => world.water && world.water.lava ? '¡Caíste a la lava!' : zone.id === 'puerto_bruma' ? '' : 'Caíste al vacío';
    if (player.pos.y < floor && player.hp > 0) {
      audio.play(world.water && world.water.lava ? 'fire' : 'splash');
      if (player.diff && !player.diff.fallHurts) { toast(fallMsg()); respawn(save.checkpoint); return; }
      player.hp -= 1; $('hudHearts').classList.remove('hit'); void $('hudHearts').offsetWidth; $('hudHearts').classList.add('hit');
      if (player.hp <= 0) startDeath();
      else { toast(fallMsg()); respawn(save.checkpoint); }
    }
    if (combat.shakeAmt > 0) camera.position.add(new THREE.Vector3((Math.random() - 0.5) * combat.shakeAmt, (Math.random() - 0.5) * combat.shakeAmt, (Math.random() - 0.5) * combat.shakeAmt));
  }
  if (state === 'play' || state === 'dialog') updateGoal(dt);
  if (save && (state === 'play' || state === 'dialog')) tickPortal(dt);
  if (state === 'play' && pieceBk && (pieceHintT -= dt) <= 0) { // destellos dorados alrededor de la vasija con la pieza
    pieceHintT = 0.9;
    const B = world.breakables.find(b => b.id === pieceBk);
    if (B && !B.broken && !piecesOf(save).includes('pz_' + zone.id) && B.pos.distanceTo(player.pos) < 32) fx.sparkle(B.pos.clone().setY(B.pos.y + 0.5 + Math.random() * 0.4), 3, 0xffe08a);
  }
  if (state === 'cutscene') updateCutscene(dt);
  if (state === 'dead') updateDeath(dt);
  if (state !== 'title') updateCombatHUD();
  if (!KD && state === 'title' && zone === null && charsReady) titleScene();
  if (state === 'title' && zone) { // cámara giratoria detrás del menú
    camera.position.set(Math.sin(time * 0.08) * 34, 16, Math.cos(time * 0.08) * 34);
    camera.lookAt(0, 2, 0);
  }
  if (document.body.classList.contains('racePv') !== !!(race.pv || derby.pv)) document.body.classList.toggle('racePv', !!(race.pv || derby.pv));
  if (race.pv && !race.active) race.previewTick(dt); if (derby.pv && !derby.active) derby.previewTick(dt); // vuelo sobre la pista detrás del menú de carreras

  world.update(time, dt); skyMat.uniforms.uTime.value = time;
  if (endless.active && state === 'play') { endless.update(dt, time); updateEndlessHud(); }
  skyTick(dt);
  powers.update(dt); powers.statusFx(player, dt); goalFxTick(dt);
  if (state !== 'title') updatePowerHUD();
  if (state === 'derby') { const f = camera.getWorldDirection(_lv); audio.listener = { x: camera.position.x, z: camera.position.z, yaw: Math.atan2(-f.x, -f.z), ref: 16 }; } // en la arena: se oye desde la cámara
  else audio.listener = { x: camera.position.x, z: camera.position.z, yaw: cam.yaw, ref: 10 };
  musicMood(dt);
  soundHintTick(dt);
  fx.update(dt); if (vfx) vfx.update(dt, player.pos); if (reef) reef.update(dt);
  for (const p of pulseFx) { p.t += dt; const k = p.t / 0.45; p.m.scale.setScalar(0.5 + k * p.r); p.m.material.opacity = 0.5 * (1 - k); if (k >= 1) { scene.remove(p.m); p.done = true; } }
  for (let i = pulseFx.length - 1; i >= 0; i--) if (pulseFx[i].done) pulseFx.splice(i, 1);
  const wantFov = 60 + player.anim.runW * 5 * (state === 'play' ? 1 : 0);
  if (state !== 'race' && state !== 'derby' && Math.abs(camera.fov - wantFov) > 0.01) { camera.fov += (wantFov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  { // la sombra sigue a la protagonista en saltos de un texel: así no tiembla ni parpadea al moverse
    const P = player.pos, tx = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x;
    const a = Math.round(P.dot(SH_R) / tx) * tx, b = Math.round(P.dot(SH_U) / tx) * tx, c = P.dot(SH_D);
    const q = _shq.copy(SH_R).multiplyScalar(a).addScaledVector(SH_U, b).addScaledVector(SH_D, c);
    sun.position.set(q.x + 18, q.y + 30, q.z + 10); sun.target.position.copy(q);
  }
  sky.position.copy(camera.position);

  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0;
  logrosTick(dt);
  updateGlideBar();
  if (bannerT > 0 && (bannerT -= dt) <= 0) $('zoneBanner').style.opacity = 0;

  if (settings.debug) {
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) { fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
    const p = player.pos;
    $('debug').textContent = `${fps} fps · x ${p.x.toFixed(1)} y ${p.y.toFixed(1)} z ${p.z.toFixed(1)} · ${player.grounded ? 'suelo' : 'aire'} · ${renderer.info.render.calls} draw calls`;
  }
}

// escena de fondo del título: la zona sin jugador activo
function titleScene() {
  save = loadSave() || newSave();
  zone = ZONES[save.zone];
  skyMat.uniforms.top.value.setHex(zone.sky.top);
  skyMat.uniforms.bottom.value.setHex(zone.sky.bottom);
  scene.fog = new THREE.Fog(zone.sky.fog, zone.sky.fogNear, zone.sky.fogFar);
  world.build(zone, save); music.ambient(ZONE_AMB[zone.id]);
  respawn(save.checkpoint);
}


// ---------- héroes ----------
const heroUI = { from: null, pv: null };
function heroPreview(cv) { // vista previa 3D pequeña del héroe
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(cv.clientWidth || 220, cv.clientHeight || 280, false); r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x556070, 1.6)); const d = new THREE.DirectionalLight(0xfff1d6, 1.8); d.position.set(2, 4, 3); sc.add(d);
  const cam = new THREE.PerspectiveCamera(30, (cv.clientWidth || 220) / (cv.clientHeight || 280), 0.1, 50); cam.position.set(0, 1.0, 6.4); cam.lookAt(0, 0.82, 0);
  const P = { r, sc, cam, ch: null, rot: 0.4, clock: new THREE.Clock(), raf: 0 };
  P.set = look => {
    if (P.ch) sc.remove(P.ch.root);
    P.ch = createCharacter(charLib, look); sc.add(P.ch.root);
    const a = P.ch.actions.Cheer || P.ch.actions.Idle || Object.values(P.ch.actions)[0]; if (a) { a.setEffectiveWeight(1); a.play(); }
  };
  P.stop = () => { cancelAnimationFrame(P.raf); r.dispose(); r.forceContextLoss(); };
  const loop = () => { P.raf = requestAnimationFrame(loop); const dt = P.clock.getDelta(); P.rot += dt * 0.6; if (P.ch) { P.ch.root.rotation.y = P.rot; P.ch.mixer.update(dt); } r.render(sc, cam); };
  loop(); return P;
}
function openHeroes(from) {
  const sv = from === 'title' ? loadSave() : save; if (!sv || !charLib) return;
  heroUI.from = from; heroUI.sv = sv;
  if (from === 'play') state = 'pause';
  if (from !== 'play') $(from).classList.add('hidden');
  $('heroes').classList.remove('hidden');
  heroUI.pv = heroPreview($('heroPreview'));
  buildHeroGrid();
}
function buildHeroGrid() {
  const sv = heroUI.sv, n = pieceCount(sv), grid = $('heroGrid'); grid.innerHTML = '';
  const cur = heroById(sv.hero);
  heroUI.pv.set(heroLook(cur.id, sv.custom));
  $('heroSub').textContent = `${n}${PIECE_TOTAL}`;
  for (const h of HEROES) {
    const ok = heroUnlocked(h, n), b = document.createElement('button');
    b.className = 'heroCard' + (h.id === cur.id ? ' sel' : '') + (ok ? '' : ' locked');
    const col = '#' + h.color.toString(16).padStart(6, '0');
    b.innerHTML = `<span class="em" style="background:${col}">${h.id === 'lia' ? '★' : h.name[0]}</span><span><b>${h.id === 'lia' ? escapeHtml(sv.name || h.name) : h.name}</b><span class="perk">${h.perk}</span><small>${ok ? h.desc : `${h.need}${n}${h.need}`}</small></span>${h.id === cur.id ? '<span class="tag">En juego</span>' : ''}`;
    b.onmouseenter = b.onfocus = () => heroUI.pv.set(heroLook(h.id, sv.custom));
    b.onmouseleave = () => heroUI.pv.set(heroLook(heroById(sv.hero).id, sv.custom));
    b.onclick = () => {
      if (!ok) { audio.play('hurt'); return; }
      sv.hero = h.id; audio.play('open');
      if (sv === save) { applyHero(); applyAbilities(); if (player.hp > player.maxHp) player.hp = player.maxHp; fx.sparkle(player.pos.clone().setY(player.pos.y + 1), 24, h.color); writeSave(save); toast(`Ahora juegas con ${h.id === 'lia' ? (sv.name || 'tu heroína') : h.name}: ${h.perk}`); }
      else { writeSaveRaw(sv); applySlotLook(); }
      buildHeroGrid();
      if (heroUI.from === 'play' || heroUI.from === 'arenaMenu') closeHeroes();
    };
    grid.appendChild(b);
  }
}
function closeHeroes() {
  if (heroUI.pv) { heroUI.pv.stop(); heroUI.pv = null; }
  $('heroes').classList.add('hidden');
  if (heroUI.from === 'play') { state = 'play'; return; }
  $(heroUI.from).classList.remove('hidden');
  if (heroUI.from === 'arenaMenu') refreshArenaMenu();
}
$('bHeroesBack').onclick = closeHeroes;
$('bHeroesPause').onclick = () => { if (challenge) { toast(''); return; } openHeroes('pause'); };
$('bHubHeroes').onclick = () => openHeroes('title');

// ---------- misiones y piezas ----------
const misUI = { from: null };
function openMisiones(from) {
  const sv = from === 'title' ? loadSave() : save; if (!sv) return;
  misUI.from = from;
  const got = new Set(piecesOf(sv)), n = got.size;
  $('misCount').textContent = `${n}${PIECE_TOTAL}`;
  const perks = HEROES.filter(h => h.need).map(h => `${n >= h.need ? '✓' : '🔒'} ${h.name} con ${h.need} piezas`);
  $('misPerks').innerHTML = perks.map(t => `<span class="${t.startsWith('✓') ? 'on' : ''}">${t}</span>`).join('');
  $('misList').innerHTML = MISIONES.map(M => {
    const v = Math.min(M.goal, M.prog(sv)), done = got.has('pz_' + M.id);
    return `<div class="mis${done ? ' done' : ''}"><span class="ic">${done ? '✓' : M.icon}</span><b>${M.title}</b><small>${M.desc} · Premio: 1 pieza</small><span class="bar"><i style="width:${v / M.goal * 100}%"></i></span></div>`;
  }).join('');
  $('misZones').innerHTML = Object.entries(ZONE_PIECES).map(([zid, name]) => { const Z = ZONES_BASE[zid]; const ok = got.has('pz_' + zid); return `<span class="${ok ? 'got' : ''}">${ok ? '⚙ ' + name : '? ' + (Z ? Z.title : zid)}</span>`; }).join('');
  $(from).classList.add('hidden'); $('misiones').classList.remove('hidden');
}
$('bMisBack').onclick = () => { $('misiones').classList.add('hidden'); $(misUI.from).classList.remove('hidden'); };
$('bMisPause').onclick = () => openMisiones('pause');
$('bHubMis').onclick = () => openMisiones('title');

// ---------- Armería ----------
const armUI = { from: null, tab: 'arma' };
function openArmeria(from) {
  const sv = from === 'title' ? loadSave() : save; if (!sv) return;
  armUI.from = from; armUI.sv = sv;
  $(from).classList.add('hidden'); $('armeria').classList.remove('hidden');
  buildArmeria();
}
// objetos de la tienda que se gastan o suman para siempre
function shopItems(sv) {
  const inv = (sv.items = sv.items || {}), xh = sv.extraHearts || 0;
  return [
    { id: 'portal', icon: '🌀', name: '', desc: '', have: `Tienes ${inv.portal || 0}`, cost: 30, can: true },
    { id: 'corazon', icon: '❤', name: '', desc: '', have: `Tienes ${xh} de 5 extra`, cost: 100 + 60 * xh, can: xh < 5 },
  ];
}
function buildArmeria() {
  const sv = armUI.sv, g = gearOf(sv), ecos = sv.ecos || 0;
  $('armSub').innerHTML = `Tienes <b class="ecoTag">✧ ${ecos} Monedas</b>`;
  $('armTabs').innerHTML = `<button class="${armUI.tab === 'arma' ? 'sel' : ''}" data-t="arma"><b>🗡</b><small>Armas</small></button><button class="${armUI.tab === 'armadura' ? 'sel' : ''}" data-t="armadura"><b>🛡</b><small>Armaduras</small></button><button class="${armUI.tab === 'objetos' ? 'sel' : ''}" data-t="objetos"><b>🌀</b><small>Objetos</small></button>`;
  $('armTabs').querySelectorAll('button').forEach(b => b.onclick = () => { armUI.tab = b.dataset.t; audio.play('uiMove'); buildArmeria(); });
  const grid = $('armGrid'); grid.innerHTML = '';
  const list = armUI.tab === 'objetos' ? shopItems(sv) : armUI.tab === 'arma' ? WEAPONS : ARMORS;
  for (const it of list) {
    const objeto = armUI.tab === 'objetos', own = !objeto && g.owned.includes(it.id), on = !objeto && g[armUI.tab] === it.id, b = document.createElement('button');
    b.className = 'powCard' + (on ? ' on' : '');
    const tag = objeto ? (it.can ? `✧ ${it.cost} Monedas` : 'Máximo alcanzado') : on ? 'Equipado' : own ? 'Tuyo' : it.cost ? `✧ ${it.cost} Monedas` : 'Gratis';
    b.innerHTML = `<span class="ic">${it.icon}</span><b>${it.name}</b><small>${objeto ? it.have : it.desc}</small><em>${tag}</em>${on ? '<span class="slotTag">Puesto</span>' : ''}`;
    b.onclick = () => { audio.play('open'); openShopDetail(armUI.tab, it.id); };
    grid.appendChild(b);
  }
}
// ---- ficha de un artículo: se ve flotando y girando, y se compra con un botón ----
let sp = null;
function shopStats(kind, it) {
  const m = it.mods || {}, out = [];
  if (m.dmg) out.push(`+${m.dmg} de daño`);
  if (m.hp) out.push(`${m.hp}${m.hp > 1 ? 'es' : ''}`);
  if (m.air) out.push('Más aire bajo el agua');
  if (m.glide) out.push(`Planeo +${Math.round((m.glide - 1) * 100)} %`);
  if (m.speed) out.push(`Velocidad +${Math.round((m.speed - 1) * 100)} %`);
  if (it.fx === 'burn') out.push('🔥 Quema'); if (it.fx === 'freeze') out.push('❄ Congela'); if (it.fx === 'wave') out.push('✦ Onda de luz');
  if (kind !== 'objetos' && !out.length) out.push('Básico');
  return out;
}
function openShopDetail(kind, id) {
  armUI.detail = { kind, id }; $('armDetail').classList.remove('hidden'); fillShopDetail(); startShopStage(); setShopModel();
}
function closeShopDetail() { $('armDetail').classList.add('hidden'); armUI.detail = null; stopShopStage(); buildArmeria(); }
function fillShopDetail() {
  const { kind, id } = armUI.detail, sv = armUI.sv, g = gearOf(sv), ecos = sv.ecos || 0;
  const it = kind === 'objetos' ? shopItems(sv).find(x => x.id === id) : (kind === 'arma' ? WEAPONS : ARMORS).find(x => x.id === id);
  const objeto = kind === 'objetos', own = !objeto && g.owned.includes(id), on = !objeto && g[kind] === id, afford = ecos >= it.cost;
  $('adKind').textContent = objeto ? 'Objeto' : kind === 'arma' ? 'Arma' : 'Armadura';
  $('adName').textContent = it.name; $('adDesc').textContent = it.desc;
  $('adStats').innerHTML = [...shopStats(kind, it), ...(objeto ? [it.have] : [])].map(t => `<span>${t}</span>`).join('');
  const left = `<small class="adLeft">Tienes ✧ <b id="adEcos">${ecos}</b> Monedas</small>`;
  $('adPrice').innerHTML = (on ? 'Equipado' : own ? 'Ya es tuyo' : objeto && !it.can ? 'Máximo alcanzado' : it.cost ? `✧ ${it.cost} Monedas` : 'Gratis') + left;
  const bt = $('adBuy');
  if (on) { bt.textContent = 'Equipado'; bt.disabled = true; }
  else if (own) { bt.textContent = 'Equipar'; bt.disabled = false; }
  else if (objeto && !it.can) { bt.textContent = 'Máximo alcanzado'; bt.disabled = true; }
  else if (!afford) { bt.textContent = `Te faltan ${it.cost - ecos} Monedas`; bt.disabled = true; }
  else { bt.innerHTML = `🛒 Adquirir${it.cost ? ` · ✧ ${it.cost}` : ''}`; bt.disabled = false; }
  bt.onclick = () => {
    if (bt.disabled) return;
    if (objeto) {
      sv.ecos = ecos - it.cost; const inv = sv.items; if (id === 'portal') inv.portal = (inv.portal || 0) + 1; else if (id === 'corazon') sv.extraHearts = (sv.extraHearts || 0) + 1;
      audio.play('unlock'); if (sv === save) { writeSave(save); applyAbilities(); if (id === 'corazon') player.hp = player.maxHp; updateHUD(); } else writeSaveRaw(sv);
      toast(`¡${it.name} comprado!`);
    } else {
      if (!own) { sv.ecos = ecos - it.cost; g.owned.push(id); audio.play('unlock'); music.stinger('hallazgo'); toast(`¡${it.name} es tuyo!`); } else audio.play('open');
      g[kind] = id;
      if (sv === save) { writeSave(save); applyHero(); applyAbilities(); player.hp = Math.min(player.hp, player.maxHp); updateHUD(); } else writeSaveRaw(sv);
      if (sp) sp.burst = 1;
    }
    const after = sv.ecos || 0;
    $('armSub').innerHTML = `Tienes <b class="ecoTag">✧ <span id="armEcos">${ecos}</span> Monedas</b>`;
    fillShopDetail();
    if (after !== ecos) countEcos(ecos, after);
  };
}
// la resta se ve en vivo: el saldo baja número a número y sale «−precio» flotando
function countEcos(from, to) {
  const els = [$('adEcos'), $('armEcos')].filter(Boolean), t0 = performance.now(), dur = 1100;
  const fl = document.createElement('div'); fl.className = 'ecoFloat'; fl.textContent = `−${from - to} ✧`; const box = $('adPrice'); box.appendChild(fl);
  setTimeout(() => fl.remove(), 1500);
  const step = now => { const u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 3), v = Math.round(from + (to - from) * e);
    for (const el of els) { el.textContent = v; el.parentElement.classList.toggle('counting', u < 1); }
    if (u < 1) requestAnimationFrame(step); else audio.play('crystal'); };
  requestAnimationFrame(step);
}
function startShopStage() {
  if (sp) return;
  const old = $('armCanvas'), cv = old.cloneNode(false); old.replaceWith(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x4a5a8a, 1.5));
  const d1 = new THREE.DirectionalLight(0xfff1d6, 2.2); d1.position.set(2, 4, 3); sc.add(d1); const d2 = new THREE.DirectionalLight(0x8ab0ff, 1.2); d2.position.set(-3, 2, -2); sc.add(d2);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50); cam.position.set(0, 1.4, 5.6); cam.lookAt(0, 1.05, 0);
  // pedestal con aro de luz y chispas que suben
  const ped = new THREE.Group(); sc.add(ped);
  { const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.22, 48), new THREE.MeshStandardMaterial({ color: 0x2a3470, roughness: 0.4, metalness: 0.5 })); base.position.y = -0.11; ped.add(base); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.035, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffd24a })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; ped.add(ring);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), new THREE.MeshBasicMaterial({ color: 0x8ab8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; ped.add(glow);
  const N = 40, pg = new THREE.BufferGeometry(), pp = new Float32Array(N * 3); for (let k = 0; k < N; k++) { const a = Math.random() * 6.28, rr = Math.random() * 1.05; pp[k * 3] = Math.cos(a) * rr; pp[k * 3 + 1] = Math.random() * 2.6; pp[k * 3 + 2] = Math.sin(a) * rr; }
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffe9a0, size: 0.06, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); sc.add(pts);
  const holder = new THREE.Group(); sc.add(holder);
  sp = { r, sc, cam, holder, pts, ring, glow, rot: 0.5, drag: null, clock: new THREE.Clock(), raf: 0, t: 0, burst: 0, mixer: null };
  cv.onpointerdown = e => { sp.drag = e.clientX; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (sp && sp.drag != null) { sp.rot += (e.clientX - sp.drag) * 0.012; sp.drag = e.clientX; } };
  cv.onpointerup = cv.onpointercancel = () => { if (sp) sp.drag = null; };
  const loop = () => {
    if (!sp) return; sp.raf = requestAnimationFrame(loop);
    const w = cv.clientWidth || 300, h = cv.clientHeight || 300; if (cv.width !== Math.round(w * r.getPixelRatio())) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const dt = Math.min(0.05, sp.clock.getDelta()); sp.t += dt; if (sp.drag == null) sp.rot += dt * 0.7;
    holder.rotation.y = sp.rot; holder.position.y = (sp.float ? 0.12 + Math.sin(sp.t * 1.8) * 0.08 : 0);
    if (sp.mixer) sp.mixer.update(dt);
    const P = pts.geometry.attributes.position; for (let k = 0; k < N; k++) { let y = P.getY(k) + dt * (0.35 + sp.burst * 3); if (y > 2.6) y = 0; P.setY(k, y); } P.needsUpdate = true;
    sp.burst = Math.max(0, sp.burst - dt * 0.8); ring.material.color.setHSL(0.13 - sp.burst * 0.05, 1, 0.6 + sp.burst * 0.3); glow.material.opacity = 0.3 + Math.sin(sp.t * 2) * 0.08 + sp.burst * 0.4;
    if (sp.spin) sp.spin(dt, sp.t);
    r.render(sc, cam);
  };
  loop();
}
function stopShopStage() { if (!sp) return; cancelAnimationFrame(sp.raf); sp.r.dispose(); sp.r.forceContextLoss(); sp = null; }
// modelo del artículo: el arma sola, la armadura puesta en tu personaje, o el objeto
function setShopModel() {
  if (!sp) return; const { kind, id } = armUI.detail, H = sp.holder;
  while (H.children.length) H.remove(H.children[0]); sp.mixer = null; sp.spin = null; sp.float = true;
  const fit = (obj, size, y) => { const b = new THREE.Box3().setFromObject(obj), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = size / Math.max(sz.x, sz.y, sz.z, 0.001);
    const g = new THREE.Group(); obj.position.sub(c); g.add(obj); g.scale.setScalar(k); g.position.y = y; return g; };
  if (kind === 'arma') {
    const w = buildWeapon(id) || buildStaff(); w.rotation.set(0, 0, 0.35); H.add(fit(w, 1.65, 1.15)); if (w.userData.tick) sp.spin = (dt, t) => w.userData.tick(t);
  } else if (kind === 'armadura') {
    if (!charLib) return;
    const sv = armUI.sv, ch = createCharacter(charLib, heroLook(sv.hero || 'lia', sv.custom)); buildArmor(id, ch.model);
    const a = ch.actions.Idle || Object.values(ch.actions)[0]; if (a) { a.setEffectiveWeight(1); a.play(); } sp.mixer = ch.mixer;
    const b = new THREE.Box3().setFromObject(ch.root), hgt = b.max.y - b.min.y, k = 2.25 / Math.max(hgt, 0.01); ch.root.scale.multiplyScalar(k); ch.root.position.y = -b.min.y * k;
    H.add(ch.root); sp.float = false;
  } else if (id === 'portal') {
    const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
    const gr = c.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#8ad8ff'); gr.addColorStop(0.75, '#6a4aff'); gr.addColorStop(1, 'rgba(40,20,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 6; for (let k = 0; k < 3; k++) { c.beginPath(); for (let a = 0; a < 9; a += 0.1) { const rr = a * 13; c.lineTo(128 + Math.cos(a + k * 2.09) * rr, 128 + Math.sin(a + k * 2.09) * rr); } c.stroke(); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.1, 12, 48), new THREE.MeshStandardMaterial({ color: 0xffd24a, metalness: 0.7, roughness: 0.25, emissive: 0x6a4a00, emissiveIntensity: 0.5 })); g.add(rim);
    for (let k = 0; k < 6; k++) { const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshStandardMaterial({ color: 0x8ad8ff, emissive: 0x2a8aff, emissiveIntensity: 0.8 })); const a = k / 6 * Math.PI * 2; gem.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.08); g.add(gem); }
    g.position.y = 1.2; H.add(g); sp.spin = dt => { disc.rotation.z -= dt * 2.2; };
  } else {
    const sh = new THREE.Shape(); sh.moveTo(0, -0.9); sh.bezierCurveTo(-0.2, -0.65, -1, -0.2, -1, 0.3); sh.bezierCurveTo(-1, 0.75, -0.55, 1, -0.3, 1); sh.bezierCurveTo(-0.1, 1, 0, 0.85, 0, 0.7); sh.bezierCurveTo(0, 0.85, 0.1, 1, 0.3, 1); sh.bezierCurveTo(0.55, 1, 1, 0.75, 1, 0.3); sh.bezierCurveTo(1, -0.2, 0.2, -0.65, 0, -0.9);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 6, curveSegments: 24 }); geo.center();
    const heart = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xff3a4a, roughness: 0.25, metalness: 0.1, emissive: 0x5a0010, emissiveIntensity: 0.4 }));
    const g = new THREE.Group(); g.add(heart); g.scale.setScalar(0.8); g.position.y = 1.25; H.add(g); sp.spin = (dt, t) => { const s = 0.8 + Math.max(0, Math.sin(t * 5)) * 0.06; g.scale.setScalar(s); };
  }
}
$('adBack').onclick = () => { audio.play('uiMove'); closeShopDetail(); };
$('bArmBack').onclick = () => { stopShopStage(); $('armDetail').classList.add('hidden'); $('armeria').classList.add('hidden'); $(armUI.from).classList.remove('hidden'); if (armUI.from === 'arenaMenu') refreshArenaMenu(); };
$('bArmPause').onclick = () => openArmeria('pause');
$('bHubArm').onclick = () => openArmeria('title');

// ---------- poderes especiales ----------
const powUI = { from: null, slot: 0 };
function openPoderes(from) {
  const sv = from === 'title' ? loadSave() : save; if (!sv) return;
  powUI.from = from; powUI.sv = sv; powUI.slot = 0;
  $(from).classList.add('hidden'); $('poderes').classList.remove('hidden');
  buildPoderes();
}
function buildPoderes() {
  const sv = powUI.sv, pts = powerPoints(sv), slots = loadout(sv);
  sv.poderes = slots;
  $('powSub').textContent = `${pts}${pts === 1 ? '' : 's'}${sv.flags && sv.flags.baston ? '' : ''}`;
  $('powSlots').innerHTML = [0, 1, 2].map(i => { const P = powerById(slots[i]); return `<button class="${powUI.slot === i ? 'sel' : ''}" data-i="${i}"><b>${P ? P.icon : '·'}</b><small>Tecla ${i + 1}: ${P ? P.name : 'vacío'}</small></button>`; }).join('');
  $('powSlots').querySelectorAll('button').forEach(b => b.onclick = () => { powUI.slot = +b.dataset.i; buildPoderes(); });
  const grid = $('powGrid'); grid.innerHTML = '';
  for (const P of POWERS) {
    const ok = powerUnlocked(P, sv), at = slots.indexOf(P.id), b = document.createElement('button');
    b.className = 'powCard' + (ok ? '' : ' locked') + (at >= 0 ? ' on' : '');
    b.innerHTML = `<span class="ic">${P.icon}</span><b>${P.name}</b><small>${P.desc}</small><em>${ok ? `${P.cost}${P.cd}` : `🔒 Necesitas ${P.need} puntos de poder (${pts}/${P.need})`}</em>${at >= 0 ? `<span class="slotTag">Tecla ${at + 1}</span>` : ''}`;
    b.onclick = () => {
      if (!ok) { audio.play('hurt'); return; }
      const cur = loadout(sv); const j = cur.indexOf(P.id);
      if (j >= 0) cur[j] = cur[powUI.slot];
      cur[powUI.slot] = P.id; sv.poderes = cur.filter(Boolean);
      audio.play('open'); if (sv === save) { writeSave(save); applyPowers(); } else writeSaveRaw(sv);
      powUI.slot = (powUI.slot + 1) % 3; buildPoderes();
    };
    grid.appendChild(b);
  }
}
$('bPowBack').onclick = () => { $('poderes').classList.add('hidden'); $(powUI.from).classList.remove('hidden'); if (powUI.from === 'arenaMenu') refreshArenaMenu(); };
$('bPowPause').onclick = () => openPoderes('pause');
$('bHubPow').onclick = () => openPoderes('title');

// ---------- Arena multijugador ----------
const arena = new Arena({
  scene, physics, world, combat, fx, audio, music, input, cam, cam2, setSplit, player,
  charLib: () => charLib, getSave: () => save, toast, powers, enemyTarget,
  loadArenaZone(Z) {
    zone = Z; player.inSub = false; player.swimming = false; clearSeaFx(); audio.surface = 'stone';
    skyMat.uniforms.top.value.setHex(Z.sky.top); skyMat.uniforms.bottom.value.setHex(Z.sky.bottom);
    scene.fog = new THREE.Fog(Z.sky.fog, Z.sky.fogNear, Z.sky.fogFar);
    hemi.color.setHex(Z.light.hemiSky); hemi.groundColor.setHex(Z.light.hemiGround); sun.color.setHex(Z.light.sun);
    world.build(Z, save || newSave()); music.ambient('desert');
    player.updrafts = world.updrafts; combat.spawnZone(Z, save || newSave()); combat.breakables = world.breakables;
    pieceBk = null; bossActive = false; $('bossbar').classList.add('hidden');
    marker.visible = false; $('objective').classList.add('hidden'); $('compass').classList.add('hidden'); $('prompt').classList.add('hidden');
    banner(Z.subtitle, Z.title);
  },
  addEcos: n => { addEcos(n); if (save) writeSave(save); }, addGems: (n, why) => addGems(n, why),
  bump: k => (isAutoMode() ? 0 : bump(k)), bumpMax: (k, v) => (save && !isAutoMode() ? bumpMaxL(save, k, v) : v),
  checkMissions: () => { checkMissions(); if (save) writeSave(save); },
  pulseFx: (pos, r) => { const sph = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); sph.position.copy(pos).setY(pos.y + 0.9); scene.add(sph); pulseFx.push({ m: sph, t: 0, r }); },
});
// mundo compartido: en cada isla se ve a los demás jugadores y se chatea en vivo (Opciones › Jugar en línea)
const worldNet = new WorldNet({ scene, physics, audio, fx, input, toast, charLib: () => charLib, getSave: () => save, player: () => player, settings: () => settings, arenaActive: () => arena.active || (race.active && !!race.net) });
wireChat(arena, worldNet, () => state === 'play', () => (race.active && race.net ? race : null));
input.onPad = () => { if (!padWoke) { padWoke = true; wakeAudio(); } };
// los navegadores no dejan encender el sonido con el mando: si sigue apagado, se avisa para tocar una vez
let soundHintT = 0;
function soundHintTick(dt) {
  const on = audio.ctx && audio.ctx.state === 'running';
  soundHintT = on ? 0 : soundHintT + dt;
  $('soundHint').classList.toggle('hidden', on || soundHintT < 2.5 || (settings.volume ?? 0.7) <= 0);
}
$('soundHint').onclick = () => { wakeAudio(); $('soundHint').classList.add('hidden'); };

// ---------- corriente de regreso ----------
// Al terminar un capítulo hay que volver con Marta, a veces a más de 100 m. Aparece un remolino de viento
// junto a la protagonista que la lleva de vuelta en un momento (también se puede volver andando).
let rWind = null;
function removeReturnWind() { if (rWind) { scene.remove(rWind.g); rWind = null; } if (cArch) { scene.remove(cArch.g); cArch = null; } }
// Arco «El camino sigue»: en la isla más lejana de una zona ya terminada, el camino continúa sin fin
let cArch = null;
function zoneEnd(g) {
  let best = null, bd = -1;
  for (const I of (zone.islands || []).slice(0, zone._baseIslands ?? Infinity)) { const d = Math.hypot(I.x - g.at[0], I.z - g.at[2]); if (d > bd) { bd = d; best = I; } }
  return best && bd > 45 ? { I: best, d: bd } : null;
}
function continueArchTick(dt, g) {
  if (endless.active) { if (cArch) { scene.remove(cArch.g); cArch = null; } return; }
  const E = zoneEnd(g); if (!E) return;
  const I = E.I, dx = I.x - g.at[0], dz = I.z - g.at[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const half = Math.min(I.w, I.d) / 2, ex = I.x + ux * (half - 0.8), ez = I.z + uz * (half - 0.8), ey = I.top ?? 0;
  if (Math.hypot(player.pos.x - I.x, player.pos.z - I.z) > 40) { if (cArch) { scene.remove(cArch.g); cArch = null; } return; }
  if (!cArch) {
    const G = new THREE.Group(); G.position.set(ex, ey, ez); G.rotation.y = Math.atan2(ux, uz); scene.add(G);
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff9a20, emissiveIntensity: 1.2, metalness: 0.5, roughness: 0.3 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 8, 40, Math.PI), gold); arch.position.y = 0.1; arch.rotation.z = 0; G.add(arch);
    for (const sx of [-1.7, 1.7]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 8), gold); p.position.set(sx, 0.15, 0); G.add(p); }
    const veil = new THREE.Mesh(new THREE.CircleGeometry(1.55, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    veil.position.y = 0.1; G.add(veil);
    cArch = { g: G, veil, t: 0, ex, ey, ez, h: Math.atan2(-ux, -uz) };
    toast('');
  }
  cArch.t += dt; cArch.veil.material.opacity = 0.2 + Math.sin(cArch.t * 3) * 0.1;
  if (Math.random() < 0.25) fx.sparkle(cArch.g.position.clone().setY(cArch.ey + 0.5 + Math.random() * 1.5), 1, 0xffd27a);
  if (Math.hypot(player.pos.x - cArch.ex, player.pos.z - cArch.ez) < 2.6 && Math.abs(player.pos.y - cArch.ey) < 2.5) startEndlessInZone(cArch);
}
let inZoneOpts = null;
function startEndlessInZone(A) {
  const B = { name: `Más allá de ${zone.title}`, music: ZONE_MUSIC[zone.id] || CH_MUSIC[zone.id] || 'infinito', surface: audio.surface,
    top: (zone.palette && zone.palette.top) || 0x7ccf6a, side: (zone.palette && zone.palette.side) || 0x7a5a3c, deco: zone.lava ? 'rock' : 'tree', crystal: 0xffd27a,
    foes: [...new Set((zone.enemies || []).map(e => e.type).filter(t => ['brote', 'espora', 'avispa', 'automata', 'brote_hielo', 'sombra'].includes(t)))].concat(['brote']).slice(0, 3), jets: !!zone.lava };
  inZoneOpts = { origin: { x: A.ex, y: A.ey, z: A.ez, h: A.h }, first: B };
  scene.remove(A.g); cArch = null;
  if (rWind) { scene.remove(rWind.g); rWind = null; }
  endUI.from = 'zone';
  player.setFight(true); player.canAirDash = player.canGlide = player.canShield = player.canPulse = true;
  player.powerSlots = loadout(save); powerHudSig = '';
  endless.start(inZoneOpts);
  $('endlessHud').classList.remove('hidden');
  banner('', B.name); audio.play('unlock'); music.stinger && music.stinger('hallazgo');
}
function restoreZoneSky() {
  skyT.on = false;
  skyMat.uniforms.top.value.setHex(zone.sky.top); skyMat.uniforms.bottom.value.setHex(zone.sky.bottom);
  if (scene.fog) scene.fog.color.setHex(zone.sky.fog);
}
function stopEndlessInZone(quiet = false) {
  endless.stop(); $('endlessHud').classList.add('hidden'); $('endlessEnd').classList.add('hidden');
  restoreZoneSky(); applyAbilities();
  if (!quiet) toast('');
}
function placeReturnWind(g) {
  const f = new THREE.Vector3(-Math.sin(player.facing), 0, -Math.cos(player.facing));
  let x = player.pos.x + f.x * 2.6, z = player.pos.z + f.z * 2.6;
  let gr = physics.groundAt(x, z, 0.1, player.pos.y + 2);
  if (!(gr.y > player.pos.y - 1.5)) { x = player.pos.x + f.z * 2; z = player.pos.z - f.x * 2; gr = physics.groundAt(x, z, 0.1, player.pos.y + 2); }
  if (!(gr.y > player.pos.y - 1.5)) { x = player.pos.x; z = player.pos.z; gr = { y: player.pos.y }; }
  if (!rWind) {
    const G = new THREE.Group(); scene.add(G);
    const mat = new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const rings = [0, 1, 2, 3, 4].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.9 - i * 0.08, 0.05, 6, 36), mat); r.rotation.x = Math.PI / 2; r.position.y = 0.2 + i * 0.6; G.add(r); return r; });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.5, 3.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    col.position.y = 1.6; G.add(col);
    rWind = { g: G, rings, text: g.text, t: 0 };
    toast('');
    audio.play('glide', G.position);
  }
  rWind.g.position.set(x, gr.y, z);
}
function returnWindTick(dt, g) {
  const wants = state === 'play' && g && g.at && !challenge && !(endless.active && !endless.inZone) && /vuelve con|vuelve al barco|regresa/i.test(g.text) && !player.inSub && !player.swimming;
  const far = wants && Math.hypot(player.pos.x - g.at[0], player.pos.z - g.at[2]) > 45;
  if (!far) { if (rWind && (!wants || Math.hypot(player.pos.x - g.at[0], player.pos.z - g.at[2]) < 30)) removeReturnWind(); return; }
  if (!rWind || rWind.g.position.distanceTo(player.pos) > 28) placeReturnWind(g);
  continueArchTick(dt, g);
  if (!rWind) return;
  const W = rWind; W.t += dt;
  W.rings.forEach((r, i) => { r.rotation.z += dt * (2 + i); r.position.y = 0.2 + ((i * 0.6 + W.t * 1.2) % 3); r.scale.setScalar(1 + Math.sin(W.t * 3 + i) * 0.08); });
  if (Math.random() < 0.3) fx.sparkle(W.g.position.clone().setY(W.g.position.y + Math.random() * 3), 1, 0xbff4ff);
  const p = W.g.position;
  if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 1.1 && player.pos.y - p.y > -0.5 && player.pos.y - p.y < 3) {
    // ¡adentro! viaje de vuelta
    removeReturnWind(); if (endless.active && endless.inZone) stopEndlessInZone(true); player.frozen = true; $('fade').style.opacity = 1; audio.play('dash'); fx.rainbow(player.pos.clone().setY(player.pos.y + 1), 24);
    const to = g.at;
    setTimeout(() => {
      let best = null;
      for (const [dx, dz] of [[2.4, 1.5], [-2.4, 1.5], [0, 2.6], [2.6, -1], [-2.6, -1]]) { const gr = physics.groundAt(to[0] + dx, to[2] + dz, 0.1, to[1] + 3); if (gr.y > to[1] - 1.2) { best = [to[0] + dx, gr.y, to[2] + dz]; break; } }
      if (!best) best = [to[0], to[1] + 0.05, to[2] + 1.5];
      player.teleport(best[0], best[1] + 0.05, best[2], Math.atan2(best[0] - to[0], best[2] - to[2]));
      cam.snap(player); player.frozen = false; $('fade').style.opacity = 0;
      toast('El viento te dejó de vuelta'); audio.play('checkpoint');
    }, 650);
  }
}

// ---------- sonido: suelo bajo los pies y música de combate ----------
function surfaceOf(Z) {
  if (!Z) return 'grass';
  if (Z.id === 'ciudad_engranajes' || Z.id === 'ciudadela_orden') return 'stone';
  const c = new THREE.Color((Z.palette && Z.palette.top) || 0x7ccf6a), h = {}; c.getHSL(h);
  if (h.l > 0.78 && h.s < 0.45) return 'snow';
  if (h.h > 0.07 && h.h < 0.16 && h.s > 0.3) return 'sand';
  if (h.s < 0.22 || h.l < 0.3) return 'stone';
  return 'grass';
}
let moodT = 0;
function musicMood(dt) {
  if ((moodT -= dt) > 0) return; moodT = 0.25;
  let I = 0;
  if (state === 'play' || state === 'arena') {
    for (const e of combat.enemies) {
      if (!e.alive) continue;
      const d = e.pos.distanceTo(player.pos);
      if (d < 16 && (e.state === 'chase' || e.state === 'windup' || e.state === 'attack' || e.state === 'notice' || d < 7)) { I = 1; break; }
      if (d < 22) I = Math.max(I, 0.4);
    }
  }
  music.setIntensity(I);
}

// ---------- Aethra sin fin ----------
const skyT = { top: new THREE.Color(), bottom: new THREE.Color(), fog: new THREE.Color(), on: false };
function skyTick(dt) {
  if (!skyT.on) return;
  const k = Math.min(1, dt * 0.5);
  skyMat.uniforms.top.value.lerp(skyT.top, k); skyMat.uniforms.bottom.value.lerp(skyT.bottom, k);
  if (scene.fog) scene.fog.color.lerp(skyT.fog, k);
  if (world.water && world.water.mesh) { const wm = world.water.mesh.material; if (wm.color) wm.color.lerp(skyT.fog, k); else if (wm.uniforms && wm.uniforms.base) { wm.uniforms.base.value.lerp(skyT.fog, k); wm.uniforms.shade.value.lerp(skyT.fog, k * 0.5); } }
}
const endless = new Endless({
  scene, world, physics, combat, fx, audio, player, toast, banner: (a, b) => banner(a, b),
  setSky(top, bottom, fog, instant) {
    skyT.top.setHex(top); skyT.bottom.setHex(bottom); skyT.fog.setHex(fog); skyT.on = true;
    if (instant) { skyMat.uniforms.top.value.setHex(top); skyMat.uniforms.bottom.value.setHex(bottom); scene.fog.color.setHex(fog); }
  },
  setMusic(key) { ZONE_MUSIC.infinito = key; },
});
const endUI = { from: null };
function startEndless(from) {
  const sv = from === 'title' ? loadSave() : save; if (!sv) return;
  if (from === 'title') { save = sv; storeOf(save); applyPartida(); applyHero(); }
  endUI.from = from;
  audio.unlock(); music.init(); goFull();
  if (dialog) closeDialog(false);
  showOverlay(null); $('endlessEnd').classList.add('hidden');
  if (endless.active) endless.stop();
  loadZone('infinito');
  // en el mapa sin fin se juega con todo el equipo
  player.setFight(true); player.canAirDash = player.canGlide = player.canShield = player.canPulse = true; player.canGrapple = false;
  player.powerSlots = loadout(save); powerHudSig = '';
  endless.start();
  respawn(); player.hp = player.maxHp;
  state = 'play'; lastGoal = '';
  $('endlessHud').classList.remove('hidden');
}
function stopEndless() {
  endless.stop(); skyT.on = false;
  $('endlessHud').classList.add('hidden'); $('endlessEnd').classList.add('hidden');
}
function updateEndlessHud() {
  const best = (save && storeOf(save).n.infinitoMax) || 0;
  const txt = `📏 ${Math.round(endless.dist)} m · ✦ ${endless.chispas} · Récord ${Math.max(best, Math.round(endless.dist))} m · ${endless.biomeOf(endless.sectorNow).name}`;
  if ($('endlessHud').textContent !== txt) $('endlessHud').textContent = txt;
  // el mar de nubes acompaña siempre por debajo
  const sec = endless.sectors.find(s => s.id === endless.sectorNow) || endless.sectors[0];
  if (world.water && sec && !endless.inZone) { world.water.y = sec.minY - 14; world.water.mesh.position.set(player.pos.x, world.water.y, player.pos.z); }
}
function endlessOver() {
  state = 'endlessEnd'; endless.over = true;
  $('fade').style.opacity = 0;
  const m = Math.round(endless.dist), prev = (storeOf(save).n.infinitoMax) || 0;
  const best = isAutoMode() ? prev : bumpMaxL(save, 'infinitoMax', m);
  if (!isAutoMode()) { addEcos(endless.chispas * ECO_REWARD.chispa); storeOf(save).n.chispas = (storeOf(save).n.chispas || 0) + endless.chispas; checkMissions(); writeSave(save); }
  $('endlessEndTitle').textContent = m > prev && !isAutoMode() ? '¡Nuevo récord!' : 'Fin del viaje';
  $('endlessEndSub').textContent = `${m}${endless.sectorNow + 1}${endless.biomeOf(endless.sectorNow).name}${endless.chispas}${best}`;
  music.stinger(m > prev ? 'victoria' : 'derrota');
  $('endlessEnd').classList.remove('hidden');
}
$('bEndlessAgain').onclick = () => {
  $('endlessEnd').classList.add('hidden');
  if (endUI.from === 'zone') { endless.stop(); restoreZoneSky(); endless.start(inZoneOpts); respawn(); player.hp = player.maxHp; player.dead = false; state = 'play'; $('fade').style.opacity = 0; return; }
  startEndless(endUI.from);
};
$('bEndlessLeave').onclick = () => {
  if (endUI.from === 'zone') { stopEndlessInZone(true); player.hp = player.maxHp; state = 'play'; respawn(save.checkpoint); $('fade').style.opacity = 0; return; }
  stopEndless();
  if (endUI.from === 'title') { state = 'title'; zone = null; music.play('title'); showOverlay('title'); openHub(); }
  else { applyAbilities(); enterZone(save.zone, save.checkpoint); }
};
$('bEndlessPause').onclick = () => { if (challenge) { toast('Termina o sal del desafío primero'); return; } startEndless('pause'); };
$('bHubEndless').onclick = () => { audio.unlock(); startEndless('title'); };

const arenaUI = { from: null, mode: 'duelo', who: 'cpu', p2hero: 'kael', code: '' };
const WHO = [['cpu', 'Contra la CPU', 'Tú contra un héroe controlado por el juego.'], ['local', '2 jugadores aquí', 'Pantalla dividida en este dispositivo: teclado compartido o mandos.'], ['online', 'Online', 'Cada uno desde su dispositivo, en tiempo real, viendo a los demás moverse.']];
function openArena(from) {
  if (endless.active && from === 'pause') stopEndless();
  const sv = from === 'title' ? loadSave() : save; if (!sv) return;
  if (from === 'title') { save = sv; storeOf(save); applyPartida(); applyHero(); }
  arenaUI.from = from;
  $(from).classList.add('hidden'); $('arenaMenu').classList.remove('hidden');
  if (!arenaUI.code) arenaUI.code = randomCode();
  $('arenaCode').value = arenaUI.code; $('arenaNetMsg').textContent = '';
  refreshArenaMenu();
}
const randomCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
function refreshArenaMenu() {
  const mk = (box, list, key) => {
    box.innerHTML = '';
    for (const [id, name, desc, ic] of list) {
      const b = document.createElement('button'); if (arenaUI[key] === id) b.classList.add('sel');
      b.innerHTML = `${ic ? `<span class="ic">${ic}</span>` : ''}<b>${name}</b><small>${desc}</small>`;
      b.onclick = () => { arenaUI[key] = id; audio.play('open'); refreshArenaMenu(); };
      box.appendChild(b);
    }
  };
  mk($('arenaModes'), Object.entries(ARENA_MODES).map(([id, M]) => [id, M.name, M.desc, M.icon]), 'mode');
  mk($('arenaWho'), WHO, 'who');
  $('arenaLocalOpts').classList.toggle('hidden', arenaUI.who !== 'local');
  $('arenaOnlineOpts').classList.toggle('hidden', arenaUI.who !== 'online');
  const n = pieceCount(save), row = $('p2Heroes'); row.innerHTML = '';
  for (const h of HEROES) {
    const b = document.createElement('button'); b.textContent = h.id === 'lia' ? 'Exploradora' : h.name; b.disabled = !heroUnlocked(h, n);
    if (arenaUI.p2hero === h.id) b.classList.add('sel');
    b.onclick = () => { arenaUI.p2hero = h.id; refreshArenaMenu(); };
    row.appendChild(b);
  }
  const me = heroById(save.hero);
  $('bArenaHero').textContent = `${me.id === 'lia' ? (save.name || 'tu heroína') : me.name}`;
}
$('bArenaHero').onclick = () => openHeroes('arenaMenu');
$('bArenaPow').onclick = () => openPoderes('arenaMenu');
$('bArenaLook').onclick = () => openCustom('arenaMenu');
$('bArenaNewCode').onclick = () => { arenaUI.code = randomCode(); $('arenaCode').value = arenaUI.code; };
$('arenaCode').onkeydown = e => e.stopPropagation();
$('bArenaBack').onclick = () => { $('arenaMenu').classList.add('hidden'); $(arenaUI.from).classList.remove('hidden'); };
$('bArenaGo').onclick = async () => {
  audio.unlock(); music.init(); goFull();
  let net = null;
  if (arenaUI.who === 'online') {
    const code = ($('arenaCode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (code.length < 3) { $('arenaNetMsg').textContent = 'Escribe un código de al menos 3 letras o números.'; return; }
    arenaUI.code = code; $('arenaNetMsg').textContent = 'Conectando…'; $('bArenaGo').disabled = true;
    try { net = await Net.open(code); } catch (e) { net = null; }
    $('bArenaGo').disabled = false;
    if (!net) { $('arenaNetMsg').textContent = 'No se pudo abrir la sala. Prueba otra vez.'; return; }
    if (net.kind === 'local') toast('Sin conexión al servidor: sala local entre pestañas de este navegador.');
  }
  if (state === 'pause') writeSave(save);
  $('arenaMenu').classList.add('hidden'); showOverlay(null);
  if (dialog) closeDialog(false);
  state = 'arena';
  arena.start({ mode: arenaUI.mode, players: arenaUI.who, net, p2hero: arenaUI.p2hero, from: arenaUI.from, code: arenaUI.code });
};
function leaveArena() {
  if (!arena.active) return;
  const from = arena.from;
  arena.exit();
  applyPartida(); applyHero();
  if (from === 'title') { state = 'title'; zone = null; music.play('title'); showOverlay('title'); openHub(); }
  else { state = 'play'; enterZone(save.zone, save.checkpoint); }
}
$('arenaExit').onclick = () => arena.togglePause();
$('bArenaResume').onclick = () => arena.togglePause();
$('bArenaLeave').onclick = leaveArena;
$('bArenaEndLeave').onclick = leaveArena;
$('bArenaAgain').onclick = () => arena.again();
$('bArenaPause').onclick = () => { if (challenge) { toast('Termina o sal del desafío antes de ir a la Arena'); return; } openArena('pause'); };
$('bHubArena').onclick = () => { audio.unlock(); openArena('title'); };


// ---------- Carreras ----------
const race = new Race({
  scene, camera, world, audio, music, input, player, toast, renderer, gfx: () => qualityLevel(),
  charLib: () => charLib, getSave: () => save, save: () => { if (save) writeSave(save); }, unlocksAfter: () => save ? newUnlocks(save) : [], fuelRoll: R => fuelRollFor(R), fuelPick: () => { if (!save) return 0; addFuel(save, 1); adsToday(save, 'bidonPista').n++; writeSave(save); return fuelOf(save).n; },
  nextTrack: cur => nextOpenTrack(cur),
  warm: () => warmUp(),
  onFinish: () => { if (!maybeProtect('carrera')) maybeAskOpinion('carrera'); }, onBets: R => settleBets(R), openGeneral: () => openGeneral(),
  onError: (where, e) => { reportError('carrera:' + where, e); const el = $('raceErr'); if (!el) return; $('raceErrMsg').textContent = 'Algo falló en la carrera. Ya nos llegó el aviso.'; el.classList.remove('hidden'); },
  addEcos: n => { addEcos(n); if (save) writeSave(save); }, addGems: (n, why) => addGems(n, why), addXP: n => gainXP(n), addPacks: n => addPacks(n),
  loadRaceZone(Z) {
    if (flyover) flyover = null; document.body.classList.remove('cine');
    zone = Z; player.inSub = false; player.swimming = false; clearSeaFx(); audio.surface = 'wood';
    skyMat.uniforms.top.value.setHex(Z.sky.top); skyMat.uniforms.bottom.value.setHex(Z.sky.bottom);
    scene.fog = new THREE.Fog(Z.sky.fog, Z.sky.fogNear, Z.sky.fogFar);
    hemi.color.setHex(Z.light.hemiSky); hemi.groundColor.setHex(Z.light.hemiGround); sun.color.setHex(Z.light.sun);
    combat.clear(); world.build(Z, save || newSave()); music.ambient(ZONE_AMB.puerto_bruma);
    player.updrafts = []; combat.breakables = world.breakables;
    pieceBk = null; bossActive = false; $('bossbar').classList.add('hidden');
    marker.visible = false; $('objective').classList.add('hidden'); $('compass').classList.add('hidden'); $('prompt').classList.add('hidden');
    player.mesh.visible = false; player.shadow.visible = false;
    if (!Z.noBanner) banner(Z.subtitle, Z.title);
  },
  track: (ev, n) => trackStat(ev, n),
});
const _lv = new THREE.Vector3();
// arena de destrucción: usa el mismo escenario y pantalla que las carreras
const derby = new Derby({
  warm: () => warmUp(),
  scene, camera, world, audio, music, input, player, toast, renderer, gfx: () => qualityLevel(),
  charLib: () => charLib, getSave: () => save, save: () => { if (save) writeSave(save); },
  onFinish: () => { if (!maybeProtect('arena')) maybeAskOpinion('arena'); }, onError: (where, e) => reportError(where, e),
  addEcos: n => { addEcos(n); if (save) writeSave(save); }, addGems: (n, why) => addGems(n, why), addXP: n => gainXP(n), addPacks: n => addPacks(n),
  loadRaceZone: Z => race.ctx.loadRaceZone(Z), track: (ev, n) => trackStat(ev, n),
});
const raceUI = { track: 'puerto', laps: 3, rivals: 5, from: 'title', who: 'cpu', code: '', mode: 'suelta', cupId: 'brisa', vehicle: 'monstruo', dWho: 'cpu', dBots: 5, dArena: 'chatarreria', dMode: 'clasico' };
// ---------- Copas: varias carreras seguidas que suman puntos hasta el podio final ----------
// ---------- Eventos por tiempo limitado ----------
const vLockText = V => V.reto ? (RETOS[V.reto] || {}).text || 'Premio de evento' : V.lock ? V.lock.text : '';
const prizeInfo = ([n, type, id]) => {
  if (type === 'kart') { const K = KARTS.find(k => k.id === id); return { ic: '🏎', name: `Kart ${K.name}` }; }
  if (type === 'driver') { const D = DRIVERS.find(d => d.id === id); return { ic: '🧑‍✈️', name: `Piloto ${D.name}` }; }
  if (type === 'paint') { const P = PAINTS.find(p => p.id === id); return { ic: '🎨', name: `Pintura ${P.name}` }; }
  if (type === 'trail') { const T = TRAILS.find(t => t.id === id); return { ic: '🔥', name: `Estela ${T.name}` }; }
  if (type === 'gems') return { ic: '💎', name: `${id} Gemas de regalo` };
  if (type === 'vehicle') { const V = VEHICLES.find(v => v.id === id); return { ic: V.icon, name: `${V.name} para la Destrucción` }; }
  if (type === 'trophy') { const T = trophyById(id); return { ic: '🏆', name: `${T.name} para tu vitrina` }; }
  const [cat, pid] = id.split(':'), P = PARTS[cat].list.find(p => p.id === pid); return { ic: PARTS[cat].icon, name: `${PARTS[cat].name} «${P.name}» (${P.desc.replace('Evento: ', '').split('.')[0]})` };
};
const evLeft = ms => { const h = Math.max(0, Math.floor(ms / 36e5)), d = Math.floor(h / 24); return d ? `${d} d ${h % 24} h` : h ? `${h} h` : 'menos de 1 h'; };
// premios de evento que se entregan una sola vez (Gemas y trofeos); el resto se desbloquea solo con las fichas
function claimEventPrizes(sv) {
  if (!sv || isAutoMode()) return; const E = currentEvent(), pts = evPoints(sv, E.id), r = (sv.race = sv.race || {}), got = (r.evClaim = r.evClaim || []);
  for (const [n, type, id] of E.prizes) { const key = `${E.id}:${n}`; if (pts < n || got.includes(key) || !['gems', 'trophy'].includes(type)) continue; got.push(key);
    if (type === 'gems') addGems(id, `premio de ${E.name}`, true); else { addTrophy(sv, id, 1, E.name); toast(`🏆 ¡${trophyById(id).name} para tu vitrina!`); } writeSave(sv); }
}
function eventoMenu(sv, tb) {
  claimEventPrizes(sv);
  const E = currentEvent(), pts = evPoints(sv, E.id), max = E.prizes[E.prizes.length - 1][0];
  if (!E.tracks.includes(raceUI.evTrack)) raceUI.evTrack = E.tracks[0];
  const row = document.createElement('div'); row.className = 'trackRow'; tb.appendChild(row);
  for (const t of E.tracks) { const T = TRACKS[t], b = document.createElement('button'); b.className = 'trackCard' + (raceUI.evTrack === t ? ' sel' : '');
    b.innerHTML = `<span class="ic">${T.icon}</span><b>${T.short}</b><small>${E.icon} ${E.name}</small>`; b.onclick = () => { raceUI.evTrack = t; audio.play('uiMove'); refreshRaceMenu(); }; row.appendChild(b); }
  const prizes = E.prizes.map(p => { const I = prizeInfo(p), got = pts >= p[0]; return `<div class="evPrize${got ? ' got' : ''}"><span>${got ? '✔' : I.ic}</span><div><b>${I.name}</b><small>${got ? '¡Ganado! Ya está en tu taller' : `${p[0]} fichas`}</small></div></div>`; }).join('');
  tb.insertAdjacentHTML('beforeend', `<div class="raceCard evCard"><span class="ic">${E.icon}</span><div><b>${E.name} <em class="evTime">⏱ termina en ${evLeft(E.ends - Date.now())}</em></b>
    <small>${E.rule} Cada carrera da fichas: 1.º lugar ${3 + (E.bonusPts || 0)} · 2.º y 3.º ${2 + (E.bonusPts || 0)} · los demás ${1 + (E.bonusPts || 0)}. Los premios son exclusivos: solo se ganan mientras dura el evento.</small>
    <div class="evBar"><i style="width:${Math.min(100, pts / max * 100)}%"></i><span>🎟 ${pts} / ${max} fichas</span></div>${prizes}
    <small style="opacity:.75">${E.special ? 'Evento especial de temporada' : `Después: ${E.next.icon} ${E.next.name}`}</small></div></div>`);
  $('raceLaps').innerHTML = ''; $('raceLapsLbl').classList.add('hidden');
  $('raceWho').innerHTML = ''; $('raceOnline').classList.add('hidden'); $('raceRivals').innerHTML = ''; $('raceRivLbl').textContent = '';
  $('bRaceGo').textContent = `${E.icon} Correr el evento`; $('bRaceGo').disabled = false;
  const G = garageOf(save), K = kartById(G.kart); $('raceKart').innerHTML = `Tu kart: <b>${K.name}</b> · 3 vueltas · 7 rivales`;
}
const HOTROD_IDS = ['gatuno', 'oxido', 'llamarada', 'menta'];
const CUPS = [
  { id: 'brisa', name: 'Copa Brisa', icon: '🏆', tracks: ['puerto', 'bosque', 'glaciar', 'canon'], reward: [300, 180, 110] },
  { id: 'abismo', name: 'Copa Abismo', icon: '🏆', tracks: ['cloaca', 'forja', 'vidrio', 'engranajes'], reward: [420, 250, 150], lock: 'brisa' },
  { id: 'estrella', name: 'Copa Estrella', icon: '🏆', tracks: ['faroles', 'cumbre', 'circo', 'sombras', 'ovni'], reward: [600, 360, 220], lock: 'abismo' },
  // copa especial: solo hot rods (tú y los rivales); el campeón se lleva un hot rod de regalo
  { id: 'hotrod', name: 'Copa Hot Rod', icon: '🔥', tracks: ['puerto', 'canon', 'forja', 'circo'], reward: [500, 300, 180], hotrod: true, note: 'Solo hot rods: tú y los rivales. Gánala y te llevas un hot rod de regalo.' },
  // copas de campeonato: mezclan pistas de todas las islas y los rivales corren cada vez más
  { id: 'cristal', name: 'Copa Cristal', icon: '💎', tracks: ['glaciar', 'vidrio', 'cumbre', 'faroles'], reward: [720, 430, 260], lock: 'estrella', skill: 1.03, note: 'Rivales un poco más rápidos.' },
  { id: 'volcan', name: 'Copa Volcán', icon: '🌋', tracks: ['forja', 'canon', 'cloaca', 'circo', 'engranajes'], reward: [850, 510, 310], lock: 'cristal', skill: 1.05, note: 'Rivales más rápidos.' },
  { id: 'tormenta', name: 'Copa Tormenta', icon: '⚡', tracks: ['puerto', 'ovni', 'sombras', 'bosque', 'glaciar'], reward: [1000, 600, 360], lock: 'volcan', skill: 1.07, note: 'Rivales muy rápidos.' },
  { id: 'leyenda', name: 'Copa Leyenda', icon: '👑', tracks: ['cumbre', 'ovni', 'sombras', 'forja', 'vidrio', 'engranajes'], reward: [1400, 840, 500], lock: 'tormenta', skill: 1.1, note: 'Seis carreras contra los mejores pilotos del mundo.' },
  // exclusivas por nivel: hay que subir de nivel para entrar; estrenan pistas que solo se corren aquí
  { id: 'elite', name: 'Copa Élite', icon: '🎖', tracks: ['dorada', 'cumbre', 'engranajes', 'faroles'], reward: [1100, 660, 400], lvl: 10, skill: 1.06, note: 'Exclusiva desde el nivel 10. Estrena la Avenida Dorada, una pista que solo se corre aquí.' },
  { id: 'corona', name: 'Desafío Corona', icon: '👑', tracks: ['corona', 'dorada', 'ovni', 'sombras', 'cumbre'], reward: [1800, 1080, 650], lvl: 25, skill: 1.12, note: 'Exclusivo desde el nivel 25. Estrena la Corona Estelar y los rivales corren como nunca.' },
];
// ---------- Misiones: duelos uno contra uno contra un villano ----------
// El villano lleva uno de los mejores karts, no necesita cajas y, cuando te adelanta, siembra bombas.
const DUELS = [
  { id: 'brumanegra', villain: 'brumanegra', icon: '💣', track: 'puerto', kart: 'dragon', skill: 1.11, rate: 1.6, tier: 1, fx: null, reward: 250, next: 'escarcha',
    title: 'Los barriles del Capitán', desc: 'El Capitán Niebla robó los vientos del puerto. Si te pasa, llena la pista de bombas.',
    win: '¡Ja! El viento siempre sopla a favor de Niebla.', lose: '¡Arrr! Me ganaste… esta vez.' },
  { id: 'escarcha', villain: 'escarcha', icon: '❄', track: 'glaciar', kart: 'espectro', skill: 1.14, rate: 1.4, tier: 1, fx: 'congela', reward: 350, next: 'sombra', lock: 'brumanegra',
    title: 'La reina del hielo', desc: 'La Reina Escarcha deja bombas de hielo que te congelan. Y gira como nadie.',
    win: 'Tu corazón se quedó helado de envidia.', lose: 'Imposible… nadie me había alcanzado.' },
  { id: 'sombra', villain: 'sombra', icon: '👻', track: 'sombras', kart: 'sombra', skill: 1.17, rate: 1.25, tier: 2, fx: 'oscura', reward: 450, next: 'vaelor', lock: 'escarcha',
    title: 'Tu propia sombra', desc: 'El Sombra Oscura copia cada curva tuya y siembra bombas de sombra.',
    win: 'Soy tú, pero más rápido.', lose: 'La sombra… vuelve a la luz.' },
  { id: 'vaelor', villain: 'vaelor', icon: '⚔', track: 'forja', kart: 'ecos', skill: 1.2, rate: 1.1, tier: 3, fx: null, rocket: true, reward: 700, lock: 'sombra',
    title: 'El caballero oscuro', desc: 'Barón Negro corre con el Carro Legendario. Bombas y cohetes hacia atrás: el duelo final.',
    win: 'Arrodíllate ante el campeón de la Fortaleza.', lose: 'Tienes el corazón de un verdadero héroe.' },
];
const duelOk = (sv, D) => !D.lock || !!(((sv.race || {}).duels || {})[D.lock]);
function startDuel(D) { raceUI.duelId = D.id; (derby.endPreview(), race).start({ track: D.track, laps: 3, rivals: 1, from: raceUI.from, duel: D }); }
// mejor puesto en una copa: lo guardado en la carrera o, si faltara, el trofeo de la vitrina (así nadie pierde lo que ganó)
const cupMedal = (sv, id) => { const a = ((sv.race || {}).cups || {})[id]; let m = a >= 1 && a <= 3 ? a : 0; try { for (const T of trophiesOf(sv)) if (T.k === id && T.m >= 1 && T.m <= 3 && (!m || T.m < m)) m = T.m; } catch (e) {} return m || a; };
const cupLvLock = (sv, C) => !!C.lvl && (!sv || lvOf(sv).lv < C.lvl); // exclusivas: desde cierto nivel
const cupOk = (sv, C) => !cupLvLock(sv, C) && (!C.lock || cupMedal(sv, C.lock) <= 3);
const medalOf = p => p === 1 ? 'oro' : p === 2 ? 'plata' : p === 3 ? 'bronce' : '';
function newCup(C, event = null) {
  const pool = DRIVERS.filter(d => d.id !== 'hero' && !String(d.lock || '').startsWith('ev_') && d.id !== (garageOf(save).driver || 'gato')).map(d => d.id).sort(() => Math.random() - 0.5);
  return { id: C.id, name: event ? event.name : C.name, tracks: C.tracks, reward: C.reward, skill: C.skill || 1, hotrod: !!C.hotrod, roster: pool.slice(0, 7), round: 0, pts: {}, time: {}, names: {}, colors: {}, last: {}, hist: [], event };
}
// ---------- Torneo semanal: todos juegan la misma copa y se clasifican en una tabla general y por zonas ----------
const TOR = { ev: null, table: null, loading: false, zone: 'general' };
const torURL = p => SERVER.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:') + p;
async function torLoad(force) {
  if (TOR.loading || (TOR.ev && !force && Date.now() - TOR.at < 60000)) return;
  TOR.loading = true;
  try {
    const disp = localStorage.getItem('aethra_disp') || '';
    const ev = await fetch(torURL('/torneo')).then(r => r.json());
    const tab = await fetch(torURL(`/torneo/tabla?ev=${encodeURIComponent(ev.id)}&disp=${encodeURIComponent(disp)}`)).then(r => r.json());
    TOR.ev = ev; TOR.table = tab; TOR.at = Date.now(); TOR.err = null;
  } catch (e) { TOR.err = 'No se pudo conectar con el torneo. Revisa la conexión.'; }
  TOR.loading = false; if (!$('raceMenu').classList.contains('hidden') && raceUI.mode === 'torneo') refreshRaceMenu();
}
async function torSubmit(cup, place) {
  try {
    const st = race.cupStandings(), me = st.find(x => x.id === 'me');
    const body = { ev: cup.event.id, disp: localStorage.getItem('aethra_disp') || '', nombre: (save.name || 'Jugador').slice(0, 16), pts: me.pts, tiempo: Math.round(me.time * 100) / 100, puesto: place, carreras: cup.hist };
    const r = await fetch(torURL('/torneo/resultado'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
    TOR.at = 0; torLoad(true);
    return r;
  } catch (e) { return null; }
}
function torneoHTML(sv) {
  if (TOR.err) return `<div class="raceCard"><div><b>Torneo semanal</b><small>${TOR.err}</small></div></div>`;
  if (!TOR.ev) { torLoad(); return '<div class="raceCard"><div><b>Torneo semanal</b><small>Cargando…</small></div></div>'; }
  const E = TOR.ev, T = TOR.table || { rows: [], zonas: {} }, C = CUPS.find(c => c.id === E.cup) || CUPS[0];
  const left = Math.max(0, E.ends - Date.now()), d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24;
  const rows = (T[TOR.zone === 'general' ? 'general' : 'zona'] || []).slice(0, 10);
  const esc = x => String(x).replace(/[<>&"]/g, '');
  const champ = T.campeones && T.campeones.length ? `<div class="torChamp">${T.campeones.map((c, k) => `<span>${['🥇', '🥈', '🥉'][k]} ${esc(c.nombre)} <small>${esc(c.zonaNombre || '')}</small></span>`).join('')}<small>Campeones de la semana pasada</small></div>` : '';
  return `<div class="raceCard torCard"><span class="ic">🏆</span><div><b>${esc(E.name)}</b><small>Esta semana se corre la <b>${C.name}</b> (${C.tracks.map(t => TRACKS[t].short).join(' · ')}). Suma puntos en las ${C.tracks.length} carreras: cuenta tu mejor intento. Termina en ${d} d ${h} h.</small>
    ${T.yo ? `<em>Tu mejor: ${T.yo.pts} pts · ${fmtT(T.yo.tiempo)} · puesto ${T.yo.rank}.º general${T.yo.rankZona ? ` · ${T.yo.rankZona}.º en ${esc(T.yo.zonaNombre)}` : ''}</em>` : '<em>Aún no participaste esta semana</em>'}</div></div>
    ${champ}
    <div class="raceOpts torTabs"><button class="btn alt small${TOR.zone === 'general' ? ' sel' : ''}" data-z="general">🌐 General (${T.total || 0})</button><button class="btn alt small${TOR.zone === 'zona' ? ' sel' : ''}" data-z="zona">📍 ${esc(T.miZonaNombre || 'Mi zona')}</button></div>
    <ol class="torList">${rows.length ? rows.map((r, k) => `<li class="${r.yo ? 'me' : ''}"><b>${k + 1}.º</b><span>${esc(r.nombre)}</span><small>${esc(r.zonaNombre || '')}</small><em>${r.pts} pts · ${fmtT(r.tiempo)}</em></li>`).join('') : '<li class="empty">Nadie ha corrido todavía. ¡Sé el primero!</li>'}</ol>`;
}
function openRace(from) {
  setTimeout(() => { try { checkAmigos(); } catch (e) {} }, 300);
  if (endless.active && from === 'pause') stopEndless();
  const sv = from === 'title' ? loadSave() : save; if (!sv) { toast('Crea o carga una partida para correr'); return; }
  if (from === 'title') { save = sv; storeOf(save); applyPartida(); applyHero(); }
  raceUI.from = from; audio.play('open'); portal.afterFirstPlay().then(loadKarts); /* el resto de los karts se baja en segundo plano (en un portal, recién después de la primera carrera) */
  if (KD && sv.kdTuto === 1 && !raceUI.tuto) { sv.kdTuto = 2; writeSave(sv); setTimeout(() => { toast(`👤 ${sv.name} · Puedes cambiar tu nombre en ⚙️ Ajustes`); toastT = 5; }, 600); }
  $(from).classList.add('hidden'); $('raceMenu').classList.remove('hidden'); refreshRaceMenu();
}
const ATAJO = { seto: '🌿 Atajo con seto: rómpelo con nitro o estrella, o se abre en la última vuelta si no vas primero', llave: '🗝 Atajo con llave: búscala en el aire (rampa o carril colgante) y se abre para ti', peaje: '🎟 Atajo con peaje: pasas pagando con el objeto que lleves', puente: '🌉 Atajo con puente levadizo: cruza cuando la luz esté verde', doble: '🔀 Atajo doble: cada vuelta se abre una entrada distinta (mira el mapa)', riesgo: '⚠ Atajo peligroso: siempre abierto, pero sin barandas y con manchas de barro' };
let raceBg = null; // fondo de pista animado detrás del menú de carreras
function raceBackdrop() {
  if (!raceBg) try { raceBg = new RaceBackdrop($('raceMenu')); new MutationObserver(() => raceBg.show(!$('raceMenu').classList.contains('hidden'))).observe($('raceMenu'), { attributes: true, attributeFilter: ['class'] }); } catch (e) { console.warn('fondo carreras', e); }
  return raceBg;
}
// detrás del menú se recorre la pista elegida de verdad (la isla en la que estabas vuelve al salir)
let pvTimer = 0, pvFrom = null;
function racePreview() {
  if (race.active || derby.active || $('raceMenu').classList.contains('hidden')) return;
  const dz = raceUI.mode === 'derby', id = dz ? (raceUI.dWho === 'publica' ? null : raceUI.dArena) : raceUI.mode === 'evento' && raceUI.evTrack ? raceUI.evTrack : raceUI.track;
  if (dz ? (!id || (derby.pv && derby.pv.id === id)) : (race.pv && race.pv.id === id)) return; /* Destrucción: detrás se ve la arena elegida, no una pista */
  clearTimeout(pvTimer); pvTimer = setTimeout(() => {
    if (race.active || derby.active || $('raceMenu').classList.contains('hidden')) return;
    if (state !== 'title' && state !== 'pause') state = 'pause'; // que nadie se mueva (ni se caiga) en el mundo de la pista mientras miras el menú
    if (!race.pv && !derby.pv) pvFrom = { state, zone: zone && zone.id, pos: player.pos.clone(), facing: player.facing };
    try { if (dz) { race.endPreview(true); derby.preview(id); } else { derby.endPreview(); race.preview(id); } document.body.classList.add('racePv'); } catch (e) { console.warn('vista de pista', e); }
  }, race.pv || derby.pv ? 350 : 60);
}
function endRacePreview() {
  clearTimeout(pvTimer); if (!race.pv && !derby.pv) { pvFrom = null; return; }
  race.endPreview(); derby.endPreview(); document.body.classList.remove('racePv'); const F = pvFrom; pvFrom = null;
  player.mesh.visible = true; player.shadow.visible = true;
  if (!F || F.state === 'title' || !save) { zone = null; return; }
  const st = F.state; enterZone(save.zone, save.checkpoint);
  if (F.zone === save.zone) { player.teleport(F.pos.x, F.pos.y, F.pos.z, F.facing); cam.snap && cam.snap(player); }
  state = st;
}
function refreshRaceMenu() { refreshRaceMenu0(); try { fuelUI(); } catch (e) { console.warn('gasolina', e); } try { if (save && !isAutoMode()) { const L = applyRetro(save); if (L) { writeSave(save); setTimeout(() => toast(`Según todo lo que ya jugaste, empiezas en el nivel ${L} · ${lvMedal(L).name}`), 800); } } if (save) $('raceLv').innerHTML = badgeHTML(save, { bar: true }); featUI(); } catch (e) { console.warn('nivel', e); } }
// bidones en la pista: solo en algunas carreras (y nunca en la de práctica), en una vuelta, un tramo y un carril al azar.
// Tope por día para que no se pueda juntar gasolina sin fin; si el tanque está lleno no aparecen.
function fuelRollFor(R) {
  const o = R.opts || {}; if (!save || isAutoMode() || o.tuto || o.duel || R.net) return null;
  if (fuelOf(save).n >= FUEL.max || adsToday(save, 'bidonPista').n >= FUEL.trackDay || Math.random() > FUEL.trackChance) return null;
  const items = R.def.items || [0.2, 0.47, 0.74]; let f = 0.5;
  for (let k = 0; k < 12; k++) { f = 0.08 + Math.random() * 0.84; if (items.every(x => Math.abs(x - f) > 0.05)) break; } // lejos de las filas de cajas
  const side = Math.random() < 0.5 ? -1 : 1, lat = side * (0.45 + Math.random() * 0.35); // cerca de un borde: hay que ir a buscarlo
  return { lap: Math.floor(Math.random() * Math.max(1, R.laps)), f, lat, sky: !!R.track.sky && Math.random() < 0.35 };
}
// menú progresivo (solo partidas nuevas): al principio solo Carrera y Taller; el resto se abre en los niveles 2, 3 y 4,
// así quien llega desde Poki no ve todo de golpe. Las partidas que ya existían ven todo como antes.
const FEATS = [
  { lv: 2, ids: ['m:copa', 'm:derby', 'bRaceTienda'], names: ['Copas', 'Destrucción', 'Tienda'] },
  { lv: 3, ids: ['m:mision', 'm:evento', 'bRaceDes', 'bRaceAlbum'], names: ['Misiones', 'Evento', 'Desafíos', 'Álbum'] },
  { lv: 4, ids: ['m:torneo', 'online', 'bRaceVit', 'bRaceGen', 'bRaceAmigos', 'bRaceCom'], names: ['Torneo', 'En línea', 'Vitrina', 'Clasificación', 'Amigos', 'Comunidad'] },
];
const featLv = id => (ARENA && id === 'online') ? 999 : (portal.name && id === 'online') ? 1 : (FEATS.find(F => F.ids.includes(id)) || { lv: 1 }).lv; /* en un portal el multijugador está desde el principio (el portal lo anuncia) */
const featOpen = (sv, id) => !sv || !sv.menuProg || lvOf(sv).lv >= featLv(id);
const featNew = (sv, id) => !!(sv && sv.menuProg && featLv(id) > 1 && featOpen(sv, id) && !(sv.featSeen || []).includes(id));
const featSeen = id => { if (save && featNew(save, id)) { (save.featSeen = save.featSeen || []).push(id); writeSave(save); } };
function featUI() {
  for (const F of FEATS) for (const id of F.ids) { if (id.startsWith('m:') || id === 'online') continue; const el = $(id); if (!el || !el.classList) continue;
    el.classList.toggle('hidden', !featOpen(save, id)); el.classList.toggle('newFeat', featNew(save, id));
    if (!el.dataset.featHook) { el.dataset.featHook = '1'; el.addEventListener('click', () => { featSeen(id); el.classList.remove('newFeat'); }, true); } }
}
// sobres de cartas ganados jugando (copas, misiones, eventos, cofre, desafíos): devuelve la línea para la pantalla final
function addPacks(n) { if (!save || isAutoMode() || !n) return ''; albumOf(save).packs += n; writeSave(save); return `<div class="raceUnl packLine">🃏 <span>+${n}</span> <span>${n > 1 ? 'sobres de cartas' : 'sobre de cartas'}</span> · <span>ábrelos en el Álbum</span></div>`; }
// nivel del jugador: suma XP, entrega los premios de cada nivel nuevo y muestra la ventana (después de los resultados)
function gainXP(n) {
  if (!save || isAutoMode() || !n) return '';
  const ups = addXPsv(save, n, r => { addEcos(r.coins); if (r.gems) addGemsSv(save, r.gems); if (r.packs) albumOf(save).packs += r.packs; });
  writeSave(save); if (save.menuProg) for (const u of ups) { const F = FEATS.find(f => f.lv === u.lv); if (F) u.feats = F.names; }
  if (ups.length) setTimeout(() => showLevelUps(ups, audio, () => refreshRaceMenu()), 1400);
  return `<div class="raceUnl lvLine">${badgeHTML(save, { bar: true, cls: 'inEnd' })} <b class="lvGain">+${n} XP</b></div>`;
}
// gasolina: cartel en el menú y costo en el botón cuando el modo elegido la gasta
const fuelCostNow = () => fuelCost(raceUI.mode, raceUI.mode === 'copa' ? CUPS.find(c => c.id === raceUI.cupId) || CUPS[0] : null);
function fuelUI() {
  const el = $('raceFuel');
  window.__fuelSave = save; window.__fuelRefresh = () => { if (!$('raceMenu').classList.contains('hidden')) refreshRaceMenu(); };
  const cost = save && !isAutoMode() ? fuelCostNow() : 0; el.innerHTML = cost ? fuelBadge(save, cost) : ''; el.classList.toggle('hidden', !cost);
  if (cost && !$('bRaceGo').disabled) $('bRaceGo').insertAdjacentHTML('beforeend', ` <span class="goFuel">${cost}<img src="assets/emoji/gasolina.webp" alt=""></span>`);
}
function refreshRaceMenu0() { try { desDot(); } catch (e) {} $('raceDModeLbl').classList.add('hidden'); $('raceDMode').innerHTML = ''; $('raceDModeSub').textContent = '';
  { const B = raceBackdrop(); if (B) { B.setTrack(raceUI.mode === 'derby' ? null : TRACKS[raceUI.track]); B.show(!$('raceMenu').classList.contains('hidden')); } }
  racePreview();
  const sv = save || {}, best = (sv.race || {})[recKey(raceUI.track, raceUI.laps)];
  // modo: carrera suelta, copa (contra la CPU) o torneo semanal (con todos)
  const MODES = [['suelta', '🏁 Carrera'], ['copa', '🏆 Copas'], ['mision', '⚔ Misiones'], ['evento', '🎟 Evento'], ['torneo', '🌐 Torneo'], ['derby', '💥 Destrucción']].filter(([m]) => ARENA ? m === 'derby' : featOpen(sv, 'm:' + m));
  if (!MODES.some(([m]) => m === raceUI.mode)) raceUI.mode = ARENA ? 'derby' : 'suelta';
  $('raceMode').innerHTML = MODES.map(([m, t]) => `<button class="btn alt small${raceUI.mode === m ? ' sel' : ''}${featNew(sv, 'm:' + m) ? ' newFeat' : ''}" data-m="${m}">${t}</button>`).join('');
  $('raceMode').classList.toggle('hidden', MODES.length < 2); // al principio, con una sola opción, no hace falta la fila
  $('raceMode').querySelectorAll('button').forEach(b => b.onclick = () => { featSeen('m:' + b.dataset.m); raceUI.mode = b.dataset.m; audio.play('uiMove'); refreshRaceMenu(); });
  document.body.classList.toggle('raceCupMode', raceUI.mode !== 'suelta');
  $('raceModeSub').textContent = ({ suelta: 'Elige pista, vueltas y rivales: contra la CPU o con amigos en línea.', copa: 'Varias pistas seguidas: suma puntos en cada carrera y llévate el trofeo.', mision: 'Duelos uno contra uno contra los villanos.', evento: 'Por tiempo limitado: gana fichas y premios que no vuelven.', torneo: 'La copa de la semana: todos corren la misma y se clasifican en una tabla.', derby: 'Arenas de choques: destroza a los rivales con tu vehículo y sus armas.' })[raceUI.mode] || '';
  $('taller') && ($('bRaceTaller').innerHTML = raceUI.mode === 'derby' ? '🔧 Taller de vehículos' : '🔧 Taller de karts');
  $('raceLapsLbl').textContent = 'Vueltas';  $('raceLapsLbl').classList.toggle('hidden', raceUI.mode === 'derby'); $('raceCpuNote').classList.toggle('hidden', raceUI.mode === 'derby');
  if (raceUI.mode !== 'suelta') {
    const tb = $('raceTracks'); tb.innerHTML = '';
    if (raceUI.mode === 'derby') { derbyMenu(sv); return; }
    if (raceUI.mode === 'evento') { eventoMenu(sv, tb); return; }
    if (raceUI.mode === 'mision') {
      const row = document.createElement('div'); row.className = 'trackRow'; tb.appendChild(row);
      for (const D of DUELS) { const ok = duelOk(sv, D), done = ((sv.race || {}).duels || {})[D.id], V = DRIVERS.find(d => d.id === D.villain), b = document.createElement('button');
        b.className = 'trackCard' + (raceUI.duelId === D.id ? ' sel' : '') + (ok ? '' : ' locked');
        b.innerHTML = `<span class="ic">${ok ? (done ? '✔' : D.icon) : '🔒'}</span><b>${ok ? V.name : '???'}</b><small>${ok ? D.title : 'Vence al villano anterior'}</small>`;
        b.onclick = () => { if (!ok) { audio.play('powerFail'); toast('🔒 Vence primero al villano anterior'); return; } raceUI.duelId = D.id; audio.play('uiMove'); refreshRaceMenu(); };
        row.appendChild(b); }
      const D = DUELS.find(d => d.id === raceUI.duelId && duelOk(sv, d)) || DUELS[0], K = kartById(D.kart), done = ((sv.race || {}).duels || {})[D.id];
      raceUI.duelId = D.id;
      tb.insertAdjacentHTML('beforeend', `<div class="raceCard"><span class="ic">${D.icon}</span><div><b>${D.title}</b><small>${D.desc} Pista: ${TRACKS[D.track].name} · kart: ${K.name} · premio: ✧ ${D.reward}.</small><em>${done ? `Lo venciste ${done === 1 ? 'una vez' : done + ' veces'}` : 'Uno contra uno, a 3 vueltas'}</em></div></div>`);
    } else if (raceUI.mode === 'copa') {
      const row = document.createElement('div'); row.className = 'trackRow'; tb.appendChild(row);
      for (const C of CUPS) { const ok = cupOk(sv, C), med = cupMedal(sv, C.id), b = document.createElement('button');
        b.className = 'trackCard' + (raceUI.cupId === C.id ? ' sel' : '') + (ok ? '' : ' locked');
        const lvL = cupLvLock(sv, C), why = lvL ? `Desde el nivel ${C.lvl}` : C.lock ? `Sube al podio en la ${CUPS.find(x => x.id === C.lock).name}` : '';
        if (C.lvl) b.classList.add('lvCup');
        b.innerHTML = `<span class="ic">${ok ? (med === 1 ? '🥇' : med === 2 ? '🥈' : med === 3 ? '🥉' : C.icon) : lvL ? `<img class="cupMed" src="${medalImg(C.lvl)}" alt="">` : '🔒'}</span><b>${C.name}</b><small>${ok ? `${C.tracks.length} carreras` : why}</small>${C.lvl ? `<em class="lvTag"><span>Exclusiva</span> · <span>Nv</span> ${C.lvl}</em>` : ''}`;
        b.onclick = () => { if (!ok) { audio.play('powerFail'); toast(`🔒 ${why}`); return; } raceUI.cupId = C.id; audio.play('uiMove'); refreshRaceMenu(); };
        row.appendChild(b); }
      const C = CUPS.find(c => c.id === raceUI.cupId) || CUPS[0], med = cupMedal(sv, C.id);
      tb.insertAdjacentHTML('beforeend', `<div class="raceCard"><span class="ic">🏆</span><div><b>${C.name}</b><small>${C.tracks.map(t => TRACKS[t].short).join(' → ')}. ${C.note ? C.note + ' ' : ''}Puntos por carrera: 10, 8, 6, 5, 4, 3, 2, 1. Los tres primeros de la general suben al podio. Premios: ${C.reward.map(r => '✧ ' + r).join(' · ')}.</small><em>${med ? `Tu mejor resultado: ${med}.º lugar` : 'Aún sin trofeo en esta copa'}</em></div></div>`);
    } else {
      tb.innerHTML = torneoHTML(sv);
      tb.querySelectorAll('.torTabs button').forEach(b => b.onclick = () => { TOR.zone = b.dataset.z; audio.play('uiMove'); refreshRaceMenu(); });
    }
    const opts2 = (box, list, key, label) => { box.innerHTML = ''; for (const v of list) { const b = document.createElement('button'); b.className = 'btn alt small' + (raceUI[key] === v ? ' sel' : ''); b.textContent = label(v); b.onclick = () => { raceUI[key] = v; audio.play('uiMove'); refreshRaceMenu(); }; box.appendChild(b); } };
    if (raceUI.mode === 'torneo' || raceUI.mode === 'mision') raceUI.laps = 3;
    opts2($('raceLaps'), raceUI.mode !== 'copa' ? [3] : RACE_LAPS, 'laps', v => `${v} vueltas`);
    $('raceWho').innerHTML = ''; $('raceOnline').classList.add('hidden'); $('raceRivals').innerHTML = ''; $('raceRivLbl').textContent = '';
    $('bRaceGo').textContent = raceUI.mode === 'mision' ? '⚔ ¡Al duelo!' : raceUI.mode === 'torneo' ? '🏆 Correr el torneo' : '🏆 Empezar la copa';
    $('bRaceGo').disabled = raceUI.mode === 'torneo' && !TOR.ev;
    const G = garageOf(save), K = kartById(G.kart); $('raceKart').innerHTML = `Tu kart: <b>${K.name}</b> · ${raceUI.mode === 'mision' ? 'uno contra uno' : '7 rivales de la CPU'}`;
    return;
  }
  $('bRaceGo').disabled = false;
  const T = TRACKS[raceUI.track];
  const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
  const tb = $('raceTracks'); tb.innerHTML = '';
  const row = document.createElement('div'); row.className = 'trackRow'; tb.appendChild(row);
  for (const [id, TT] of Object.entries(TRACKS)) {
    const lvL = TT.lvl && (!sv || lvOf(sv).lv < TT.lvl), locked = lvL || (TT.lock && !retoOk(sv, TT.lock)), b = document.createElement('button');
    b.className = 'trackCard' + (raceUI.track === id ? ' sel' : '') + (locked ? ' locked' : '');
    const why = lvL ? `Desde el nivel ${TT.lvl}` : locked ? RETOS[TT.lock].text : '';
    b.innerHTML = `<span class="ic">${lvL ? `<img class="cupMed" src="${medalImg(TT.lvl)}" alt="">` : locked ? '🔒' : TT.icon}</span>${locked ? '' : trackSvg(TT, 'trkMini')}<b>${locked && !lvL ? '???' : TT.short}</b>${locked ? `<small>${why}</small>` : ''}`;
    b.onclick = () => { if (locked) { audio.play('powerFail'); toast(`🔒 ${why}`); return; } raceUI.track = id; audio.play('uiMove'); refreshRaceMenu(); };
    row.appendChild(b);
  }
  { const selB = row.querySelector('.sel'); if (selB) requestAnimationFrame(() => { const a = selB.getBoundingClientRect(), r = row.getBoundingClientRect(); row.scrollLeft += (a.left + a.width / 2) - (r.left + r.width / 2); }); }
  tb.insertAdjacentHTML('beforeend', `<div class="raceCard">${trackSvg(T)}<div><b>${T.name}</b><small>${T.desc}</small>${ATAJO[T.atajo] ? `<small class="atajoTip">${ATAJO[T.atajo]}</small>` : ''}${best ? `<em>Tu récord: ${fmt(best.time)} · ${best.place}.º lugar</em>` : '<em>Aún sin récord en esta pista</em>'}</div></div>`);
  const opts = (box, list, key, label) => {
    box.innerHTML = '';
    for (const v of list) { const b = document.createElement('button'); b.className = 'btn alt small' + (raceUI[key] === v ? ' sel' : ''); b.textContent = label(v); b.onclick = () => { raceUI[key] = v; audio.play('uiMove'); refreshRaceMenu(); }; box.appendChild(b); }
  };
  opts($('raceLaps'), RACE_LAPS, 'laps', v => `${v} vueltas`);
  { const on = featOpen(save, 'online'); if (!on) raceUI.who = 'cpu';
    opts($('raceWho'), on ? ['cpu', 'online'] : ['cpu'], 'who', v => v === 'cpu' ? '🤖 Contra la CPU' : '🌐 En línea'); }
  $('raceOnline').classList.toggle('hidden', raceUI.who !== 'online');
  if (!raceUI.code) raceUI.code = raceUI.genCode = randomCode(); if (document.activeElement !== $('raceCode')) $('raceCode').value = raceUI.code;
  $('raceRivLbl').textContent = raceUI.who === 'online' ? 'Lugares libres para la CPU (si eres el anfitrión)' : 'Rivales de la CPU';
  opts($('raceRivals'), raceUI.who === 'online' ? [0, 3, 5, 7] : [3, 5, 7], 'rivals', v => v === 0 ? 'Sin CPU' : `${v} rivales`);
  $('bRaceGo').textContent = raceUI.who === 'online' ? '🌐 Entrar a la sala' : '¡A correr!';
  const G = garageOf(save), K = kartById(G.kart), P = PAINTS.find(p => p.id === G.paint) || PAINTS[0];
  $('raceKart').innerHTML = `Tu kart: <b>${K.name}</b>${P.color != null ? ` · pintura ${P.name.toLowerCase()}` : ''} · estela ${(TRAILS.find(t => t.id === G.trail) || TRAILS[0]).name.toLowerCase()}`;
}
// ---------- Destrucción: ranking semanal de la arena pública ----------
const ARK = { t: null, at: 0, loading: false, zone: 'general', err: null };
async function arenaRankLoad() {
  if (ARK.loading || (ARK.t && Date.now() - ARK.at < 30000)) return; ARK.loading = true;
  try { ARK.t = await fetch(torURL(`/arena/tabla?disp=${encodeURIComponent(localStorage.getItem('aethra_disp') || '')}`)).then(r => r.json()); ARK.at = Date.now(); ARK.err = null; }
  catch (e) { ARK.err = 'No se pudo cargar el ranking (sin conexión).'; }
  ARK.loading = false; if (!$('raceMenu').classList.contains('hidden') && raceUI.mode === 'derby' && (raceUI.dWho === 'publica' || raceUI.dWho === 'cpu')) refreshRaceMenu();
}
function arenaRankHTML() {
  const esc = x => String(x).replace(/[<>&"]/g, '');
  if (ARK.err) return `<div class="raceCard"><div><b>Ranking de la semana</b><small>${ARK.err}</small></div></div>`;
  if (!ARK.t) { arenaRankLoad(); return '<div class="raceCard"><div><b>Ranking de la semana</b><small>Cargando…</small></div></div>'; }
  arenaRankLoad(); const T = ARK.t, rows = (T[ARK.zone === 'general' ? 'general' : 'zona'] || []).slice(0, 10), left = Math.max(0, (T.ends || 0) - Date.now()), d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24;
  const champ = T.campeones && T.campeones.length ? `<div class="torChamp">${T.campeones.map((c, k) => `<span>${['🥇', '🥈', '🥉'][k]} ${esc(c.nombre)} <small>💥 ${c.kills} · ${esc(c.zonaNombre || '')}</small></span>`).join('')}<small>Campeones de la semana pasada</small></div>` : '';
  return `<div class="raceCard torCard"><span class="ic">🏆</span><div><b>Ranking semanal de la Arena</b><small>Rondas de 5 minutos para todos a la vez. Cada ronda suma tus destrozos al ranking de la semana (general y por zona). Termina en ${d} d ${h} h.</small>
    ${T.yo ? `<em>Llevas 💥 ${T.yo.kills} en ${T.yo.rondas} ${T.yo.rondas === 1 ? 'ronda' : 'rondas'} · ${T.yo.rank}.º general · ${T.yo.rankZona}.º en ${esc(T.yo.zonaNombre)}</em>` : '<em>Aún no jugaste esta semana</em>'}</div></div>
    ${champ}
    <div class="raceOpts torTabs"><button class="btn alt small${ARK.zone === 'general' ? ' sel' : ''}" data-z="general">🌐 General (${T.total || 0})</button><button class="btn alt small${ARK.zone === 'zona' ? ' sel' : ''}" data-z="zona">📍 ${esc(T.miZonaNombre || 'Mi zona')}</button></div>
    <ol class="torList">${rows.length ? rows.map((r, k) => `<li class="${r.yo ? 'me' : ''}"><b>${k + 1}.º</b><span>${esc(r.nombre)}</span><small>${esc(r.zonaNombre || '')}</small><em>💥 ${r.kills} · ✖ ${r.deaths}</em></li>`).join('') : '<li class="empty">Nadie jugó todavía esta semana: ¡sé el primero!</li>'}</ol>`;
}
// ---------- Destrucción: menú y salida ----------
function derbyMenu(sv) {
  const tb = $('raceTracks'), keepX = (tb.querySelector('.trackRow') || {}).scrollLeft || 0; tb.innerHTML = '';
  const row = document.createElement('div'); row.className = 'trackRow'; tb.appendChild(row);
  requestAnimationFrame(() => { row.scrollLeft = keepX; const sel = row.querySelector('.sel'); if (sel) { const r = row.getBoundingClientRect(), c = sel.getBoundingClientRect(); if (c.left < r.left + 8 || c.right > r.right - 8) row.scrollLeft += (c.left + c.width / 2) - (r.left + r.width / 2); } const f = row.querySelector('.padFocus'); if (f) navShow(f); });
  const bar = (v, max) => `<i class="stbar"><b style="width:${Math.round(v / max * 100)}%"></b></i>`;
  if (!vehicleOk(sv, VEHICLES.find(v => v.id === raceUI.vehicle) || VEHICLES[0]) && !raceUI.vPicked) raceUI.vehicle = (VEHICLES.find(v => vehicleOk(sv, v)) || VEHICLES[0]).id;
  let lastTier = 0;
  for (const V of [...VEHICLES].sort((a, b) => (a.tier || 9) - (b.tier || 9))) { if (!vehicleShown(sv, V)) continue;
    if (V.tier !== lastTier) { lastTier = V.tier; const h = document.createElement('div'); h.className = 'vTierHead t' + V.tier; h.innerHTML = `<b>${V.tier <= 4 ? V.tier : V.tier === 5 ? '★' : '✦'}</b><span>${TIERS[V.tier].short}</span>`; row.appendChild(h); }
    const ok = vehicleOk(sv, V), b = document.createElement('button'); b.className = 'trackCard' + (raceUI.vehicle === V.id ? ' sel' : '') + (ok ? '' : ' locked');
    b.innerHTML = `<img class="vThumb" src="assets/vehicles/${V.id}.webp" alt=""><b>${ok ? '' : '🔒 '}${V.name}</b>${V.season ? '<small class="vSeason">🎄 Solo en Navidad</small>' : ''}${ok ? '' : `<small>${!tierOpen(sv, V) ? (V.tier === 5 ? 'Se compra desde el Nivel 3' : `Primero un vehículo de Nivel ${V.tier - 1}`) : V.price ? `✧ ${V.price} Monedas o 💎 ${V.gems} Gemas` : vLockText(V)}</small>`}`; b.onclick = () => { raceUI.vehicle = V.id; raceUI.vPicked = true; audio.play('uiMove'); refreshRaceMenu(); }; row.appendChild(b); }
  const V = VEHICLES.find(v => v.id === raceUI.vehicle) || VEHICLES[0], d = (sv.derby || {});
  tb.insertAdjacentHTML('beforeend', `<div class="raceCard"><span class="ic">💥</span><div><b>${V.name}</b><small>${V.desc}</small>
    <div class="dStats"><span>Blindaje</span>${bar(V.hp, 200)}<span>Velocidad</span>${bar(V.spd, 34)}<span>Embestida</span>${bar(V.ram, 2.4)}<span>Giro</span>${bar(V.turn, 2.6)}</div>${V.perk ? `<div class="dPerk">★ ${V.perk}${vehicleOk(sv, V) ? '' : V.price ? ` · 🔒 Cuesta ✧ ${V.price} Monedas o 💎 ${V.gems} Gemas` : V.reto ? ` · 🔒 ${vLockText(V)}` : ` · 🔒 ${V.lock.text} (llevas ${V.lock.text.includes('Gana') ? (d.wins || 0) : (d.kills || 0)}) · o 💎 ${V.gems || 45} Gemas en la tienda`}</div>` : ''}
    <em>${d.games ? `${d.games} ${d.games === 1 ? 'partida' : 'partidas'} · ${d.kills || 0} ${d.kills === 1 ? 'destrozado' : 'destrozados'} · ${d.wins || 0} ${d.wins === 1 ? 'victoria' : 'victorias'}` : 'Arma de las cajas, embiste y destroza: gana quien destroce más en 3 minutos'}</em></div></div>
`);
  if (!vehicleOk(sv, V) && !tierOpen(sv, V)) { const em = tb.querySelector('.raceCard em'); em.insertAdjacentHTML('afterend', `<div class="dBuy"><small>🔒 ${V.tier === 5 ? 'La élite se compra cuando tengas un vehículo de Nivel 3 (Pesados)' : `Desbloquea primero un vehículo de Nivel ${V.tier - 1} (${TIERS[V.tier - 1].short})`}</small></div>`); }
  else if (!vehicleOk(sv, V)) { const em = tb.querySelector('.raceCard em'), row2 = document.createElement('div'); row2.className = 'dBuy';
    if (V.price) { const b = document.createElement('button'); b.className = 'btn small' + ((sv.ecos || 0) >= V.price ? '' : ' alt'); b.textContent = `Comprar · ✧ ${V.price} Monedas`;
      b.onclick = () => { if ((save.ecos || 0) < V.price) { audio.play('powerFail'); toast(`Te faltan ${V.price - (save.ecos || 0)} Monedas`); return; }
        if (!b.dataset.ask) { b.dataset.ask = 1; b.textContent = `¿Comprar? ✧ ${V.price} · toca otra vez`; b.classList.add('ask'); audio.play('uiMove'); setTimeout(() => { delete b.dataset.ask; b.classList.remove('ask'); b.textContent = `Comprar · ✧ ${V.price} Monedas`; }, 4000); return; } // confirmar
        save.ecos -= V.price; const dg = derbyGarage(save); (dg.owned = dg.owned || []).push(V.id); audio.play('unlock'); writeSave(save); toast(`✔ ${V.name} es tuyo`); refreshRaceMenu(); }; row2.appendChild(b); }
    if (V.lock && !V.reto) { const g = document.createElement('button'); g.className = 'btn small alt'; g.textContent = `💎 Desbloquear ya`; g.onclick = () => openTienda('raceMenu', 'secretos'); row2.appendChild(g); } em.after(row2); }
  { const up = upOf(save || {}, V.id), pt = (derbyGarage(save || {}).paint[V.id]) || 'orig'; tb.querySelector('.raceCard em').insertAdjacentHTML('afterend', `<div class="dPerk" style="color:#9fd8ff">🔧 Taller: blindaje ${up[0]}/3 · motor ${up[1]}/3 · embestida ${up[2]}/3 · pintura ${(DPAINTS.find(p => p.id === pt) || DPAINTS[0]).name.toLowerCase()}</div>`); }
  const opts = (box, list, key, label) => { box.innerHTML = ''; for (const v of list) { const b = document.createElement('button'); b.className = 'btn alt small' + (raceUI[key] === v ? ' sel' : ''); b.textContent = label(v); b.onclick = () => { raceUI[key] = v; audio.play('uiMove'); refreshRaceMenu(); }; box.appendChild(b); } };
  // arena: en la pública cambia cada ronda; contra la CPU o con código la eliges
  $('raceLapsLbl').classList.remove('hidden');
  if (raceUI.dWho === 'publica') { const A = publicArena(Math.floor(Date.now() / (ROUND_ON * 1000))), B = publicArena(Math.floor(Date.now() / (ROUND_ON * 1000)) + 1); $('raceLapsLbl').textContent = 'Arena'; $('raceLaps').innerHTML = `<div class="dPerk" style="margin:0">${A.icon} Ahora: <b>${A.name}</b> · luego ${B.icon} ${B.name} <small style="opacity:.7">(cambia en cada ronda)</small></div>`; }
  else { if (raceUI.dWho === 'codigo') { // el código lleva la arena: elegir arena cambia la primera letra; escribir un código elige su arena
      const c = raceUI.code || '';
      if (raceUI._dA && raceUI._dA !== raceUI.dArena) raceUI.code = arenaById(raceUI.dArena).tag + (c.slice(1) || randomCode().slice(1));
      else if (c) raceUI.dArena = arenaFromCode(c).id;
    }
    raceUI._dA = raceUI.dArena;
    $('raceLapsLbl').textContent = raceUI.dWho === 'codigo' ? 'Arena (va incluida en el código: tus amigos solo escriben el código)' : 'Arena'; if (!arenaOn(arenaById(raceUI.dArena))) raceUI.dArena = ARENAS[0].id; opts($('raceLaps'), arenasOn().map(a => a.id), 'dArena', id => { const A = arenaById(id); return `${A.icon} ${A.name}`; }); }
  { const A = arenaById(raceUI.dArena); if (raceUI.dWho !== 'publica') tb.insertAdjacentHTML('beforeend', `<div class="raceCard"><span class="ic">${A.icon}</span><div><b>${A.name}</b><small>${A.desc}</small></div></div>`); }
  if (raceUI.dWho === 'cpu' && !ARENA) { // ranking mundial: resumen y acceso directo (se suma jugando en la Arena pública, contra jugadores reales)
    const T = ARK.t; if (!T && !ARK.err) arenaRankLoad(); const e2 = x => String(x).replace(/[<>&"]/g, ''), top = T && (T.general || []).slice(0, 3);
    tb.insertAdjacentHTML('beforeend', `<div class="raceCard"><span class="ic">🏆</span><div><b>Ranking mundial de la semana</b><small>${top && top.length ? top.map((r, k) => `${['🥇', '🥈', '🥉'][k]} ${e2(r.nombre)} 💥${r.kills}`).join(' · ') : T ? 'Nadie jugó todavía esta semana: ¡puedes ser el primero!' : ARK.err ? 'Sin conexión para ver el ranking ahora.' : 'Cargando…'}</small><small>${T && T.yo ? `Tú: <b>${T.yo.rank}.º</b> con 💥 ${T.yo.kills}` : 'Se gana jugando contra personas reales en 🌐 Arena pública'}</small><button class="btn small" id="bRankGo" style="margin-top:6px">🌐 Ver ranking y jugar</button></div></div>`);
    $('bRankGo').onclick = () => { raceUI.dWho = 'publica'; audio.play('uiMove'); refreshRaceMenu(); }; $('bRankGo').classList.toggle('hidden', !featOpen(save, 'online'));
  }
  if (raceUI.dWho === 'publica') { tb.insertAdjacentHTML('beforeend', arenaRankHTML()); tb.querySelectorAll('.torTabs button').forEach(b => b.onclick = () => { ARK.zone = b.dataset.z; audio.play('uiMove'); refreshRaceMenu(); }); }
  if (!featOpen(save, 'online')) raceUI.dWho = 'cpu';
  opts($('raceWho'), featOpen(save, 'online') ? ['cpu', 'publica', 'codigo'] : ['cpu'], 'dWho', v => v === 'cpu' ? '🤖 Contra la CPU' : v === 'publica' ? '🌐 Arena pública' : '🔒 Con código');
  $('raceOnline').classList.toggle('hidden', raceUI.dWho !== 'codigo');
  if (!raceUI.code) raceUI.code = raceUI.genCode = randomCode(); if (document.activeElement !== $('raceCode')) $('raceCode').value = raceUI.code;
  $('raceRivLbl').textContent = raceUI.dWho === 'cpu' ? 'Rivales de la CPU' : '';
  if (raceUI.dWho === 'cpu') opts($('raceRivals'), [3, 5, 7], 'dBots', v => `${v} rivales`); else $('raceRivals').innerHTML = '';
  { const cpu = raceUI.dWho === 'cpu', M = DMODES.find(m => m.id === raceUI.dMode) || DMODES[0]; $('raceDModeLbl').classList.toggle('hidden', !cpu);
    if (cpu) { opts($('raceDMode'), DMODES.map(m => m.id), 'dMode', id => { const m = DMODES.find(x => x.id === id); return `${m.icon} ${m.name}`; }); $('raceDModeSub').textContent = M.desc; } else { $('raceDMode').innerHTML = ''; $('raceDModeSub').textContent = ''; } }
  $('bRaceGo').disabled = false; $('bRaceGo').textContent = raceUI.dWho === 'cpu' ? '💥 ¡A destrozar!' : '🌐 Entrar a la arena';
  $('raceKart').innerHTML = raceUI.dWho === 'cpu' ? `${(DMODES.find(m => m.id === raceUI.dMode) || DMODES[0]).name} · 3 minutos` : raceUI.dWho === 'publica' ? 'Todos los jugadores en la misma arena · rondas de 5 minutos · ranking semanal' : 'Comparte el código con tus amigos';
}
async function startDerby() {
  const V = raceUI.vehicle; let net = null, code = '';
  { const VV = VEHICLES.find(v => v.id === V); if (VV && !vehicleOk(save, VV)) { audio.play('powerFail'); toast(VV.price ? `🔒 Cómpralo primero (✧ ${VV.price} Monedas o 💎 ${VV.gems} Gemas)` : `🔒 ${vLockText(VV)}`); return; } }
  if (raceUI.dWho !== 'cpu') {
    code = raceUI.dWho === 'publica' ? 'publica' : (($('raceCode').value || raceUI.code || '').trim().toLowerCase() || randomCode());
    $('bRaceGo').textContent = 'Conectando…'; $('bRaceGo').disabled = true;
    try { net = await Net.open(code, 'chatarra-'); } catch (e) { net = null; }
    $('bRaceGo').disabled = false; if (!net) { toast('No se pudo conectar a la arena'); refreshRaceMenu(); return; }
  }
  $('bRaceGo').textContent = 'Preparando la arena…';
  try { await loadVehicleModels(); } catch (e) {}
  if (state === 'pause') writeSave(save);
  document.body.classList.add('racing', 'starting'); $('raceMenu').classList.add('hidden'); showOverlay(null); // mientras carga la partida no asoman los botones de la aventura
  if (dialog) closeDialog(false);
  if (endless.active) { if (endless.inZone) stopEndlessInZone(true); else stopEndless(); }
  state = 'derby';
  race.endPreview(); document.body.classList.remove('racePv'); pvFrom = null;
  derby.start(net ? { vehicle: V, net, ep: 1, endless: true, pub: raceUI.dWho === 'publica', arena: raceUI.dWho === 'codigo' ? arenaFromCode(code).id : raceUI.dArena } : { vehicle: V, bots: raceUI.dBots, arena: raceUI.dArena, mode: raceUI.dMode });
}
const KART_MODELS = KARTS.map(k => k.model);
let kartsLoading = null;
// los karts se cargan de a uno en segundo plano; el que necesitas ya (el tuyo, el que miras en el taller) pasa primero
const loadKarts = () => kartsLoading || (kartsLoading = loadPropSeq(KART_MODELS, () => { if (!$('taller').classList.contains('hidden') && showroom && showroom.waiting) { showroom.key = ''; buildTaller(); } }));
const loadKartNow = id => loadPropIds([kartById(id).model, 'kart']);
// ---------- Taller de karts ----------
const tallUI = { tab: 'karts', from: 'raceMenu', view: null };
let showroom = null;
function openTaller(from = 'raceMenu') {
  tallUI.from = from; tallUI.view = garageOf(save).kart; audio.play('open');
  tallUI.derby = from === 'raceMenu' && raceUI.mode === 'derby'; if (tallUI.derby && !['mejoras', 'pintura', 'pilotos'].includes(tallUI.tab)) tallUI.tab = 'mejoras';
  $('taller').querySelector('h2').textContent = tallUI.derby ? '🔧 Taller de la Chatarrería' : '🔧 Taller de karts';
  $(from).classList.add('hidden'); $('taller').classList.remove('hidden');
  if (!showroom) { try { showroom = new Showroom($('tallCanvas')); window.__aethraShowroom = showroom; } catch (e) { console.warn('vitrina', e); } }
  buildTaller(); if (showroom) showroom.start();
  if (tallUI.derby) loadVehicleModels().then(() => { if (!$('taller').classList.contains('hidden') && showroom) { showroom.key = ''; buildTaller(); } }); else loadKarts();
}
const colorOf = list => id => { const it = list.find(x => x.id === id) || list[0]; return it.theme ? 'th:' + it.theme : it.color; };
const driverOk = (sv, D) => D.gems ? gemOwn(sv).includes('d:' + D.id) : D.lock ? retoOk(sv, D.lock) : D.hero ? heroUnlocked(HEROES.find(h => h.id === D.id) || {}, pieceCount(sv)) : true;
// barra de la vista previa con «Comprar / Quitar»: tocar algo solo lo muestra en el kart; comprar siempre pide este segundo paso
function buyBar(body, label, cost, have, onBuy, onCancel, verb = 'Comprar', gem = false) {
  const d = document.createElement('div'); d.className = 'tryBar buyBar';
  d.innerHTML = `<span>👁 ${label}</span><span class="bbBtns"></span>`;
  const ok = document.createElement('button'), can = have >= cost; ok.className = 'btn small' + (can ? '' : ' alt');
  const cur = gem ? '💎' : '✧'; ok.textContent = can ? `${verb} · ${cur} ${cost}` : `${cur} ${cost} · te faltan ${cost - have}`;
  ok.onclick = () => { if (have < cost) { audio.play('powerFail'); toast(`Te faltan ${cost - have} ${gem ? 'Gemas' : 'Monedas'}`); return; } onBuy(); };
  const no = document.createElement('button'); no.className = 'btn alt small'; no.textContent = 'Quitar'; no.onclick = () => { audio.play('uiMove'); onCancel(); };
  d.querySelector('.bbBtns').append(ok, no); body.prepend(d); return d;
}
function buildTaller() {
  if (tallUI.derby) { buildTallerDerby(); return; }
  const sv = save, G = garageOf(sv), ecos = sv.ecos || 0;
  if (tallUI.tab !== 'karts' && (!tallUI.view || G.owned.includes(tallUI.view))) tallUI.view = G.kart; // uno que no es tuyo se sigue mostrando (con aviso), no se salta a otro
  const V = kartById(tallUI.view || G.kart), own = G.owned.includes(V.id), mine = V.id === G.kart;
  const secretLocked = V.secret && !retoOk(sv, V.secret);
  $('tallSub').innerHTML = `Tienes <b class="ecoTag">✧ ${ecos} Monedas</b><span class="long">. Ganas Monedas subiendo al podio en las Carreras (el doble a 5 vueltas) y en todo el juego.</span>`;
  const idx = KARTS.indexOf(V);
  $('tallName').innerHTML = secretLocked ? `??? <small>${idx + 1} de ${KARTS.length} · 🔒 Kart secreto</small>` : `${V.secret ? '★ ' : ''}${V.name}<small>${idx + 1} de ${KARTS.length} · ${mine ? '✔ En uso' : own ? 'Tuyo' : V.gems ? `💎 ${V.gems} Gemas` : `✧ ${V.cost} Monedas`}</small>`;
  $('tallPrev').style.visibility = $('tallNext').style.visibility = ['karts', 'mejoras', 'piezas', 'pintura'].includes(tallUI.tab) ? 'visible' : 'hidden'; // en mejoras, piezas y pintura: se pasa entre tus karts
  // piloto en la vitrina: el elegido (o el que se está mirando en la pestaña Pilotos)
  const dId = tallUI.tab === 'pilotos' && tallUI.driverView ? tallUI.driverView : (G.driver || 'gato');
  const D = DRIVERS.find(d => d.id === dId) || DRIVERS[0];
  const ready = hasProp(V.model);
  if (!ready) loadKartNow(V.id).then(() => { if (!$('taller').classList.contains('hidden') && showroom) { showroom.key = ''; buildTaller(); } });
  else { clearTimeout(tallUI.preT); tallUI.preT = setTimeout(() => { // mientras miras este kart, se preparan los de al lado: la flecha los muestra al instante
    if ($('taller').classList.contains('hidden')) return; const n = KARTS.length, ix = KARTS.indexOf(V);
    (async () => { for (const d of [1, -1, 2]) { const K = KARTS[(ix + d + n) % n]; if (!hasProp(K.model)) { await loadKartNow(K.id).catch(() => {}); if ($('taller').classList.contains('hidden') || (tallUI.view || G.kart) !== V.id) return; } } })(); }, 400); }
  const VC = own ? kartCfg(sv, V.id) : null; // cada kart se ve con SUS piezas y SU pintura
  const TL = tallUI.tryLook; if (showroom) showroom.alwaysFlame = tallUI.tab === 'estela';
  if (showroom) showroom.show(V.id, (TL && TL.k === 'paint' ? colorOf(PAINTS)(TL.id) : VC ? colorOf(PAINTS)(VC.paint) : null) ?? V.tint ?? null, TL && TL.k === 'trail' ? colorOf(TRAILS)(TL.id) : mine ? colorOf(TRAILS)(G.trail) : 0xffa040,
    { loading: !ready, locked: secretLocked, lib: lookReady(charLib, driverLook(sv, D.id)) ? charLib : null, look: driverLook(sv, D.id), lookKey: D.id + (lookReady(charLib, driverLook(sv, D.id)) ? '' : (waitLooks(charLib, [driverLook(sv, D.id)], 60000), ':esperando')), /* waitLooks: este piloto pasa adelante en la fila de descargas */ /* el piloto aparece cuando baja su modelo (nunca el de reemplazo) */ lockedDriver: !driverOk(sv, D) && !D.gems, parts: tallUI.tryPart ? { ...(VC ? VC.parts : {}), [tallUI.tryPart.cat]: tallUI.tryPart.id } : (VC ? VC.parts : null) });
  const tabs = [['karts', '🏎', 'Karts'], ['mejoras', '⚙', 'Mejoras'], ['piezas', '🛞', 'Piezas'], ['pintura', '🎨', 'Pintura'], ['estela', '🔥', 'Estela'], ['pilotos', '🧑‍✈️', 'Pilotos']];
  $('tallTabs').innerHTML = tabs.map(([id, ic, n]) => `<button class="${tallUI.tab === id ? 'sel' : ''}" data-t="${id}"><b>${ic}</b><small>${n}</small></button>`).join('');
  $('tallTabs').querySelectorAll('button').forEach(b => b.onclick = () => { tallNotice(b.dataset.t); tallUI.tab = b.dataset.t; tallUI.driverView = null; tallUI.tryPart = tallUI.tryUp = tallUI.trySty = tallUI.tryLook = tallUI.tryUpK = tallUI.confirmKart = null; audio.play('uiMove'); buildTaller(); });
  const body = $('tallBody'); body.innerHTML = '';
  { const K = kartById(G.kart), Dn = DRIVERS.find(d => d.id === (G.driver || 'gato')) || DRIVERS[0], Pn = PAINTS.find(p => p.id === G.paint) || PAINTS[0], Tn = TRAILS.find(t => t.id === G.trail) || TRAILS[0];
    $('tallSum').innerHTML = `Llevas: <b>${K.name}</b> · ${Dn.id === 'hero' ? (sv.name || '') : Dn.name} · pintura ${Pn.name.toLowerCase()} · estela ${Tn.name.toLowerCase()}`; }
  const bars = (base, up, pz = 0) => { let h = ''; const b0 = Math.max(0, base); for (let i = 0; i < 12; i++) { const v = i + 1; h += `<i class="${base < 0 && i < -base ? 'neg' : v <= b0 ? 'base' : v <= b0 + up ? 'up' : v <= b0 + up + pz ? 'pz' : ''}"></i>`; } return `<div class="bars">${h}</div>`; };
  const pzOf = id => { const o = { vel: 0, acc: 0, giro: 0, turbo: 0 }, pc = kartCfg(sv, id).parts; for (const c of Object.keys(PARTS)) { const P = PARTS[c].list.find(x => x.id === pc[c]); if (P) for (const [k, v] of Object.entries(P.add)) o[k] += v; } return o; };
  const barKey = '<div class="barKey"><span><i class="base"></i>Kart</span><span><i class="up"></i>Mejoras</span><span><i class="pz"></i>Piezas</span></div>';
  const save2 = (fx, msg) => { writeSave(save); buildTaller(); refreshRaceMenu(); if (fx && showroom) showroom.celebrate(); if (msg) toast('✔ ' + msg); };
  const buy = (cost, then) => { if (ecos < cost) { audio.play('powerFail'); toast(`Te faltan ${cost - ecos} Monedas`); return false; } sv.ecos = ecos - cost; audio.play('unlock'); then(); return true; };
  if (['mejoras', 'piezas', 'pintura'].includes(tallUI.tab) && !own) { // kart que todavía no tienes: se ve, pero sus piezas, mejoras y pintura se le ponen cuando es tuyo
    const d = document.createElement('div'); d.className = 'kartInfo'; d.innerHTML = `<p>🔒 <b>${secretLocked ? '???' : V.name}</b> <span>${{ piezas: 'todavía no es tuyo: toca una pieza para ver cómo le queda. Para comprarla, primero consigue el kart.', mejoras: 'todavía no es tuyo. Cuando lo consigas vas a poder mejorarlo: cada kart tiene sus mejoras.', pintura: 'todavía no es tuyo: toca una pintura para ver cómo le queda. Para comprarla, primero consigue el kart.' }[tallUI.tab]}</span></p>`;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Ver cómo conseguirlo'; b.onclick = () => { audio.play('uiMove'); tallUI.tab = 'karts'; buildTaller(); }; d.appendChild(b); body.appendChild(d); if (tallUI.tab === 'mejoras' || secretLocked) return;
  }
  const kOwn = own, GK = own ? G : { kart: V.id, parts: { llantas: 'std', motor: 'std', turbo: 'std' }, ownParts: ['llantas:std', 'motor:std', 'turbo:std'], paint: 'original', paints: ['original'] }; // kart ajeno: se prueba sobre una ficha vacía (nada se guarda)
  const lockBar = label => { const d = document.createElement('div'); d.className = 'tryBar buyBar'; d.innerHTML = `<span>👁 ${label}</span><span class="bbBtns"></span>`; const b = document.createElement('button'); b.className = 'btn small'; b.textContent = 'Conseguir el kart'; b.onclick = () => { audio.play('uiMove'); tallUI.tab = 'karts'; tallUI.tryPart = tallUI.tryLook = null; buildTaller(); }; d.querySelector('.bbBtns').append(b); body.prepend(d); };
  if (tallUI.tab === 'karts') {
    const u = G.up[V.id], box = document.createElement('div'); box.className = 'kartInfo';
    if (secretLocked) {
      box.innerHTML = `<p>🔒 <b>Kart secreto.</b> Para descubrirlo: <b>${RETOS[V.secret].text}</b>.</p>` + STATS.map(S => `<div class="statRow"><div><b>${S.icon} ${S.name}</b></div><div class="bars">${'<i></i>'.repeat(12)}</div><span>?</span></div>`).join('');
      body.appendChild(box);
    } else {
      box.innerHTML = `<p>${V.secret ? '★ <b>¡Kart secreto desbloqueado!</b> ' : ''}${V.desc}</p>` + STATS.map(S => `<div class="statRow"><div><b>${S.icon} ${S.name}</b></div>${bars(V.stats[S.id], u[S.id] || 0, own ? pzOf(V.id)[S.id] : 0)}<span></span></div>`).join('') + (own ? barKey : '');
      const b = document.createElement('button'), gems = gemsOf(sv), can = V.gems ? gems >= V.gems : ecos >= V.cost;
      b.className = 'btn' + (mine ? ' alt' : !own && !can ? ' alt' : '');
      b.textContent = mine ? '✔ Es tu kart' : own ? 'Usar este kart' : V.gems ? (can ? `Comprar · 💎 ${V.gems} Gemas` : `💎 ${V.gems} Gemas · exclusivo (te faltan ${V.gems - gems})`) : can ? `Comprar · ✧ ${V.cost} Monedas` : `✧ ${V.cost} Monedas (te faltan ${V.cost - ecos})`;
      b.onclick = () => {
        if (mine) return;
        if (!own) { tallUI.confirmKart = V.id; audio.play('uiMove'); buildTaller(); return; } // primero se confirma la compra
        audio.play('open'); G.kart = V.id; save2(true, `Ahora corres con el ${V.name}`);
      };
      if (!own && tallUI.confirmKart === V.id) buyBar(body, `<span>¿Comprar?</span> <b>${V.name}</b>`, V.gems || V.cost, V.gems ? gems : ecos, () => { tallUI.confirmKart = null; if (V.gems) { sv.gemas = gems - V.gems; G.owned.push(V.id); audio.play('unlock'); } else if (!buy(V.cost, () => G.owned.push(V.id))) return; music.stinger('hallazgo'); G.kart = V.id; save2(true, `Ahora corres con el ${V.name}`); }, () => { tallUI.confirmKart = null; buildTaller(); }, 'Comprar', !!V.gems);
      box.querySelector('p').after(b); body.appendChild(box);
      // anuncio con premio (solo en Poki): probar un kart que no tienes en una carrera
      if (!own && AD.prueba && !V.event) { const ab = adButton({ small: true, label: 'Ver un anuncio: pruébalo en una carrera', done: '¡A correr!', onReward: () => kdTrial(V.id) }); if (ab) b.after(ab); }
    }
  } else if (tallUI.tab === 'mejoras') {
    const u = G.up[V.id];
    body.insertAdjacentHTML('beforeend', `<div class="sub" style="font-size:13px;margin:0 0 4px">Mejoras del <b>${V.name}</b> (cada kart guarda las suyas)</div>`);
    for (const S of STATS) {
      const lv = u[S.id] || 0, gemLv = lv >= UP_COST.length, cost = gemLv ? UP_GEMS[lv - UP_COST.length] : UP_COST[lv], lvName = ['Máster', 'Leyenda'][lv - UP_COST.length], have = gemLv ? gemsOf(sv) : ecos, row = document.createElement('div'); row.className = 'statRow'; // el último nivel (Máster) solo con Gemas
      const tryIt = tallUI.tryUpK === S.id && cost != null; if (tryIt) row.classList.add('try');
      row.innerHTML = `<div><b>${S.icon} ${S.name}</b><small>${S.desc}</small></div>${bars(V.stats[S.id], lv + (tryIt ? 1 : 0), pzOf(V.id)[S.id])}`;
      const b = document.createElement('button'); b.className = 'btn small' + (cost != null && have >= cost ? '' : ' alt');
      b.textContent = cost == null ? 'Al máximo' : tryIt ? '👁 Viendo' : gemLv ? `💎 ${cost} ${lvName}` : `✧ ${cost}`; b.disabled = cost == null;
      b.onclick = () => { tallUI.tryUpK = tryIt ? null : S.id; audio.play('uiMove'); buildTaller(); }; // primero se ve cómo queda (la barra sube) y arriba se confirma
      if (tryIt) buyBar(body, `<span>${S.name}</span> → <b>${gemLv ? `nivel ${lvName}` : `nivel ${lv + 1}`}</b>`, cost, have, () => { tallUI.tryUpK = null; if (gemLv) { sv.gemas = have - cost; audio.play('unlock'); u[S.id] = lv + 1; save2(true, `${S.name}: nivel ${lvName}`); } else buy(cost, () => { u[S.id] = lv + 1; save2(true, `${S.name} mejorada a nivel ${lv + 1}`); }); }, () => { tallUI.tryUpK = null; buildTaller(); }, 'Comprar', gemLv);
      row.appendChild(b); body.appendChild(row);
    }
  } else if (tallUI.tab === 'piezas') {
    preloadParts(Object.values(PART_IDS).flatMap(o => Object.values(o)));
    body.insertAdjacentHTML('beforeend', `<div class="sub" style="font-size:13px;margin:0 0 4px">Cada kart tiene sus propias piezas: lo que compres e instales es solo para <b>${kartById(GK.kart).name}</b>. Las de 🔒 se ganan con retos de carrera.</div>`);
    if (CLASSIC_WHEELS.has(GK.kart)) body.insertAdjacentHTML('beforeend', `<div class="sub" style="font-size:13px;margin:0 0 4px;color:#ffd25a">${kartById(GK.kart).name} es un clásico: sus gomas de banda blanca no se cambian, pero tiene su propio juego de rines. Cada uno mejora el manejo como las demás llantas.</div>`);
    for (const [cat, C] of Object.entries(PARTS)) {
      body.insertAdjacentHTML('beforeend', `<div class="partHead">${C.icon} ${C.name}</div>`);
      const box = document.createElement('div'); box.className = 'partGrid'; body.appendChild(box);
      for (const P of C.list) {
        if (!partFits(cat, P, GK.kart)) continue; // los clásicos solo ven su juego de rines, y los demás no lo ven
        const key = cat + ':' + P.id, own = GK.ownParts.includes(key), on = GK.parts[cat] === P.id, locked = P.lock && !retoOk(sv, P.lock), b = document.createElement('button');
        const trying = tallUI.tryPart && tallUI.tryPart.cat === cat && tallUI.tryPart.id === P.id;
        b.className = 'partCard' + (on ? ' on' : '') + (locked ? ' locked' : '') + (trying ? ' try' : '');
        b.innerHTML = `<img class="pThumb" alt="">` + (locked ? `<b><span>🔒</span> <span>${P.name}</span></b><small>${RETOS[P.lock].text}</small><em>${trying ? '👁 En el kart' : '👁 Toca para verla'}</em>` : `<b>${P.name}</b><small>${P.desc}</small><em>${on ? '✔ Puesta' : own ? 'Tuya · ponérsela' : trying ? '👁 En tu kart' : P.gems ? `💎 ${P.gems} · solo con Gemas` : `✧ ${P.cost} · toca para verla`}</em>`);
        thumbInto(b.querySelector('img'), 'kp:' + (P.classic ? GK.kart + ':3d:' : '') + key + ':' + partReady((PART_IDS[cat] || {})[P.id]), P.classic ? () => { const k = makeKart(GK.kart, null, undefined, { llantas: P.id }).kart; k.rotation.y = 0; return k; } : () => kartPartThumb(cat, P.id), P.classic ? { dir: [1, 0.12, 0.05], zoom: 1.15 } : cat === 'llantas' ? { dir: [1, 0.35, 0.5] } : cat === 'motor' ? { dir: [0.9, 0.7, 1.1] } : { dir: [0.7, 0.45, -1.3] });
        b.onclick = () => {
          if (cat === 'motor') { audio.unlock(); try { race._pvKart = V.id; race.previewEngine(P.id, P.sound || 1); } catch (e) {} }
          if (locked || !own) { tallUI.tryPart = trying ? null : { cat, id: P.id }; audio.play('uiMove'); if (locked && !trying) toast(`🔒 ${RETOS[P.lock].text}`); buildTaller(); return; } // sin comprar: solo se mira
          audio.play('open'); tallUI.tryPart = null; GK.parts[cat] = P.id; save2(true, `${tr(C.name)}: ${tr(P.name)}`);
        };
        box.appendChild(b);
        if (trying && !own && !locked && !kOwn) lockBar(`<span>${C.name}</span>: <b>${P.name}</b> · <small>${kartById(GK.kart).name} todavía no es tuyo</small>`);
        else if (trying && !own && !locked) buyBar(body, `<span>${C.name}</span>: <b>${P.name}</b>`, P.gems || P.cost, P.gems ? gemsOf(sv) : ecos, () => { tallUI.tryPart = null; if (P.gems) { sv.gemas = gemsOf(sv) - P.gems; GK.ownParts.push(key); audio.play('unlock'); } else if (!buy(P.cost, () => GK.ownParts.push(key))) return; GK.parts[cat] = P.id; save2(true, `${tr(C.name)}: ${tr(P.name)}`); }, () => { tallUI.tryPart = null; buildTaller(); }, 'Comprar', !!P.gems);
      }
    }
  } else if (tallUI.tab === 'pilotos') {
    body.insertAdjacentHTML('beforeend', `<div class="sub" style="font-size:13px;margin:0 0 4px">Elige quién maneja tu kart. Los villanos se ganan corriendo.</div>`);
    const box = document.createElement('div'); box.className = 'partGrid'; body.appendChild(box);
    for (const Dr of DRIVERS) {
      const ok = driverOk(sv, Dr), on = (G.driver || 'gato') === Dr.id, b = document.createElement('button');
      const why = Dr.lock ? RETOS[Dr.lock].text : '';
      b.className = 'partCard' + (on ? ' on' : '') + (ok ? '' : ' locked') + (Dr.villain ? ' villain' : '');
      const gemD = Dr.gems && !ok, viewing = tallUI.driverView === Dr.id;
      if (gemD) b.classList.remove('locked'); if (gemD && viewing) b.classList.add('try');
      b.innerHTML = gemD ? `<b>💎 ${Dr.name}</b><small>${Dr.desc}</small><em>${viewing ? '👁 Al volante' : `💎 ${Dr.gems} · toca para verlo`}</em>` : ok ? `<b>${Dr.villain ? '😈 ' : ''}${Dr.id === 'hero' ? (sv.name || Dr.name) : Dr.name}</b><small>${Dr.desc}</small><em>${on ? '✔ Al volante' : 'Elegir'}</em>` : `<b>🔒 ${Dr.villain ? 'Villano' : 'Héroe'} secreto</b><small>${why}</small>`;
      if ((ok || gemD) && charLib) { const im = document.createElement('img'); im.className = 'drvPic'; im.alt = ''; b.prepend(im); // ficha: el piloto sentado en su kart
        const kid = { gato: 'gatuno', perro: 'cohete', robot: 'tuerca' }[String((Dr.look || '')).split('_')[0]] || 'gatuno', K = kartById(kid);
        const hat = (window.__xmasHats ? 'h' : '') + lookSig(sv, Dr); if (preInto(im, 'drv:' + Dr.id + ':' + hat)) { /* ya dibujada */ } else
        { const go = () => thumbInto(im, 'drv:' + Dr.id + ':' + hat + ':' + hasProp(K.model), () => { const k = makeKart(kid).kart; rigWheel(seatDriver(k, charLib, driverLook(sv, Dr.id), true), k, k.userData.wheel); return k; }, { dir: [0.9, 0.55, 1.2], zoom: 1.15 });
        if (hasProp(K.model)) go(); else loadPropIds([K.model]).then(go, go); } }
      b.onclick = () => {
        if (gemD) { tallUI.driverView = viewing ? null : Dr.id; audio.play('uiMove'); buildTaller(); return; } // exclusivo: primero se mira al volante
        tallUI.driverView = Dr.id;
        if (!ok) { audio.play('powerFail'); toast(`🔒 ${why}`); buildTaller(); return; }
        G.driver = Dr.id; audio.play('open'); save2(true, `Al volante: ${Dr.id === 'hero' ? (sv.name || '') : Dr.name}`);
      };
      box.appendChild(b);
      if (gemD && viewing) buyBar(body, `<span>Piloto</span>: <b>${Dr.name}</b>`, Dr.gems, gemsOf(sv), () => { sv.gemas = gemsOf(sv) - Dr.gems; gemOwn(sv).push('d:' + Dr.id); G.driver = Dr.id; audio.play('unlock'); save2(true, `Al volante: ${Dr.name}`); }, () => { tallUI.driverView = null; buildTaller(); }, 'Comprar', true);
    }
  } else {
    const GP = tallUI.tab === 'pintura' ? GK : G, list = tallUI.tab === 'pintura' ? PAINTS : TRAILS, ownKey = tallUI.tab === 'pintura' ? 'paints' : 'trails', curKey = tallUI.tab === 'pintura' ? 'paint' : 'trail';
    body.insertAdjacentHTML('beforeend', `<div class="sub" style="font-size:13px;margin:0 0 6px">${tallUI.tab === 'estela' ? 'El color del fuego que sale del escape con el turbo.' : 'Se pinta la carrocería; lo demás conserva su material.'}</div>`);
    const box = document.createElement('div'); box.className = 'swatches'; body.appendChild(box);
    for (const it of list) {
      if (it.theme && !THEME_KARTS.has(V.id)) continue; // diseños: solo en karts donde quedan prolijos
      const gk = (tallUI.tab === 'pintura' ? 'p:' : 't:') + it.id, own = (tallUI.tab === 'pintura' && !kOwn) ? false : (GP[ownKey].includes(it.id) || (it.gems && gemOwn(sv).includes(gk))), on = GP[curKey] === it.id, b = document.createElement('button'), lk = it.lock && !retoOk(sv, it.lock);
      const col = it.sw ? it.sw : it.color === 'rainbow' ? 'conic-gradient(#f44,#fc4,#4f6,#4cf,#a6f,#f44)' : it.color == null ? 'linear-gradient(135deg,#2a4fa8 50%,#c8862a 50%)' : '#' + it.color.toString(16).padStart(6, '0');
      const lkK = tallUI.tab === 'pintura' ? 'paint' : 'trail', trying = TL && TL.k === lkK && TL.id === it.id, nm = `${tr(tallUI.tab === 'pintura' ? 'Pintura' : 'Estela')}: ${tr(it.name)}`;
      b.className = 'swatch' + (on ? ' on' : '') + (lk ? ' locked' : '') + (trying ? ' try' : '');
      b.innerHTML = `<i style="background:${lk ? '#555' : col}"></i><b>${lk ? '🔒 ' : it.lock ? '🎟 ' : ''}${it.name}</b><small>${lk ? 'Evento' : on ? '✔ Puesta' : own ? 'Tuya' : trying ? '👁 En tu kart' : it.gems ? `💎 ${it.gems}` : it.cost ? `✧ ${it.cost}` : 'Gratis'}</small>`;
      b.onclick = () => {
        if (lk || !own) { tallUI.tryLook = trying ? null : { k: lkK, id: it.id }; audio.play('uiMove'); if (lk && !trying) toast('🔒 ' + RETOS[it.lock].text); buildTaller(); return; } // sin comprar: solo se mira
        audio.play('open'); tallUI.tryLook = null; GP[curKey] = it.id; save2(tallUI.tab === 'estela', nm);
      };
      box.appendChild(b);
      if (trying && !own && !lk && !kOwn && tallUI.tab === 'pintura') lockBar(`<span>Pintura</span>: <b>${it.name}</b> · <small>${V.name} todavía no es tuyo</small>`);
      else if (trying && !own && !lk) buyBar(body, `<span>${tallUI.tab === 'pintura' ? 'Pintura' : 'Estela'}</span>: <b>${it.name}</b>` + (it.gems ? ' · <small>exclusiva de Gemas, para todos tus karts</small>' : ''), it.gems || it.cost, it.gems ? gemsOf(sv) : ecos, () => { tallUI.tryLook = null; if (it.gems) { sv.gemas = gemsOf(sv) - it.gems; gemOwn(sv).push(gk); audio.play('unlock'); } else if (!buy(it.cost, () => GP[ownKey].push(it.id))) return; GP[curKey] = it.id; save2(true, nm); }, () => { tallUI.tryLook = null; buildTaller(); }, 'Comprar', !!it.gems);
    }
  }
}
// el taller en modo Destrucción: el vehículo elegido en el menú flota en la vitrina (aquí no se cambia)
// cuando llega un modelo de pieza, el taller abierto se vuelve a dibujar (miniaturas y vehículo)
let _tallRefresh = 0;
onPartLoaded(() => { clearTimeout(_tallRefresh); _tallRefresh = setTimeout(() => { if (!$('taller').classList.contains('hidden')) buildTaller(); }, 250); });
function buildTallerDerby() {
  preloadParts(DERBY_PARTS);
  const sv = save, G = garageOf(sv), DG = derbyGarage(sv), ecos = sv.ecos || 0, V = VEHICLES.find(v => v.id === raceUI.vehicle) || VEHICLES[0], up = upOf(sv, V.id);
  const pt = DPAINTS.find(p => p.id === (DG.paint[V.id] || 'orig')) || STYLE.paint.find(p => p.id === DG.paint[V.id]) || DPAINTS[0];
  const own = DG.cos = DG.cos || [], stOf = () => (DG.style = DG.style || {})[V.id] = DG.style[V.id] || {}, myStyle = { ...stOf(), paint: DG.paint[V.id] };
  const shownStyle = tallUI.trySty ? { ...myStyle, ...tallUI.trySty } : myStyle, shownPaint = tallUI.trySty && tallUI.trySty.paint ? (STYLE.paint.find(p => p.id === tallUI.trySty.paint) || pt).c : pt.c;
  $('tallSub').innerHTML = `Tienes <b class="ecoTag">✧ ${ecos} Monedas</b><span class="long">. Ganas Monedas destrozando en la arena y en todo el juego.</span>`;
  $('tallName').innerHTML = `${V.name}<small>${V.perk ? '★ ' + V.perk : 'Vehículo de la arena'}</small>`;
  $('tallPrev').style.visibility = $('tallNext').style.visibility = 'hidden';
  const dId = tallUI.tab === 'pilotos' && tallUI.driverView ? tallUI.driverView : (G.driver || 'gato'), D = DRIVERS.find(d => d.id === dId) || DRIVERS[0];
  if (showroom) { const ready = loadVehicleModelsDone(); showroom.showVehicle(V.id, shownPaint, { up: tallUI.tryUp || up, sty: shownStyle, loading: !ready, lib: charLib, look: driverLook(sv, D.id), lookKey: D.id }); }
  const tabs = [['mejoras', '⚙', 'Mejoras'], ['pintura', '🎨', 'Pintura'], ['estilo', '✦', 'Estilo'], ['pilotos', '🧑‍✈️', 'Pilotos']];
  $('tallTabs').innerHTML = tabs.map(([id, ic, n]) => `<button class="${tallUI.tab === id ? 'sel' : ''}" data-t="${id}"><b>${ic}</b><small>${n}</small></button>`).join('');
  $('tallTabs').querySelectorAll('button').forEach(b => b.onclick = () => { tallNotice(b.dataset.t); tallUI.tab = b.dataset.t; tallUI.driverView = null; tallUI.tryPart = tallUI.tryUp = tallUI.trySty = tallUI.tryLook = tallUI.tryUpK = tallUI.confirmKart = null; audio.play('uiMove'); buildTaller(); });
  const Dn = DRIVERS.find(d => d.id === (G.driver || 'gato')) || DRIVERS[0];
  $('tallSum').innerHTML = `Llevas: <b>${V.name}</b> · ${Dn.id === 'hero' ? (sv.name || '') : Dn.name} · pintura ${pt.name.toLowerCase()} · blindaje ${up[0]} · motor ${up[1]} · embestida ${up[2]}`;
  const body = $('tallBody'); body.innerHTML = '';
  function styleCard(box, k, P, icon) { // calcomanías, llantas, estelas y pinturas metalizadas: se prueban gratis y se compran con Ecos
    const cur = k === 'paint' ? DG.paint[V.id] : stOf()[k] || STYLE[k][0].id, on = cur === P.id, has = (!P.price && !P.season) || own.includes(k + ':' + P.id), trying = tallUI.trySty && tallUI.trySty[k] === P.id;
    const b = document.createElement('button'); b.className = 'swatch' + (on ? ' on' : '') + (trying ? ' try' : '');
    b.innerHTML = `${icon}<b>${P.name}</b><small>${on ? '✔ Puesta' : has ? 'Usar' : P.season ? '🎯 Temporada' : trying ? (ecos >= P.price ? `Comprar ✧ ${P.price}` : `Faltan ${P.price - ecos}`) : `✧ ${P.price}`}</small>`;
    b.onclick = () => {
      if (has) { if (k === 'paint') DG.paint[V.id] = P.id; else stOf()[k] = P.id; tallUI.trySty = null; audio.play('open'); save2(P.name); return; }
      tallUI.trySty = trying ? null : { [k]: P.id }; audio.play('uiMove'); buildTaller(); if (!trying && P.season) toast('Premio de la temporada: cúmplelo en 🎯 Desafíos'); // sin comprar: solo se mira
    };
    box.appendChild(b);
    if (trying && !has && !P.season) buyBar(body, `${P.name}`, P.price, ecos, () => { sv.ecos = ecos - P.price; own.push(k + ':' + P.id); if (k === 'paint') DG.paint[V.id] = P.id; else stOf()[k] = P.id; tallUI.trySty = null; audio.play('unlock'); save2(`${P.name} es tuyo`); }, () => { tallUI.trySty = null; buildTaller(); });
  }
  const save2 = msg => { writeSave(save); buildTaller(); refreshRaceMenu(); if (showroom) showroom.celebrate(); if (msg) toast('✔ ' + msg); };
  if (tallUI.tab === 'mejoras') {
    body.insertAdjacentHTML('beforeend', `<div class="sub" style="font-size:13px;margin:0 0 4px">${V.desc} Cada vehículo guarda sus mejoras.</div>`);
    const VIEW = [{ dir: [1.4, 0.45, 0.25], zoom: 1.3 }, { dir: [0.75, 0.6, -1.25], focus: [0, 0, -0.12], zoom: 1.35 }, { dir: [0.75, 0.45, 1.3], focus: [0, -0.05, 0.15], zoom: 1.35 }], ready = loadVehicleModelsDone();
    UPGRADES.forEach((U, k) => { const lv = up[k], cost = U.cost[lv], row = document.createElement('div'); row.className = 'statRow up3';
      const tl = Math.min(3, lv + 1), ua = up.slice(); ua[k] = tl; const on = tallUI.tryUp && tallUI.tryUp.join('') === ua.join('');
      row.innerHTML = `<button class="upThumb${on ? ' on' : ''}" title="Ver en el vehículo"><img alt=""><span>${lv >= 3 ? 'Nivel 3' : `👁 Nivel ${tl}`}</span></button><div><b>${U.icon} ${U.name}</b><small>${U.desc}</small><div class="bars" style="margin-top:4px;max-width:150px">${[0, 1, 2].map(i => `<i class="${i < lv ? 'up' : ''}"></i>`).join('')}</div></div>`;
      if (ready) thumbInto(row.querySelector('img'), 'dv:' + V.id + ':' + pt.c + ':' + ua.join('') + ':' + DERBY_PARTS.every(partReady), () => buildVehicle(V, pt.c, ua).root, VIEW[k]);
      row.querySelector('.upThumb').onclick = () => { tallUI.tryUp = on || lv >= 3 && !tallUI.tryUp ? null : ua; if (lv >= 3) tallUI.tryUp = null; audio.play('uiMove'); buildTaller(); };
      const b = document.createElement('button'); b.className = 'btn small' + (cost != null && ecos >= cost ? '' : ' alt'); b.textContent = lv >= 3 ? 'Al máximo' : `✧ ${cost}`; b.disabled = lv >= 3;
      b.onclick = () => { tallUI.tryUp = on ? null : ua; audio.play('uiMove'); buildTaller(); }; // primero se ve en el vehículo; arriba se confirma
      if (on && lv < 3) buyBar(body, `<span>${U.name}</span> → <b>nivel ${tl}</b>`, cost, ecos, () => { sv.ecos = ecos - cost; audio.play('unlock'); const u = DG.up[V.id] = DG.up[V.id] || {}; u[U.id] = lv + 1; tallUI.tryUp = null; save2(`${U.name} nivel ${lv + 1}`); }, () => { tallUI.tryUp = null; buildTaller(); });
      row.appendChild(b); body.appendChild(row); });
  } else if (tallUI.tab === 'pintura') {
    body.insertAdjacentHTML('beforeend', '<div class="sub" style="font-size:13px;margin:0 0 6px">Se pinta la chapa; el óxido y los golpes se quedan.</div>');
    const box = document.createElement('div'); box.className = 'swatches'; body.appendChild(box);
    for (const P of DPAINTS) { const on = pt.id === P.id, b = document.createElement('button'); b.className = 'swatch' + (on ? ' on' : '');
      b.innerHTML = `<i style="background:${P.c == null ? 'linear-gradient(135deg,#c8632a,#4a8a3a 50%,#6a7684)' : '#' + P.c.toString(16).padStart(6, '0')}"></i><b>${P.name}</b><small>${on ? '✔ Puesta' : 'Gratis'}</small>`;
      b.onclick = () => { DG.paint[V.id] = P.id; tallUI.trySty = null; audio.play('open'); save2(`Pintura: ${P.name}`); }; box.appendChild(b); }
    body.insertAdjacentHTML('beforeend', '<div class="sub" style="font-size:13px;margin:10px 0 6px">✦ Pinturas metalizadas: brillan con el sol de la arena.</div>');
    const box2 = document.createElement('div'); box2.className = 'swatches'; body.appendChild(box2);
    for (const P of STYLE.paint) styleCard(box2, 'paint', P, `<i style="background:radial-gradient(circle at 35% 30%,#fff 0,#${P.c.toString(16).padStart(6, '0')} 45%,#111 120%)"></i>`);
  } else if (tallUI.tab === 'estilo') {
    body.insertAdjacentHTML('beforeend', '<div class="sub" style="font-size:13px;margin:0 0 4px">Solo cambian cómo se ve: tócalo para verlo en tu vehículo y cómpralo con Monedas.</div>');
    const sec = (title, k, icon) => { body.insertAdjacentHTML('beforeend', `<div class="sub" style="font-size:13px;margin:8px 0 4px;font-weight:800">${title}</div>`); const box = document.createElement('div'); box.className = 'swatches'; body.appendChild(box); for (const P of STYLE[k]) styleCard(box, k, P, icon(P)); };
    sec('Calcomanías', 'decal', P => P.id === 'nada' ? '<i style="background:#333"></i>' : `<i class="decalPrev" data-d="${P.id}"></i>`);
    sec('Llantas', 'rim', P => `<i style="background:radial-gradient(circle,#${P.c.toString(16).padStart(6, '0')} 0 38%,#1a1a1a 40% 62%,#2a2826 64%)${P.e ? ';box-shadow:0 0 10px #' + P.e.toString(16).padStart(6, '0') : ''}"></i>`);
    sec('Estela del nitro', 'trail', P => `<i style="background:${P.id === 'fuego' ? 'linear-gradient(90deg,#ffe060,#ff6020)' : P.c < 0 ? 'linear-gradient(90deg,#f33,#fd3,#3f6,#3cf,#a3f)' : `linear-gradient(90deg,#fff,#${P.c.toString(16).padStart(6, '0')})`}"></i>`);
    body.querySelectorAll('.decalPrev').forEach(el => { const t = decalTex(el.dataset.d); el.style.background = `#555 url(${t.image.toDataURL()}) center/contain no-repeat`; });
  } else {
    body.insertAdjacentHTML('beforeend', '<div class="sub" style="font-size:13px;margin:0 0 4px">El mismo piloto maneja tu kart y tu vehículo de la arena.</div>');
    const box = document.createElement('div'); box.className = 'partGrid'; body.appendChild(box);
    for (const Dr of DRIVERS) { const ok = driverOk(sv, Dr), on = (G.driver || 'gato') === Dr.id, b = document.createElement('button'), why = Dr.lock ? RETOS[Dr.lock].text : '';
      b.className = 'partCard' + (on ? ' on' : '') + (ok ? '' : ' locked') + (Dr.villain ? ' villain' : '');
      b.innerHTML = ok ? `<b>${Dr.villain ? '😈 ' : ''}${Dr.id === 'hero' ? (sv.name || Dr.name) : Dr.name}</b><small>${Dr.desc}</small><em>${on ? '✔ Al volante' : 'Elegir'}</em>` : `<b>🔒 ${Dr.villain ? 'Villano' : 'Héroe'}</b><small>${why}</small>`;
      b.onclick = () => { tallUI.driverView = Dr.id; if (!ok) { audio.play('powerFail'); toast(`🔒 ${why}`); buildTaller(); return; } G.driver = Dr.id; audio.play('open'); save2(`Al volante: ${Dr.id === 'hero' ? (sv.name || '') : Dr.name}`); };
      box.appendChild(b); }
  }
}
// al pasar de Karts a otra pestaña mirando un kart que no es tuyo: se avisa cuál se muestra (antes cambiaba sin decir nada)
function tallNotice(t) { return; if (tallUI.tab !== 'karts' || t === 'karts' || !save) return; const G = garageOf(save), v = tallUI.view; if (v && v !== G.kart && !G.owned.includes(v)) toast(`${kartById(v).name} todavía no es tuyo: estás viendo tu kart, ${kartById(G.kart).name}`); }
const tallStep = d => {
  if (tallUI.tab !== 'karts') { // en mejoras, piezas y pintura: se pasa por todos; los tuyos quedan elegidos, los demás solo se miran
    const G = garageOf(save), i = KARTS.findIndex(k => k.id === (tallUI.view || G.kart)), nx = KARTS[(i + d + KARTS.length) % KARTS.length].id;
    tallUI.view = nx; if (G.owned.includes(nx)) G.kart = nx; tallUI.tryPart = tallUI.tryUp = tallUI.trySty = tallUI.tryLook = tallUI.tryUpK = null; writeSave(save); refreshRaceMenu();
    audio.play('uiMove'); $('tallBody').scrollTop = 0; buildTaller(); return;
  }
  const i = KARTS.findIndex(k => k.id === tallUI.view); tallUI.view = KARTS[(i + d + KARTS.length) % KARTS.length].id; audio.play('uiMove'); tallUI.confirmKart = null;
  const G = garageOf(save); if (G.owned.includes(tallUI.view) && G.kart !== tallUI.view) { G.kart = tallUI.view; writeSave(save); refreshRaceMenu(); } // los tuyos se eligen al pasar
  $('tallBody').scrollTop = 0; buildTaller();
};
$('tallPrev').onclick = () => tallStep(-1);
$('tallNext').onclick = () => tallStep(1);
$('bTallBack').onclick = () => { tallUI.tryPart = tallUI.tryUp = tallUI.trySty = tallUI.tryLook = tallUI.tryUpK = tallUI.confirmKart = null; if (showroom) showroom.stop(); $('taller').classList.add('hidden'); $(tallUI.from).classList.remove('hidden'); refreshRaceMenu(); };
$('bRaceTaller').onclick = () => { $('raceMenu').classList.add('hidden'); openTaller('raceMenu'); };
// ---------- Cuenta en el servidor: trofeos y partida a salvo ----------
// Cada partida tiene su cuenta: se crea sola la primera vez, se respalda cada 30 s (y al cerrar o cambiar de app)
// y, si en otro dispositivo se jugó más, al abrir la partida se trae esa copia: todo queda como la última vez.
let syncBusy = null, syncTok = null, syncTry = 0;
const realSave = () => !!(save && typeof save.name === 'string' && !challenge); // no la escena de fondo del título ni un desafío suelto
function syncCuenta(force = false) {
  if (!realSave()) return Promise.resolve(false);
  usar(save, getSlot());
  if (!force && Cuenta.ok && syncTok === Cuenta.tok) return Promise.resolve(true);
  return syncBusy || (syncBusy = (async () => {
    try {
      syncTry = Date.now(); const sv = save;
      const L = await conectar((sv.name || 'Jugador').slice(0, 16), trophiesOf(sv)); if (!L || save !== sv) return false;
      if (!sv.cta || sv.cta.tok !== Cuenta.tok) sv.cta = { tok: Cuenta.tok, id: Cuenta.id };
      syncTok = Cuenta.tok;
      // ¿se jugó más en otro dispositivo? (solo en los menús, nunca a mitad de partida)
      if (Cuenta.guardado > (sv.sync || 0) + 2000 && (state === 'title' || state === 'pause')) {
        const B = await bajarDatos(); const D = B && B.datos;
        if (D && D.v === 1 && (D.playTime || 0) > (sv.playTime || 0) + 3 && save === sv) {
          save = { ...D, cta: sv.cta, sync: B.guardado }; storeOf(save); marcarSubido(save);
          toast('☁ Trajimos tu partida más reciente (la jugaste en otro dispositivo)'); toastT = 5;
          if (state === 'title' && !$('hubPanel').classList.contains('hidden')) setTimeout(openHub, 50);
        } else if (B) sv.sync = B.guardado;
      }
      const off = trophiesOf(save).filter(t => !t.srv && t.l); // ganados sin conexión: se quedan solo aquí
      save.trophies = fromServer(L).concat(off); save.trSrv = 1; writeSave(save);
      if (await guardarDatos(save)) writeSave(save);
      updPinHint(); return true;
    } finally { syncBusy = null; }
  })());
}
const nubeYa = async (force = false, salida = false) => { if (!realSave() || !Cuenta.ok || (save.cta && save.cta.tok !== Cuenta.tok)) return; if (await guardarDatos(save, force, salida) && !salida) writeSave(save); };
setInterval(() => { if (!realSave() || settings.online === false) return; if (!Cuenta.ok) { if (Date.now() - syncTry > 120000) syncCuenta(); return; } if (state !== 'race') nubeYa(); }, 30000);
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && realSave() && state !== 'title') { writeSave(save); nubeYa(true, true); } });
addEventListener('pagehide', () => { if (realSave() && state !== 'title') { writeSave(save); nubeYa(true, true); } });
function updPinHint() { const el = $('hubPin'); if (!el) return; el.classList.toggle('hidden', !(Cuenta.ok && !Cuenta.tienePin && save && !$('hubPanel').classList.contains('hidden'))); }
function awardCup(cup, kind, place) { // el trofeo lo entrega el servidor (con el ticket del inicio de la copa); sin conexión, queda solo aquí
  return (async () => {
    const tk = cup.ticketP ? await cup.ticketP : null;
    if (tk && tk.ok) { const r = await copaFin(tk.ticket, place); if (r.ok) { if (!r.trofeo) return null; const T = fromServer([r.trofeo])[0]; trophiesOf(save).push(T); writeSave(save); guardarDatos(save, true); return T; } if (!r.net) return null; }
    if (place > 3) return null; const T = addTrophy(save, kind, place); T.l = 1; writeSave(save); return T;
  })();
}
// ---------- Vitrina: trofeos 3D, logros y desafíos ----------
const vitUI = { tab: 'trofeos', sel: null, viewer: null, from: 'raceMenu' };
function achievements(sv) {
  const r = sv.race || {}, d = sv.derby || {}, T = trophiesOf(sv), cups = r.cups || {}, ev = r.evPts || {};
  const L = [];
  for (const [id, X] of Object.entries(RETOS)) if (!id.startsWith('ev_')) L.push({ ic: '🏁', t: X.text, ok: X.ok(r) });
  L.push({ ic: '🏆', t: 'Gana tu primer trofeo', ok: T.length >= 1 }, { ic: '🥇', t: 'Junta 5 trofeos de oro', ok: T.filter(x => x.m === 1).length >= 5, p: `${T.filter(x => x.m === 1).length}/5` },
    { ic: '🗂', t: 'Ten un trofeo de cada copa', ok: CUPS.every(C => T.some(x => x.k === C.id)), p: `${CUPS.filter(C => T.some(x => x.k === C.id)).length}/${CUPS.length}` },
    { ic: '👑', t: 'Gana la Copa Leyenda', ok: cups.leyenda === 1 }, { ic: '🌐', t: 'Sube al podio en el Torneo semanal', ok: T.some(x => x.k === 'torneo') },
    { ic: '🎲', t: 'Gana un desafío de trofeos en línea', ok: (r.betWins || 0) >= 1 }, { ic: '🎲', t: 'Gana 5 desafíos de trofeos', ok: (r.betWins || 0) >= 5, p: `${r.betWins || 0}/5` },
    { ic: '⚔', t: 'Vence a los 4 villanos de las Misiones', ok: DUELS.every(D => (r.duels || {})[D.id]), p: `${DUELS.filter(D => (r.duels || {})[D.id]).length}/4` },
    { ic: '🎟', t: 'Gana un premio de un evento', ok: Object.values(ev).some(v => v >= 3) }, { ic: '🌟', t: 'Completa un evento (10 fichas)', ok: Object.values(ev).some(v => v >= 10) },
    { ic: '💥', t: 'Destroza 15 vehículos en la arena', ok: (d.kills || 0) >= 15, p: `${Math.min(15, d.kills || 0)}/15` }, { ic: '💥', t: 'Destroza 100 vehículos en la arena', ok: (d.kills || 0) >= 100, p: `${Math.min(100, d.kills || 0)}/100` },
    { ic: '🏟', t: 'Gana 10 partidas en la arena', ok: (d.wins || 0) >= 10, p: `${Math.min(10, d.wins || 0)}/10` });
  return L;
}
function openVitrina(from = 'raceMenu') {
  vitUI.from = from; audio.play('open'); $(from).classList.add('hidden'); $('vitrina').classList.remove('hidden');
  syncCuenta().then(ok => { if (!$('vitrina').classList.contains('hidden')) buildVitrina(); });
  if (!vitUI.viewer) { try { vitUI.viewer = new TrophyViewer($('vitCanvas')); } catch (e) { console.warn('vitrina 3D', e); } } else vitUI.viewer.resume();
  buildVitrina();
}
function buildVitrina() {
  const sv = save || {}, T = trophiesOf(sv), A = achievements(sv), okN = A.filter(a => a.ok).length;
  $('vitSub').innerHTML = `${T.length} ${T.length === 1 ? 'trofeo' : 'trofeos'} · ${okN} de ${A.length} logros · desafíos ganados: ${(sv.race || {}).betWins || 0}`;
  const tabs = [['trofeos', '🏆', 'Trofeos'], ['amigos', '👥', 'Amigos'], ['logros', '⭐', 'Logros'], ['desafios', '🎲', 'Desafíos'], ['cuenta', '🔑', 'Cuenta']].filter(t => !(portal.name && t[0] === 'cuenta')); if (portal.name && vitUI.tab === 'cuenta') vitUI.tab = 'trofeos'; /* en los portales no hay cuenta propia ni PIN */
  $('vitTabs').innerHTML = tabs.map(([id, ic, n]) => `<button class="${vitUI.tab === id ? 'sel' : ''}" data-t="${id}"><b>${ic}</b><small>${n}</small></button>`).join('');
  $('vitTabs').querySelectorAll('button').forEach(b => b.onclick = () => { vitUI.tab = b.dataset.t; audio.play('uiMove'); buildVitrina(); });
  const body = $('vitBody'); body.innerHTML = '';
  const best = k => { const ms = T.filter(x => x.k === k).map(x => x.m); return ms.length ? Math.min(...ms) : 0; };
  if (!vitUI.sel) vitUI.sel = (T[0] && T[0].k) || 'brisa';
  const S = trophyById(vitUI.sel), bm = best(S.id);
  if (vitUI.viewer) vitUI.viewer.show(S.id, bm || 1);
  $('vitName').innerHTML = `${S.name}<small>${bm ? `Tu mejor: ${MEDALS[bm].icon} ${MEDALS[bm].name}` : 'Todavía no lo tienes'}</small>`;
  if (vitUI.tab === 'trofeos') {
    const g = document.createElement('div'); g.className = 'vitGrid'; body.appendChild(g);
    for (const X of TROPHIES) { const mine = T.filter(x => x.k === X.id), b = document.createElement('button');
      const cnt = [1, 2, 3].map(m => { const n = mine.filter(x => x.m === m).length; return n ? `${MEDALS[m].icon}${n > 1 ? '×' + n : ''}` : ''; }).join(' ');
      b.className = 'vitCard' + (vitUI.sel === X.id ? ' sel' : '') + (mine.length ? '' : ' none');
      b.innerHTML = `<img src="${trophyUrl(X.id + '.webp')}" alt=""><b>${X.name}</b><small>${mine.length ? cnt : '🔒 sin ganar'}</small>`;
      b.onclick = () => { vitUI.sel = X.id; audio.play('uiMove'); buildVitrina(); }; g.appendChild(b); }
    const mine = T.filter(x => x.k === S.id).sort((a, b) => a.m - b.m || b.d - a.d), C = CUPS.find(c => c.id === S.id);
    body.insertAdjacentHTML('beforeend', `<div class="vitList"><div><b>${S.icon} ${S.name}</b> · ${S.desc} ${S.id === 'torneo' ? 'Se gana subiendo al podio del Torneo semanal.' : C ? `Se gana subiendo al podio de la ${C.name} (cada podio es un trofeo nuevo).` : ''}</div>`
      + (mine.length ? mine.map(x => `<div>${MEDALS[x.m].icon} ${MEDALS[x.m].name} · ${new Date(x.d).toLocaleDateString()}${x.f ? ` · 🎲 ganado a ${x.f.replace(/[<>&]/g, '')}` : ''}</div>`).join('') : '<div>Aún no tienes ninguno de este.</div>') + '</div>');
  } else if (vitUI.tab === 'logros') {
    body.innerHTML = A.map(a => `<div class="achRow${a.ok ? ' ok' : ''}"><span>${a.ok ? '✔' : a.ic}</span><div><b>${a.t}</b>${!a.ok && a.p ? `<small>${a.p}</small>` : ''}</div></div>`).join('');
  } else if (vitUI.tab === 'amigos') {
    amigosTab(body);
  } else if (vitUI.tab === 'cuenta') {
    const esc3 = x => String(x || '').replace(/[<>&"]/g, '');
    body.innerHTML = `<div class="vitList"><div><b>☁ Tu partida en la nube</b></div>
      <div>${Cuenta.ok ? `✔ Todo tu progreso (taller, piezas, récords y trofeos) se guarda solo en el servidor.${Cuenta.guardado ? ` Última copia: ${new Date(Cuenta.guardado).toLocaleString()}.` : ''}` : `✖ Sin conexión con el servidor${Cuenta.err ? ` (${esc3(Cuenta.err)})` : ''}. Se sigue guardando en este dispositivo y se sube cuando vuelva la conexión.`}</div></div>
      <div class="vitList"><div><b>🔑 Entrar desde otro teléfono o computadora</b></div>
      ${Cuenta.ok ? (Cuenta.nick ? `<div>Tu nick: <b>${esc3(Cuenta.nick)}</b>. ${Cuenta.tienePin ? '✔ Ya tienes PIN: en otro dispositivo toca <b>«🔑 Entrar con mi cuenta»</b> en la pantalla de inicio y escribe tu nick y tu PIN.' : 'Crea un PIN de 4 a 8 números para poder entrar con tu nick desde cualquier lado:'}</div>`
        : `<div>Primero elige un <b>nick</b> (tu nombre único en el juego):<br><input id="vitNick" maxlength="16" placeholder="Nick" autocomplete="off"></div>`)
        + `<div><input id="vitPin" type="password" inputmode="numeric" maxlength="8" placeholder="${Cuenta.tienePin ? 'Nuevo PIN' : 'PIN (4 a 8 números)'}" autocomplete="new-password"> <button class="btn small" id="bVitPin">${Cuenta.tienePin ? 'Cambiar PIN' : 'Guardar PIN'}</button><div id="vitPinMsg"></div></div>` : '<div>Conéctate a internet para crear tu PIN.</div>'}</div>
      <details class="vitList"><summary>Opciones avanzadas: código de jugador</summary>
      ${Cuenta.tok ? `<div>Tu <b>código de jugador</b> (no se lo pases a nadie: es como una llave de tu cuenta):<br><b class="vitCode">${codeOf(Cuenta.tok)}</b> <button class="btn alt small" id="bVitCopy">Copiar</button></div>` : ''}
      <div>¿Tienes un código de otro dispositivo? Escríbelo para traer tus trofeos y tu partida:<br><input id="vitRec" maxlength="19" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off"> <button class="btn small" id="bVitRec">Recuperar</button><div id="vitRecMsg"></div></div></details>`;
    for (const id of ['vitNick', 'vitPin', 'vitRec']) { const el = $(id); if (el) { el.onkeydown = e => e.stopPropagation(); el.onkeyup = e => e.stopPropagation(); } }
    const bp = $('bVitPin'); if (bp) bp.onclick = async () => { const msg = $('vitPinMsg'), pin = $('vitPin').value.replace(/\D/g, '');
      if (pin.length < 4 || pin.length > 8) { msg.textContent = '✖ El PIN debe tener de 4 a 8 números'; return; }
      if (!Cuenta.nick) { const n = ($('vitNick') || {}).value || ''; msg.textContent = 'Guardando tu nick…'; const r = await setNick(n.trim()); if (!r.ok) { msg.textContent = '✖ ' + (r.error || 'No se pudo guardar el nick'); return; } Cuenta.nick = r.nick; }
      msg.textContent = 'Guardando tu PIN…'; const r = await crearPin(pin); if (!r.ok) { msg.textContent = '✖ ' + (r.error || 'No se pudo'); return; }
      audio.play('unlock'); toast(`🔑 Listo: entra desde cualquier dispositivo con «${Cuenta.nick}» y tu PIN`); toastT = 6; buildVitrina(); };
    const cp = $('bVitCopy'); if (cp) cp.onclick = () => { try { navigator.clipboard.writeText(codeOf(Cuenta.tok)); toast('Código copiado'); } catch (e) { toast(codeOf(Cuenta.tok)); } };
    $('bVitRec').onclick = async () => { const msg = $('vitRecMsg'); msg.textContent = 'Buscando tu cuenta…';
      const r = await recuperar($('vitRec').value); if (!r.ok) { msg.textContent = '✖ ' + (r.error || 'No se pudo'); return; }
      if (r.datos && r.datos.name !== undefined) { msg.textContent = `✔ Cuenta de ${r.nombre} recuperada. Cargando tu partida…`; writeSave({ ...r.datos, cta: { tok: Cuenta.tok, id: Cuenta.id }, sync: r.guardado || 0 }); setTimeout(() => location.reload(), 900); }
      else { save.cta = { tok: Cuenta.tok, id: Cuenta.id }; save.trophies = fromServer(r.trofeos); save.trSrv = 1; writeSave(save); msg.textContent = `✔ Cuenta de ${r.nombre} recuperada (${r.trofeos.length} trofeos).`; buildVitrina(); } };
  } else {
    const log = (sv.race || {}).betLog || [];
    body.innerHTML = `<div class="vitList"><div><b>🎲 Desafíos de trofeos</b></div>
      <div>1. Entra a <b>Carreras → Carrera → En línea</b> y abre una sala con un código. Pásaselo a tus amigos.</div>
      <div>2. En la sala, cada uno elige un trofeo de su vitrina en «Apostar un trofeo». Hace falta que apuesten al menos dos.</div>
      <div>3. Al terminar la carrera, el que llegue mejor de los que apostaron <b>se lleva todos los trofeos apostados</b>. Los demás pierden el suyo.</div>
      <div>Los trofeos ganados en desafíos aparecen en tu vitrina con el nombre de quien lo perdió. ¡Puedes volver a apostarlos!</div></div>
      <div class="vitList"><div><b>Tus últimos desafíos</b></div>${log.length ? log.map(l => `<div>${l.w ? '✔ Ganaste' : '✖ Perdiste'}: ${l.t} · ${new Date(l.d).toLocaleDateString()}</div>`).join('') : '<div>Todavía no jugaste ningún desafío.</div>'}</div>`;
  }
}
$('bRaceVit').onclick = () => openVitrina('raceMenu');
// álbum de cartas: las imágenes se dibujan con los modelos del juego (piloto sentado en su kart, o el kart solo)
function cardArt(c, img, big) {
  const W = big ? 380 : 240, H = big ? 420 : 265; // casi del mismo formato que el recuadro de la carta
  if (preInto(img, 'card:' + c.id + ':' + W + (c.kind === 'driver' ? lookSig(save, DRIVERS.find(d => d.id === c.ref)) : ''))) return; // ya dibujada: viene con el juego
  if (c.kind === 'kart') { const K = kartById(c.ref); if (!hasProp(K.model)) { img.src = 'assets/karts/' + K.id + '.jpg'; img.classList.add('ok', 'flat'); return; }
    return thumbInto(img, 'card:' + c.id + ':' + W, () => makeKart(K.id).kart, { dir: [0.95, 0.5, 1.25], zoom: 1.05, w: W, h: H }); }
  if (c.kind === 'part') { const pid = (PART_IDS[c.cat] || {})[c.ref]; if (pid && !partReady(pid)) preloadParts([pid]).then(() => { if (img.isConnected) cardArt(c, img, big); }); }
  if (c.kind === 'part') return thumbInto(img, 'card:' + c.id + ':' + W + ':' + partReady((PART_IDS[c.cat] || {})[c.ref]), () => kartPartThumb(c.cat, c.ref), { ...(c.cat === 'llantas' ? { dir: [1, 0.35, 0.5] } : c.cat === 'motor' ? { dir: [0.9, 0.7, 1.1] } : { dir: [0.7, 0.45, 1.2] }), zoom: 1.05, w: W, h: H });
  if (c.kind === 'paint') return thumbInto(img, 'card:' + c.id + ':' + W + ':' + hasProp(kartById('velero').model), () => makeKart('velero', c.color ?? null).kart, { dir: [0.95, 0.5, 1.25], zoom: 1.05, w: W, h: H });
  if (c.kind === 'trail') return thumbInto(img, 'card:' + c.id + ':' + W, () => trailModel(c.color), { dir: [0.3, 0.55, 1], zoom: 1.05, w: W, h: H });
  if (c.kind === 'vehicle') { const V = VEHICLES.find(v => v.id === c.ref);
    if (!(loadVehicleModelsDone() && DERBY_PARTS.every(partReady))) { img.src = 'assets/vehicles/' + V.id + '.webp'; img.classList.add('ok'); return; }
    return thumbInto(img, 'card:' + c.id + ':' + W, () => buildVehicle(V, null, V.up).root, { dir: [0.95, 0.5, 1.25], zoom: 1.1, w: W, h: H }); }
  const D = DRIVERS.find(d => d.id === c.ref); if (!charLib) return;
  const kid = D.villain ? ({ vaelor: 'ecos', brumanegra: 'dragon', escarcha: 'espectro', sombra: 'sombra' })[D.id] || 'cohete' : (D.look && D.look.startsWith('gato') ? 'gatuno' : D.look && D.look.startsWith('perro') ? 'cohete' : D.look && D.look.startsWith('robot') ? 'tuerca' : 'velero');
  const kk = hasProp(kartById(kid).model) ? kid : 'velero';
  thumbInto(img, 'card:' + c.id + ':' + W + lookSig(save, D), () => { const k = makeKart(kk).kart, hx = window.__xmasHats; window.__xmasHats = !!c.xmas; /* la edición de Navidad lleva gorro; las demás, no */ try { rigWheel(seatDriver(k, charLib, driverLook(save, D.id), true), k, k.userData.wheel); } finally { window.__xmasHats = hx; } return k; }, { dir: [0.45, 0.3, 1.3], focus: [0, 0.26, 0.05], zoom: 1.9, w: W, h: H });
}
// herramienta de armado (tools/prebake_thumbs.py): dibuja de una vez todas las imágenes fijas para que vengan con el juego
window.__prebake = async () => {
  window.__noPre = true; window.__thumbDump = {};
  await loadPropIds(KARTS.map(k => k.model));
  await preloadParts([...new Set(Object.values(PART_IDS).flatMap(o => Object.values(o)).concat(DERBY_PARTS))]);
  try { loadVehicleModels(); } catch (e) {} for (let i = 0; i < 200 && !loadVehicleModelsDone(); i++) await new Promise(r => setTimeout(r, 100));
  const idle = async () => { await new Promise(r => setTimeout(r, 300)); while (!thumbsIdle()) await new Promise(r => setTimeout(r, 100)); };
  const im = () => document.createElement('img'), hx = window.__xmasHats;
  for (const K of KARTS) showPic(im(), { kart: K.id });
  for (const [cat, C] of Object.entries(PARTS)) for (const P of C.list) if (!P.classic) showPic(im(), { part: [cat, P.id] });
  for (const T of TRAILS) showPic(im(), { trail: T.color });
  await idle();
  for (const h of [false, true]) { window.__xmasHats = h; for (const D of DRIVERS) if (D.look !== 'mine') showPic(im(), { driver: D, lib: charLib, sv: save }); await idle(); }
  window.__xmasHats = hx;
  for (const c of allCards()) { if (['track', 'arena', 'item'].includes(c.kind)) continue; if (c.kind === 'driver' && (DRIVERS.find(d => d.id === c.ref) || {}).look === 'mine') continue; cardArt(c, im(), false); cardArt(c, im(), true); }
  await idle();
  return Object.keys(window.__thumbDump).length;
};
const albumCtx = () => ({ save, writeSave: () => writeSave(save), audio, toast, art: cardArt, addCoins: n => addEcos(n), addGems: n => addGemsSv(save, n), gems: () => gemsOf(save), spendGems: n => { if (gemsOf(save) < n) return false; save.gemas = gemsOf(save) - n; return true; }, onClose: () => refreshRaceMenu() });
$('bRaceAlbum').onclick = () => { if (!save) return; audio.play('ui'); albumOf(save); openAlbum(albumCtx()); };
// ---------- Comunidades ----------
const comUI = { from: 'raceMenu', esc: null, com: undefined, lista: null, edit: false, q: '' };
function openComunidad(from) {
  if (!save) { toast('Crea o carga una partida primero'); return; }
  comUI.from = from; comUI.com = undefined; $(from).classList.add('hidden'); $('comunidadOv').classList.remove('hidden'); renderComunidad();
  syncCuenta(true).then(async () => { const [m, l] = await Promise.all([comMia(), comLista()]); comUI.com = m.ok ? m.com : (m.net ? 'net' : m.error === 'sin cuenta' ? 'cuenta' : null); comUI.lista = l.ok ? l.lista : []; renderComunidad(); });
}
$('bComBack').onclick = () => { $('comunidadOv').classList.add('hidden'); $(comUI.from).classList.remove('hidden'); };
const comErr = e => ({ 'nombre usado': 'Ese nombre ya lo tiene otra comunidad', 'nombre corto': 'El nombre necesita al menos 3 letras', 'no existe': 'No hay ninguna comunidad con ese código', 'llena': 'Esa comunidad ya tiene 30 miembros', 'ya tienes comunidad': 'Ya estás en una comunidad', 'solo el líder': 'Solo el líder puede hacer eso', 'sin conexión': 'Sin conexión con el servidor' }[e] || 'No se pudo: ' + (e || 'error'));
function escEditor(box, e, onChange) {
  const row = (lbl, html) => `<div class="escRow"><span>${lbl}</span><div>${html}</div></div>`;
  box.innerHTML = `<div class="escEdit"><div class="escPrev">${escudoSVG(e, 120)}</div><div class="escOpts">
    ${row('Forma', ESC_SHAPES.map((n, i) => `<button class="btn alt small${e.f === i ? ' sel' : ''}" data-k="f" data-v="${i}">${escudoSVG({ ...e, f: i, p: 0, e: e.e }, 26)}</button>`).join(''))}
    ${row('Diseño', ESC_PATTERNS.map((n, i) => `<button class="btn alt small${e.p === i ? ' sel' : ''}" data-k="p" data-v="${i}" title="${n}">${escudoSVG({ ...e, p: i }, 26)}</button>`).join(''))}
    ${row('Emblema', ESC_EMBLEMS.map(([id]) => `<button class="btn alt small${e.e === id ? ' sel' : ''}" data-k="e" data-v="${id}">${escudoSVG({ ...e, e: id, f: e.f }, 26)}</button>`).join(''))}
    ${['c1', 'c2', 'c3'].map((k, j) => row(['Color 1', 'Color 2', 'Emblema'][j], ESC_COLORS.map(c => `<button class="escSw${e[k] === c ? ' sel' : ''}" data-k="${k}" data-v="${c}" style="background:${c}"></button>`).join(''))).join('')}
    <button class="btn alt small" data-k="rnd">🎲 Al azar</button></div></div>`;
  box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'rnd') Object.assign(e, randomEscudo()); else e[k] = /^[fp]$/.test(k) ? +b.dataset.v : b.dataset.v; audio.play('uiMove'); escEditor(box, e, onChange); onChange && onChange(e); });
}
function renderComunidad() {
  const body = $('comBody'), C = comUI.com; body.innerHTML = '';
  const sv = save || {};
  if (C === undefined) { body.innerHTML = '<p class="shopNote">Conectando con el servidor…</p>'; return; }
  if (C === 'net' || C === 'cuenta') { body.innerHTML = `<p class="shopNote">${C === 'net' ? 'No hay conexión con el servidor. Prueba de nuevo en un rato.' : 'Para las comunidades necesitas tu cuenta en línea: ábrela en la Vitrina → Cuenta.'}</p>`; return; }
  const listaHTML = (L, joinable) => (L || []).map((x, i) => `<div class="comRow">${escudoSVG(x.escudo, 40)}<div><b>${i + 1}.º ${x.nombre}</b><small>${x.lema || ''}</small><em>👥 ${x.miembros}/30 · ${x.pts} pts esta semana</em></div>${joinable ? `<button class="btn small" data-join="${x.codigo}">Unirme</button>` : ''}</div>`).join('') || '<p class="shopNote">Todavía no hay comunidades. ¡Funda la primera!</p>';
  if (C) { // ya estás en una
    const rank = (comUI.lista || []).findIndex(x => x.codigo === C.codigo) + 1, soyLider = !!C.soyLider;
    body.innerHTML = `<div class="comHead">${escudoSVG(C.escudo, 120)}<div><h3>${C.nombre}</h3><p>${C.lema || ''}</p>
      <p>Código para invitar: <b class="comCode">${C.codigo}</b> <button class="btn alt small" id="bComCopy">Copiar</button></p>
      <p>👥 ${C.miembros}/30 miembros · <b>${C.pts}</b> pts esta semana${rank ? ` · <b>${rank}.º</b> de las comunidades` : ''}</p></div></div>
      <h3 class="shopH">Miembros (puntos de la clasificación general de la semana)</h3><div class="comMembers">${C.lista.map((m, i) => `<div class="comRow"><b>${i + 1}.º</b><div><b>${m.lider ? '👑 ' : ''}${m.nombre}${m.yo ? ' (tú)' : ''}</b><em>${m.pts} pts esta semana · ${m.total} en total</em></div>${soyLider && !m.lider ? `<button class="btn alt small" data-kick="${m.k}">Sacar</button>` : ''}</div>`).join('')}</div>
      <div id="comEditBox"></div><div class="comBtns">${soyLider ? '<button class="btn alt small" id="bComEdit">✏ Cambiar escudo y lema</button>' : ''}<button class="btn alt small" id="bComLeave">Salir de la comunidad</button></div>
      <h3 class="shopH">🏆 Ranking de comunidades (semana)</h3>${listaHTML(comUI.lista, false)}`;
    $('bComCopy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(C.codigo); toast('✔ Código copiado'); };
    $('bComLeave').onclick = async () => { if (!confirm2('¿Seguro que quieres salir de ' + C.nombre + '?')) return; const r = await comSalir(); if (!r.ok) return toast(comErr(r.error)); toast('Saliste de la comunidad'); comUI.com = null; const l = await comLista(); comUI.lista = l.ok ? l.lista : []; renderComunidad(); };
    body.querySelectorAll('[data-kick]').forEach(b => b.onclick = async () => { const r = await comExpulsar(b.dataset.kick); if (!r.ok) return toast(comErr(r.error)); comUI.com = r.com; renderComunidad(); });
    if ($('bComEdit')) $('bComEdit').onclick = () => { const e = { ...C.escudo }; const box = $('comEditBox'); escEditor(box, e);
      box.insertAdjacentHTML('beforeend', `<input id="comLema" maxlength="60" placeholder="Lema" value="${(C.lema || '').replace(/"/g, '')}"><button class="btn small" id="bComSave">Guardar</button>`);
      $('bComSave').onclick = async () => { const r = await comEditar($('comLema').value, e); if (!r.ok) return toast(comErr(r.error)); comUI.com = r.com; audio.play('unlock'); toast('✔ Escudo guardado'); renderComunidad(); }; };
    return;
  }
  // sin comunidad: fundar una o unirse
  const e = comUI.esc || (comUI.esc = randomEscudo());
  body.innerHTML = `<div class="comTwo"><div class="raceCard comCard"><h3>🛡 Fundar una comunidad</h3><small>Elige un nombre, un lema y diseña tu escudo. Cuesta ✧ ${COM_COST} Monedas (unirse a una es gratis).</small>
    <input id="comNombre" maxlength="22" placeholder="Nombre de la comunidad"><input id="comLema2" maxlength="60" placeholder="Lema (opcional)"><div id="comEsc"></div>
    <button class="btn" id="bComCreate">Fundar · ✧ ${COM_COST} Monedas</button></div>
    <div class="raceCard comCard"><h3>👥 Unirme con un código</h3><small>Pídele el código de 6 letras a alguien de la comunidad.</small><input id="comCod" maxlength="6" placeholder="Código" style="text-transform:uppercase"><button class="btn" id="bComJoin">Unirme</button></div></div>
    <h3 class="shopH">🏆 Comunidades de la semana</h3><div id="comList">${listaHTML(comUI.lista, true)}</div>`;
  escEditor($('comEsc'), e);
  const join = async code => { const r = await comUnirse(code); if (!r.ok) return toast(comErr(r.error)); comUI.com = r.com; audio.play('unlock'); toast(`✔ ¡Bienvenido a ${r.com.nombre}!`); renderComunidad(); };
  $('bComJoin').onclick = () => join($('comCod').value);
  body.querySelectorAll('[data-join]').forEach(b => b.onclick = () => join(b.dataset.join));
  $('bComCreate').onclick = async () => {
    const n = $('comNombre').value.trim(); if (n.length < 3) return toast('El nombre necesita al menos 3 letras');
    if ((save.ecos || 0) < COM_COST) { audio.play('powerFail'); return toast(`Te faltan ${COM_COST - (save.ecos || 0)} Monedas`); }
    const r = await comCrear(n, $('comLema2').value, e); if (!r.ok) return toast(comErr(r.error));
    save.ecos -= COM_COST; writeSave(save); comUI.com = r.com; audio.play('unlock'); toast(`✔ ¡Fundaste ${r.com.nombre}!`); const l = await comLista(); comUI.lista = l.ok ? l.lista : []; renderComunidad(); };
}
const confirm2 = msg => window.confirm(msg);
$('bRaceCom').onclick = () => openComunidad('raceMenu');
$('bHubCom').onclick = () => { if (!save) { const sv = loadSave(); if (sv) { save = sv; storeOf(save); } } openComunidad('title'); };
// ---------- Tienda de Gemas ----------
const tiendaCtx = { lib: () => charLib, save: () => save, audio, toast, write: () => { if (save) writeSave(save); refreshRaceMenu(); }, vehicle: () => raceUI.vehicle };
function openTienda(from, tab) {
  if (!save) { toast('Crea o carga una partida primero'); return; }
  tiendaUI.from = from; if (tab) tiendaUI.tab = tab; $(from).classList.add('hidden'); $('tienda').classList.remove('hidden'); renderTienda(tiendaCtx);
}
$('bTiendaBack').onclick = () => { $('tienda').classList.add('hidden'); $(tiendaUI.from).classList.remove('hidden'); if (tiendaUI.from === 'raceMenu') refreshRaceMenu(); };
$('bRaceTienda').onclick = () => openTienda('raceMenu');
$('bHubTienda').onclick = () => { if (!save) { const sv = loadSave(); if (sv) { save = sv; storeOf(save); } } openTienda('title'); };
$('bTiendaPause').onclick = () => openTienda('pause');
// Gemas ganadas jugando
// ---------- Desafíos del día y temporada ----------
const tierInfo = T => T.type === 'ecos' ? { ic: '✧', t: `${T.n} Monedas` } : T.type === 'gems' ? { ic: '💎', t: `${T.n} Gemas` } : { ic: { decal: '🏷', rim: '⚙', trail: '☄', paint: '🎨' }[T.type], t: T.name, ex: true };
function trackStat(ev, n = 1) {
  if (!save || isAutoMode()) return;
  try { const done = trackDaily(save, ev, n); if (!done.length) return;
    let k = 0; for (const c of done) { const I = infoOf(c); setTimeout(() => { addEcos(I.reward); toast(`🎯 Desafío cumplido: ${I.text} · +${I.reward} Monedas`); audio.play('unlock'); }, 2200 + k++ * 2600); }
    if (done.allDone) setTimeout(() => { addGems(5, '¡los tres desafíos de hoy!', true); addPacks(1); toast('🃏 +1 sobre de cartas por los tres desafíos'); }, 2200 + k * 2600); // los tres: 5 Gemas (una razón para volver cada día)
    for (const t of pendingTiers(save)) { const T = SEASON_TIERS[t]; save.season.got.push(t); const I = tierInfo(T);
      if (T.type === 'ecos') addEcos(T.n); else if (T.type === 'gems') setTimeout(() => addGems(T.n, 'temporada', true), 400); else { const DG = derbyGarage(save); (DG.cos = DG.cos || []).push(T.type + ':' + T.id); }
      setTimeout(() => toast(`⭐ Temporada nivel ${t + 1}: ${I.t}`), 2200 + (k + 1) * 2600); }
    writeSave(save); desDot();
  } catch (e) { console.warn('desafíos', e); }
}
function desDot() { const sv = save; if (!sv || !$('desDot')) return; const D = dailyOf(sv); $('desDot').classList.toggle('hidden', D.list.every(c => c.done)); }
function openDesafios(from) {
  const sv = save; if (!sv) return; const D = dailyOf(sv), S = seasonOf(), L = seasonLevel(sv), pts = sv.season.pts;
  const left = Math.max(0, Math.ceil((S.ends - Date.now()) / 864e5)), hrs = Math.max(0, Math.ceil((new Date(new Date().setHours(24, 0, 0, 0)) - Date.now()) / 36e5));
  $('desHead').textContent = `Desafíos de hoy · ${D.list.filter(c => c.done).length} de 3`;
  $('desSub').textContent = `Cambian en ${hrs} ${hrs === 1 ? 'hora' : 'horas'}. Cumple los tres para ganar 1 Gema${D.streak ? ` · racha de ${D.streak} ${D.streak === 1 ? 'día' : 'días'} 🔥` : ''}.`;
  $('desList').innerHTML = D.list.map(c => { const I = infoOf(c); return `<div class="mis${c.done ? ' done' : ''}"><span class="ic">${c.done ? '✓' : I.ic}</span><b>${I.text}</b><small>${c.v} / ${c.goal} · Premio: ${I.reward} Monedas y ${I.pts} puntos de temporada</small><span class="bar"><i style="width:${c.v / c.goal * 100}%"></i></span></div>`; }).join('');
  $('desSeason').textContent = `${S.name} · termina en ${left} ${left === 1 ? 'día' : 'días'}`;
  const max = SEASON_TIERS.length, into = L >= max ? SEASON_STEP : pts % SEASON_STEP;
  $('desBarFill').style.width = (L >= max ? 100 : into / SEASON_STEP * 100) + '%'; $('desBarTxt').textContent = L >= max ? '¡Temporada completa!' : `Nivel ${L} · ${into} / ${SEASON_STEP} puntos para el nivel ${L + 1}`;
  $('desTiers').innerHTML = SEASON_TIERS.map((T, k) => { const I = tierInfo(T); return `<div class="${k < L ? 'got' : ''}${I.ex ? ' excl' : ''}"><b>${k < L ? '✓' : I.ic}</b>Nivel ${k + 1}<br>${I.t}</div>`; }).join('');
  desUI.from = from; $(from).classList.add('hidden'); $('desafios').classList.remove('hidden');
}
const desUI = { from: 'raceMenu' };
$('bDesBack').onclick = () => { $('desafios').classList.add('hidden'); $(desUI.from).classList.remove('hidden'); desDot(); };
$('bRaceDes').onclick = () => { audio.play('open'); openDesafios('raceMenu'); };
function addGems(n, why, free = false) { if (!save || isAutoMode() || !n) return; if (!free) n = gemsFromPlay(save, n); if (!n) return; addGemsSv(save, n); writeSave(save); toast(`💎 +${n} ${n === 1 ? 'Gema' : 'Gemas'}${why ? ' · ' + why : ''}`); }
$('bRaceAmigos').onclick = () => { vitUI.tab = 'amigos'; openVitrina('raceMenu'); };
// ---------- Amigos: nick, código de amigo, solicitudes, salas y vitrinas ----------
const esc2 = t => String(t ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
async function amigosTab(body) {
  if (!Cuenta.ok) { body.innerHTML = '<div class="vitList"><div>Conectando con tu cuenta… (los amigos necesitan conexión)</div></div>'; if (!(await syncCuenta())) { if (vitUI.tab === 'amigos') body.innerHTML = '<div class="vitList"><div>✖ Sin conexión con el servidor: inténtalo más tarde.</div></div>'; return; } }
  if (vitUI.friend) return amigoVitrina(body, vitUI.friend);
  body.innerHTML = '<div class="vitList"><div>Cargando tus amigos…</div></div>';
  const L = await amigosLista(); if (vitUI.tab !== 'amigos' || vitUI.friend) return;
  if (!L.ok) { body.innerHTML = `<div class="vitList"><div>✖ ${esc2(L.error || 'No se pudo cargar')}</div></div>`; return; }
  const sug = (save.name || 'Jugador').replace(/[^A-Za-z0-9_áéíóúñÁÉÍÓÚÑ]/g, '').slice(0, 16);
  const row = (A, btns) => `<div class="amRow"><span class="amAvW"><img class="amAv" src="${avatarSrc(A.avatar)}" alt=""><span class="dot ${A.enLinea ? 'on' : ''}"></span></span><div><b>${esc2(A.nick)}</b><small>${A.enLinea ? 'en línea' : 'desconectado'} · 🏆 ${A.trofeos} · código ${esc2(A.codigo)}${A.sala ? ` · 🏁 en la sala <b>${esc2(A.sala)}</b>` : ''}</small></div><span class="amBtns">${btns}</span></div>`;
  body.innerHTML = `<div class="vitList">
      <div class="amMe"><img class="amAvBig" src="${avatarSrc(save.avatar)}" alt=""><div><b>👤 Tu perfil</b><br><button class="btn alt small" id="bAmAv">${vitUI.avOpen ? 'Cerrar galería' : '🖼 Cambiar avatar'}</button></div></div>
      ${vitUI.avOpen ? `<div class="avGrid">${AVATARS.map(A => { const ok = avatarOk(save, A.id); return `<button class="avPick${save.avatar === A.id || (!save.avatar && A.id === 'exploradora') ? ' on' : ''}${ok ? '' : ' locked'}" data-av="${A.id}" title="${esc2(ok ? A.name : '🔒 ' + AVATAR_LOCKS[A.id].t)}"><img src="${avatarSrc(A.id)}" alt=""><small>${ok ? esc2(A.name) : '🔒 ' + esc2(AVATAR_LOCKS[A.id].t)}</small></button>`; }).join('')}</div>` : ''}
      <div>Nick: <input id="amNick" maxlength="16" value="${esc2(L.yo.nick || '')}" placeholder="${esc2(sug || 'TuNick')}" autocomplete="off"> <button class="btn small" id="bAmNick">${L.yo.nick ? 'Cambiar' : 'Guardar'}</button>${L.yo.nick ? '' : '<br><small>Elige un nick único para que tus amigos te encuentren.</small>'}</div>
      <div>Tu código de amigo: <b class="vitCode">${esc2(L.yo.codigo)}</b> <button class="btn alt small" id="bAmCopy">Copiar</button></div>
      <div>Agregar amigo: <input id="amAdd" maxlength="16" placeholder="Nick o código" autocomplete="off"> <button class="btn small" id="bAmAdd">Enviar solicitud</button></div>
      <div id="amMsg"></div></div>
    ${L.recibidas.length ? `<div class="vitList"><div><b>📩 Solicitudes recibidas</b></div>${L.recibidas.map(A => row(A, `<button class="btn small" data-si="${esc2(A.codigo)}">✔ Aceptar</button><button class="btn alt small" data-no="${esc2(A.codigo)}">✖</button>`)).join('')}</div>` : ''}
    <div class="vitList"><div><b>👥 Tus amigos (${L.amigos.length})</b></div>${L.amigos.length ? L.amigos.map(A => row(A, `${A.sala ? `<button class="btn small" data-join="${esc2(A.sala)}">Unirse</button>` : ''}<button class="btn alt small" data-vit="${esc2(A.codigo)}" data-n="${esc2(A.nick)}">🏆 Vitrina</button><button class="btn alt small" data-del="${esc2(A.codigo)}" data-n="${esc2(A.nick)}">Quitar</button>`)).join('') : '<div>Todavía no tienes amigos agregados. Pásales tu nick o tu código.</div>'}</div>
    ${L.enviadas.length ? `<div class="vitList"><div><b>📤 Esperando respuesta</b></div>${L.enviadas.map(A => row(A, '')).join('')}</div>` : ''}`;
  for (const id of ['amNick', 'amAdd']) { const el = $(id); el.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') (id === 'amNick' ? $('bAmNick') : $('bAmAdd')).click(); }; el.onkeyup = e => e.stopPropagation(); }
  const msg = (t, ok = true) => { const m = $('amMsg'); if (m) { m.textContent = t; m.style.color = ok ? '#7affa0' : '#ff9a8a'; } };
  $('bAmNick').onclick = async () => { const r = await setNick($('amNick').value.trim()); if (r.ok) { audio.play('unlock'); toast(`Tu nick ahora es ${r.nick}`); amigosTab(body); } else msg('✖ ' + (r.error || 'No se pudo'), false); };
  $('bAmAv').onclick = () => { vitUI.avOpen = !vitUI.avOpen; audio.play('uiMove'); amigosTab(body); };
  body.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { const id = b.dataset.av; if (!avatarOk(save, id)) { audio.play('powerFail'); toast('🔒 ' + AVATAR_LOCKS[id].t); return; }
    save.avatar = id; writeSave(save); setAvatar(id); audio.play('unlock'); toast(`Avatar: ${AVATARS.find(a => a.id === id).name}`); vitUI.avOpen = false; amigosTab(body); });
  if (L.yo.avatar !== (save.avatar || null) && save.avatar) setAvatar(save.avatar); else if (L.yo.avatar && !save.avatar) { save.avatar = L.yo.avatar; writeSave(save); }
  $('bAmCopy').onclick = () => { try { navigator.clipboard.writeText(L.yo.codigo); toast('Código de amigo copiado'); } catch (e) { toast(L.yo.codigo); } };
  $('bAmAdd').onclick = async () => { const v = $('amAdd').value.trim(); if (!v) return; const r = await amigosPedir(v); if (r.ok) { audio.play('uiMove'); toast(r.msg); amigosTab(body); } else msg('✖ ' + (r.error || 'No se pudo'), false); };
  body.querySelectorAll('[data-si],[data-no]').forEach(b => b.onclick = async () => { const si = !!b.dataset.si, r = await amigosResponder(b.dataset.si || b.dataset.no, si); toast(r.ok ? r.msg : r.error || 'No se pudo'); if (si && r.ok) audio.play('unlock'); amigosTab(body); });
  body.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = '¿Seguro?'; return; } await amigosQuitar(b.dataset.del); toast(`${b.dataset.n} ya no está en tu lista`); amigosTab(body); });
  body.querySelectorAll('[data-vit]').forEach(b => b.onclick = () => { vitUI.friend = { codigo: b.dataset.vit, nick: b.dataset.n }; audio.play('uiMove'); amigosTab(body); });
  body.querySelectorAll('[data-join]').forEach(b => b.onclick = () => { // entra a la sala de carreras de tu amigo
    raceUI.mode = 'suelta'; raceUI.who = 'online'; raceUI.code = b.dataset.join; raceUI.mustExist = true; $('vitrina').classList.add('hidden'); if (vitUI.viewer) vitUI.viewer.pause(); openLobby(); });
  updAmigosBadge(L.recibidas.length);
}
async function amigoVitrina(body, F) {
  body.innerHTML = `<div class="vitList"><div><button class="btn alt small" id="bAmBack">← Amigos</button> <b>🏆 Vitrina de ${esc2(F.nick)}</b></div><div>Cargando…</div></div>`;
  $('bAmBack').onclick = () => { vitUI.friend = null; audio.play('uiMove'); amigosTab(body); };
  const r = await amigosVitrina(F.codigo); if (vitUI.friend !== F) return;
  const T = r.ok ? r.trofeos : [];
  const cards = TROPHIES.map(X => { const mine = T.filter(x => x.k === X.id), cnt = [1, 2, 3].map(m => { const n = mine.filter(x => x.m === m).length; return n ? `${MEDALS[m].icon}${n > 1 ? '×' + n : ''}` : ''; }).join(' ');
    return `<div class="vitCard${mine.length ? '' : ' none'}" data-k="${X.id}"><img src="${trophyUrl(X.id + '.webp')}" alt=""><b>${X.name}</b><small>${mine.length ? cnt : 'sin ganar'}</small></div>`; }).join('');
  body.innerHTML = `<div class="vitList"><div><button class="btn alt small" id="bAmBack">← Amigos</button> <b>🏆 Vitrina de ${esc2(r.nick || F.nick)}</b> · ${T.length} ${T.length === 1 ? 'trofeo' : 'trofeos'}</div>${r.ok ? '' : `<div>✖ ${esc2(r.error || 'No se pudo cargar')}</div>`}</div><div class="vitGrid">${cards}</div>`;
  $('bAmBack').onclick = () => { vitUI.friend = null; audio.play('uiMove'); amigosTab(body); };
  body.querySelectorAll('.vitCard[data-k]').forEach(c => c.onclick = () => { const k = c.dataset.k, ms = T.filter(x => x.k === k).map(x => x.m); if (vitUI.viewer) vitUI.viewer.show(k, ms.length ? Math.min(...ms) : 1); $('vitName').innerHTML = `${trophyById(k).name}<small>de ${esc2(r.nick || F.nick)}</small>`; });
}
function updAmigosBadge(n) { for (const b of document.querySelectorAll('.amigosBtn')) b.innerHTML = '👥 Amigos' + (n ? ` <span class="amBadge">${n}</span>` : ''); }
async function checkAmigos() { if (!save) return; if (!(await syncCuenta())) return; const L = await amigosLista(); if (L.ok) updAmigosBadge(L.recibidas.length); }
$('bVitBack').onclick = () => { vitUI.friend = null; audio.play('uiMove'); $('vitrina').classList.add('hidden'); $(vitUI.from).classList.remove('hidden'); if (vitUI.viewer) vitUI.viewer.pause(); if (vitUI.from === 'raceMenu') refreshRaceMenu(); };
$('bRaceBack').onclick = () => { $('raceMenu').classList.add('hidden'); endRacePreview(); $(raceUI.from).classList.remove('hidden'); };
$('raceCode').onkeydown = e => e.stopPropagation();
$('raceCode').oninput = e => { raceUI.code = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); if (raceUI.mode === 'derby' && raceUI.code) { raceUI.dArena = raceUI._dA = arenaFromCode(raceUI.code).id; refreshRaceMenu(); } };
$('bRaceNewCode').onclick = () => { raceUI.code = raceUI.mode === 'derby' ? arenaById(raceUI.dArena).tag + randomCode().slice(1) : (raceUI.genCode = randomCode()); $('raceCode').value = raceUI.code; };
let raceGoBusy = false; // mientras se cargan los karts el botón no vale dos veces (la carrera se armaba dos veces y una quedaba fantasma)
$('bRaceGo').onclick = async () => { if (raceGoBusy) return; raceGoBusy = true; try { return await raceGo(); } finally { raceGoBusy = false; } };
async function raceGo() {
  audio.unlock(); music.init(); goFull();
  if (raceUI.mode === 'suelta' && raceUI.who === 'online') { raceUI.mustExist = cleanCode(raceUI.code) !== cleanCode(raceUI.genCode); openLobby(); return; } /* tu código: creas la sala; uno que escribiste: la sala tiene que existir */
  { const cost = save && !isAutoMode() ? fuelCostNow() : 0;
    if (cost && !(raceUI.mode === 'torneo' && !TOR.ev)) {
      if (fuelOf(save).n < cost) { audio.play('powerFail'); openFuelPanel(save, cost, { onReady: () => refreshRaceMenu(), save: () => writeSave(save), audio, toast,
        spendGems: n => { if (gemsOf(save) < n) return false; save.gemas = gemsOf(save) - n; return true; } }); return; }
      spendFuel(save, cost); writeSave(save); closeFuelPanel();
    } }
  let cup = null;
  if (raceUI.mode === 'copa') cup = newCup(CUPS.find(c => c.id === raceUI.cupId) || CUPS[0]);
  if (raceUI.mode === 'torneo') { if (!TOR.ev) { toast('El torneo todavía no cargó'); return; } cup = newCup(CUPS.find(c => c.id === TOR.ev.cup) || CUPS[0], TOR.ev); }
  if (cup && cup.hotrod && !HOTROD_IDS.includes(garageOf(save).kart)) { const G = garageOf(save); G.kart = 'gatuno'; writeSave(save); toast('🔥 Copa Hot Rod: corres con el Bólido Gatuno'); }
  if (cup) cup.ticketP = copaInicio(cup.event ? 'torneo' : cup.id).catch(() => null);
  const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
  if (raceUI.mode === 'derby') { $('bRaceGo').textContent = 'Preparando piezas…'; await withTimeout(preloadParts(DERBY_PARTS), 6000); }
  else { const G = garageOf(save), pp = G.parts || {}; $('bRaceGo').textContent = 'Cargando piezas…'; await withTimeout(preloadParts([PART_IDS.llantas[pp.llantas], PART_IDS.motor[pp.motor], PART_IDS.turbo[pp.turbo]]), 6000); }
  if (charLib && charLib.hdP) { const need = [driverLook(save, garageOf(save).driver || 'gato'), 'gato', 'perro', 'robot']; if (!need.every(l => lookReady(charLib, l))) { $('bRaceGo').textContent = 'Cargando pilotos…'; await waitLooks(charLib, need, 15000); } } // solo los pilotos de esta carrera (los demás siguen bajando de fondo)
  $('bRaceGo').textContent = 'Cargando karts…'; await Promise.all([loadKartNow(raceUI.trial || garageOf(save).kart), loadPropIds([...new Set(['gatuno', 'cohete', 'tuerca', 'raiz', ...(portal.played ? HOTROD_IDS : [])])].map(k => kartById(k).model)) /* en un portal, la primera carrera solo con los karts de los rivales que corren */.catch(() => {})]); loadKarts(); $('bRaceGo').textContent = '¡A correr!';
  if (state === 'pause') writeSave(save);
  document.body.classList.add('racing', 'starting'); $('raceMenu').classList.add('hidden'); showOverlay(null); // mientras carga la partida no asoman los botones de la aventura
  if (dialog) closeDialog(false);
  if (endless.active) { if (endless.inZone) stopEndlessInZone(true); else stopEndless(); }
  state = 'race';
  if (raceUI.mode === 'derby') { startDerby(); return; }
  if (raceUI.mode === 'evento') { const E = currentEvent(); (derby.endPreview(), race).start({ track: E.tracks.includes(raceUI.evTrack) ? raceUI.evTrack : E.tracks[0], laps: 3, rivals: 7, from: raceUI.from, event: E, items: E.items || null, allGold: !!E.allGold, cpuSkill: E.cpuSkill || 1 }); return; }
  if (raceUI.mode === 'mision') startDuel(DUELS.find(d => d.id === raceUI.duelId) || DUELS[0]);
  else if (cup) (derby.endPreview(), race).start({ track: cup.tracks[0], laps: raceUI.laps, rivals: 7, from: raceUI.from, cup });
  else { const tuto = raceUI.tuto, trial = raceUI.trial; raceUI.tuto = false; raceUI.trial = null; (derby.endPreview(), race).start({ track: raceUI.track, laps: raceUI.laps, rivals: raceUI.rivals, from: raceUI.from, ...(tuto ? { tuto: true, cpuSkill: 0.88 } : {}), ...(trial ? { trial } : {}) }); }
}
// ---------- Carreras en línea: sala de espera ----------
// El anfitrión (el primero de la sala por orden de llegada) elige pista, vueltas y CPU, y da la salida.
const lobby = { net: null, timer: null, log: [] };
// anfitrión: quien lleva más tiempo en la sala (el que la creó); si se va, pasa al siguiente
// anfitrión: el que entró primero entre los que están en la sala y siguen activos (si el anfitrión se quedó en otra pantalla o con el teléfono en reposo, toma el mando el siguiente)
const lobbyHostId = () => { const now = performance.now(), sa = lobby.net.seenAt || {}; const ps = lobby.net.peers().filter(p => p.me || (p.pres && p.pres.s === 'lobby' && now - (sa[p.id] || 0) < 5000));
  const jt = p => p.me ? lobby.jt : (p.pres && +p.pres.jt) || 9e15;
  return ps.slice().sort((a, b) => (jt(a) - jt(b)) || (a.id < b.id ? -1 : 1)).map(p => p.id)[0]; };
async function openLobby() {
  const code = (raceUI.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const say = t => { $('raceNetMsg').textContent = t; $('titleJoinHint').textContent = t || '🤝 ¿Un amigo te pasó un código de sala?'; };
  if (code.length < 3) { say('Escribe un código de al menos 3 letras o números.'); return; }
  raceUI.code = code; say('Conectando con la sala ' + code + '…'); $('bRaceGo').disabled = true; $('bTitleJoin').disabled = true;
  const must = raceUI.mustExist; raceUI.mustExist = false; /* «Entrar a su sala»: la sala tiene que existir (si no, cualquier código abría una sala nueva y vacía) */
  if (lobby.net) closeLobby(); /* nunca dos conexiones a la vez: la vieja quedaba como un jugador fantasma */
  let net = null; try { net = await Net.open(code, 'carrera-'); } catch (e) { net = null; }
  if (net && must && net.kind === 'ws') { const t0 = performance.now(); while (performance.now() - t0 < 3500 && !net.others().some(p => p.pres && (p.pres.s === 'lobby' || p.pres.s === 'race'))) { net.tick(0.1); await new Promise(r => setTimeout(r, 150)); }
    if (!net.others().some(p => p.pres && (p.pres.s === 'lobby' || p.pres.s === 'race'))) { try { net.close(); } catch (e) {} $('bRaceGo').disabled = false; $('bTitleJoin').disabled = false;
      audio.play('powerFail'); say(LANG === 'es' ? `✖ No existe la sala ${code}: revisa el código, o toca «Código nuevo» para crear tu propia sala.` : `✖ Room ${code} doesn't exist: check the code, or tap «New code» to create your own room.`); toast(LANG === 'es' ? `Sala ${code} no encontrada` : `Room ${code} not found`); return; } }
  $('bRaceGo').disabled = false; $('bTitleJoin').disabled = false; say('');
  if (!net) { say('No se pudo abrir la sala. Prueba otra vez.'); return; }
  lobby.kind = net.kind;
  portal.showInvite(code); /* botón «Invitar» de CrazyGames mientras estás en la sala */
  lobby.net = net; lobby.jt = Date.now(); lobby.log = []; $('lobbyLog').innerHTML = ''; { const off = !!(window.__chatOn && !window.__chatOn()); const r = $('lobbyInput') && $('lobbyInput').parentElement; if (r) r.style.display = off ? 'none' : ''; } setSala(code); // los amigos ven en qué sala estás
  net.onEvent((from, ev) => { if (ev && ev.t === 'go') lobbyGo(from, ev); else if (ev && ev.t === 'goReq') { if (!race.active && lobbyHostId() === net.me) { const p = net.peers().find(x => x.id === from); lobbyChat('', `${(p && p.pres && p.pres.n) || 'Alguien'} dio la salida`, true); lobbyStart(); } } else if (race.active) race.onNet(from, ev); });
  net.onChat((from, text) => { const p = net.peers().find(x => x.id === from); const nm = (p && p.pres && p.pres.n) || 'Alguien'; if (race.active && race.net) race._chatAdd(nm, '#9fe3ff', text); else lobbyChat(nm, text); });
  showLobby();
  loadKarts();
}
$('lobbyBet').onchange = () => { audio.play('uiMove'); lobbyTick(); };
// sala: cambiar pista, vueltas y CPU (el anfitrión) y kart y piloto (cada uno) entre carrera y carrera, con tarjetas como en el menú de carreras
const clampL = (v, a, b) => Math.max(a, Math.min(b, v));
const DRV_COL = ['#ffd27a', '#9fd0ff', '#ff9aa8', '#a8f0b8', '#d6b0ff', '#ffb877', '#7fe3e0', '#f5e07a'];
function lobbyOptsFill() {
  const sv = save, G = garageOf(sv), N = lobby.net, iAmHost = !!(N && lobbyHostId() === N.me), esc = x => String(x).replace(/[<>&"]/g, '');
  const host = !iAmHost && N ? N.peers().find(p => p.id === lobbyHostId()) : null, hs = iAmHost ? { tr: raceUI.track, lp: raceUI.laps, cpu: raceUI.rivals } : (host && host.pres && host.pres.hs) || { tr: raceUI.track, lp: raceUI.laps, cpu: raceUI.rivals };
  const key = JSON.stringify([iAmHost, hs, G.kart, G.driver, G.owned.length]); if (lobby.optsKey === key) return; lobby.optsKey = key; lobby.optsHost = iAmHost;
  const tracks = Object.entries(TRACKS).filter(([id, T]) => iAmHost ? !(T.lock && !retoOk(sv, T.lock)) && !(T.lvl && (!sv || lvOf(sv).lv < T.lvl)) : id === hs.tr);
  const tCards = tracks.map(([id, T]) => `<button class="lsCard${id === hs.tr ? ' on' : ''}" data-tr="${id}"${iAmHost ? '' : ' disabled'}>${trackSvg(T, 'trkMini')}<small>${esc(T.icon + ' ' + (T.short || T.name))}</small></button>`).join('');
  const step = (k, lab, v, txt, min, max) => `<div class="lsStep"><span>${lab}</span>${iAmHost ? `<button data-st="${k}" data-d="-1"${v <= min ? ' disabled' : ''}>−</button>` : ''}<b>${txt}</b>${iAmHost ? `<button data-st="${k}" data-d="1"${v >= max ? ' disabled' : ''}>+</button>` : ''}</div>`;
  const karts = KARTS.filter(K => G.owned.includes(K.id)).map(K => `<button class="lsCard${K.id === G.kart ? ' on' : ''}" data-k="${K.id}"><img src="${K.img || ''}" alt="" loading="lazy"><small>${esc(K.name)}</small></button>`).join('');
  const drv = DRIVERS.filter(D => driverOk(sv, D)).map((D, n) => { const nm = D.id === 'hero' ? (sv.name || '') : D.name, on = D.id === (G.driver || 'gato');
    const face = D.id === 'hero' ? `<img class="lsAv" src="${avatarSrc(sv.avatar)}" alt="" style="width:46px;height:46px;object-fit:cover">` : `<span class="lsAv" style="background:${DRV_COL[n % DRV_COL.length]}">${esc(nm.replace(/^(Capitana|Capitán|Abuelo|Reina)\s+/i, '')[0] || '?')}</span>`;
    return `<button class="lsCard${on ? ' on' : ''}" data-d="${D.id}" style="width:78px">${face}<small>${esc(nm)}</small></button>`; }).join('');
  $('lobbyOpts').innerHTML = `<div class="lsBox"><div class="lsHead"><b>🏁 La carrera</b><span class="lsTag">${iAmHost ? '👑 Tú eliges' : '👑 Elige el anfitrión'}</span></div>
      <div class="lsRow">${tCards}</div><div class="lsSteps">${step('lp', '🔁 Vueltas', hs.lp, hs.lp, 2, 5)}${step('cpu', '🏎 Corredores', hs.cpu + 1, hs.cpu + 1, 2, 8)}</div></div>
    <div class="lsBox"><div class="lsHead"><b>🏎 Tu equipo</b><span class="lsTag">Kart y piloto</span></div><div class="lsRow">${karts}</div><div class="lsRow">${drv}</div></div>`;
  const box = $('lobbyOpts');
  box.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { if (!iAmHost) return; raceUI.track = b.dataset.tr; audio.play('uiMove'); lobbyOptsFill(); lobbyTick(); });
  box.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { if (!iAmHost) return; const d = +b.dataset.d; if (b.dataset.st === 'lp') raceUI.laps = clampL(raceUI.laps + d, 2, 5); else raceUI.rivals = clampL(raceUI.rivals + d, 1, 7); audio.play('uiMove'); lobbyOptsFill(); lobbyTick(); });
  box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { G.kart = b.dataset.k; writeSave(save); loadKartNow(G.kart).catch(() => {}); audio.play('uiMove'); lobbyOptsFill(); lobbyTick(); });
  box.querySelectorAll('[data-d]').forEach(b => { if (b.dataset.st) return; b.onclick = () => { G.driver = b.dataset.d; writeSave(save); audio.play('uiMove'); lobbyOptsFill(); lobbyTick(); }; });
  const sel = box.querySelector('.lsRow .lsCard.on'); if (sel && !lobby.optsScrolled) { lobby.optsScrolled = 1; sel.scrollIntoView({ block: 'nearest', inline: 'center' }); }
}
const LOBBY_WAIT = 30; // segundos de espera en la sala antes de que el semáforo arranque solo
function showLobby() {
  lobby.autoAt = performance.now() + LOBBY_WAIT * 1000;
  $('raceMenu').classList.add('hidden'); $('pause').classList.add('hidden'); $('title').classList.add('hidden'); $('raceLobby').classList.remove('hidden');
  $('lobbyCode').textContent = raceUI.code;
  const q = $('lobbyQuick'); q.innerHTML = '';
  for (const t of ['¡Hola! 👋', '¡Listo!', '¡Vamos!', '¿Una más?', '😂', '🔥']) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => lobbySay(t); q.appendChild(b); }
  lobbyOptsFill();
  lobbyBetOptions(); syncCuenta().then(() => { if (lobby.net) lobbyBetOptions(); }); clearInterval(lobby.timer); lobby.timer = setInterval(lobbyTick, 100); lobbyTick();
}
function lobbyChat(name, text, sys = false) {
  if (!sys && window.__chatOn && !window.__chatOn()) return; if (!sys) { text = cleanBad(text); name = cleanBad(name); } /* chat apagado en Ajustes o por CrazyGames; y sin groserías */
  const el = document.createElement('div'); if (sys) { el.className = 'sys'; el.textContent = text; } else { const b = document.createElement('b'); b.textContent = name + ': '; el.append(b, document.createTextNode(text)); }
  $('lobbyLog').appendChild(el); while ($('lobbyLog').children.length > 40) $('lobbyLog').firstChild.remove(); $('lobbyLog').scrollTop = 1e6;
}
function lobbySay(t) { if (!lobby.net || (window.__chatOn && !window.__chatOn())) return; t = cleanBad(t); const now = performance.now(); if (now - (lobby.chatT || 0) < 900) return; const m = lobby.net.chat(t); if (m) { lobby.chatT = now; lobbyChat(save.name || 'Yo', m); } }
$('lobbyInput').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { lobbySay($('lobbyInput').value); $('lobbyInput').value = ''; } };
$('lobbyInput').onkeyup = e => e.stopPropagation();
$('bLobbySend').onclick = () => { lobbySay($('lobbyInput').value); $('lobbyInput').value = ''; };
function myEntry() {
  const G = garageOf(save), P = PAINTS.find(p => p.id === G.paint) || PAINTS[0];
  return { n: (save.name || 'Jugador').slice(0, 16), av: save.avatar || 'exploradora', k: G.kart, d: G.driver || 'hero', h: save.hero || 'lia', c: save.custom || {}, pa: paintVal(P) ?? kartById(G.kart).tint ?? null, tr: G.trail };
}
const setH = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } }; // solo toca la pantalla si cambió: evita el parpadeo
function lobbyTick() {
  const N = lobby.net; if (!N || race.active) return; N.hz = 10;
  const host = lobbyHostId(), iAmHost = host === N.me; lobbyOptsFill();
  const myBet = lobbyBet(); N.set({ ...myEntry(), s: 'lobby', jt: lobby.jt, bet: myBet, hs: iAmHost ? { tr: raceUI.track, lp: raceUI.laps, cpu: raceUI.rivals, left: lobby.left } : null });
  N.tick(0.1);
  const ps = N.peers().filter(p => p.me || (p.pres && p.pres.s)).sort((a, b) => a.id < b.id ? -1 : 1);
  const known = lobby.known || (lobby.known = new Set()); const LP = lobby.lastPres || (lobby.lastPres = {}); for (const p of ps) if (!p.me && p.pres && p.pres.s === 'lobby') LP[p.id] = p.pres; /* se recuerda su kart y piloto para cuando esté en la pantalla final */
  for (const p of ps) if (!p.me && !known.has(p.id)) { known.add(p.id); lobbyChat('', `${(p.pres && p.pres.n) || 'Alguien'} entró a la sala`, true); }
  setH($('lobbyList'), ps.slice(0, 8).map(p => { const P = p.me ? myEntry() : p.pres || {}; const K = kartById(P.k); const D = DRIVERS.find(d => d.id === P.d) || DRIVERS[0];
    const bt = p.me ? myBet : P.bet; return `<li class="${p.me ? 'me' : ''}"><img class="lobAv" src="${avatarSrc(P.av)}" alt="">${p.id === host ? '👑' : ''} <b>${String(P.n || 'Jugador').replace(/[<>&]/g, '')}</b><small>${K.name} · ${D.id === 'hero' ? '' : D.name}${p.pres && p.pres.s === 'race' ? ' · corriendo' : ''}</small>${bt && TROPHIES.some(t => t.id === bt.k) ? `<em class="lobbyBetTag">🎲 apuesta ${trophyLabel(bt)}</em>` : ''}</li>`; }).join('')
    + (ps.length > 8 ? `<li><small>+${ps.length - 8} esperando (máximo 8 por carrera)</small></li>` : ''));
  const hp = ps.find(p => p.id === host), hs = iAmHost ? { tr: raceUI.track, lp: raceUI.laps, cpu: raceUI.rivals } : (hp && hp.pres && hp.pres.hs) || null;
  // salida automática: el anfitrión cuenta; si ya están todos los corredores, sale enseguida; si alguien entra al final, se le dan unos segundos
  const total = Math.min(8, ((hs && hs.cpu) ?? raceUI.rivals) + 1), humans = Math.min(8, ps.length), nowT = performance.now();
  if (iAmHost) { if (!lobby.autoAt) lobby.autoAt = nowT + LOBBY_WAIT * 1000;
    if ((lobby.nPs || 0) < ps.length && lobby.autoAt - nowT < 10000) lobby.autoAt = nowT + 10000; lobby.nPs = ps.length;
    if (humans >= total && lobby.autoAt - nowT > 4000) lobby.autoAt = nowT + 4000;
    lobby.left = Math.max(0, Math.ceil((lobby.autoAt - nowT) / 1000)); if (lobby.autoAt <= nowT && !lobby.going) { lobbyStart(); lobby.autoAt = nowT + LOBBY_WAIT * 1000; } }
  const leftS = iAmHost ? lobby.left : hp && hp.pres && hp.pres.hs && hp.pres.hs.left;
  const TT = hs && TRACKS[hs.tr];
  setH($('lobbyInfo'), (TT ? `${TT.icon} <b>${TT.name}</b> · ${hs.lp} vueltas · ${hs.cpu + 1} corredores` : 'Esperando al anfitrión…') + `<br>${ps.length} ${ps.length === 1 ? 'jugador' : 'jugadores'} en la sala · ${iAmHost ? 'eres el anfitrión 👑: elige pista, vueltas y corredores aquí abajo' : 'el anfitrión 👑 elige la pista'}`);
  $('bLobbyGo').classList.remove('hidden'); // todos pueden dar la salida: el primero que toca arranca para todos
  const alone = ps.length === 1, W = $('lobbyWait');
  const netWarn = lobby.kind === 'local' ? '⚠ Sin conexión al servidor de salas: ahora solo te encuentran otras pestañas de este mismo navegador. Revisa tu internet y vuelve a entrar.'
    : lobby.kind === 'room' ? '⚠ Estás conectado por la sala interna de Claude: solo te verán quienes también abran el juego desde Claude. Para jugar seguro, abran los dos el enlace de «Invitar».' : '';
  W.classList.remove('hidden'); W.classList.toggle('warn', !!netWarn);
  const cpuFill = Math.max(0, total - humans), cnt = leftS != null ? `<b class="lobCount">${leftS}</b>` : '';
  setH(W, (netWarn ? netWarn + '<br>' : '') + `⏳ <b>Esperando a los demás…</b> ${cnt ? (LANG === 'es' ? `El semáforo arranca solo en ${cnt} s.` : `The lights start on their own in ${cnt} s.`) : ''} <b>${humans}/${total}</b> ${humans === 1 ? 'jugador' : 'jugadores'}${cpuFill ? ` · la CPU completa ${cpuFill === 1 ? 'el lugar que falte' : `los ${cpuFill} lugares que falten`}` : ' · ¡sala llena!'}.<br><small>${portal.name ? (LANG === 'es' ? `Invita con «📨 Invitar» o pásales el código <b>${raceUI.code}</b>.` : `Invite with «📨 Invite» or give them the code <b>${raceUI.code}</b>.`) : `Invita con «👥 Invitar amigos» o pásales el código <b>${raceUI.code}</b>.`}</small>`);
  { const t = '🏁 ¡Empezar ya!'; if ($('bLobbyGo')._t !== t) { $('bLobbyGo')._t = t; $('bLobbyGo').textContent = t; } }
  $('bLobbyGo').classList.toggle('alt', alone);
  const bettors = ps.filter(p => { const b = p.me ? myBet : p.pres && p.pres.bet; return b && TROPHIES.some(t => t.id === b.k); });
  setH($('lobbyBetInfo'), bettors.length >= 2 ? `🎲 <b>Desafío de trofeos:</b> apuestan ${bettors.length}. El que llegue mejor de ellos se lleva todos los trofeos apostados; los demás pierden el suyo.`
    : bettors.length === 1 ? '🎲 Hay una apuesta: falta que alguien más apueste un trofeo para que haya desafío.' : '🎲 Apuesta un trofeo de tu vitrina para armar un desafío: el mejor de los que apuestan se lleva los trofeos de los demás.');
}
function lobbyBet() { const v = $('lobbyBet').value; if (!v) return null; const T = trophiesOf(save).find(t => t.u === v); return T ? { u: T.u, k: T.k, m: T.m, pid: Cuenta.ok && T.srv ? Cuenta.id : null } : null; }
function lobbyBetOptions() {
  const sel = $('lobbyBet'), cur = sel.value, list = trophiesOf(save).filter(T => !T.e && !(Cuenta.ok && !T.srv)).slice().sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : a.m - b.m);
  sel.innerHTML = '<option value="">Sin apuesta</option>' + list.map(T => `<option value="${T.u}">${trophyLabel(T)}${T.f ? ' (de ' + T.f.replace(/[<>&"]/g, '') + ')' : ''}</option>`).join('');
  sel.value = list.some(T => T.u === cur) ? cur : ''; sel.disabled = !list.length; if (!list.length) sel.innerHTML = '<option value="">Aún no tienes trofeos (gánalos en las Copas)</option>';
}
// desafío de trofeos: al terminar, el mejor de los que apostaron se lleva los trofeos de los demás
function settleBets(R) {
  const B = R.opts.bets; if (!Array.isArray(B) || B.length < 2) return '';
  const me = R.me, mine = B.find(b => b.id === me.id); if (!mine) return '';
  const pl = id => { const X = R.racers.find(x => x.id === id); return X ? (X.done ? X.finishOrder || X.place : 50 + (X.place || 9)) : 99; };
  const win = B.slice().sort((a, b) => pl(a.id) - pl(b.id))[0], r = (save.race = save.race || {}), log = r.betLog = r.betLog || [];
  if (Cuenta.ok && B.every(b => b.pid)) { // con cuenta: lo resuelve el servidor (todos tienen que estar de acuerdo en quién ganó)
    const ep = R.opts.betEp, nm2 = x => String(x || 'Jugador').replace(/[<>&]/g, '');
    (async () => {
      let st = await apuestaFin(ep, win.pid);
      for (let k = 0; k < 60 && st.ok && st.estado === 'pendiente'; k++) { await new Promise(z => setTimeout(z, 3000)); st = await apuestaEstado(ep); }
      const el = document.getElementById('betMsg'), say = h => { if (el) el.innerHTML = h; };
      if (!st.ok) { say('🎲 No se pudo resolver el desafío ahora: se resolverá solo y verás el resultado en tu vitrina.'); return; }
      if (st.trofeos) { save.trophies = fromServer(st.trofeos).concat(trophiesOf(save).filter(t => !t.srv && t.l)); }
      if (st.estado === 'ganaste') { r.betWins = (r.betWins || 0) + 1; const got = B.filter(b => b.pid !== Cuenta.id); log.unshift({ w: 1, t: got.map(b => trophyLabel(b) + ' de ' + nm2(b.n)).join(', '), d: Date.now() }); say(`🎲 ¡Ganaste el desafío! Te llevas ${got.map(b => `${trophyLabel(b)} de ${nm2(b.n)}`).join(', ')}.`); audio.play('unlock'); }
      else if (st.estado === 'perdiste') { r.betLosses = (r.betLosses || 0) + 1; log.unshift({ w: 0, t: trophyLabel(mine) + ' → ' + nm2(st.ganador), d: Date.now() }); say(`🎲 Perdiste el desafío: ${nm2(st.ganador)} se lleva tu ${trophyLabel(mine)}.`); }
      else if (st.estado === 'anulado') say('🎲 El desafío se anuló (los resultados no coincidieron o alguien no terminó): cada uno conserva su trofeo.');
      else say('🎲 El desafío sigue esperando a los demás: verás el resultado en tu vitrina.');
      log.length = Math.min(log.length, 12); writeSave(save); guardarDatos(save, true);
    })();
    return '<span id="betMsg">🎲 Desafío de trofeos: esperando a que terminen los demás…</span>';
  }
  const nm = x => String(x.n || 'Jugador').replace(/[<>&]/g, '');
  let msg;
  if (win.id === me.id) { const got = B.filter(b => b.id !== me.id); for (const b of got) addTrophy(save, b.k, b.m, b.n); r.betWins = (r.betWins || 0) + 1;
    msg = `🎲 ¡Ganaste el desafío! Te llevas ${got.map(b => `${trophyLabel(b)} de ${nm(b)}`).join(', ')}.`; log.unshift({ w: 1, t: got.map(b => trophyLabel(b) + ' de ' + nm(b)).join(', '), d: Date.now() }); }
  else { const L = trophiesOf(save), i = L.findIndex(t => t.u === mine.u); if (i >= 0) L.splice(i, 1); r.betLosses = (r.betLosses || 0) + 1;
    msg = `🎲 Perdiste el desafío: ${nm(win)} se lleva tu ${trophyLabel(mine)}.`; log.unshift({ w: 0, t: trophyLabel(mine) + ' → ' + nm(win), d: Date.now() }); }
  log.length = Math.min(log.length, 12); writeSave(save); return msg;
}
$('bLobbyGo').onclick = () => { // cualquiera da la salida: el anfitrión arma la parrilla; si toca otro, se la pide y arranca para todos
  const N = lobby.net; if (!N) return;
  if (lobbyHostId() !== N.me) { const now = performance.now(); if (now - (lobby.reqT || 0) < 2000) return; lobby.reqT = now; N.event({ t: 'goReq' }); N.tick(1); audio.play('uiMove'); toast('¡Salida pedida! Arranca en un momento para todos'); return; }
  lobbyStart();
};
function lobbyStart() {
  const N = lobby.net; if (!N || lobbyHostId() !== N.me || race.active || lobby.going) return; lobby.going = true; setTimeout(() => { lobby.going = false; }, 6000);
  const fin = P => P && P.s === 'race' && Array.isArray(P.r) && (P.r[7] & 32); /* los que ya terminaron y siguen en la pantalla final también entran */
  const ps = N.peers().filter(p => p.me || (p.pres && (p.pres.s === 'lobby' || fin(p.pres)))).sort((a, b) => a.id < b.id ? -1 : 1).slice(0, 8);
  const LP = lobby.lastPres || {}, grid = ps.map(p => { const P = p.pres.s === 'lobby' ? p.pres : { ...(LP[p.id] || {}), n: p.pres.n || (LP[p.id] || {}).n }; return { id: p.id, ...(p.me ? myEntry() : { n: P.n, k: P.k, d: P.d, h: P.h, c: P.c, pa: P.pa, tr: P.tr }) }; });
  const used = new Set(grid.map(g => g.k)), usedD = new Set(grid.map(g => g.d));
  const kartsLeft = KARTS.filter(k => !k.secret && !used.has(k.id)), drv = DRIVERS.filter(d => d.id !== 'hero' && !String(d.lock || '').startsWith('ev_') && !usedD.has(d.id)).sort(() => Math.random() - 0.5);
  const lvl = { facil: 0.83, normal: 0.92, dificil: 0.99 }[save.difficulty] || 0.92;
  const nCpu = Math.max(0, Math.min(8, raceUI.rivals + 1) - grid.length); // la CPU completa hasta el total de corredores elegido
  for (let k = 0; k < nCpu; k++) { const D = drv[k % drv.length]; grid.push({ id: 'cpu' + k, cpu: 1, n: D.name, d: D.id, k: (kartsLeft[k % kartsLeft.length] || KARTS[k % 8]).id, pa: null, tr: ['fuego', 'hielo', 'veneno', 'dorada'][k % 4], sk: lvl / 0.92 * (0.94 + 0.08 * k / Math.max(1, nCpu - 1)), ln: ((k % 3) - 1) * 0.45 }); }
  // mezcla: jugadores repartidos por la parrilla
  for (let i = grid.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [grid[i], grid[j]] = [grid[j], grid[i]]; }
  const bets = ps.map(p => ({ id: p.id, n: p.me ? myEntry().n : p.pres.n, b: p.me ? lobbyBet() : p.pres.bet })).filter(x => x.b && TROPHIES.some(t => t.id === x.b.k)).map(x => ({ id: x.id, n: x.n, u: x.b.u, k: x.b.k, m: x.b.m, pid: x.b.pid || null }));
  const ev = { t: 'go', tr: raceUI.track, lp: raceUI.laps, ep: Math.floor(Math.random() * 1e9), g: grid, bets: bets.length >= 2 ? bets : null };
  N.event(ev); N.tick(1); // sale ya
  lobbyGo(N.me, ev);
}
async function lobbyGo(from, ev) {
  const N = lobby.net; if (!N || lobby.goEp === ev.ep) return; portal.roomJoinable(false); /* empezó la carrera: la sala ya no recibe gente */
  if (race.active) { if (!(race.me && race.me.done) && race.phase !== 'end' && race.phase !== 'podium') return; leaveRace(true); } /* seguía viendo el final de la carrera anterior: se sale y entra a la nueva */
  lobby.goEp = ev.ep;
  // la salida la da el anfitrión; se acepta de cualquiera de la sala (si dos teléfonos no coinciden en quién es el anfitrión, nadie se queda afuera)
  if (!Array.isArray(ev.g) || !ev.g.some(g => g.id === N.me)) { lobbyChat('', 'La carrera empezó sin ti (la sala estaba llena). Espera la próxima.', true); return; }
  if (!TRACKS[ev.tr]) return;
  clearInterval(lobby.timer); lobbyChat('', 'Cargando los karts de la carrera…', true);
  /* todos los karts de la parrilla (jugadores y CPU) cargados antes de salir: si no, los que faltaban quedaban invisibles toda la carrera */
  const ids = [...new Set([garageOf(save).kart, ...ev.g.map(g => g.k).filter(k => k && kartById(k))])];
  await Promise.race([Promise.all(ids.map(k => loadKartNow(k).catch(() => {}))), new Promise(r => setTimeout(r, 12000))]); loadKarts();
  document.body.classList.add('racing', 'starting'); $('raceLobby').classList.add('hidden'); showOverlay(null);
  if (dialog) closeDialog(false);
  if (endless.active) { if (endless.inZone) stopEndlessInZone(true); else stopEndless(); }
  if (state === 'pause') writeSave(save);
  state = 'race';
  const bets = Array.isArray(ev.bets) && ev.bets.length >= 2 ? ev.bets.filter(b => b && TROPHIES.some(t => t.id === b.k)).slice(0, 8) : null;
  if (bets && bets.some(b => b.id === N.me)) { const mine = bets.find(b => b.id === N.me); if (!trophiesOf(save).some(t => t.u === mine.u)) bets.splice(bets.indexOf(mine), 1); } // por si ya no lo tengo
  const betEp = (raceUI.code || 'S') + ':' + ev.ep, mineB = bets && bets.find(b => b.id === N.me);
  if (mineB && mineB.pid && Cuenta.ok) { const T = trophiesOf(save).find(t => t.u === mineB.u); if (T) T.e = 'A'; apuestaEntrar(betEp, mineB.u, bets.length).then(r => { if (!r.ok && T) delete T.e; }); }
  (derby.endPreview(), race).start({ track: ev.tr, laps: ev.lp, from: raceUI.from, online: true, net: N, isHost: from === N.me, ep: ev.ep, grid: ev.g, myId: N.me, bets, betEp });
}
const PUBLIC_URL = 'https://kart-destruction.rocketrip-jolo8790.workers.dev/';
const inviteLink = code => PUBLIC_URL + '?sala=' + encodeURIComponent(code);
$('bLobbyInvite').onclick = async () => {
  if (portal.name) { // dentro de un portal no se comparten enlaces hacia afuera: el enlace de invitación del propio portal (CrazyGames) o solo el código
    const pl = portal.inviteLink(raceUI.code);
    if (pl) { const t2 = `¡Corre conmigo en Kart Destruction! Sala ${raceUI.code}`;
      try { if (navigator.share) { await navigator.share({ title: 'Kart Destruction', text: t2, url: pl }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(pl); toast('Enlace copiado: pásaselo a tus amigos'); } catch (e) { toast(pl); } return; }
    const text = `¡Corre conmigo en Kart Destruction! Busca el juego y entra a la sala ${raceUI.code}`;
    try { if (navigator.share) { await navigator.share({ title: 'Kart Destruction', text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Código copiado: pásaselo a tus amigos'); } catch (e) { toast(text); } return;
  }
  const url = inviteLink(raceUI.code), text = `¡Corre conmigo en Kart Destruction! Sala ${raceUI.code}`;
  try { if (navigator.share) { await navigator.share({ title: 'Kart Destruction', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' → ' + url); toast('Enlace copiado: pégalo en WhatsApp o donde quieras'); } catch (e) { toast(url); }
};
// invitar amigos a la sala: lista de amigos (los conectados primero) y se marca a quién mandarle el código
$('bLobbyFriends').onclick = () => { audio.play('open'); openInviteFriends(raceUI.code, 'carrera'); };
async function openInviteFriends(sala, tipo) {
  let d = $('invBox'); if (!d) { d = document.createElement('div'); d.id = 'invBox'; document.body.appendChild(d); }
  d.style.cssText = 'position:fixed;inset:0;z-index:72;display:flex;align-items:center;justify-content:center;background:rgba(6,9,26,.62);padding:10px';
  const shell = inner => { d.innerHTML = `<div style="background:#1c2450;border:2px solid #9fd0ff;border-radius:18px;padding:12px 14px;color:#fff;width:min(460px,95vw);max-height:90vh;display:flex;flex-direction:column;gap:8px;box-shadow:0 10px 40px rgba(0,0,0,.5)">
    <b style="font-size:19px;text-align:center">👥 Invitar a la sala <span style="color:#ffd27a;letter-spacing:2px">${sala}</span></b>${inner}</div>`; };
  const close = () => d.remove();
  if (!Cuenta.ok) { shell(`<div style="text-align:center">Para invitar amigos necesitas conexión y tu cuenta. Mientras tanto, pásales el código <b>${sala}</b>.</div><button class="btn small" id="invClose">Cerrar</button>`); $('invClose').onclick = close; return; }
  shell('<div style="text-align:center;opacity:.8">Buscando a tus amigos…</div>');
  const r = await amigosLista(); if (!d.isConnected) return;
  const L = (r && r.ok && r.amigos) || [], esc = x => String(x || '').replace(/[<>&"]/g, '');
  if (!L.length) { shell(`<div style="text-align:center">Todavía no tienes amigos agregados. Agrégalos en <b>Amigos y trofeos</b> con su nick o código, o pásales el código <b>${sala}</b>.</div><button class="btn small" id="invClose">Cerrar</button>`); $('invClose').onclick = close; return; }
  shell(`<div style="overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:6px;max-height:52vh">${L.map((A, k) => `<label style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.07);border-radius:12px;padding:6px 10px;cursor:pointer${A.enLinea ? '' : ';opacity:.55'}">
      <input type="checkbox" data-c="${esc(A.codigo)}"${A.enLinea ? ' checked' : ''} style="width:20px;height:20px">
      <img src="${avatarSrc(A.avatar)}" alt="" style="width:36px;height:36px;border-radius:50%;object-fit:cover">
      <span style="flex:1"><b>${esc(A.nick)}</b><br><small>${A.enLinea ? '<span style="color:#7aff9a">● En línea</span>' : 'Desconectado'}${A.sala ? ' · en una sala' : ''}</small></span></label>`).join('')}</div>
    <div class="msg" id="invMsg" style="min-height:18px;text-align:center;color:#ffd27a;font-size:13px"></div>
    <div class="row2"><button class="btn small" id="invSend">📨 Enviar invitación</button><button class="btn alt small" id="invClose">Cerrar</button></div>`);
  $('invClose').onclick = close;
  $('invSend').onclick = async () => {
    const sel = [...d.querySelectorAll('input[data-c]:checked')].map(x => x.dataset.c); if (!sel.length) { $('invMsg').textContent = 'Marca al menos a un amigo'; return; }
    $('invSend').disabled = true; $('invMsg').textContent = 'Enviando…';
    const rs = await Promise.all(sel.map(c => amigosInvitar(c, sala, tipo).catch(() => ({ ok: false }))));
    const n = rs.filter(x => x && x.ok).length; audio.play(n ? 'unlock' : 'powerFail');
    $('invMsg').textContent = n ? `✔ Invitación enviada a ${n} ${n === 1 ? 'amigo' : 'amigos'}. Les aparecerá en su juego.` : 'No se pudo enviar. Prueba otra vez.';
    if (n) setTimeout(close, 1800); else $('invSend').disabled = false; };
}
// invitaciones que me llegan: una tarjeta con «Unirme»
setInterval(async () => {
  if (!Cuenta.ok || document.hidden || race.active || derby.active || lobby.net || $('invCard')) return;
  const r = await invitaciones().catch(() => null); if (!r || !r.ok || !r.inv || !r.inv.length) return;
  const I = r.inv.sort((a, b) => b.t - a.t)[0], esc = x => String(x || '').replace(/[<>&"]/g, '');
  const c = document.createElement('div'); c.id = 'invCard';
  c.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:73;background:#1c2450;border:2px solid #ffd27a;border-radius:16px;padding:10px 14px;color:#fff;display:flex;align-items:center;gap:10px;box-shadow:0 8px 30px rgba(0,0,0,.5);max-width:94vw';
  c.innerHTML = `<img src="${avatarSrc(I.avatar)}" alt="" style="width:40px;height:40px;border-radius:50%"><span><b>${esc(I.nick)}</b> te invita a ${I.tipo === 'carrera' ? 'una carrera' : 'jugar'}<br><small>Sala ${esc(I.sala)}</small></span>
    <button class="btn small" id="invJoin">Unirme</button><button class="btn alt small" id="invNo">✕</button>`;
  document.body.appendChild(c); try { audio.play('unlock'); } catch (e) {}
  const t = setTimeout(() => c.remove(), 45000);
  $('invNo').onclick = () => { clearTimeout(t); c.remove(); };
  $('invJoin').onclick = () => { clearTimeout(t); c.remove(); audio.unlock();
    if (race.active || derby.active) { toast('Termina tu partida y entra con el código ' + I.sala); return; }
    if (state === 'play') { pause(); raceUI.from = 'pause'; } else if (state === 'title') raceUI.from = 'title';
    raceUI.code = I.sala; raceUI.mustExist = true; openLobby(); };
}, 15000);
$('bLobbyCopyCode').onclick = async () => { try { await navigator.clipboard.writeText(raceUI.code); toast('Código ' + raceUI.code + ' copiado'); } catch (e) { toast(raceUI.code); } };
// entrar a la sala de un amigo directo desde la pantalla de inicio (o con el enlace ?sala=CÓDIGO)
let pendingJoin = '';
const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
function joinFromTitle() {
  const code = cleanCode($('titleJoinCode').value);
  if (code.length < 3) { $('titleJoinHint').textContent = 'Escribe el código que te pasó tu amigo (letras y números).'; return; }
  pendingJoin = code; quickMode('join');
}
let pendingMust = true; // entrar con un código: la sala debe existir (la sala instantánea de CrazyGames sí se crea)
function joinRoom() {
  const sv = loadSave(); if (!sv) return; save = sv; storeOf(save); applyPartida(); applyHero();
  raceUI.mode = 'suelta'; raceUI.who = 'online'; raceUI.code = pendingJoin; raceUI.from = 'title'; raceUI.mustExist = pendingMust; pendingJoin = ''; pendingMust = true;
  if ($('raceCode')) $('raceCode').value = raceUI.code; openLobby();
}
$('bTitleJoin').onclick = () => { audio.unlock(); joinFromTitle(); };
$('titleJoinCode').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { audio.unlock(); joinFromTitle(); } };
$('titleJoinCode').onkeyup = e => e.stopPropagation();
$('titleJoinCode').oninput = e => { const c = cleanCode(e.target.value); if (e.target.value !== c) e.target.value = c; };
{ const q = (() => { try { return cleanCode(new URLSearchParams(location.search).get('sala')); } catch (e) { return ''; } })();
  if (q.length >= 3) { $('titleJoinCode').value = q; $('titleJoin').classList.add('invited'); $('titleJoinHint').innerHTML = `🤝 Te invitaron a la sala <b>${q}</b>: toca «Entrar a su sala»`; } }
// ---------- entrar con nick + PIN (otro dispositivo) ----------
$('bLoginHelp').onclick = () => { audio.unlock(); try { openReport(); setTimeout(() => { const t = document.querySelector('#rbTxt'); if (t && !t.value) t.value = 'Perdí mi partida. Mi nombre en el juego era: '; }, 50); } catch (e) {} };
function openLogin() { if (portal.name) return; audio.unlock(); $('loginMsg').textContent = ''; $('loginPin').value = ''; titlePanel('loginPanel'); }
$('bLogin').onclick = openLogin;
$('bLoginBack').onclick = () => titlePanel(null);
for (const id of ['loginNick', 'loginPin']) { $(id).onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('bLoginOk').click(); }; $(id).onkeyup = e => e.stopPropagation(); }
$('bLoginOk').onclick = async () => {
  const msg = $('loginMsg'), nick = $('loginNick').value.trim(), pin = $('loginPin').value.replace(/\D/g, '');
  { const cod = nick.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!pin && cod.length === 10 && /\d/.test(cod)) { msg.textContent = 'Trayendo tu partida…'; location.href = location.pathname + '?traspaso=' + cod; return; } } // código de recuperación escrito en el campo del nick
  if (nick.length < 3 || pin.length < 4) { msg.textContent = 'Escribe tu nick y tu PIN'; return; }
  msg.textContent = 'Buscando tu cuenta…'; $('bLoginOk').disabled = true;
  const r = await entrarConPin(nick, pin); $('bLoginOk').disabled = false;
  if (!r.ok) { msg.textContent = '✖ ' + (r.error || 'No se pudo entrar'); return; }
  const mine = listSaves().find(x => x.s.cta && x.s.cta.id === r.id), to = mine ? mine.n : freeSlot();
  if (!to) { msg.textContent = '✖ Ya tienes 5 partidas en este dispositivo: borra una y vuelve a entrar.'; return; }
  const D = r.datos && r.datos.v === 1 ? r.datos : newSave({ name: (r.nick || r.nombre || 'Jugador').slice(0, 16), difficulty: settings.difficulty || 'normal', custom: settings.custom || {} });
  const sv = { ...D, cta: { tok: r.tok, id: r.id }, sync: r.guardado || 0 };
  writeSlot(to, sv); setSlot(to); save = sv; storeOf(save); marcarSubido(save); applySlotLook && applySlotLook();
  audio.play('unlock'); toast(`✔ ¡Hola, ${r.nick || r.nombre}! Tu partida está aquí`); toastT = 5;
  if (KD) { refreshTitle(); titlePanel(null); kdMenu(); return; }
  refreshTitle(); titlePanel('hubPanel'); openHub();
};
$('hubPin').onclick = () => { audio.unlock(); openSocial('title', 'cuenta'); };
// ---------- dirección vieja (GitHub): aviso de mudanza que lleva todas las partidas ----------
if (/github\.io$/.test(location.hostname)) {
  const box = $('moveBox'), has = listSaves().length > 0; box.classList.remove('hidden');
  box.innerHTML = `🚚 <b>Kart Destruction se mudó</b> a una dirección nueva, más rápida.${has ? ' Toca abajo y tus partidas se van contigo.' : ''}<button class="btn small" id="bMove">${has ? 'Llevar mis partidas a la nueva dirección' : 'Ir a la nueva dirección'}</button>`;
  $('bMove').onclick = async () => {
    audio.unlock(); if (!has) { location.href = NEW_HOME; return; }
    $('bMove').disabled = true; $('bMove').textContent = 'Empacando tus partidas…';
    if (realSave() && state !== 'title') { writeSave(save); await nubeYa(true); }
    const ls = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^aethra_/.test(k)) ls[k] = localStorage.getItem(k); } } catch (e) {}
    const r = await subirTraspaso({ ls });
    if (!r.ok) { $('bMove').disabled = false; $('bMove').textContent = '✖ No se pudo (¿internet?). Tocar para reintentar'; return; }
    location.href = NEW_HOME + '#traspaso=' + r.cod;
  };
}
{ let n = null; try { n = sessionStorage.getItem('aethra_moved'); sessionStorage.removeItem('aethra_moved'); } catch (e) {}
  if (n !== null) setTimeout(() => { toast(+n ? `🚚 ¡Listo! Llegaron ${n} ${+n === 1 ? 'partida' : 'partidas'}: tócala en «Continuar»` : '🚚 Tus partidas ya estaban aquí'); toastT = 6; }, 1500); }
// ---------- clasificación general de carreras (todos los jugadores) ----------
let genData = null, genTab = 'semana';
function genRender() {
  const L = $('genList'), D = genData && genData[genTab], esc = x => String(x || '').replace(/[<>&"]/g, '');
  if (!D) { L.innerHTML = '<li>Cargando…</li>'; $('genMe').textContent = ''; return; }
  L.innerHTML = D.top.length ? D.top.map((r, i) => `<li class="${r.yo ? 'yo' : ''}"><span class="n">${i + 1}.º</span><span class="nm">${esc(r.nombre)}</span><span class="ex">${r.victorias} 🥇 · ${r.carreras} carr.</span><span class="pt">${r.pts}</span></li>`).join('') : '<li>Todavía nadie sumó puntos: ¡sé el primero!</li>';
  const me = D.yo; $('genMe').innerHTML = me ? `Tú: <b>${me.rank.toLocaleString('es')}.º</b> de ${D.total.toLocaleString('es')} · ${me.pts} pts · ${me.victorias} victorias · ${me.podios} podios en ${me.carreras} carreras` : (Cuenta.ok ? 'Corre una carrera para entrar en la clasificación.' : 'Conéctate a internet para aparecer en la clasificación.');
  if (genTab === 'semana' && genData.semanaFin) { const h = Math.max(0, Math.round((genData.semanaFin - Date.now()) / 3600000)); $('genMe').innerHTML += `<br><small>La semana se reinicia en ${h >= 24 ? Math.round(h / 24) + ' días' : h + ' h'} (lunes).</small>`; }
}
async function openGeneral() {
  audio.unlock(); genData = null; $('genPanel').classList.remove('hidden'); genRender();
  const r = await generalTabla(25); if ($('genPanel').classList.contains('hidden')) return;
  if (!r.ok) { $('genList').innerHTML = '<li>No se pudo cargar (¿sin conexión?).</li>'; return; }
  genData = r; genRender();
}
$('bGenClose').onclick = () => { audio.play('uiBack'); $('genPanel').classList.add('hidden'); };
for (const b of document.querySelectorAll('#genTabs .tab')) b.onclick = () => { genTab = b.dataset.g; for (const x of document.querySelectorAll('#genTabs .tab')) x.classList.toggle('sel', x === b); genRender(); };
$('bRaceGen').onclick = () => { if (save) syncCuenta().finally(openGeneral); else openGeneral(); };
function closeLobby() { portal.hideInvite(); setSala(null); clearInterval(lobby.timer); if (lobby.net) { try { lobby.net.close(); } catch (e) {} } lobby.net = null; lobby.known = null; $('raceLobby').classList.add('hidden'); }
$('bLobbyLeave').onclick = () => { closeLobby(); $('raceMenu').classList.remove('hidden'); refreshRaceMenu(); };
function backToLobby() { // después de una carrera en línea
  const keep = lobby.net; leaveRace(true);
  if (!keep) return; portal.roomJoinable(true);
  if (raceUI.from === 'pause') { pause(); }
  showLobby();
}
function leaveRace(keepNet) {
  if (derby.active) { derby.exit(); player.mesh.visible = true; player.shadow.visible = true; applyPartida(); applyHero();
    if (raceUI.from === 'title') { state = 'title'; zone = null; music.play('title'); showOverlay('title'); if (KD) kdAfterLeave(); else openHub(); } else { state = 'play'; enterZone(save.zone, save.checkpoint); }
    return; }
  if (!race.active) return;
  if (keepNet !== true && race.net) closeLobby();
  race.exit(); player.mesh.visible = true; player.shadow.visible = true;
  applyPartida(); applyHero();
  if (raceUI.from === 'title') { state = 'title'; zone = null; music.play('title'); showOverlay('title'); if (KD) kdAfterLeave(); else openHub(); }
  else { state = 'play'; enterZone(save.zone, save.checkpoint); }
}
$('raceBtnPause').onclick = () => derby.active ? derby.togglePause() : race.togglePause();
$('bRaceResume').onclick = () => derby.active ? derby.togglePause() : race.togglePause();
$('bRaceLeave').onclick = () => leaveRace();
$('bRaceEndLeave').onclick = () => leaveRace();
$('bRaceErrExit').onclick = () => { $('raceErr').classList.add('hidden'); try { leaveRace(); } catch (e) { location.reload(); } };
$('bRaceErrHide').onclick = () => $('raceErr').classList.add('hidden');
$('bRaceAgain').onclick = () => {
  if (derby.active) { derby.again(); return; }
  if (race.net) { backToLobby(); return; }
  const cup = race.opts && race.opts.cup, duel = race.opts && race.opts.duel;
  if (duel) { const N = duel.next && race.me.place === 1 && DUELS.find(d => d.id === duel.next); if (N) { const o = race.opts; race.exit(true); startDuel(N); void o; } else race.again(); return; }
  if (!cup) { if (race.opts && race.opts.event && !fuelAgain()) return; race.again(); return; }
  if (race.phase === 'podium') { raceChangeTrack(); return; } // terminar: vuelve al menú de Carreras
  if (cup.round + 1 < cup.tracks.length) { cup.round++; race.next(cup.tracks[cup.round]); return; }
  cupFinish(cup);
};
function cupFinish(cup) {
  const st = race.cupStandings(), place = st.findIndex(x => x.id === 'me') + 1, rew = cup.reward[place - 1] || 40;
  race.showPodium();
  addEcos(rew); if (place <= 3) setTimeout(() => addGems(GEM_EARN.copa[place - 1], 'copa'), 1500);
  let gift = place === 1 ? addPacks(2) : place <= 3 ? addPacks(1) : ''; if (cup.hotrod && place === 1) { const G = garageOf(save), H = ['oxido', 'llamarada', 'menta'].find(k => !G.owned.includes(k));
    if (H) { G.owned.push(H); gift += `<div class="raceUnl">🎁 ¡Te ganaste un hot rod: <b>${kartById(H).name}</b>! Ya está en tu Taller.</div>`; } else { addEcos(400); gift += '<div class="raceUnl">🎁 Ya tienes todos los hot rods: +400 Monedas extra</div>'; } } // las Gemas jugando tienen tope por día
  const r = (save.race = save.race || {}); r.cups = r.cups || {}; if (!r.cups[cup.id] || place < r.cups[cup.id]) r.cups[cup.id] = place;
  trophiesOf(save); writeSave(save); const newT = place <= 3;
  if (newT) awardCup(cup, cup.event ? 'torneo' : cup.id, place).then(T => { const el = document.getElementById('cupTro'); if (el) el.innerHTML = T ? `🏆 Nuevo trofeo en tu vitrina: ${trophyLabel(T)}${T.l ? ' (sin conexión: queda solo en este dispositivo)' : ''}` : '🏆 No se pudo entregar el trofeo'; });
  const champ = st[0], dl = cup.event ? 'del ' + cup.event.name.replace(/[<>&]/g, '') : 'de la ' + cup.name;
  $('raceEndTitle').innerHTML = place === 1 ? `🥇 ¡Campeón ${dl}!` : place <= 3 ? `${place === 2 ? '🥈' : '🥉'} ¡${place}.º lugar ${dl}!` : `${place}.º lugar ${dl}`;
  $('raceEndSub').innerHTML = `${place <= 3 ? '¡Subiste al podio! ' : `Ganó ${champ.name.replace(/[<>&]/g, '')}. `}Premio: +${rew} Monedas${cup.event ? ' · enviando tu resultado al torneo…' : ''}${gift}${newT ? '<div class="raceUnl" id="cupTro">🏆 Entregando tu trofeo…</div>' : ''}`;
  $('raceEndList').innerHTML = st.map((x, k) => `<li class="${x.id === 'me' ? 'me' : ''}"><b>${k < 3 ? ['🥇', '🥈', '🥉'][k] : (k + 1) + '.º'}</b> <span>${x.name.replace(/[<>&]/g, '')}</span> <em>${x.pts} pts</em></li>`).join('');
  $('bRaceAgain').innerHTML = '✔ Terminar';
  setTimeout(() => $('raceEnd').classList.remove('hidden'), 4500); setTimeout(() => maybeAskOpinion('copa'), 16000);
  if (cup.event) torSubmit(cup, place).then(res => {
    $('raceEndSub').innerHTML = `${place <= 3 ? '¡Subiste al podio! ' : ''}Premio: +${rew} Monedas · ` + (res && res.ok ? `Torneo: <b>${res.rank}.º general</b>${res.rankZona ? ` · ${res.rankZona}.º en ${String(res.zonaNombre || '').replace(/[<>&]/g, '')}` : ''}${res.mejor ? ' · ¡nuevo mejor resultado!' : ' (tu mejor sigue siendo el anterior)'}` : 'no se pudo enviar al torneo (sin conexión)');
  });
}
// otra carrera de evento: gasta 1 bidón (si no alcanza, la ventana de gasolina; al tenerlo, arranca sola)
function fuelAgain() {
  if (!save || isAutoMode()) return true; const cost = fuelCost('evento');
  if (spendFuel(save, cost)) { writeSave(save); return true; }
  audio.play('powerFail'); openFuelPanel(save, cost, { onReady: () => $('bRaceAgain').onclick(), save: () => writeSave(save), audio, toast,
    spendGems: n => { if (gemsOf(save) < n) return false; save.gemas = gemsOf(save) - n; return true; } });
  return false;
}
// la pista que sigue (entre las que ya tiene abiertas), para encadenar carreras sin pasar por el menú
function trackOpenFor(sv, TT) { return !(TT.lvl && (!sv || lvOf(sv).lv < TT.lvl)) && !(TT.lock && !retoOk(sv, TT.lock)); }
function nextOpenTrack(cur) {
  const ids = Object.keys(TRACKS).filter(id => !TRACKS[id].hidden && trackOpenFor(save, TRACKS[id])); if (!ids.length) return cur;
  const i = ids.indexOf(cur); return ids[(i + 1) % ids.length];
}
$('bRaceNext').onclick = () => {
  const id = $('bRaceNext').dataset.track; if (!id || race.net || !race.active) return;
  stats.next($('bRaceNext').dataset.auto === '1'); delete $('bRaceNext').dataset.auto;
  audio.play('uiMove'); raceUI.track = id; if (raceUI.laps < 3 || (race.opts && race.opts.tuto)) raceUI.laps = 3;
  const o = { track: id, laps: raceUI.laps, rivals: raceUI.rivals, from: raceUI.from };
  race.exit(true); race.start(o);
};
$('bRaceRestart').onclick = () => { if (derby.active) { derby.again(); return; } race.paused = false; race.again(); };
// cambiar de pista: vuelve al menú de Carreras (en línea, a la sala: allí el anfitrión elige)
function raceChangeTrack() {
  if (race.net) { backToLobby(); return; }
  const from = raceUI.from; leaveRace();
  if (from === 'pause') { pause(); openRace('pause'); } else openRace('title');
}
function raceToMenu() { // al menú principal del juego (en Kart Destruction: la portada con START)
  const from = raceUI.from; raceUI.from = 'title'; raceUI.toTitle = true; leaveRace(); raceUI.from = from; raceUI.toTitle = false;
}
// al salir de una carrera o una partida: al menú de carreras, o a la portada si se pidió «Menú principal»
function kdAfterLeave() { if (raceUI.toTitle) { raceUI.toTitle = false; $('raceMenu').classList.add('hidden'); titlePanel(null); showOverlay('title'); } else kdMenu(); }
// en Kart Destruction «Salir de la carrera» hacía lo mismo que «Cambiar pista»: se quita para no repetir
if (KD) { $('bRaceEndLeave').classList.add('hidden'); $('bRaceLeave').classList.add('hidden'); }
$('bRaceTrack').onclick = raceChangeTrack; $('bRaceTrack2').onclick = raceChangeTrack;
$('bRaceMenu').onclick = raceToMenu; $('bRaceMenu2').onclick = raceToMenu;
$('bRacePauseMenu').onclick = () => { if (challenge) { toast('Termina o sal del desafío antes de ir a las Carreras'); return; } openRace('pause'); };
$('bHubRace').onclick = () => { audio.unlock(); openRace('title'); };
// modos directos desde la pantalla de inicio: usan tu última partida; si no hay ninguna, solo piden un nombre
function quickMode(mode) {
  audio.unlock(); music.init();
  if (!loadSave()) { const first = listSaves()[0]; if (first) { setSlot(first.n); applySlotLook && applySlotLook(); } }
  if (KD && !loadSave()) { kdFirstRun(); return; }
  if (!loadSave()) { nueva.quick = mode; $('namePanel').querySelector('.stepTag').textContent = 'Solo tu nombre y a jugar'; $('nickInput').value = ''; $('nameMsg').textContent = ''; titlePanel('namePanel'); return; }
  if (mode === 'race') { raceUI.mode = raceUI.mode === 'derby' ? 'suelta' : raceUI.mode; openRace('title'); }
  else if (mode === 'derby') { raceUI.mode = 'derby'; openRace('title'); }
  else if (mode === 'arena') openArena('title');
  else if (mode === 'amigos') openSocial('title', 'amigos');
  else if (mode === 'join') joinRoom();
}
// probar un kart sin tenerlo (después de un anuncio): una carrera suelta en la última pista elegida
function kdTrial(kid) {
  $('bTallBack').click();
  if (!$('raceMenu') || $('raceMenu').classList.contains('hidden')) openRace('title');
  Object.assign(raceUI, { mode: 'suelta', who: 'cpu', trial: kid });
  setTimeout(() => $('bRaceGo').onclick(), 50);
}
// Kart Destruction, primera vez: sin pedir nombre (uno automático, se cambia en Ajustes) y directo a una carrera corta y fácil
function kdFirstRun() {
  const slot = freeSlot() || 1, nm = (LANG === 'es' ? 'Piloto ' : 'Driver ') + (1000 + Math.floor(Math.random() * 9000));
  const sv = newSave({ name: nm, difficulty: 'normal', custom: settings.custom || null }); storeOf(sv); sv.logros = { got: {}, n: {} }; sv.kdTuto = 1; sv.menuProg = 1; // menú progresivo: se va abriendo al subir de nivel
  setSlot(slot); writeSlot(slot, sv); refreshTitle();
  if (ARENA) { Object.assign(raceUI, { mode: 'derby', dWho: 'cpu', dBots: 5 }); openRace('title'); $('bRaceGo').onclick(); return; } // Mohawk Speedway: la primera vez, directo a una partida en la arena
  Object.assign(raceUI, { mode: 'suelta', who: 'cpu', track: 'puerto', laps: 2, rivals: 4, tuto: true });
  openRace('title'); $('bRaceGo').onclick();
}
// Kart Destruction: START abre el menú de carreras/destrucción; al terminar una carrera se vuelve a ese menú
function kdMenu() { titlePanel(null); quickMode(ARENA || raceUI.mode === 'derby' ? 'derby' : 'race'); }
$('bKdStart').onclick = () => { stats.startTap(); audio.unlock(); music.init(); music.play('title'); kdMenu(); if (charLib) { (charLib.onHD = charLib.onHD || []).push(() => { if (!$('taller').classList.contains('hidden') && showroom && /:esperando/.test(showroom.key || '')) { const D = DRIVERS.find(d => showroom.key.includes(':' + d.id + ':esperando')); if (!D || lookReady(charLib, driverLook(save, D.id))) { showroom.key = ''; buildTaller(); } } }); /* solo si el taller estaba esperando a ese piloto */ addHDChars(charLib).catch(() => {}); } /* pilotos HD: se bajan ya con el menú abierto */ };
$('bSetLogin').onclick = () => { const f = kdSetFrom; $('bSettingsBack').click(); if (f === 'raceMenu') $('bRaceBack').click(); openLogin(); };
$('sName').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); }; $('sName').onkeyup = e => e.stopPropagation();
$('sName').onchange = () => { const sv = save || loadSave(), el = $('sName'), msg = $('sNameMsg'), nm = el.value.trim().replace(/\s+/g, ' ').slice(0, 16);
  if (!sv) return; if (!nm) { el.value = sv.name || ''; return; }
  if (isBad(nm)) { msg.textContent = 'Ese nombre no está permitido. Prueba con otro.'; el.value = sv.name || ''; return; }
  sv.name = nm; save = sv; writeSave(sv); msg.textContent = '✔ Guardado'; audio.play('uiMove'); };
if (window.__kdNoSave) setTimeout(() => { toast('⚠ Este navegador no deja guardar: tu progreso se perderá al cerrar el juego'); toastT = 6; }, 1500);
// portal (Poki): pausa publicitaria antes de cada carrera o ronda contra la CPU (en línea no: el semáforo es para todos)
music.gate = audio.gate = portal.afterFirstPlay();
portal.init({ mute: on => { if (on) { audio.volume = 0; music.setVolume(0); } else applySettings(); } }).then(() => { // CrazyGames dice qué equipo es: controles táctiles solo en teléfonos y tabletas
  const dv = portal.device(); if (!dv) return; input.isTouch = dv !== 'desktop'; document.body.classList.toggle('touch', input.isTouch); }).catch(() => {});
// CrazyGames: si entraste con un enlace de invitación vas directo a esa sala; si llegaste desde su página de multijugador («al instante»), se abre una sala privada nueva
function portalJoin(code, create = false) {
  audio.unlock(); music.init(); pendingJoin = code; pendingMust = !create;
  if (!loadSave()) { const first = listSaves()[0]; if (first) { setSlot(first.n); applySlotLook && applySlotLook(); } }
  if (!loadSave()) { const slot = freeSlot() || 1, nm = (LANG === 'es' ? 'Piloto ' : 'Driver ') + (1000 + Math.floor(Math.random() * 9000));
    const sv = newSave({ name: nm, difficulty: 'normal', custom: settings.custom || null }); storeOf(sv); sv.logros = { got: {}, n: {} }; sv.menuProg = 1; setSlot(slot); writeSlot(slot, sv); refreshTitle(); }
  titlePanel(null); joinRoom();
}
if (portal.name) { const charsP = new Promise(res => { const t = setInterval(() => { if (charsReady) { clearInterval(t); res(); } }, 200); });
  Promise.all([portal.ready(), charsP]).then(() => { try {
    if (ARENA) return; // Mohawk Speedway no tiene salas online
    const r = cleanCode(portal.inviteRoom());
    if (r.length >= 3) portalJoin(r); else if (portal.instantMP()) portalJoin(randomCode(), true);
    portal.onJoinRoom(code => { const c = cleanCode(code); if (c.length < 3 || (lobby.net && raceUI.code === c)) return; /* invitación aceptada con el juego abierto: se deja lo que estaba y se entra a esa sala */
      if (state === 'derby' || state === 'arena') { toast(LANG === 'es' ? `Te invitaron a la sala ${c}: termina la ronda y vuelve a abrir la invitación` : `You were invited to room ${c}: finish the round and open the invite again`); return; }
      if (lobby.net) closeLobby(); if (race.active) leaveRace(true); portalJoin(c); });
  } catch (e) { console.warn('invitación', e); } }); }
if (ARENA) derby.ARENA = true; stats.init(ARENA ? derby : race); // estadísticas anónimas de la primera carrera y de la sesión (stats.js)
let lastBreak = 0, racesStarted = 0; // pausa publicitaria: nunca antes de la primera carrera, y como mucho una cada 3 minutos
for (const G of [race, derby]) { const st = G.start.bind(G); G.start = o => { racesStarted++; if (!portal.name || (o && (o.online || o.net)) || racesStarted <= 1 || performance.now() - lastBreak < 180000) return st(o); lastBreak = performance.now(); portal.breakThen(() => st(o)); }; }
// Ajustes desde la portada y el menú (sin entrar a una carrera)
let kdSetFrom = null;
function kdSettings(from) { kdSetFrom = from; $('sChat').checked = settings.chat !== false; $('sChatRow').classList.toggle('hidden', portal.chatOff()); $('sName').value = (save && save.name) || ((loadSave() || {}).name) || ''; $('sNameMsg').textContent = ''; $('bSetLogin').classList.toggle('hidden', !from); $('pauseTitle').textContent = '⚙️ Ajustes'; $(from).classList.add('hidden'); $('pause').classList.remove('hidden'); showPausePanel('settings'); audio.play('open'); }
$('bKdSet').onclick = () => { audio.unlock(); kdSettings('title'); };
$('bRaceSet').onclick = () => kdSettings('raceMenu');
// política de privacidad dentro del juego (la misma página que privacy.html, en el idioma elegido)
$('bPrivacy').onclick = async () => {
  audio.play('open'); const box = $('privacyBox'); box.textContent = '…'; $('privacyOv').classList.remove('hidden');
  try { const html = await (await fetch('privacy.html')).text(), doc = new DOMParser().parseFromString(html, 'text/html'), parts = doc.getElementById('pp').innerHTML.split('<hr>');
    box.innerHTML = LANG === 'es' ? parts[1] : parts[0]; box.scrollTop = 0; } catch (e) { box.textContent = 'Kart Destruction · Privacy Policy: privacy.html'; }
};
$('bPrivacyBack').onclick = () => $('privacyOv').classList.add('hidden');
$('bKdLang').textContent = LANG === 'en' ? '🌐 Español' : '🌐 English'; $('bKdLang').onclick = () => setLang(LANG === 'en' ? 'es' : 'en');
$('sLang').value = LANG; $('sLang').onchange = e => setLang(e.target.value);
if (!window.__POKI_BUILD && !window.__CG_BUILD) window.__kdHD = () => charLib && addHDChars(charLib); // pruebas
$('bTRace').onclick = () => quickMode('race');
$('bTDerby').onclick = () => quickMode('derby');
$('bTArena').onclick = () => quickMode('arena');
$('bTAmigos').onclick = () => quickMode('amigos');
// amigos y vitrina a la vista: desde la partida (inicio) y desde la pausa
function openSocial(from, tab) {
  if (from === 'title') { const sv = loadSave(); if (!sv) return; save = sv; storeOf(save); applyPartida(); }
  if (!save) { toast('Crea o carga una partida primero'); return; }
  vitUI.tab = tab; openVitrina(from);
}
$('bHubAmigos').onclick = () => { audio.unlock(); openSocial('title', 'amigos'); };
$('bHubVit').onclick = () => { audio.unlock(); openSocial('title', 'trofeos'); };
$('bPauseAmigos').onclick = () => openSocial('pause', 'amigos');
$('bPauseVit').onclick = () => openSocial('pause', 'trofeos');

// ajustar la vista al tamaño real de la pantalla. En iPhone (sobre todo dentro de otras apps) al girar el aviso de
// "resize" puede llegar tarde o con medidas viejas, y el juego quedaba dibujado en un pedazo: se revisa también en cada cuadro.
const viewSize = () => { const de = document.documentElement, vv = window.visualViewport;
  return [Math.round(Math.max(innerWidth || 0, de.clientWidth || 0, vv ? vv.width : 0)) || 1, Math.round(Math.max(innerHeight || 0, de.clientHeight || 0, vv ? vv.height : 0)) || 1]; };
let fitW = 0, fitH = 0;
function fitView(force) {
  const [w, h] = viewSize(); if (!force && w === fitW && h === fitH) return; fitW = w; fitH = h;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h); if (composer) composer.setSize(w, h);
  const cs = renderer.domElement.style; cs.width = '100vw'; cs.height = '100dvh';
}
window.__fitView = fitView;
{ const busyNow = () => (state === 'race' && race.active && race.phase !== 'end') || (state === 'derby' && derby.active && !derby.over) || state === 'arena'; let fp = !portal.name; portal.afterFirstPlay().then(() => { fp = true; }); setLoadBusy(busyNow); setHDBusy(() => busyNow() || !fp); } /* pilotos HD que no corren: en un portal esperan a la primera carrera */
// cuadros muy lentos: se anota qué se estaba cargando, para encontrar la causa en los avisos
let slowN = 0;
addEventListener('resize', () => fitView(true));
addEventListener('orientationchange', () => { for (const t of [100, 350, 800, 1500]) setTimeout(() => fitView(true), t); });
if (window.visualViewport) visualViewport.addEventListener('resize', () => fitView());
document.addEventListener('fullscreenchange', () => setTimeout(() => fitView(true), 120));

initNavidad(settings);
frame();

// --- que el juego no se quede «colgado» al pausar, girar el teléfono o volver de otra app ---
// 1) si el bucle de dibujo dejó de correr (el iPhone a veces lo corta al girar o al volver), se vuelve a arrancar
setInterval(() => { if (document.hidden || !frame.t || performance.now() - frame.t < 1500) return;
  crumb('bucle detenido: se reinicia'); reportError('cuelgue:' + state, new Error('el dibujo se detuvo ' + Math.round(performance.now() - frame.t) + ' ms'));
  try { cancelAnimationFrame(frame.raf); } catch (e) {} clock.getDelta(); frame.raf = requestAnimationFrame(frame); }, 1000);
// 2) dedos «pegados», página corrida o botones marcados como apretados: se limpia todo
let giroInf = 0;
function unstick() {
  const vv = window.visualViewport, off = (scrollX || scrollY || (vv && (Math.abs(vv.scale - 1) > 0.01 || vv.offsetLeft || vv.offsetTop)));
  if (off) { /* el iPhone dejó la página corrida o con zoom tras girar: se reinicia la vista (truco: reescribir el viewport) */
    try { const m = document.querySelector('meta[name=viewport]'), c = m.content; m.content = c + ', minimum-scale=1'; setTimeout(() => { m.content = c; }, 30); } catch (e) {}
    if (giroInf++ < 2) reportError('giro:' + state, new Error(JSON.stringify({ sx: scrollX, sy: scrollY, vs: vv && +vv.scale.toFixed(3), vx: vv && vv.offsetLeft, vy: vv && vv.offsetTop, vw: vv && vv.width, vh: vv && vv.height, iw: innerWidth, ih: innerHeight, cw: document.documentElement.clientWidth, ch: document.documentElement.clientHeight }))); }
  try { if (scrollX || scrollY) scrollTo(0, 0); document.documentElement.scrollTop = document.body.scrollTop = 0; } catch (e) {}
  try { if (input.resetTouch) input.resetTouch(); if (input._held) input._held.clear(); } catch (e) {}
  for (const g of [derby, race]) if (g) { g.tDrift = g.tBrake = false; }
  document.querySelectorAll('.tbtn.on, .rtb.on').forEach(el => el.classList.remove('on'));
  try { const ac = audio.ctx; if (ac && ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); } catch (e) {} /* el iPhone deja el sonido «interrumpido» */
  if (!document.hidden) try { music.resume(); } catch (e) {}
  fitView(true); clock.getDelta();
}
// 3) si el juego queda en segundo plano o se gira a vertical en plena partida, se pausa solo (fuera de línea)
function autoPause() {
  try {
    if (state === 'derby' && derby.active && !derby.over && !derby.paused && !derby.net && !derby.replay) derby.togglePause();
    else if (state === 'race' && race.active && !race.paused && !race.net && race.phase === 'race') race.togglePause();
    else if (state === 'arena' && arena.active && !arena.paused && !arena.net && $('arenaPauseBox').classList.contains('hidden')) arena.togglePause();
    else if (state === 'play') pause();
  } catch (e) {}
}
const portrait = matchMedia('(orientation: portrait)');
const onRot = () => { if (portrait.matches && document.body.classList.contains('touch')) autoPause(); for (const t of [60, 400, 1000]) setTimeout(unstick, t); };
if (portrait.addEventListener) portrait.addEventListener('change', onRot); else if (portrait.addListener) portrait.addListener(onRot);
addEventListener('orientationchange', onRot);
document.addEventListener('visibilitychange', () => { crumb('visible:' + document.visibilityState + ' ' + state); if (document.hidden) autoPause(); else for (const t of [60, 500]) setTimeout(unstick, t); });
addEventListener('pageshow', () => setTimeout(unstick, 60));
// el iPhone solo deja volver a sonar tras un toque: el primer toque después de volver reanuda sonido y música
addEventListener('touchend', () => { try { const ac = audio.ctx; if (ac && ac.state !== 'running') ac.resume().catch(() => {}); music.resume(); } catch (e) {} }, { capture: true, passive: true });
if (window.visualViewport) { let vt = 0; const vq = () => { clearTimeout(vt); vt = setTimeout(unstick, 150); }; visualViewport.addEventListener('scroll', vq); visualViewport.addEventListener('resize', vq); }
addEventListener('focus', () => setTimeout(unstick, 60));

// ---------- proteger el progreso: nick + PIN en el momento justo ----------
let prBox = null;
const prState = () => { try { return JSON.parse(localStorage.getItem('aethra_protect') || '{}'); } catch (e) { return {}; } };
function maybeProtect(reason, force = false) { /* devuelve true si mostró la tarjeta */
  try {
    if (portal.name || !Cuenta.ok || Cuenta.tienePin || !save || (prBox && !prBox.classList.contains('hidden'))) return false;
    const st = prState(); if (!force && (protectSec < 150 || (st.later && Date.now() - st.later < 15 * 60000))) return false;
    showProtect(reason); return true;
  } catch (e) { return false; }
}
function showProtect(reason) {
  if (!prBox) {
    prBox = document.createElement('div'); prBox.id = 'prBox'; prBox.className = 'hidden'; document.body.appendChild(prBox);
    const css = document.createElement('style'); css.textContent = `#prBox{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(6,9,26,.6);padding:12px}#prBox.hidden{display:none}
#prBox .prIn{background:#1c2450;border:2px solid #ffd27a;border-radius:18px;padding:14px 18px;color:#fff;width:min(420px,94vw);max-height:92vh;overflow-y:auto;overflow-x:hidden;box-shadow:0 10px 40px rgba(0,0,0,.5);text-align:center}
#prBox .prIn b.t{font-size:20px;display:block;margin-bottom:4px}#prBox input{width:100%;box-sizing:border-box;margin:5px 0;padding:9px 10px;border-radius:10px;border:none;font:inherit;font-size:17px;text-align:center}
#prBox .prMsg{min-height:18px;font-size:13px;color:#ffd27a;margin:4px 0}#prBox small{opacity:.8}`;
    document.head.appendChild(css);
  }
  const esc = x => String(x || '').replace(/[<>&"]/g, '');
  prBox.innerHTML = `<div class="prIn"><b class="t">🔒 Protege tu progreso</b><small>${reason === 'borrar' ? 'Esta partida no tiene PIN: si la borras, no se podrá recuperar.' : 'Si se borra el juego o cambias de teléfono, con tu nick y tu PIN recuperas todo en segundos.'}</small>
    ${Cuenta.nick ? `<div style="margin-top:8px">Tu nick: <b>${esc(Cuenta.nick)}</b></div>` : `<input id="prNick" maxlength="16" placeholder="Elige tu nick" autocomplete="off" value="${esc((save && save.name) || '')}">`}
    <input id="prPin" type="password" inputmode="numeric" maxlength="8" placeholder="PIN (4 a 8 números)" autocomplete="new-password">
    <div class="prMsg" id="prMsg"></div><small>Anótalo o pídele a un adulto que lo guarde.</small>
    <div class="row2" style="margin-top:10px"><button class="btn small" id="prOk">Guardar</button><button class="btn alt small" id="prLater">Ahora no</button></div></div>`;
  for (const id of ['prNick', 'prPin']) { const el = prBox.querySelector('#' + id); if (el) { el.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') prBox.querySelector('#prOk').click(); }; el.onkeyup = e => e.stopPropagation(); } }
  prBox.querySelector('#prLater').onclick = () => { const st = prState(); st.later = Date.now(); st.n = (st.n || 0) + 1; localStorage.setItem('aethra_protect', JSON.stringify(st)); prBox.classList.add('hidden'); };
  prBox.querySelector('#prOk').onclick = async () => {
    const msg = prBox.querySelector('#prMsg'), pin = prBox.querySelector('#prPin').value.replace(/\D/g, '');
    if (pin.length < 4 || pin.length > 8) { msg.textContent = 'El PIN debe tener de 4 a 8 números'; return; }
    if (!Cuenta.nick) { const n = (prBox.querySelector('#prNick').value || '').trim(); if (n.length < 3) { msg.textContent = 'El nick debe tener al menos 3 letras'; return; }
      msg.textContent = 'Guardando tu nick…'; const r = await setNick(n); if (!r.ok) { msg.textContent = (r.error || 'Ese nick no se pudo usar') + '. Prueba con otro.'; return; } Cuenta.nick = r.nick; }
    msg.textContent = 'Guardando tu PIN…'; const r = await crearPin(pin); if (!r.ok) { msg.textContent = r.error || 'No se pudo guardar'; return; }
    try { audio.play('unlock'); } catch (e) {} prBox.querySelector('.prIn').innerHTML = `<b class="t">✔ ¡Progreso protegido!</b><div>Para entrar en otro lado: <b>🔑 Tengo cuenta</b> → <b>${esc(Cuenta.nick)}</b> y tu PIN.</div>`;
    setTimeout(() => prBox.classList.add('hidden'), 3500); try { updPinHint(); } catch (e) {} };
  prBox.classList.remove('hidden'); crumb('proteger:' + reason);
}
setInterval(() => { if (state === 'title' || (state === 'play' && document.querySelector('#pause:not(.hidden), .overlay#pause:not(.hidden)'))) maybeProtect('menu'); }, 20000);
window.__showProtect = showProtect;
// teléfono sin partidas que toca «Nueva partida»: primero preguntar si ya jugó antes (así no empieza de cero por error)
function askPlayedBefore() {
  let d = $('askBefore'); if (!d) { d = document.createElement('div'); d.id = 'askBefore'; document.body.appendChild(d); }
  d.innerHTML = `<div class="prIn" style="background:#1c2450;border:2px solid #9fd0ff;border-radius:18px;padding:16px 18px;color:#fff;width:min(440px,94vw);text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.5)">
    <b style="font-size:20px">¿Ya jugaste antes?</b><div style="margin:8px 0 12px">Si jugaste en otro teléfono o borraste el juego, entra con tu <b>nick y PIN</b> para recuperar tu partida.</div>
    <div class="row2"><button class="btn small" id="abYes">🔑 Sí, recuperar</button><button class="btn alt small" id="abNo">No, es mi primera vez</button></div></div>`;
  d.style.cssText = 'position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(6,9,26,.6);padding:12px';
  $('abYes').onclick = () => { d.remove(); openLogin(); };
  $('abNo').onclick = () => { d.remove(); $('bNew').dataset.asked = '1'; $('bNew').click(); };
}

// gancho para pruebas automáticas
// step(n): avanza n pasos de 1/60 s sin depender de la velocidad de dibujo (para pruebas en máquinas lentas)
if (!window.__POKI_BUILD && !window.__CG_BUILD) window.__aethra = { // ganchos de prueba (no van en el build de Poki)
  charShot: (lookName, W = 600, H = 600, closed = 0) => { // foto de frente del personaje en su pose de reposo (para ubicar ojos)
    window.__lidDbg = []; const ch = createCharacter(charLib, lookName); if (closed) blinkTick(ch, 0, closed); const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2)); const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(0, 2, 5); sc.add(dl); sc.add(ch.root); ch.root.updateMatrixWorld(true);
    const hb = new THREE.Box3(); const hp = ch.bones.head.getWorldPosition(new THREE.Vector3()); const bb = new THREE.Box3().setFromObject(ch.root); const top = bb.max.y, y0 = hp.y - 0.05 * (top - bb.min.y);
    const hh = top - y0, cx = (bb.min.x + bb.max.x) / 2; const cam = new THREE.OrthographicCamera(-hh / 2, hh / 2, top, y0, 0.1, 20); cam.position.set(cx, 0, -5); cam.lookAt(cx, 0, 0); cam.updateProjectionMatrix(); // de frente: el personaje mira a -z (en la foto, la derecha es -x)
    const R = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true }); R.setSize(W, H); R.outputColorSpace = THREE.SRGBColorSpace; R.setClearColor(0x8899bb); R.render(sc, cam);
    const hw = new THREE.Matrix4().copy(ch.bones.head.matrixWorld); const url = R.domElement.toDataURL('image/png'); R.dispose();
    return { url, box: [cx - hh / 2, cx + hh / 2, y0, top], head: hp.toArray(), hm: hw.toArray(), id: ch.modelId, lids: window.__lidErr || (ch.lids ? ch.lids.length : 0), mat: (() => { let r = null; ch.model.traverse(o => { if (!r && o.isMesh) { const m = o.material; r = { type: m.type, vc: m.vertexColors, hasColAttr: !!o.geometry.attributes.color, col: m.color && m.color.getHexString(), em: m.emissive && m.emissive.getHexString(), emMap: !!m.emissiveMap, ao: !!m.aoMap, rough: m.roughness, metal: m.metalness, nmap: !!m.normalMap, cs: m.map && m.map.colorSpace, ch: m.map && m.map.channel, uvs: Object.keys(o.geometry.attributes) }; } }); return r; })() };
  },
  kartThumb: (id, parts, dir = [0.95, 0.35, 0.9], o = {}) => new Promise(res => { window.__noPre = true; const im = document.createElement('img'); const go = () => thumbInto(im, 'dbg:' + id + ':' + JSON.stringify(parts) + Math.random(), () => { const k = makeKart(id, window.__thPaint ?? null, undefined, parts).kart; if (o.spin != null || o.hideSpin || o.steer) for (const w of k.userData.spin || []) { w.children[0].rotation.x = o.spin || 0; if (o.steer && w.userData.front) w.rotation.y = o.steer; if (o.hideSpin) w.visible = false; } if (o.drv) try { const ch = seatDriver(k, charLib, driverLook(save, o.drv), true), rg = rigWheel(ch, k, k.userData.wheel); if (o.pose) { k.updateMatrixWorld(true); poseDriver(ch, rg, o.pose); } } catch (e) { console.warn(e); } return k; }, { dir, zoom: o.zoom || 1.05, w: o.w || 400, h: o.h || 300, focus: o.focus }); loadKartNow(id).then(() => preloadParts(Object.values(PART_IDS.llantas)).then(() => { go(); const t = setInterval(() => { if (im.src) { clearInterval(t); window.__noPre = false; res(im.src); } }, 100); })); }),
 settleBets: R => settleBets(R), openVitrina: f => openVitrina(f),
  get worldNet() { return worldNet; },
  music, renderer, auto, navLog, nav, autoTarget: () => autoTarget(), get focus() { return focus; },
  player, cam, world, input, get state() { return state; }, get save() { return save; }, startGame, newSave, loadZone,
  // atajos para las pruebas: partida nueva sin pasar por los menús, y abrir los desafíos de la partida
  testNewGame(name = 'Prueba', difficulty = settings.difficulty, opts = {}) { nueva.name = name; nueva.diff = DIFF[difficulty] ? difficulty : 'normal'; nueva.slot = freeSlot() || getSlot() || 1; createPartida(settings.custom || {}); if (opts.sellos !== false) for (const id of Object.keys(SENDEROS)) save.flags['sello_' + id] = true; }, // las pruebas de capítulos saltan los Senderos
  openChallenges() { if (!loadSave()) { nueva.name = 'Prueba'; nueva.diff = DIFF[settings.difficulty] ? settings.difficulty : 'normal'; nueva.slot = freeSlot() || 1; const sv = newSave({ name: 'Prueba', difficulty: nueva.diff, custom: settings.custom || {} }); setSlot(nueva.slot); writeSlot(nueva.slot, sv); } $('bHubCh').click(); },
  playCredits: (then) => playCredits(save, then || (() => {})), showChapterEnd, startEnding, openTrophies, offerLowerDifficulty, get lossStreak() { return lossStreak; },
  showIntro, get introRun() { return introRun; }, arena, openArena, race, derby, openRace, leaveRace, get raceUI() { return raceUI; }, get lobby() { return lobby; }, openLobby, openTaller, loadKarts, openArmeria, openHeroes, openMisiones, openPoderes, powers, audio, leaveArena, checkMissions, get arenaUI() { return arenaUI; }, Net,
  endless, startEndless, stopEndless, startChallenge,
  hold(on) { paused4test = on; }, applyHero, S, combat, enterZone, choose, get zone() { return zone; }, get dialog() { return dialog; },
  step(n, press) {
    for (let i = 0; i < n; i++) { if (press && i === 0) input._pressed.add(press); simulate(1 / 60); input.endFrame(); }
  },
};

// sonido propio de cada botón de los menús: pestañas y opciones al costado, aceptar, volver
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button'); if (!b || b.disabled || b.dataset.nosnd != null) return;
  if (state !== 'title' && state !== 'pause' && !document.querySelector('.overlay:not(.hidden)')) return; // en pleno juego, los botones táctiles no suenan
  const txt = b.textContent || '';
  const kind = /Volver|Listo|Cancelar|Cerrar|Quitar|Mis partidas|^\s*◀/.test(txt) ? 'back'
    : b.closest('.raceOpts, #tallTabs, .vitTabs, #vitTabs, .trackRow, .swatches, .partGrid, .diffCards, .chipRow, .pauseGrid') && !b.closest('.diffCards') ? 'uiTab' : 'uiSel';
  audio.press(kind);
}, true);


// ---------- versión nueva: al volver al juego (o cada 5 minutos en los menús) se revisa si hay una publicación
// más reciente y, si no se está jugando una partida, se recarga sola para no quedarse con la anterior ----------
(() => {
  const mine = (import.meta.url.match(/[?&]v=(\d+)/) || [])[1]; if (!mine) return;
  let busy = false;
  const check = async () => {
    if (busy || document.hidden) return; busy = true;
    try { const h = await (await fetch('./index.html?cb=' + Date.now(), { cache: 'no-store' })).text(); const v = (h.match(/js\/main\.js\?v=(\d+)/) || [])[1];
      const playing = (derby && derby.active) || (race && race.active);
      if (v && v !== mine && !playing) { try { if (save) writeSave(save); } catch (e) {} location.reload(); } } catch (e) {}
    busy = false;
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(check, 5 * 60e3);
})();
