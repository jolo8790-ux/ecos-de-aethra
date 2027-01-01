// Arena de destrucción «Chatarrería»: campo abierto con obstáculos, vehículos apocalípticos (ruedas de monstruo,
// blindaje, púas) y armas de cajas que aparecen al azar. Los vehículos se van destrozando: pierden piezas,
// echan humo y fuego, y al quedarse sin vida estallan en pedazos y vuelven a salir.
// Contra la CPU o en línea (sala pública o con código): cada uno decide sobre su vehículo; quien dispara avisa
// del golpe y el dueño del vehículo golpeado se resta la vida.
import { skyEnv, shineKart, unshine, SkidMarks, TireSmoke, speedLines, makeFlare, isDay } from './gfx.js';
import { HD } from './hd.js';
import { raceXP } from './nivel.js';
import * as THREE from 'three';
import { offerDouble, offerChest } from './rewards.js';
import { t as i18t, LANG } from './i18n.js';
import { seatDriver, driverLook } from './race.js';
import { garageOf, DRIVERS, retoOk, currentEvent } from './garage.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { glbBuffer, LOW_MEM, shrinkTextures } from './glbload.js';
import { partClone } from './partmodels.js';
import { fxTex, makeMount, tickMount, realWheel, rockGeo, rockTex, corrugTex, container, photoGround, photoRock, photoMat, makeTrail, makeReticle, applyStyle, STYLE, styleBy, makePress, makeMagnet, makeFirePit } from './derbyfx.js';
export { STYLE, styleBy };
import { EngineSynth, engineOf, metalCrunch } from './engine.js';
import { SERVER } from './net.js';
export const ROUND_ON = 300; // en la arena pública: rondas de 5 minutos, iguales para todos (por la hora)
const setH = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } }; // la pantalla solo se toca si cambió: los iconos no parpadean
const httpURL = p => SERVER.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:') + p;

// carrocerías 3D (generadas con Artlist): se cargan al entrar a la arena; si no llegan, se usan las de piezas
const GLB = {}; let glbLoading = null;
let glbDone = false;
export const loadVehicleModelsDone = () => glbDone;
// para pruebas: foto de costado de un vehículo (sin el juego encima)
if (!window.__POKI_BUILD && !window.__CG_BUILD) window.__vehShot = (id, W = 900, H = 500, side = 1) => {
  const o = GLB[id]; if (!o) return null; const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x555555, 2.2)); const c = o.clone(true); sc.add(c); c.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(c), sz = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3()), hw = Math.max(sz.z / 2, sz.y / 2 * W / H) * 1.05;
  const cam = new THREE.OrthographicCamera(-hw, hw, hw * H / W, -hw * H / W, 0.01, 100); cam.position.set(ctr.x + side * 20, ctr.y, ctr.z); cam.lookAt(ctr); cam.updateProjectionMatrix();
  const R = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true }); R.setSize(W, H); R.outputColorSpace = THREE.SRGBColorSpace; R.setClearColor(0x8899bb); R.render(sc, cam);
  let tris = 0, meshes = 0; c.traverse(m => { if (m.isMesh) { meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } });
  const url = R.domElement.toDataURL('image/jpeg', 0.85); R.dispose(); return { url, bb: [bb.min.toArray(), bb.max.toArray()], hw, meshes, tris };
};
if (!window.__POKI_BUILD && !window.__CG_BUILD) window.__vehLoad = () => loadVehicleModels();
if (!window.__POKI_BUILD && !window.__CG_BUILD) window.__vehBuilt = (id, rot = 0, hide = false, W = 900, H = 500) => { // el vehículo armado como en la partida, con las ruedas giradas o escondidas
  const V = VEHICLES.find(v => v.id === id); const B = buildVehicle(V, null); for (const w of B.wheels) { w.wh.rotation.x = rot; w.wh.visible = !hide; }
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x555555, 2.2)); sc.add(B.root); B.root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(B.root), sz = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3()), hw = Math.max(sz.z / 2, sz.y / 2 * W / H) * 1.05;
  const cam = new THREE.OrthographicCamera(-hw, hw, hw * H / W, -hw * H / W, 0.01, 100); cam.position.set(ctr.x + 20, ctr.y + 6, ctr.z + 8); cam.lookAt(ctr); cam.updateProjectionMatrix();
  const R = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true }); R.setSize(W, H); R.outputColorSpace = THREE.SRGBColorSpace; R.setClearColor(0x8899bb); R.render(sc, cam);
  const url = R.domElement.toDataURL('image/jpeg', 0.85); R.dispose(); return { url, n: B.wheels.length, r: B.wheels.map(w => +(w.r || 0).toFixed(2)) };
};
export function loadVehicleModels() {
  return glbLoading || (glbLoading = Promise.all([...VEHICLES.map(v => v.id), 'reno'].map(async id => {
    try { const g = await new GLTFLoader().parseAsync(await glbBuffer(new URL(`../assets/vehicles/${id}.glb.js`, import.meta.url)), '');
      if (LOW_MEM) shrinkTextures(g.scene, 512);
      g.scene.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; if (m.material) { m.material.metalness = 0.15; m.material.roughness = 0.75; } } });
      GLB[id] = g.scene; } catch (e) { console.warn('vehículo 3D', id, e); }
  })).then(() => { glbDone = true; }));
}
// dónde van las ruedas, el asiento y el arma en cada carrocería (medido sobre los modelos; el frente es +z)
const FIT = {
  chatarra: { L: 4.4, zf: 1.02, zr: -1.35, wr: 0.6, wy: 0.16, seat: [0.42, -0.55], gun: [1.3, -0.4], out: 0.02 },
  monstruo: { L: 5.0, zf: 1.5, zr: -1.27, wr: 1.02, wy: 0.0, seat: [0.66, 0.35], gun: [1.45, -0.85], out: 0.3 },
  ariete: { L: 4.6, zf: 0.82, zr: -1.5, wr: 0.66, wy: 0.14, seat: [0.95, -0.05], gun: [1.6, -0.95], out: 0.02 },
  pincho: { L: 4.4, zf: 1.24, zr: -1.1, wr: 0.58, wy: 0.14, seat: [0.32, 0.12], gun: [0.95, -0.15], out: 0.05 },
  excavadora: { L: 5.0, tracks: true, seat: [1.6, -0.6], gun: [2.8, -0.9] },
  cisterna: { L: 5.2, zf: 1.51, zr: -1.47, wr: 0.66, wy: 0.15, seat: [1.0, 1.2], gun: [2.15, 1.1], out: 0.04 },
  tanque: { L: 4.6, tracks: true, seat: [2.0, -0.6], gun: [2.4, 2.0], noGun: true },
  // estos traen sus propias ruedas modeladas (el autobús tiene seis): no se les ponen ruedas encima
  buggy: { L: 4.2, noWheels: true, seat: [1.12, -0.36], gun: [2.3, -0.15] },
  bolido: { L: 4.8, noWheels: true, seat: [0.62, -0.6], gun: [1.85, -0.6] },
  quitanieves: { L: 5.3, noWheels: true, seat: [1.22, 0.4], gun: [2.75, 0.1] },
  autobus: { L: 5.9, noWheels: true, seat: [1.95, 0.85], gun: [3.65, -0.15], noGun: true },
  lava: { L: 5.0, noWheels: true, seat: [2.2, -0.2], gun: [3.4, -0.9] },
  escarcha: { L: 5.0, noWheels: true, seat: [2.2, -0.2], gun: [3.0, -1.2] },
  cosechadora: { L: 5.6, noWheels: true, seat: [2.1, -0.4], gun: [3.4, -0.9] },
  corsario: { L: 5.2, noWheels: true, seat: [2.0, -0.9], gun: [2.4, 1.2] },
  jengibre: { L: 5.0, noWheels: true, seat: [2.2, -0.2], gun: [3.2, -0.6] },
  // Santa ya viene sentado en el modelo (sin piloto encima) y lo tiran cuatro renos de verdad
  trineo: { L: 4.6, noWheels: true, noDriver: true, noPaint: true, noGun: true, deer: true, seat: [1.6, 0], gun: [2.3, -0.9] },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angD = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const rnd = (a, b) => a + Math.random() * (b - a);
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[<>&]/g, '');

export const DMODES = [ // modos de Destrucción (contra la CPU)
  { id: 'clasico', icon: '💥', name: 'Clásico', desc: 'Todos contra todos · 3 minutos · gana quien destroce más' },
  { id: 'jefe', icon: '👹', name: 'El Triturador', desc: 'Una excavadora gigante entra a la arena: todos contra ella · gana quien más daño le haga y el golpe final da 300 Monedas' },
  { id: 'trampas', icon: '⚙', name: 'Arena de trampas', desc: 'Prensas que aplastan, grúas con electroimán que levantan autos y pozos de fuego' },
  { id: 'rey', icon: '👑', name: 'Rey de la colina', desc: 'Quédate solo dentro del círculo para sumar puntos · el círculo cambia de lugar' },
  { id: 'ultimo', icon: '☠', name: 'Último en pie', desc: 'Cada uno tiene 3 vidas · sin ellas quedas fuera · gana el último que siga en pie' },
];
const RA = 118; // radio del campo de juego (grande: para que las batallas no se amontonen)
export const ROUND = 180; // segundos por ronda

// ---------- arenas: todas igual de grandes, cada una con su clima, obstáculos y una regla propia ----------
export const ARENAS = [
  { id: 'chatarreria', tag: 'C', name: 'La Chatarrería', icon: '🏜', desc: 'Desierto de chatarra con barriles explosivos y un tornado de arena que arrastra a los vehículos.', sub: 'Arena de destrucción',
    sky: { top: 0x4f7fbe, bottom: 0xe6d2b0, fog: 0xd9c6a4, fogNear: 110, fogFar: 380 }, light: { hemiSky: 0xe2ecf8, hemiGround: 0x8a6a48, sun: 0xfff0d8 }, grip: 1, seed: 1234567, rot: 0, pfx: 'dust', ev: 'tornado', evName: '🌪 ¡Cuidado con el tornado!' },
  { id: 'glaciar', tag: 'G', name: 'Glaciar Roto', icon: '🧊', desc: 'Hielo resbaloso donde todos derrapan, picos de cristal y carámbanos gigantes que caen del cielo.', sub: 'Arena helada · el hielo resbala',
    sky: { top: 0x3e5e92, bottom: 0xdcefff, fog: 0xc4daf0, fogNear: 80, fogFar: 320 }, light: { hemiSky: 0xe4f2ff, hemiGround: 0x6a8aa8, sun: 0xfff6ea }, grip: 0.38, seed: 7654321, rot: 0.7, pfx: 'snow', ev: 'hielo', evName: '🧊 ¡Caen carámbanos! Esquiva los círculos' },
  { id: 'caldera', tag: 'V', name: 'Caldera de Lava', icon: '🌋', desc: 'Charcos de lava que queman (empuja a tus rivales dentro) y lluvia de rocas de lava.', sub: 'Arena volcánica · la lava quema',
    sky: { top: 0x5a4a5a, bottom: 0xe08a50, fog: 0xa86a48, fogNear: 90, fogFar: 340 }, light: { hemiSky: 0xffe0c4, hemiGround: 0x6a3420, sun: 0xffd8b0 }, grip: 1, seed: 3141592, rot: 1.4, pfx: 'ember', ev: 'lava', evName: '☄ ¡Lluvia de lava! Esquiva los círculos' },
  { id: 'ciudad', tag: 'U', name: 'Ciudad en Ruinas', icon: '🏙', desc: 'Edificios derrumbados para cubrirse, autobuses, barreras y misiles que buscan a los vehículos.', sub: 'Arena urbana · cúbrete tras los edificios',
    sky: { top: 0x5a7eaa, bottom: 0xd8d4c8, fog: 0xb4b2aa, fogNear: 100, fogFar: 360 }, light: { hemiSky: 0xeef0f4, hemiGround: 0x5a5854, sun: 0xfff2e0 }, grip: 1, seed: 2718281, rot: 2.2, pfx: 'ash', ev: 'misil', evName: '🚀 ¡Misiles! No te quedes quieto' },
  { id: 'puerto', tag: 'P', name: 'Puerto Naufragio', icon: '⚓', desc: 'Muelles bajo la tormenta: barco encallado, grúas, canales de agua que frenan y rayos.', sub: 'Arena portuaria · tormenta eléctrica',
    sky: { top: 0x3a4e6e, bottom: 0x9aaabc, fog: 0x7a8a9e, fogNear: 90, fogFar: 340 }, light: { hemiSky: 0xdce6f2, hemiGround: 0x3a4656, sun: 0xf2f4f8 }, grip: 0.8, seed: 1618033, rot: 3.0, pfx: 'rain', ev: 'rayo', evName: '⚡ ¡Tormenta! Esquiva los círculos' },
  { id: 'base', tag: 'B', name: 'Base Militar', icon: '🎖', desc: 'Hangares, pista de aterrizaje, trincheras y erizos antitanque, con bombardeos en línea.', sub: 'Arena militar · bombardeos aéreos',
    sky: { top: 0x3c6eb4, bottom: 0xead8a8, fog: 0xd6c69c, fogNear: 90, fogFar: 330 }, light: { hemiSky: 0xfff0d0, hemiGround: 0x7a6a48, sun: 0xfff0c8 }, grip: 1, seed: 1414213, rot: 3.8, pfx: 'dust', ev: 'bombardeo', evName: '✈ ¡Bombardeo! Sal de la línea roja' },
  // de temporada: solo aparece mientras dura su evento
  { id: 'navidad', tag: 'N', name: 'Aldea Navideña', icon: '🎄', season: 'navidad', desc: 'Plaza nevada con pinos gigantes llenos de luces, regalos enormes, bastones de caramelo y muñecos de nieve. Del cielo caen carámbanos.', sub: 'Arena de Navidad · solo durante el evento',
    sky: { top: 0x0c1430, bottom: 0x5a6a9a, fog: 0x3a4a78, fogNear: 80, fogFar: 320 }, light: { hemiSky: 0xd8e4ff, hemiGround: 0x3a4a6a, sun: 0xfff0dc }, grip: 0.7, seed: 2512250, rot: 4.5, pfx: 'snow', ev: 'hielo', evName: '❄ ¡Caen carámbanos! Esquiva los círculos' },
];
export const arenaOn = A => !A.season || currentEvent().id === A.season; // las de temporada, solo durante su evento
export const arenasOn = () => ARENAS.filter(arenaOn);
export const arenaFromCode = code => ARENAS.find(a => a.tag === String(code || '').charAt(0).toUpperCase()) || ARENAS[0]; // la primera letra del código dice la arena
export const arenaById = id => ARENAS.find(a => a.id === id) || ARENAS[0];
export const publicArena = rid => { const L = arenasOn(); return L[((rid % L.length) + L.length) % L.length]; }; // en la arena pública cambia cada ronda (igual para todos)

// ---------- vehículos ----------
export const VEHICLES = [
  { id: 'chatarra', name: 'Rata de Chatarra', icon: '🛞', desc: 'Buggy de chatarra liviano y ágil. Poca armadura.', hp: 95, spd: 30, acc: 21, turn: 2.3, mass: 1, ram: 1, wr: 0.78, color: 0xc8632a, tier: 1 },
  { id: 'monstruo', name: 'Monstruo del Desierto', icon: '🚚', desc: 'Ruedas gigantes que aplastan y saltan más alto.', hp: 130, spd: 27, acc: 17, turn: 1.95, mass: 1.5, ram: 1.35, wr: 1.2, color: 0x4a8a3a, tier: 2, lock: { text: 'Destroza 10 vehículos en la arena', ok: d => (d.kills || 0) >= 10 } },
  { id: 'ariete', name: 'Ariete Blindado', icon: '⛨', desc: 'Pala de acero al frente: sus embestidas destrozan.', hp: 165, spd: 24.5, acc: 15, turn: 1.75, mass: 1.9, ram: 1.9, wr: 0.88, color: 0x6a7684, tier: 3, lock: { text: 'Destroza 25 vehículos en la arena', ok: d => (d.kills || 0) >= 25 } },
  { id: 'pincho', name: 'Escorpión de Púas', icon: '⚡', desc: 'Bólido con púas en las ruedas. El más rápido y el más frágil.', hp: 80, spd: 33, acc: 24, turn: 2.5, mass: 0.9, ram: 1.25, wr: 0.74, color: 0xd8a820, tier: 1 },
  // se ganan jugando: cada uno con una habilidad propia
  { id: 'excavadora', name: 'Excavadora Demoledora', icon: '⚒', desc: 'Orugas y pala de púas: arrasa con todo y ni los choques ni las explosiones la mueven.', hp: 195, spd: 21.5, acc: 13, turn: 1.6, mass: 2.6, ram: 2.3, wr: 0.6, color: 0xd8a020, tracks: true,
    perk: 'Inamovible', tier: 4, lock: { text: 'Destroza 80 vehículos en la arena', ok: d => (d.kills || 0) >= 80 } },
  { id: 'cisterna', name: 'Cisterna de Fuego', icon: '🔥', desc: 'Lanzallamas más largos y, al estallar, su tanque explota y quema a todos alrededor.', hp: 150, spd: 26, acc: 16, turn: 1.85, mass: 2.0, ram: 1.5, wr: 0.66, color: 0xc03020, boom: true,
    perk: 'Tanque explosivo', tier: 2, lock: { text: 'Gana 1 partida en la arena', ok: d => (d.wins || 0) >= 1 } },
  { id: 'tanque', name: 'Tanque de Chatarra', icon: '🎯', desc: 'Cañón propio: sin arma de caja, USAR dispara un cañonazo cada 3 segundos.', hp: 180, spd: 22, acc: 14, turn: 1.75, mass: 2.2, ram: 1.6, wr: 0.6, color: 0x6a6a3a, tracks: true, cannon: true,
    perk: 'Cañón', tier: 3, lock: { text: 'Destroza 45 vehículos en la arena', ok: d => (d.kills || 0) >= 45 } },
  { id: 'buggy', name: 'Buggy Relámpago', icon: '⚡', desc: 'Jaula de tubos y antena de rayos: el más rápido y el que más alto salta, pero frágil.', hp: 85, spd: 34.5, acc: 25, turn: 2.6, mass: 0.85, ram: 1, wr: 0.6, color: 0x2a8ad8,
    perk: 'Saltarín', tier: 1 },
  { id: 'bolido', name: 'Bólido Infernal', icon: '🔥', desc: 'Muscle car con motor gigante: su nitro dura mucho más y su especial lo envuelve en llamas.', hp: 105, spd: 33, acc: 23, turn: 2.2, mass: 1.15, ram: 1.4, wr: 0.6, color: 0xb02a1a,
    perk: 'Turbo', tier: 2, lock: { text: 'Juega 3 partidas en la arena', ok: d => (d.games || 0) >= 3 } },
  { id: 'quitanieves', name: 'Quitanieves Glacial', icon: '❄', desc: 'Pala gigante y tanques de frío: no resbala en el hielo y su ventisca congela a los rivales.', hp: 170, spd: 24.5, acc: 15, turn: 1.8, mass: 2.1, ram: 2.0, wr: 0.6, color: 0x6aa8d0,
    perk: 'Agarre en hielo', tier: 3, lock: { text: 'Gana 3 partidas en la arena', ok: d => (d.wins || 0) >= 3 } },
  { id: 'autobus', name: 'Autobús de Guerra', icon: '🚌', desc: 'Seis ruedas, blindaje en las ventanas y lanzacohetes en el techo. El que más aguanta.', hp: 225, spd: 22.5, acc: 13, turn: 1.6, mass: 2.6, ram: 2.1, wr: 0.6, color: 0xd8a820,
    perk: 'Blindado', tier: 4, lock: { text: 'Juega 30 partidas en la arena', ok: d => (d.games || 0) >= 30 } },
  // nuevos monstruos (modelos de Artlist): se compran con Ecos o con Gemas en la tienda
  { id: 'lava', name: 'Gigante de Lava', icon: '🌋', desc: 'Monstruo de roca volcánica con grietas de lava: el fuego no lo quema y su especial hace erupción.', hp: 190, spd: 25, acc: 15, turn: 1.8, mass: 2.2, ram: 2.0, wr: 0.6, color: 0x5a2a1a, fireProof: true,
    perk: 'A prueba de fuego', price: 4400, gems: 90, tier: 5 },
  { id: 'escarcha', name: 'Mamut de Escarcha', icon: '❄', desc: 'Camión monstruo de hielo con púas de cristal: no resbala y sus embestidas congelan.', hp: 175, spd: 26, acc: 16, turn: 1.9, mass: 2.0, ram: 1.9, wr: 0.6, color: 0x4a8ad8, iceGrip: true, freezeRam: true,
    perk: 'Embestida helada', price: 4000, gems: 85, tier: 5 },
  { id: 'cosechadora', name: 'Cosechadora Salvaje', icon: '⚙', desc: 'Rodillo de cuchillas al frente: arrasa con lo que se le cruza. Lenta pero brutal.', hp: 200, spd: 23, acc: 14, turn: 1.7, mass: 2.4, ram: 2.4, wr: 0.6, color: 0x4a7a3a, sawRam: true,
    perk: 'Cuchillas', price: 4800, gems: 100, tier: 5 },
  { id: 'corsario', name: 'Corsario Rodante', icon: '⚓', desc: 'Un barco pirata sobre ruedas gigantes, con cañones a los costados. Su especial es una andanada.', hp: 170, spd: 27, acc: 17, turn: 2.0, mass: 1.8, ram: 1.6, wr: 0.6, color: 0x8a5a32,
    perk: 'Andanada', price: 4200, gems: 88, tier: 5 },
  // de eventos: se ganan con fichas mientras dura su evento (y después quedan para siempre)
  { id: 'jengibre', name: 'Monstruo de Jengibre', icon: '🎄', desc: 'Galleta de jengibre con glaseado, gomitas y un pino en la caja. Regalo del evento de Navidad.', hp: 185, spd: 27, acc: 17, turn: 2.0, mass: 2.0, ram: 1.8, wr: 0.6, color: 0xb06a32,
    perk: 'Lluvia de regalos', reto: 'ev_navidad22', event: 'navidad', tier: 6 },
  // de temporada: solo se consigue en diciembre (hasta el 6 de enero); el que lo compra se lo queda para siempre
  { id: 'trineo', name: 'Trineo de Santa', icon: '🎅', desc: 'Santa en persona y cuatro renos al galope. Su especial lanza regalos teledirigidos que explotan en una lluvia de juguetes. Solo en Navidad.', hp: 165, spd: 29, acc: 19, turn: 2.25, mass: 1.6, ram: 1.5, wr: 0.6, color: 0xc0282a,
    perk: 'Regalos teledirigidos', price: 5000, gems: 95, season: 'navidad', tier: 6 },
];
// temporada navideña: del 1 de diciembre al 6 de enero (hora del dispositivo)
export const xmasOn = (now = new Date()) => now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
// se muestra (y se puede conseguir) si ya es tuyo, si no es de temporada o si su temporada está abierta
export const vehicleShown = (sv, V) => !V.season || ((sv && sv.derby && sv.derby.owned) || []).includes(V.id) || xmasOn();
export const vehicleById = id => VEHICLES.find(v => v.id === id) || VEHICLES[0];
// libre, o comprado (Ecos o Gemas), o con su reto cumplido (también se puede adelantar con Gemas)
// niveles: primero los livianos y ágiles; después los más fuertes en blindaje y destrucción; la élite se compra desde el nivel 3; aparte, los de edición especial
export const TIERS = { 1: { name: 'Nivel 1 · Ágiles', short: 'Ágiles' }, 2: { name: 'Nivel 2 · Peleadores', short: 'Peleadores' }, 3: { name: 'Nivel 3 · Pesados', short: 'Pesados' }, 4: { name: 'Nivel 4 · Titanes', short: 'Titanes' }, 5: { name: 'Élite · en la tienda', short: 'Élite' }, 6: { name: 'Edición especial', short: 'Especiales' } };
// los que ya tenía desbloqueados un jugador con las reglas anteriores los conserva (se anota una sola vez)
const OLD_FREE = ['chatarra', 'monstruo', 'ariete', 'pincho'], OLD_LOCK = { excavadora: d => (d.kills || 0) >= 15, cisterna: d => (d.wins || 0) >= 3, tanque: d => (d.kills || 0) >= 40, buggy: d => (d.games || 0) >= 5, bolido: d => (d.kills || 0) >= 25, quitanieves: d => (d.wins || 0) >= 6, autobus: d => (d.games || 0) >= 20 };
function tierMigrate(sv) { const d = sv.derby || (sv.derby = {}); if (d.tierV) return d; d.tierV = 1; if ((d.games || 0) > 0) d.unl = [...new Set([...(d.unl || []), ...OLD_FREE, ...Object.keys(OLD_LOCK).filter(k => OLD_LOCK[k](d))])]; return d; }
// un nivel se puede adelantar con Gemas solo si ya tienes un vehículo del nivel anterior (la élite, desde el nivel 3)
export const tierOpen = (sv, V) => !V.tier || V.tier <= 1 || V.tier >= 6 || (V.tier === 5 ? eliteOpen(sv) : VEHICLES.some(o => o.tier === V.tier - 1 && vehicleOk(sv, o)));
export const eliteOpen = sv => VEHICLES.some(V => V.tier === 3 && vehicleOk(sv, V));
export const vehicleOk = (sv, V) => { if (!sv) return !V.lock && !V.price && !V.reto; const d = tierMigrate(sv); if ((d.owned || []).includes(V.id) || (d.unl || []).includes(V.id)) return true; if (V.reto) return retoOk(sv, V.reto); if (V.price) return false; return !V.lock || V.lock.ok(d); };
// taller: mejoras por vehículo (tres niveles cada una) y pintura
export const UPGRADES = [
  { id: 'blindaje', icon: '⛨', name: 'Blindaje', desc: '+12 % de vida por nivel · placas remachadas, parrilla blindada y faldones', cost: [300, 650, 1100] },
  { id: 'motor', icon: '⚙', name: 'Motor', desc: '+5 % de velocidad y aceleración · escapes, chimeneas y compresor', cost: [300, 650, 1100] },
  { id: 'embestida', icon: '💥', name: 'Embestida', desc: '+15 % de daño al chocar · defensa, púas y pala de embestir', cost: [250, 550, 950] },
];
export const DPAINTS = [{ id: 'orig', name: 'Original', c: null }, { id: 'oxido', name: 'Óxido', c: 0xb04a2a }, { id: 'militar', name: 'Militar', c: 0x5a7a3a }, { id: 'arena', name: 'Arena', c: 0xd8b070 },
  { id: 'noche', name: 'Noche', c: 0x3a3a48 }, { id: 'cobalto', name: 'Cobalto', c: 0x4a6ab0 }, { id: 'veneno', name: 'Veneno', c: 0x8ac030 }, { id: 'sangre', name: 'Rubí', c: 0xb02a4a }];
export const derbyGarage = sv => { const d = (sv.derby = sv.derby || {}); d.up = d.up || {}; d.paint = d.paint || {}; return d; };
export const upOf = (sv, vid) => { const u = derbyGarage(sv).up[vid] || {}; return [u.blindaje | 0, u.motor | 0, u.embestida | 0]; };
function withUp(V, up = [0, 0, 0]) { const [b, m, e] = up.map(x => clamp(x | 0, 0, 3)); return { ...V, hp: Math.round(V.hp * (1 + 0.12 * b)), spd: V.spd * (1 + 0.05 * m), acc: V.acc * (1 + 0.05 * m), ram: V.ram * (1 + 0.15 * e), up: [b, m, e] }; }

// ---------- armas (de las cajas) ----------
export const WEAPONS = {
  metralla: { icon: '🔫', name: 'Metralleta', n: 6, w: 3 },
  cohete: { icon: '🚀', name: 'Cohetes', n: 3, w: 3 },
  misil: { icon: '🎯', name: 'Misil teledirigido', n: 1, w: 1.6 },
  minas: { icon: '🧨', name: 'Minas', n: 3, w: 2 },
  bomba: { icon: '💣', name: 'Bombas', n: 2, w: 2.2 },
  fuego: { icon: '🔥', name: 'Lanzallamas', n: 2, w: 2 },
  reparar: { icon: '🔧', name: 'Reparación', n: 1, w: 1.4 },
  escudo: { icon: '🫧', name: 'Escudo', n: 1, w: 1 },
  nitro: { icon: '💨', name: 'Nitro', n: 2, w: 1.5 },
  sierra: { icon: '⚙', name: 'Sierras giratorias', n: 1, w: 1.6 },
  iman: { icon: '🧲', name: 'Imán gigante', n: 1, w: 1.2 },
  rayos: { icon: '⚡', name: 'Bobina de rayos', n: 1, w: 1.3 },
  pulso: { icon: '🌀', name: 'Granada de pulso', n: 2, w: 1.5 },
};
WEAPONS.especial = { icon: '★', name: 'Poder especial', n: 1, w: 0 };
// el poder especial de cada vehículo (sale de las cajas doradas)
export const SPECIALS = {
  chatarra: { icon: '🔫', name: 'Ametralladora doble', desc: '4 s de ráfaga continua con dos cañones' },
  monstruo: { icon: '🚚', name: 'Aplastamonstruo', desc: 'Salta muy alto y aplasta todo al caer' },
  ariete: { icon: '⛨', name: 'Embestida imparable', desc: '5 s sin recibir daño y con embestidas brutales' },
  pincho: { icon: '🎯', name: 'Enjambre de aguijones', desc: '4 misiles teledirigidos' },
  excavadora: { icon: '⚒', name: 'Terremoto', desc: 'Una onda que sacude y daña todo alrededor' },
  cisterna: { icon: '🔥', name: 'Mar de fuego', desc: '4 s rodeada de llamas que queman a todos cerca' },
  tanque: { icon: '💣', name: 'Bombardeo', desc: '5 cañonazos en abanico' },
  buggy: { icon: '⚡', name: 'Tormenta de rayos', desc: 'Rayos sobre los 3 rivales más cercanos' },
  bolido: { icon: '☄', name: 'Cometa de fuego', desc: '4 s de turbo envuelto en llamas que queman a quien toques' },
  quitanieves: { icon: '❄', name: 'Ventisca', desc: 'Onda helada que daña y deja lentos a los rivales cercanos' },
  autobus: { icon: '🚀', name: 'Salva de cohetes', desc: '6 cohetes desde el techo en abanico' },
  lava: { icon: '🌋', name: 'Erupción', desc: 'Onda de lava que daña alrededor y 4 s rodeado de fuego' },
  escarcha: { icon: '❄', name: 'Glaciazo', desc: 'Onda helada enorme que congela y frena a todos cerca' },
  cosechadora: { icon: '⚙', name: 'Trituradora', desc: '6 s con el rodillo de cuchillas girando a tope, más turbo' },
  corsario: { icon: '⚓', name: 'Andanada', desc: '4 cañonazos por cada costado' },
  jengibre: { icon: '🎁', name: 'Lluvia de regalos', desc: 'Suelta 5 regalos-bomba alrededor que explotan a los 2 segundos' },
  trineo: { icon: '🎁', name: 'Regalos teledirigidos', desc: '¡Jo, jo, jo! 5 regalos que persiguen a los rivales y estallan en una lluvia de juguetes' },
};
function rollWeapon(hpFrac) {
  let s = 0; const w = {}; for (const [k, W] of Object.entries(WEAPONS)) { w[k] = W.w * (k === 'reparar' ? (hpFrac < 0.5 ? 3 : 0.4) : 1); s += w[k]; }
  let r = Math.random() * s; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return 'cohete';
}

// ---------- texturas ----------
function canvasTex(w, h, draw, rep = 1) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; return t;
}
let _rust = null, _ground = null, _crate = null;
const rustTex = () => _rust || (_rust = canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#d8d0c4'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const r = Math.random(); c.fillStyle = r < 0.4 ? `rgba(150,70,30,${rnd(0.15, 0.5)})` : r < 0.7 ? `rgba(90,60,40,${rnd(0.1, 0.35)})` : `rgba(255,255,255,${rnd(0.05, 0.2)})`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, rnd(1, 9), 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(40,30,25,.35)'; c.lineWidth = 2; for (let k = 0; k < 6; k++) { c.beginPath(); const y = Math.random() * h; c.moveTo(0, y); c.lineTo(w, y + rnd(-6, 6)); c.stroke(); }
  c.fillStyle = 'rgba(30,25,20,.55)'; for (let k = 0; k < 40; k++) { c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 2.2, 0, 7); c.fill(); } // remaches
}));
const _grounds = {};
const scribble = (c, w, h, n, steps, jit) => { for (let k = 0; k < n; k++) { let x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < steps; s++) { x += rnd(-jit, jit); y += rnd(-jit, jit); c.lineTo(x, y); } c.stroke(); } };
const tracks = (c, w, h, n) => { for (let k = 0; k < n; k++) { c.beginPath(); const x0 = Math.random() * w, y0 = Math.random() * h; c.moveTo(x0, y0); c.bezierCurveTo(x0 + rnd(-200, 200), y0 + rnd(-200, 200), x0 + rnd(-200, 200), y0 + rnd(-200, 200), x0 + rnd(-260, 260), y0 + rnd(-260, 260)); c.stroke(); } };
const groundTex = (id = 'chatarreria') => _grounds[id] || (_grounds[id] = canvasTex(512, 512, (c, w, h) => {
  const grad = (a, b) => { const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  const specks = (n, A, B) => { for (let i = 0; i < n; i++) { c.fillStyle = Math.random() < 0.5 ? A() : B(); c.fillRect(Math.random() * w, Math.random() * h, rnd(1, 5), rnd(1, 5)); } };
  if (id === 'glaciar') { // hielo azulado con nieve y grietas claras
    grad('#e4f2fc', '#b4d2ec'); specks(2200, () => `rgba(255,255,255,${rnd(0.1, 0.4)})`, () => `rgba(90,140,190,${rnd(0.05, 0.15)})`);
    for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(255,255,255,${rnd(0.25, 0.55)})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, rnd(20, 70), rnd(12, 40), rnd(0, 3), 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(70,130,190,.35)'; c.lineWidth = 1.4; scribble(c, w, h, 34, 7, 26); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.8; scribble(c, w, h, 20, 6, 20);
    c.strokeStyle = 'rgba(120,160,200,.25)'; c.lineWidth = 6; tracks(c, w, h, 8);
  } else if (id === 'caldera') { // roca negra con grietas de lava que brillan
    grad('#5a4640', '#3a2c28'); specks(2600, () => `rgba(0,0,0,${rnd(0.1, 0.3)})`, () => `rgba(140,100,80,${rnd(0.05, 0.15)})`);
    c.shadowColor = '#ff6a10'; c.shadowBlur = 8; c.strokeStyle = 'rgba(255,120,30,.85)'; c.lineWidth = 2; scribble(c, w, h, 22, 8, 26);
    c.strokeStyle = 'rgba(255,200,80,.9)'; c.lineWidth = 0.8; scribble(c, w, h, 12, 6, 18); c.shadowBlur = 0;
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 7; tracks(c, w, h, 8);
  } else if (id === 'ciudad') { // asfalto roto con líneas de calle
    grad('#58585a', '#424244'); specks(3000, () => `rgba(0,0,0,${rnd(0.08, 0.22)})`, () => `rgba(200,200,200,${rnd(0.05, 0.14)})`);
    for (let k = 0; k < 10; k++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '30,30,32' : '110,108,104'},${rnd(0.3, 0.6)})`; c.fillRect(Math.random() * w, Math.random() * h, rnd(30, 90), rnd(20, 60)); } // parches
    c.fillStyle = 'rgba(230,200,60,.75)'; for (let x = 0; x < w; x += 64) c.fillRect(x, h / 2 - 3, 36, 6); // líneas
    c.fillStyle = 'rgba(240,240,240,.6)'; for (let y = 0; y < h; y += 64) c.fillRect(w / 4 - 2, y, 5, 34);
    for (let k = 0; k < 7; k++) c.fillRect(w * 0.62 + k * 18, h * 0.12, 10, 60); // paso de cebra
    c.strokeStyle = 'rgba(20,20,20,.6)'; c.lineWidth = 1.6; scribble(c, w, h, 36, 7, 24);
    c.strokeStyle = 'rgba(20,20,20,.25)'; c.lineWidth = 7; tracks(c, w, h, 8);
  } else if (id === 'puerto') { // concreto mojado del muelle con tablones y charcos
    grad('#5e646a', '#464c52'); specks(2600, () => `rgba(0,0,0,${rnd(0.08, 0.2)})`, () => `rgba(180,190,200,${rnd(0.05, 0.14)})`);
    c.fillStyle = 'rgba(110,80,50,.55)'; for (let y = 0; y < h; y += 128) for (let k = 0; k < 6; k++) { c.fillRect(0, y + k * 10, w, 8); } // tablones
    c.strokeStyle = 'rgba(40,28,18,.5)'; c.lineWidth = 1; for (let y = 0; y < h; y += 10) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let k = 0; k < 16; k++) { c.fillStyle = `rgba(150,175,205,${rnd(0.15, 0.35)})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, rnd(12, 40), rnd(6, 18), rnd(0, 3), 0, 7); c.fill(); } // charcos
    c.fillStyle = 'rgba(230,190,40,.6)'; for (let x = 0; x < w; x += 48) c.fillRect(x, h * 0.75, 28, 5);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 7; tracks(c, w, h, 8);
  } else if (id === 'base') { // tierra arenosa con pista de aterrizaje
    grad('#c8b07c', '#a8905c'); specks(2600, () => `rgba(90,70,40,${rnd(0.05, 0.2)})`, () => `rgba(240,225,190,${rnd(0.05, 0.16)})`);
    for (let k = 0; k < 8; k++) { c.fillStyle = 'rgba(40,36,30,.5)'; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, rnd(8, 22), 0, 7); c.fill(); } // cráteres
    c.strokeStyle = 'rgba(70,50,30,.25)'; c.lineWidth = 1.5; scribble(c, w, h, 24, 6, 22); c.strokeStyle = 'rgba(60,45,25,.25)'; c.lineWidth = 7; tracks(c, w, h, 8);
  } else {
    grad('#c9945e', '#a8703f'); specks(2600, () => `rgba(90,55,30,${rnd(0.05, 0.2)})`, () => `rgba(240,200,150,${rnd(0.05, 0.18)})`);
    c.strokeStyle = 'rgba(70,40,20,.25)'; c.lineWidth = 1.5; scribble(c, w, h, 30, 6, 22); // grietas
    c.strokeStyle = 'rgba(60,35,20,.22)'; c.lineWidth = 7; tracks(c, w, h, 8); // huellas de neumáticos
  }
}, 10));
let _win = null;
const windowTex = () => _win || (_win = canvasTex(128, 256, (c, w, h) => { // fachada con ventanas rotas
  c.fillStyle = '#8a8478'; c.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '40,38,34' : '200,196,186'},${rnd(0.05, 0.2)})`; c.fillRect(Math.random() * w, Math.random() * h, rnd(2, 8), rnd(2, 8)); }
  for (let y = 10; y < h - 10; y += 28) for (let x = 10; x < w - 10; x += 28) { const r = Math.random(); c.fillStyle = r < 0.55 ? '#1a1c20' : r < 0.8 ? '#3a4a58' : r < 0.93 ? '#0a0a0a' : '#e8c070'; c.fillRect(x, y, 16, 18); }
  c.fillStyle = 'rgba(20,18,16,.5)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(Math.random() * w, Math.random() * h, rnd(6, 16), 0, 7); c.fill(); } // agujeros
}));
const crateTex = () => _crate || (_crate = canvasTex(128, 128, (c, w, h) => {
  c.fillStyle = '#8a5a2a'; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 2);
  c.save(); c.beginPath(); c.rect(0, 0, w, 22); c.rect(0, h - 22, w, 22); c.clip(); for (let x = -30; x < w + 30; x += 22) { c.fillStyle = '#ffc81a'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 11, 0); c.lineTo(x - 11, h); c.lineTo(x - 22, h); c.fill(); c.fillStyle = '#1a1a1a'; c.beginPath(); c.moveTo(x + 11, 0); c.lineTo(x + 22, 0); c.lineTo(x, h); c.lineTo(x - 11, h); c.fill(); } c.restore();
  c.strokeStyle = '#3a2410'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  c.font = 'bold 60px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 5; c.strokeText('?', w / 2, h / 2 + 3); c.fillText('?', w / 2, h / 2 + 3);
}));

// ---------- modelo de un vehículo ----------
// sin la luz de borde rosada del mundo de fantasía: el Junkyard se ve con luz natural
function noRim(o) { o.traverse(m => { if (m.isMesh && m.material) for (const mt of [].concat(m.material)) if (mt.isMeshStandardMaterial && !(mt.defines && 'HD_NORIM' in mt.defines)) { mt.defines = { ...(mt.defines || {}), HD_NORIM: '' }; mt.needsUpdate = true; } }); }
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.75, metalness: o.m ?? 0.25, map: o.map || null, emissive: o.e || 0, emissiveIntensity: o.ei ?? 1 });
function box(w, h, l, mat, x = 0, y = 0, z = 0, part = false) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat); m.position.set(x, y, z); m.castShadow = true; m.userData.part = part; return m; }
function cyl(r1, r2, h, mat, seg = 12) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.castShadow = true; return m; }
function tube(a, b, r, mat) { const d = new THREE.Vector3().subVectors(b, a), m = cyl(r, r, d.length(), mat, 8); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; }
function wheel(V, spikes) {
  if (!V.lowWheel) return realWheel(V.wr, V.id === 'monstruo' ? 0.95 : 0.6, spikes);
  const g = new THREE.Group(), r = V.wr, w = V.id === 'monstruo' ? 0.95 : 0.6;
  const tire = cyl(r, r, w, M(0x1c1a18, { r: 0.95, m: 0 }), 22); tire.rotation.z = Math.PI / 2; g.add(tire);
  const tread = M(0x2a2724, { r: 1, m: 0 });
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, b = box(w * 1.04, 0.14, r * 0.32, tread); b.position.set(0, Math.cos(a) * r, Math.sin(a) * r); b.rotation.x = -a; g.add(b); }
  const rim = cyl(r * 0.55, r * 0.55, w + 0.04, M(0x9aa0a6, { r: 0.35, m: 0.8 }), 10); rim.rotation.z = Math.PI / 2; rim.userData.rim = 1; g.add(rim);
  const hub = cyl(r * 0.18, r * 0.18, w + 0.12, M(0x3a3a3a, { m: 0.6 }), 8); hub.rotation.z = Math.PI / 2; g.add(hub);
  if (spikes) for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), M(0xd8dde2, { r: 0.3, m: 0.9 })); c.rotation.z = -s * Math.PI / 2; c.position.x = s * (w / 2 + 0.3); g.add(c); }
  return g;
}
export function buildVehicle(V, paint = null, up = V.up, sty = null) {
  const B = GLB[V.id] ? buildVehicle3D(V, paint) : buildVehicleParts(V, paint);
  try { if (up && (up[0] || up[1] || up[2])) addUpgradeParts(B, V, up, paint); } catch (e) { console.warn('mejoras', e); }
  try { applyStyle(B, sty); } catch (e) { console.warn('estilo', e); }
  return B;
}
// ---------- las mejoras del taller se ven en el vehículo ----------
// se mide la carrocería con rayos (una vez por vehículo) para pegar las piezas a su forma
const _probe = {}, _rc = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3();
function probeBody(B, V) {
  const k = V.id + (GLB[V.id] ? ':3d' : ':p'); if (_probe[k]) return _probe[k];
  B.root.updateMatrixWorld(true); const meshes = []; B.body.traverse(m => { if (m.isMesh && !m.userData.part) meshes.push(m); });
  const bb = new THREE.Box3(); for (const m of meshes) bb.expandByObject(m);
  const cast = (ox, oy, oz, dx, dy, dz) => { _rc.set(_o.set(ox, oy, oz), _d.set(dx, dy, dz)); _rc.far = 60; const h = _rc.intersectObjects(meshes, false)[0]; return h ? h.point : null; };
  const W = bb.max.x - bb.min.x, L = bb.max.z - bb.min.z, H = bb.max.y - Math.max(0, bb.min.y), y0 = Math.max(0, bb.min.y);
  const side = (y, zs) => { let m = 0; for (const z of zs) for (const sd of [-1, 1]) { const p = cast(sd * 30, y, z, -sd, 0, 0); if (p) m = Math.max(m, Math.abs(p.x)); } return m || W / 2; };
  const front = (y, xs = [0]) => { let m = -99; for (const x of xs) { const p = cast(x, y, 30, 0, 0, -1); if (p) m = Math.max(m, p.z); } return m > -99 ? m : bb.max.z; };
  const back = (y, xs = [0]) => { let m = 99; for (const x of xs) { const p = cast(x, y, -30, 0, 0, 1); if (p) m = Math.min(m, p.z); } return m < 99 ? m : bb.min.z; };
  const down = (x, z) => { const p = cast(x, 40, z, 0, -1, 0); return p ? p.y : bb.max.y; };
  const yLo = y0 + H * 0.3, yMid = y0 + H * 0.5, zs = [-L * 0.3, -L * 0.15, 0, L * 0.15, L * 0.3];
  const P = { W, L, H, y0, top: bb.max.y, yLo, yMid, sideLo: side(yLo, zs), sideMid: side(yMid, zs), front: front(yLo, [-W * 0.3, 0, W * 0.3]), frontMid: front(yMid, [-W * 0.25, 0, W * 0.25]),
    back: back(y0 + H * 0.35, [-W * 0.3, W * 0.3]), hood: down(0, L * 0.3), hoodZ: L * 0.3, mid: down(0, 0), rear: down(0, -L * 0.3) };
  return (_probe[k] = P);
}
const UPM = {};
const upMat = () => UPM.steel ? UPM : Object.assign(UPM, {
  steel: M(0x8a929a, { map: rustTex(), r: 0.42, m: 0.8 }), plate: M(0x6a727a, { map: rustTex(), r: 0.55, m: 0.7 }), chrome: M(0xeef2f6, { r: 0.12, m: 1 }),
  dark: M(0x222428, { r: 0.6, m: 0.6 }), glow: M(0xff8a30, { e: 0xff5a10, ei: 2.4 }), hot: new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
  hazard: M(0xffc81a, { r: 0.6, m: 0.2 }), blade: M(0xb8bec4, { map: rustTex(), r: 0.35, m: 0.85 }),
});
export function addUpgradeParts(B, V, up, paint = null) {
  const P = probeBody(B, V), U = { ...upMat() }, F = FIT[V.id] || {}, low = !!(F.tracks || V.tracks || ['tanque', 'autobus', 'quitanieves', 'excavadora', 'cisterna'].includes(V.id));
  U.plate = M(paint ?? 0x7d858d, { r: 0.4, m: 0.7 }); U.plate2 = M(paint != null ? new THREE.Color(paint).multiplyScalar(0.75).getHex() : 0x5d646b, { r: 0.45, m: 0.7 });
  const g = new THREE.Group(); g.name = 'mejoras'; B.body.add(g);
  const [bl, mo, em] = up.map(x => clamp(x | 0, 0, 3)), { W, L, H, y0 } = P;
  const add = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }, put = m => { m.castShadow = true; g.add(m); return m; };
  const PM = id => partClone(id), fit = (m, sx, sy, sz) => { const z = m.userData.size; m.scale.set(sx / z.x, sy / z.y, sz / z.z); return m; }, uni = (m, k) => { m.scale.setScalar(k); m.userData.dim = m.userData.size.clone().multiplyScalar(k); return m; };
  const rivets = (x, y, z, n, len, sd) => { for (let i = 0; i < n; i++) { const r = cyl(0.045, 0.045, 0.05, U.chrome, 6); r.rotation.z = Math.PI / 2; add(r, x + sd * 0.04, y, z - len / 2 + len * (i + 0.5) / n); } };
  // BLINDAJE: placas laterales remachadas → + parrilla blindada delante y atrás → + faldones, placas dobles y escudo del arma
  if (bl) {
    const ph = H * (low ? 0.2 + 0.07 * bl : 0.14 + 0.04 * bl), pl = L * (low ? 0.34 + 0.11 * bl : 0.26 + 0.07 * bl), py = y0 + H * (low ? 0.32 : 0.56);
    for (const sd of [-1, 1]) { const x = sd * ((low ? Math.max(P.sideLo, P.sideMid) : P.sideMid) + 0.06);
      { const mp = PM('dv_placa'); if (mp) add(fit(mp, 0.12, ph, pl), x, py, -L * 0.02); else { add(box(0.1, ph, pl, U.plate), x, py, -L * 0.02); rivets(x, py + ph / 2 - 0.08, -L * 0.02, 4 + 2 * bl, pl * 0.9, sd); rivets(x, py - ph / 2 + 0.08, -L * 0.02, 4 + 2 * bl, pl * 0.9, sd); } }
      if (bl >= 3 && low) { add(box(0.12, H * 0.16, L * 0.8, U.dark), x + sd * 0.05, y0 + H * 0.1, 0); for (let i = 0; i < 6; i++) add(box(0.13, H * 0.16, 0.18, U.hazard), x + sd * 0.06, y0 + H * 0.1, -L * 0.36 + i * L * 0.144);
        } if (bl >= 3) { const top = add(box(0.1, ph * 0.55, pl * 0.7, U.plate2), x - sd * 0.02, py + ph * 0.62, -L * 0.02); top.rotation.z = sd * 0.35; } }
    if (bl >= 2) { const gw = W * 0.78, gh = H * 0.32;
      { const mp = PM('dv_placa'); if (mp) { fit(mp, 0.12, gh, gw).rotation.y = Math.PI / 2; add(mp, 0, P.yLo, P.front + 0.08); } else { add(box(gw, gh, 0.1, U.plate2), 0, P.yLo, P.front + 0.06); for (let i = 0; i < 4; i++) add(box(gw * 0.92, 0.05, 0.06, U.chrome), 0, P.yLo - gh * 0.36 + i * gh * 0.24, P.front + 0.13); } }
      add(box(gw, gh * 0.9, 0.1, U.plate), 0, y0 + H * 0.35, P.back - 0.06); }
    if (bl >= 3 && B.gun && B.gun.children.length) { const sh = box(0.75, 0.42, 0.06, U.plate); sh.position.set(0, 0.08, 0.32); B.gun.add(sh); for (const x of [-0.25, 0.25]) { const r = cyl(0.04, 0.04, 0.05, U.chrome, 6); r.rotation.x = Math.PI / 2; r.position.set(x, 0.2, 0.36); B.gun.add(r); } }
  }
  // MOTOR: escapes cromados → + chimeneas laterales → + compresor sobre el capó y llamas en las chimeneas
  if (mo) {
    const pipes = PM('tu_doble'); if (pipes) { uni(pipes, W * 0.55); add(pipes, 0, y0 + H * 0.3, P.back - pipes.userData.dim.z * 0.25); }
    const stacks = mo >= 2 && PM('dv_chimeneas');
    for (const sd of [-1, 1]) { const x = sd * W * 0.28, y = y0 + H * 0.28; if (!pipes) { const p = cyl(0.09, 0.11, 0.7, U.chrome, 12); p.rotation.x = Math.PI / 2; add(p, x, y, P.back - 0.22); }
      if (!pipes) { const tip = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 14), U.glow); add(tip, x, y, P.back - 0.58); }
      if (mo >= 2) { const sx = sd * (P.sideMid + 0.16), h = (P.top - y0) * 0.55 + 0.35, z = -L * 0.22;
        if (stacks) { const m = sd < 0 ? stacks : PM('dv_chimeneas'); uni(m, h * 1.1).rotation.y = Math.PI / 2; add(m, sx + sd * 0.05, y0 + H * 0.35 + h * 0.55, z); }
        else { add(cyl(0.1, 0.1, h, U.chrome, 12), sx, y0 + H * 0.35 + h / 2, z); add(cyl(0.13, 0.11, 0.14, U.dark, 12), sx, y0 + H * 0.35 + h, z); }
        put(tube(new THREE.Vector3(sx, y0 + H * 0.35, z), new THREE.Vector3(sd * (P.sideMid - 0.05), y0 + H * 0.3, z + 0.3), 0.08, U.chrome));
        if (mo >= 3) for (const dz of stacks ? [-0.26 * h, 0.26 * h] : [0]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 10), U.hot); f.userData.flame = 1; add(f, sx + sd * 0.05, y0 + H * 0.35 + h * 1.1 + 0.3, z + dz); } } }
    const blower = mo >= 3 && PM('dv_compresor'); if (blower) { uni(blower, 0.95); add(blower, 0, P.hood + blower.userData.dim.y / 2 - 0.06, Math.min(P.hoodZ, P.front - 0.6)); }
    if (mo >= 3 && !blower) { const hy = P.hood, hz = Math.min(P.hoodZ, P.front - 0.6);
      add(box(0.62, 0.32, 0.55, U.chrome), 0, hy + 0.16, hz); add(box(0.7, 0.08, 0.6, U.dark), 0, hy + 0.34, hz);
      const scoop = add(box(0.5, 0.26, 0.36, U.dark), 0, hy + 0.5, hz + 0.05); scoop.rotation.x = -0.15;
      for (const x of [-0.2, 0.2]) { const b = cyl(0.07, 0.07, 0.16, U.glow, 10); add(b, x, hy + 0.66, hz + 0.05); }
      const pul = cyl(0.14, 0.14, 0.08, U.dark, 14); pul.rotation.x = Math.PI / 2; add(pul, 0, hy + 0.12, hz + 0.32); }
  }
  // EMBESTIDA: defensa de tubo → + púas → + pala en cuña con púas grandes
  if (em) { const zf = P.front + 0.2, y = P.yLo, bw = Math.min(W * 0.98, P.sideLo * 2 + 0.1);
    const bull = em >= 2 && PM('dv_defensa'); if (bull) { uni(bull, bw * 1.02); add(bull, 0, y + 0.05, zf - 0.1 + bull.userData.dim.z * 0.35); }
    if (!bull) { const bar = cyl(0.09, 0.09, bw, U.chrome, 12); bar.rotation.z = Math.PI / 2; add(bar, 0, y, zf);
      const bar2 = cyl(0.07, 0.07, bw * 0.8, U.chrome, 12); bar2.rotation.z = Math.PI / 2; add(bar2, 0, y + H * 0.16, zf - 0.04);
      for (const x of [-bw * 0.38, bw * 0.38]) { put(tube(new THREE.Vector3(x, y - 0.05, zf), new THREE.Vector3(x, y + H * 0.18, zf - 0.04), 0.07, U.chrome)); put(tube(new THREE.Vector3(x, y, zf), new THREE.Vector3(x, y, P.front - 0.15), 0.08, U.dark)); } }
    if (em >= 2 && !bull) for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.45, 8), U.chrome); c.rotation.x = Math.PI / 2; add(c, -bw * 0.4 + i * bw * 0.2, y, zf + 0.28); }
    const plow = em >= 3 && PM('dv_pala'); if (plow) { uni(plow, Math.min(W * 1.05, H * 0.62 / plow.userData.size.y)); add(plow, 0, y0 + plow.userData.dim.y / 2 + 0.05, zf + (bull ? bull.userData.dim.z * 0.7 : 0.3) + plow.userData.dim.z * 0.45); }
    if (em >= 3 && !plow) { const pw = W * 0.6, ph = Math.min(H * 0.4, 1.05), pz = zf + 0.5;
      for (const sd of [-1, 1]) { const b = add(box(pw, ph, 0.12, U.plate2), sd * pw * 0.47, y0 + ph / 2 + 0.05, pz - 0.22); b.rotation.y = -sd * 0.42; b.rotation.x = -0.12;
        const e = cyl(0.05, 0.05, pw, U.chrome, 8); e.rotation.z = Math.PI / 2; b.add(e); e.position.set(0, ph / 2, 0.02); const e2 = e.clone(); e2.position.y = -ph / 2 + 0.03; b.add(e2);
        for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.7, 8), U.steel); c.rotation.x = Math.PI / 2; add(c, sd * (0.15 + i * pw * 0.32), y0 + ph * 0.45 + 0.05, pz + 0.18 - i * 0.18); } }
      add(box(0.14, ph, 0.14, U.dark), 0, y0 + ph / 2 + 0.05, pz + 0.02); for (const x of [-W * 0.4, W * 0.4]) add(box(W * 0.24, ph * 0.12, 0.12, U.hazard), x, y0 + ph * 0.92, pz - 0.36); }
  }
  B.upFlames = []; g.traverse(m => { if (m.userData.flame) B.upFlames.push(m); });
  return g;
}
// pintura completa: la chapa toma el color elegido y conserva las sombras, el óxido y los golpes del modelo
function fullPaint(mat, hex) {
  if (!mat.map) { mat.color.setHex(hex); return; }
  mat.color.setHex(hex);
  mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', [
    '#ifdef USE_MAP', 'vec4 sdc = texture2D( map, vMapUv );', 'float lum = dot( sdc.rgb, vec3( 0.299, 0.587, 0.114 ) );',
    'vec3 painted = diffuseColor.rgb * clamp( pow( lum, 0.7 ) * 1.9, 0.0, 1.25 );',
    'diffuseColor.rgb = mix( sdc.rgb, painted, smoothstep( 0.035, 0.12, lum ) );', 'diffuseColor.a *= sdc.a;', '#endif'].join('\n')); };
  mat.customProgramCacheKey = () => 'fullPaint'; mat.needsUpdate = true;
}
// ruedas que vienen modeladas dentro de la carrocería: se separan una vez por modelo para que giren de verdad
// (se buscan donde el vehículo toca el piso, se mide cada goma por su silueta de costado y sus triángulos pasan a una pieza que gira sobre su eje)
const _split = {};
function splitWheels(id) {
  if (_split[id] !== undefined) return _split[id];
  const src = GLB[id]; if (!src) return (_split[id] = null);
  src.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(src.matrixWorld).invert(), parts = [];
  src.traverse(m => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return; const M4 = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), NM = new THREE.Matrix3().getNormalMatrix(M4), G = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); G.applyMatrix4(M4); parts.push({ m, G }); });
  if (!parts.length) return (_split[id] = null);
  // todos los triángulos juntos (en el espacio del modelo)
  let minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9, maxX = 0;
  for (const { G } of parts) { const P = G.attributes.position.array; for (let i = 0; i < P.length; i += 3) { minY = Math.min(minY, P[i + 1]); maxY = Math.max(maxY, P[i + 1]); minZ = Math.min(minZ, P[i + 2]); maxZ = Math.max(maxZ, P[i + 2]); maxX = Math.max(maxX, Math.abs(P[i])); } }
  const H = maxY - minY, Lz = maxZ - minZ, wheels = [];
  for (const sd of [1, -1]) {
    // apoyos en el piso de este lado: grupos de puntos bajos separados en z
    let mY = 1e9; for (const { G } of parts) { const P = G.attributes.position.array; for (let i = 0; i < P.length; i += 3) if (P[i] * sd > maxX * 0.25 && P[i + 1] < mY) mY = P[i + 1]; } // el piso de este lado (algunos modelos vienen apenas inclinados)
    const pz = []; for (const { G } of parts) { const P = G.attributes.position.array; for (let i = 0; i < P.length; i += 3) if (P[i] * sd > maxX * 0.25 && P[i + 1] < mY + H * 0.08) pz.push([P[i + 2], P[i + 1]]); }
    pz.sort((a, b) => a[0] - b[0]); const groups = []; let g0 = null;
    for (const q of pz) { if (!g0 || q[0] - g0[g0.length - 1][0] > Lz * 0.03) groups.push(g0 = [q]); else g0.push(q); }
    const gY = new Map(); for (const gr of groups) { const m = Math.min(...gr.map(q => q[1])); gY.set(gr, m); gr.splice(0, gr.length, ...gr.filter(q => q[1] < m + H * 0.025).map(q => q[0])); } // cada apoyo con su propio piso (ruedas de distinto tamaño o modelo apenas inclinado)
    for (const gr of groups) {
      if (gr.length < 6) continue; const zc0 = (gr[0] + gr[gr.length - 1]) / 2, mYs = mY; mY = gY.get(gr); // se mide desde el piso de esta rueda
      // silueta de costado de este lado, alrededor del apoyo
      const cs = H / 220, R0 = H * 0.5, z0 = zc0 - R0 * 1.6, NZ = Math.ceil(R0 * 3.2 / cs), NY = Math.ceil(H * 0.8 / cs), mask = new Uint8Array(NZ * NY);
      for (const { G } of parts) { const P = G.attributes.position.array;
        for (let t = 0; t < P.length; t += 9) { const cx = (P[t] + P[t + 3] + P[t + 6]) / 3; if (cx * sd < maxX * 0.25) continue;
          const ys = [P[t + 1], P[t + 4], P[t + 7]].map(y => (y - mY) / cs), zz = [P[t + 2], P[t + 5], P[t + 8]].map(z => (z - z0) / cs);
          const ya = Math.max(0, Math.floor(Math.min(...ys))), yb = Math.min(NY - 1, Math.ceil(Math.max(...ys))), za = Math.max(0, Math.floor(Math.min(...zz))), zb = Math.min(NZ - 1, Math.ceil(Math.max(...zz))); if (ya > yb || za > zb) continue;
          const d = (ys[1] - ys[2]) * (zz[0] - zz[2]) + (zz[2] - zz[1]) * (ys[0] - ys[2]); if (Math.abs(d) < 1e-9) continue;
          for (let r = ya; r <= yb; r++) for (let q = za; q <= zb; q++) { const py = r + 0.5, pz = q + 0.5, l1 = ((ys[1] - ys[2]) * (pz - zz[2]) + (zz[2] - zz[1]) * (py - ys[2])) / d, l2 = ((ys[2] - ys[0]) * (pz - zz[2]) + (zz[0] - zz[2]) * (py - ys[2])) / d; if (l1 >= -0.05 && l2 >= -0.05 && 1 - l1 - l2 >= -0.05) mask[r * NZ + q] = 1; } } }
      const run = (r, qc) => { if (r < 0 || r >= NY) return null; let q = Math.round(qc); if (!mask[r * NZ + q]) { let f = -1; for (let k = 1; k < NZ * 0.1; k++) { if (mask[r * NZ + q + k]) { f = q + k; break; } if (mask[r * NZ + q - k]) { f = q - k; break; } } if (f < 0) return null; q = f; } let a = q, b = q; while (a > 0 && mask[r * NZ + a - 1]) a--; while (b < NZ - 1 && mask[r * NZ + b + 1]) b++; return [a, b]; };
      const med = A => A.slice().sort((p, q) => p - q)[Math.floor(A.length / 2)];
      const Rs = [], Zs = []; let mid = (zc0 - z0) / cs;
      for (let r = 2; r < NY * 0.5; r++) { const ab = run(r, mid); if (!ab) continue; const h = (r + 0.5) * cs, w = (ab[1] - ab[0] + 1) * cs / 2; Rs.push((w * w + h * h) / (2 * h)); Zs.push(z0 + (ab[0] + ab[1] + 1) / 2 * cs); if (Rs.length < 6) mid = (ab[0] + ab[1]) / 2; }
      if (Rs.length < 8) continue; const n6 = Math.max(6, Math.round(Rs.length * 0.35)), R1 = med(Rs.slice(0, n6)), Z1 = med(Zs.slice(0, n6));
      if (!(R1 > H * 0.08 && R1 < H * 0.6)) continue;
      const W = []; for (let r = Math.round(R1 * 0.55 / cs); r <= Math.round(R1 * 1.45 / cs); r++) { const ab = run(r, (Z1 - z0) / cs); if (ab && Math.abs((ab[0] + ab[1] + 1) / 2 * cs + z0 - Z1) < R1 * 0.08) W.push((ab[1] - ab[0] + 1) * cs / 2); }
      let R = R1; if (W.length > 5) { W.sort((p, q) => p - q); const w85 = W[Math.floor(W.length * 0.85)]; if (w85 > R1 * 0.85 && w85 < R1 * 1.25) R = Math.max(R1, w85); }
      const yc = mY + R, zc = Z1;
      // hasta dónde llega la rueda hacia adentro: rodajas desde afuera mientras sigan siendo un disco grande
      let xo = 0; for (const { G } of parts) { const P = G.attributes.position.array; for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i + 1] - yc, P[i + 2] - zc) < R && P[i] * sd > xo) xo = P[i] * sd; }
      const sl = R * 0.06, N = Math.ceil(R * 1.6 / sl), md = new Float32Array(N), cn = new Uint32Array(N);
      for (const { G } of parts) { const P = G.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const j = Math.floor((xo - P[i] * sd) / sl); if (j < 0 || j >= N) continue; const dd = Math.hypot(P[i + 1] - yc, P[i + 2] - zc); if (dd > R * 1.04) continue; cn[j]++; if (dd > md[j]) md[j] = dd; } }
      let last = 0, miss = 0; for (let j = 0; j < N; j++) { if (cn[j] >= 3 && md[j] > R * 0.6) { last = j; miss = 0; } else if (++miss >= 2) break; }
      const xi = xo - (last + 1) * sl; wheels.push({ sd, yc, zc, R, xi, xo, xc: sd * (xi + xo) / 2 }); mY = mYs;
    }
  }
  if (wheels.length < 2) return (_split[id] = null);
  const fz = Math.max(...wheels.map(w => w.zc));
  // reparto de triángulos: los que caen dentro del cilindro de una rueda pasan a esa rueda
  const out = { body: [], wheels: wheels.map(w => ({ ...w, front: w.zc > fz - Lz * 0.05, geos: [] })) };
  for (const { m, G } of parts) {
    const P = G.attributes.position.array, cnt = P.length / 9, own = new Int16Array(cnt).fill(-1);
    for (let t = 0; t < cnt; t++) { const b = t * 9, cx = (P[b] + P[b + 3] + P[b + 6]) / 3, cy = (P[b + 1] + P[b + 4] + P[b + 7]) / 3, cz = (P[b + 2] + P[b + 5] + P[b + 8]) / 3;
      for (let w = 0; w < wheels.length; w++) { const W = wheels[w]; if (cx * W.sd < W.xi - W.R * 0.06 || cx * W.sd > W.xo + W.R * 0.1) continue; if (Math.hypot(cy - W.yc, cz - W.zc) < W.R * 1.05) { own[t] = w; break; } } }
    const pick = (w) => { const idx = []; for (let t = 0; t < cnt; t++) if (own[t] === w) idx.push(t); if (!idx.length) return null;
      const g = new THREE.BufferGeometry(); for (const [k, A] of Object.entries(G.attributes)) { const S = A.itemSize, src2 = A.array, dst = new src2.constructor(idx.length * 3 * S); idx.forEach((t, i) => { for (let v = 0; v < 3 * S; v++) dst[i * 3 * S + v] = src2[t * 3 * S + v]; }); g.setAttribute(k, new THREE.BufferAttribute(dst, S, A.normalized)); } return g; };
    const bg = pick(-1); if (bg) out.body.push({ g: bg, mat: m.material });
    out.wheels.forEach((W, w) => { const g = pick(w); if (g) { g.translate(-W.xc, -W.yc, -W.zc); W.geos.push({ g, mat: m.material }); } });
  }
  out.wheels = out.wheels.filter(W => W.geos.length);
  return (_split[id] = out.wheels.length >= 2 ? out : null);
}
function buildVehicle3D(V, paint) {
  const F = FIT[V.id], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const SP = F.noWheels && !F.deer ? splitWheels(V.id) : null; // ruedas modeladas: se separan para que giren
  let shell, spW = null;
  if (SP) { shell = new THREE.Group(); const mats = new Map(), matOf = m0 => { if (!mats.has(m0)) { const mm = m0.clone(); if (paint != null && !F.noPaint) fullPaint(mm, paint); mats.set(m0, mm); } return mats.get(m0); };
    for (const { g, mat } of SP.body) { const me = new THREE.Mesh(g, matOf(mat)); me.castShadow = true; shell.add(me); }
    spW = SP.wheels.map(W => { const piv = new THREE.Group(), wh = new THREE.Group(); piv.position.set(W.xc, W.yc, W.zc); piv.add(wh); for (const { g, mat } of W.geos) { const me = new THREE.Mesh(g, matOf(mat)); me.castShadow = true; wh.add(me); } shell.add(piv); return { piv, wh, front: W.front, R: W.R }; }); }
  else { shell = GLB[V.id].clone(true); shell.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); if (paint != null && !F.noPaint) fullPaint(m.material, paint); } }); }
  const bb = new THREE.Box3().setFromObject(shell), size = bb.getSize(new THREE.Vector3()), sc = F.L / size.z;
  shell.scale.setScalar(sc); const bottom = F.tracks || F.noWheels ? 0 : F.wr - F.wy;
  shell.position.set(-(bb.min.x + bb.max.x) / 2 * sc, bottom - bb.min.y * sc, -(bb.min.z + bb.max.z) / 2 * sc); body.add(shell);
  const W = size.x * sc, H = size.y * sc, top = bottom + H;
  const wheels = spW ? spW.map(w => ({ piv: w.piv, wh: w.wh, front: w.front, r: w.R * sc })) : [], wx = W / 2 - 0.12 + F.out;
  if (!F.tracks && !F.noWheels) for (const [x, z] of [[-wx, F.zf], [wx, F.zf], [-wx, F.zr], [wx, F.zr]]) {
    const piv = new THREE.Group(); piv.position.set(x, F.wr, z); root.add(piv);
    const wh = wheel({ ...V, wr: F.wr }, V.id === 'pincho'); piv.add(wh); wheels.push({ piv, wh, front: z > 0 });
  }
  // piezas que se sueltan con los golpes: blindaje lateral, faros, púas, rueda de auxilio y caños
  const steel = M(0x8c949c, { map: rustTex(), r: 0.45, m: 0.75 }), dark = M(0x2a2826, { r: 0.7, m: 0.5 }), light = M(0xfff0b0, { e: 0xffd070, ei: 1.2 }), tint = M(paint ?? V.color, { map: rustTex(), r: 0.8, m: 0.35 });
  const heavy = !!(F.tracks || V.boom || F.noWheels); // los nuevos ya vienen blindados: solo tornillos y rueda de auxilio
  for (const sd of [-1, 1]) { const pl = heavy ? new THREE.Group() : box(0.12, H * 0.32, F.L * 0.32, tint, sd * (W / 2 + 0.04), bottom + H * 0.32, -0.2, true); body.add(pl);
    for (const z of [-0.6, 0.2]) { const r = cyl(0.07, 0.07, 0.06, steel, 6); r.rotation.z = Math.PI / 2; r.position.set(sd * (W / 2 + 0.12), bottom + H * 0.36, z); body.add(r); r.userData.part = true; } }
  if (!heavy) for (const x of [-0.6, 0, 0.6]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 8), steel); c.rotation.x = Math.PI / 2; c.position.set(x * W * 0.4, bottom + 0.3, F.L / 2 + 0.1); body.add(c); c.userData.part = true; }
  const spare = new THREE.Group(); spare.position.set(0, bottom + H * 0.45, -F.L / 2 - 0.05); spare.rotation.y = Math.PI / 2;
  const sw = wheel({ ...V, wr: 0.42 }, false); sw.scale.set(0.6, 1, 1); spare.add(sw); body.add(spare);
  spare.traverse(m => { if (m.isMesh) m.userData.part = false; }); if (!F.deer) { const sp = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 6, 14), dark); sp.position.copy(spare.position); body.add(sp); sp.userData.part = true; } body.remove(spare);
  const deer = F.deer && GLB.reno ? addReindeer(root, F.L) : null;
  const gun = new THREE.Group(); gun.position.set(0, bottom + F.gun[0], F.gun[1]);
  if (!F.noGun) { gun.add(box(0.5, 0.3, 0.6, dark)); for (const x of [-0.12, 0.12]) { const b = cyl(0.06, 0.06, 0.9, dark, 8); b.rotation.x = Math.PI / 2; b.position.set(x, 0.02, 0.6); gun.add(b); } } // el tanque dispara por su cañón
  gun.children.forEach(m => { m.userData.baseGun = true; });
  body.add(gun);
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { root, body, wheels, gun, seat: [bottom + F.seat[0], F.seat[1]], top, shell, wr: F.wr || 0.6, deer, noDriver: !!F.noDriver };
}
// cuatro renos en dos parejas delante del trineo, con arneses dorados y riendas hasta el trineo; galopan según la velocidad
// patas del reno: el modelo es una sola pieza sin esqueleto, así que cada vértice bajo la cadera se asigna a una pata (delantera/trasera, izquierda/derecha)
// y en el shader gira alrededor de su cadera; el peso crece hacia la pezuña para que la pata se doble sin cortes
const LEG_GLSL = `#include <begin_vertex>
  if (aLeg > 0.5) { float ang = (aLeg < 1.5 ? uA.x : aLeg < 2.5 ? uA.y : aLeg < 3.5 ? uA.z : uA.w) * aW; vec3 pv = aLeg < 2.5 ? vec3(0.0, -0.3, 0.33) : vec3(0.0, -0.26, -0.45);
    vec3 dd = transformed - pv; float cs = cos(ang), sn = sin(ang); transformed = pv + vec3(dd.x, dd.y * cs - dd.z * sn, dd.y * sn + dd.z * cs); }`;
let _renoRig = null;
function renoRig() {
  if (_renoRig) return _renoRig; const src = GLB.reno; src.updateMatrixWorld(true); let mesh = null; src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const rel = new THREE.Matrix4().copy(src.matrixWorld).invert().multiply(mesh.matrixWorld), g0 = mesh.geometry, geo = new THREE.BufferGeometry(), n = g0.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(rel);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(g0.attributes.position, i).applyMatrix4(rel); P.set([v.x, v.y, v.z], i * 3); if (g0.attributes.normal) { v.fromBufferAttribute(g0.attributes.normal, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], i * 3); } }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (g0.attributes.normal) geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); else geo.computeVertexNormals();
  for (const k of ['uv', 'color']) if (g0.attributes[k]) geo.setAttribute(k, g0.attributes[k]); if (g0.index) geo.setIndex(g0.index);
  const leg = new Float32Array(n), w = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], hip = z > -0.05 ? -0.3 : -0.26; if (y >= hip) continue;
    leg[i] = (z > -0.05 ? 1 : 3) + (x > 0 ? 1 : 0); w[i] = Math.min(1, (hip - y) / 0.3); }
  geo.setAttribute('aLeg', new THREE.BufferAttribute(leg, 1)); geo.setAttribute('aW', new THREE.BufferAttribute(w, 1)); geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.3;
  return (_renoRig = { geometry: geo, material: mesh.material });
}
function addReindeer(root, L) {
  const src = GLB.reno, bb = new THREE.Box3().setFromObject(src), sz = bb.getSize(new THREE.Vector3()), sc = 1.75 / sz.y, len = sz.z * sc;
  const g = new THREE.Group(); g.name = 'renos'; root.add(g); const list = [], rein = M(0x5a3418, { r: 0.8, m: 0 }), gold = M(0xe8b830, { r: 0.3, m: 0.9 });
  const pos = [[-0.62, L / 2 + 0.25 + len * 0.5], [0.62, L / 2 + 0.25 + len * 0.5], [-0.62, L / 2 + 0.55 + len * 1.5], [0.62, L / 2 + 0.55 + len * 1.5]];
  pos.forEach(([x, z], i) => { const piv = new THREE.Group(); piv.position.set(x, 0, z); g.add(piv);
    const rig = renoRig(), u = { uA: { value: new THREE.Vector4() } }, mat = rig.material.clone(); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLeg; attribute float aW; uniform vec4 uA;').replace('#include <begin_vertex>', LEG_GLSL); }; mat.customProgramCacheKey = () => 'renoLeg';
    const d = new THREE.Mesh(rig.geometry, mat); d.castShadow = true; d.scale.setScalar(sc); d.position.set(-(bb.min.x + bb.max.x) / 2 * sc, -bb.min.y * sc, -(bb.min.z + bb.max.z) / 2 * sc); piv.add(d);
    list.push({ piv, ph: i * 1.7 + (i % 2) * 0.9, u: u.uA.value }); });
  for (const x of [-0.62, 0.62]) { // varas del arnés: del trineo a cada fila de renos
    const a = new THREE.Vector3(x * 0.8, 1.05, L / 2 - 0.2), b = new THREE.Vector3(x, 1.05, L / 2 + 0.3 + len * 0.3), c = new THREE.Vector3(x, 1.05, L / 2 + 0.6 + len * 1.3);
    g.add(tube(a, b, 0.045, rein)); g.add(tube(b, c, 0.04, rein));
    for (const p of [b, c]) { const bell = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), gold); bell.position.copy(p); bell.position.y -= 0.08; g.add(bell); } }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return list;
}
export function gallop(B, t, spd, air) { // los renos galopan (y en el aire "vuelan" con las patas recogidas)
  if (!B.deer) return; const k = clamp(spd / 14, 0, 1), w = 7 + spd * 0.35;
  for (const R of B.deer) { const p = t * w + R.ph, s = Math.sin(p); R.piv.position.y = air ? 0.35 + Math.sin(t * 3 + R.ph) * 0.12 : Math.max(0, s) * 0.32 * k; R.piv.rotation.x = air ? -0.18 : s * 0.13 * k - 0.04 * k;
    /* patas: galope (delanteras y traseras en contrafase, izq/der algo desfasadas); quieto, casi sin mover; en el aire, recogidas */
    if (R.u) { const a = 0.08 + 0.5 * k; if (air) R.u.set(-0.55, -0.5, 0.5, 0.55); else R.u.set(Math.sin(p) * a, Math.sin(p + 0.5) * a, Math.sin(p + Math.PI) * a, Math.sin(p + Math.PI + 0.5) * a); } }
}
function buildVehicleParts(V, paint = null) {
  if (!FIT[V.id] || ['excavadora', 'cisterna', 'tanque', 'quitanieves', 'autobus'].includes(V.id)) V = { ...V, id: V.tracks || V.mass > 1.8 ? 'ariete' : 'monstruo' }; else if (['buggy', 'bolido'].includes(V.id)) V = { ...V, id: V.id === 'buggy' ? 'chatarra' : 'pincho' }; // sin modelo 3D: se arma con piezas parecidas
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const col = paint ?? V.color, rust = M(col, { map: rustTex(), r: 0.8, m: 0.35 }), dark = M(0x2a2826, { r: 0.7, m: 0.5 }), steel = M(0x8c949c, { map: rustTex(), r: 0.45, m: 0.75 });
  const cage = M(0x222222, { r: 0.5, m: 0.7 }), light = M(0xfff0b0, { e: 0xffd070, ei: 1.2 });
  const r = V.wr, L = 4.2, W = 2.3, y0 = r * 0.85 + (V.id === 'monstruo' ? 0.55 : 0.1); // altura del chasis
  const wheels = [];
  const wz = V.id === 'monstruo' ? 1.75 : 1.55, wx = V.id === 'monstruo' ? 1.45 : 1.25;
  for (const [x, z] of [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]]) {
    const piv = new THREE.Group(); piv.position.set(x, r, z); root.add(piv);
    const wh = wheel(V, V.id === 'pincho'); piv.add(wh); wheels.push({ piv, wh, front: z > 0 });
  }
  body.add(box(W - 0.3, 0.32, L, dark, 0, y0, 0)); // chasis
  if (V.id === 'monstruo') { // suspensión alta a la vista
    for (const w of wheels) body.add(tube(new THREE.Vector3(w.piv.position.x * 0.55, y0, w.piv.position.z), new THREE.Vector3(w.piv.position.x * 0.9, r, w.piv.position.z), 0.1, steel));
  }
  const top = y0 + 0.16;
  if (V.id === 'chatarra') {
    body.add(box(1.9, 0.55, 2.6, rust, 0, top + 0.27, -0.4, true));
    body.add(box(1.2, 0.5, 1.0, steel, 0, top + 0.25, 1.4, true)); // motor
    for (const x of [-0.35, 0.35]) { const p = cyl(0.09, 0.09, 1.1, steel); p.position.set(x, top + 0.95, 1.5); body.add(p); p.userData.part = true; }
    const A = (x, y, z) => new THREE.Vector3(x, y, z); // jaula antivuelco
    for (const x of [-0.85, 0.85]) { body.add(tube(A(x, top + 0.5, -1.5), A(x * 0.9, top + 1.55, -0.9), 0.06, cage)); body.add(tube(A(x, top + 0.5, 0.5), A(x * 0.9, top + 1.55, -0.2), 0.06, cage)); body.add(tube(A(x * 0.9, top + 1.55, -0.9), A(x * 0.9, top + 1.55, -0.2), 0.06, cage)); }
    body.add(tube(A(-0.77, top + 1.55, -0.55), A(0.77, top + 1.55, -0.55), 0.06, cage));
    for (const x of [-0.7, 0, 0.7]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6, 8), steel); c.rotation.x = Math.PI / 2; c.position.set(x, top + 0.15, 2.25); body.add(c); c.userData.part = true; }
  } else if (V.id === 'monstruo') {
    body.add(box(2.0, 0.7, 1.7, rust, 0, top + 0.35, 1.1, true)); // capó
    body.add(box(2.0, 0.55, 1.4, rust, 0, top + 0.28, -1.35, true)); // caja
    const A = (x, y, z) => new THREE.Vector3(x, y, z);
    for (const x of [-0.95, 0.95]) for (const z of [0.2, -0.6]) body.add(tube(A(x, top + 0.3, z), A(x * 0.92, top + 1.45, z), 0.07, cage)); // cabina abierta
    body.add(box(1.85, 0.08, 0.95, cage, 0, top + 1.48, -0.2, true));
    body.add(box(2.1, 0.18, 0.35, steel, 0, top + 0.2, 2.1, true)); // paragolpes
    for (const x of [-0.6, -0.2, 0.2, 0.6]) { const l = box(0.28, 0.22, 0.12, light, x, top + 1.62, 0.25); body.add(l); }
    for (const x of [-0.75, 0.75]) { const p = cyl(0.11, 0.11, 1.3, steel); p.position.set(x, top + 1.0, -0.75); body.add(p); p.userData.part = true; }
  } else if (V.id === 'ariete') {
    body.add(box(2.1, 0.9, 3.0, rust, 0, top + 0.45, -0.4, true));
    const plow = box(2.6, 1.0, 0.25, steel, 0, top + 0.25, 2.05, true); plow.rotation.x = -0.45; body.add(plow);
    for (const x of [-1.1, 1.1]) { const s = box(0.15, 0.7, 2.6, steel, x, top + 0.5, -0.4, true); body.add(s); }
    for (const x of [-0.9, -0.3, 0.3, 0.9]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 8), steel); c.rotation.x = Math.PI / 2; c.position.set(x, top + 0.35, 2.35); body.add(c); c.userData.part = true; }
    body.add(box(1.0, 0.25, 0.9, dark, 0, top + 1.0, -0.2)); // escotilla
    for (const z of [-1.5, -0.9]) body.add(box(1.8, 0.12, 0.2, steel, 0, top + 0.95, z, true));
  } else { // pincho
    const nose = box(1.6, 0.4, 2.0, rust, 0, top + 0.2, 0.9, true); nose.rotation.x = 0.12; body.add(nose);
    body.add(box(1.8, 0.55, 1.6, rust, 0, top + 0.3, -0.9, true));
    const eng = box(1.1, 0.7, 0.9, steel, 0, top + 0.75, -1.5, true); body.add(eng);
    for (const x of [-0.4, 0, 0.4]) { const p = cyl(0.08, 0.1, 0.9, steel); p.position.set(x, top + 1.3, -1.7); p.rotation.x = -0.4; body.add(p); p.userData.part = true; }
    const A = (x, y, z) => new THREE.Vector3(x, y, z); // aguijón
    const st = tube(A(0, top + 0.6, -2.0), A(0, top + 1.8, -1.7), 0.09, steel); body.add(st); st.userData.part = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 8), M(0xd03020, { m: 0.5 })); tip.position.set(0, top + 1.95, -1.55); tip.rotation.x = 0.9; body.add(tip); tip.userData.part = true;
  }
  // arma en el techo (siempre a la vista: aquí sale lo que dispares)
  const gun = new THREE.Group(); gun.position.set(0, top + (V.id === 'monstruo' ? 1.6 : V.id === 'ariete' ? 1.15 : V.id === 'pincho' ? 0.65 : 1.62), V.id === 'pincho' ? 0.6 : -0.4);
  gun.add(box(0.5, 0.3, 0.6, dark)); for (const x of [-0.12, 0.12]) { const b = cyl(0.06, 0.06, 0.9, cage, 8); b.rotation.x = Math.PI / 2; b.position.set(x, 0.02, 0.6); gun.add(b); }
  gun.children.forEach(m => { m.userData.baseGun = true; });
  body.add(gun);
  const seat = { chatarra: [top + 0.15, -0.55], monstruo: [top + 0.25, -0.2], ariete: [top + 0.55, -0.15], pincho: [top + 0.1, 0.0] }[V.id];
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { root, body, wheels, gun, seat, top };
}

// auto chatarra aplastado: la carrocería 3D de un vehículo del juego, achatada, oxidada y sin ruedas
const WRECK_IDS = ['chatarra', 'ariete', 'pincho', 'cisterna', 'buggy', 'bolido', 'monstruo', 'quitanieves'];
const _wreckM = {};
function crushed(k, tint, T) {
  const ids = WRECK_IDS.filter(id => GLB[id]); if (!ids.length) return null;
  const id = ids[k % ids.length], src = GLB[id], key = id + ':' + T;
  const g = src.clone(true), bb = new THREE.Box3().setFromObject(src), size = bb.getSize(new THREE.Vector3()), sc = 4.2 / size.z;
  g.traverse(m => { if (!m.isMesh) return; const mm = _wreckM[key + m.material.uuid] || (_wreckM[key + m.material.uuid] = (() => { const x = m.material.clone(); x.color = new THREE.Color(T === 'glaciar' ? 0x8a98a8 : T === 'caldera' ? 0x4a3a34 : 0x8a7262); x.roughness = 0.9; x.metalness = 0.35; return x; })()); m.material = mm; m.castShadow = m.receiveShadow = true; });
  g.scale.set(sc * (1 + (k % 3) * 0.05), sc * (0.45 + (k % 4) * 0.06), sc); g.position.set(-(bb.min.x + bb.max.x) / 2 * sc, -bb.min.y * sc * 0.5 - 0.15, -(bb.min.z + bb.max.z) / 2 * sc);
  const w = new THREE.Group(); w.add(g); return w;
}
// ---------- el campo ----------
function buildField(D, A = ARENAS[0], mode = 'clasico') {
  const T0 = A.id, T = T0 === 'navidad' ? 'glaciar' : T0, xmas = T0 === 'navidad', g = new THREE.Group(); const obs = []; const ramps = []; const barrels = []; const lava = [];
  const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 72), new THREE.MeshStandardMaterial({ map: groundTex(T), roughness: T === 'glaciar' ? 0.35 : 0.95, metalness: T === 'glaciar' ? 0.15 : 0 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  photoGround(T, ground.material);
  const rockM = T === 'glaciar' ? new THREE.MeshStandardMaterial({ color: 0xbfe2fa, roughness: 0.2, metalness: 0.1, emissive: 0x1a3858, emissiveIntensity: 0.35, flatShading: true })
    : T === 'caldera' ? new THREE.MeshStandardMaterial({ color: 0x302826, roughness: 0.9, flatShading: true })
    : T === 'ciudad' ? new THREE.MeshStandardMaterial({ color: 0x8a8680, roughness: 0.95, flatShading: true })
    : T === 'puerto' ? new THREE.MeshStandardMaterial({ color: 0x4e565e, roughness: 0.8, flatShading: true })
    : T === 'base' ? new THREE.MeshStandardMaterial({ color: 0xb48c5c, roughness: 0.95, flatShading: true })
    : new THREE.MeshStandardMaterial({ color: 0x9a6a44, roughness: 0.95, flatShading: true });
  { const rt = rockTex(T), c0 = rockM.color.clone(); rockM.flatShading = false; rockM.map = rt; rockM.bumpMap = rt; rockM.bumpScale = 1.6; rockM.color.copy(c0.multiplyScalar(T === 'glaciar' ? 1.1 : 1.25)); rockM.needsUpdate = true; }
  photoRock(T, rockM);
  let rockK = 0;
  const rock = (x, z, s, h = 1) => { const m = new THREE.Mesh(rockGeo(rockK++ % 4), rockM); m.scale.setScalar(s * 1.05); m.position.set(x, s * 0.3 * h, z); m.scale.y = s * 1.05 * h; m.rotation.set(rnd(-0.15, 0.15), rnd(0, 6.28), rnd(-0.15, 0.15)); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const add = (m, x, y, z, yaw = 0) => { m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const glow = (c, i = 1.6) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.6 });
  // muralla del borde
  for (let k = 0; k < 96; k++) { const a = k / 96 * Math.PI * 2, rr = RA + 4 + rnd(0, 7); rock(Math.sin(a) * rr, Math.cos(a) * rr, rnd(4, 7.5), rnd(1, T === 'glaciar' ? 2.4 : 1.9)); }
  if (T === 'ciudad') { // barreras de concreto en el borde
    const con = photoMat('concreto', M(0xb8b2a8, { r: 0.9 }), 2.5, 0.6, 0xe8e2da); for (let k = 0; k < 74; k++) { const a = (k + 0.5) / 74 * Math.PI * 2; add(new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.6, 0.9), con), Math.sin(a) * (RA + 1.5), 0.8, Math.cos(a) * (RA + 1.5), a); }
  } else if (T === 'puerto') { // amarraderos de concreto con bolardos
    const con = photoMat('concreto', M(0x6a6e72, { r: 0.9 }), 2.5, 0.6, 0xa8acb0), bol = M(0x2a2c30, { r: 0.5, m: 0.6 }); for (let k = 0; k < 74; k++) { const a = (k + 0.5) / 74 * Math.PI * 2; add(new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.2, 1.4), con), Math.sin(a) * (RA + 1.5), 0.6, Math.cos(a) * (RA + 1.5), a); if (k % 3 === 0) add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1, 8), bol), Math.sin(a) * (RA + 0.4), 1.6, Math.cos(a) * (RA + 0.4)); }
  } else if (T === 'base') { // alambrada con postes y sacos
    const post = M(0x4a4a40, { r: 0.6, m: 0.5 }), wire = new THREE.MeshBasicMaterial({ color: 0x3a3a34, transparent: true, opacity: 0.6 });
    for (let k = 0; k < 90; k++) { const a = k / 90 * Math.PI * 2; add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3, 5), post), Math.sin(a) * (RA + 1.5), 1.5, Math.cos(a) * (RA + 1.5));
      for (const y of [0.9, 1.8, 2.7]) { const w = new THREE.Mesh(new THREE.BoxGeometry(2 * Math.PI * (RA + 1.5) / 90, 0.05, 0.05), wire); w.position.set(Math.sin(a + Math.PI / 90) * (RA + 1.5), y, Math.cos(a + Math.PI / 90) * (RA + 1.5)); w.rotation.y = a + Math.PI / 2 + Math.PI / 90; g.add(w); } }
  } else if (T !== 'glaciar') {
    const ft = corrugTex(T === 'caldera' ? 0x4a4040 : 0x8a7a68, false).clone(); ft.needsUpdate = true; ft.repeat.set(4, 1);
    const fence = new THREE.MeshStandardMaterial({ color: 0xffffff, map: ft, bumpMap: ft, bumpScale: 3, roughness: 0.7, metalness: 0.5 });
    for (let k = 0; k < 62; k++) { const a = (k + 0.5) / 62 * Math.PI * 2, m = new THREE.Mesh(new THREE.BoxGeometry(12.6, rnd(2.6, 3.6), 0.2), fence); m.position.set(Math.sin(a) * (RA + 1.5), 1.4, Math.cos(a) * (RA + 1.5)); m.rotation.y = a; m.rotation.z = rnd(-0.06, 0.06); m.castShadow = true; g.add(m); }
  }
  // paisaje lejano
  if (T === 'glaciar') { const snow = M(0xf4faff, { r: 0.7 }), ice = M(0x9ac8ea, { r: 0.3 }); for (let k = 0; k < 30; k++) { const a = rnd(0, 6.28), rr = rnd(160, 235), hh = rnd(40, 110), m = new THREE.Mesh(new THREE.ConeGeometry(rnd(22, 45), hh, 6), k % 3 ? snow : ice); add(m, Math.sin(a) * rr, hh / 2 - 2, Math.cos(a) * rr, rnd(0, 3)); } }
  else if (T === 'caldera') { const vM = M(0x241c1a, { r: 0.95 }); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28 + rnd(-0.2, 0.2), rr = rnd(170, 230), hh = rnd(50, 120), w = rnd(40, 70);
      const v = add(new THREE.Mesh(new THREE.CylinderGeometry(w * 0.18, w, hh, 9, 1, true), vM), Math.sin(a) * rr, hh / 2 - 2, Math.cos(a) * rr); v.material.side = THREE.DoubleSide;
      const top = new THREE.Mesh(new THREE.CircleGeometry(w * 0.18, 9), new THREE.MeshBasicMaterial({ color: 0xff7020 })); top.rotation.x = -Math.PI / 2; top.position.y = hh / 2 - 0.5; v.add(top); }
    const moat = new THREE.Mesh(new THREE.RingGeometry(RA + 13, RA + 40, 72), new THREE.MeshBasicMaterial({ color: 0xff5a10 })); moat.rotation.x = -Math.PI / 2; moat.position.y = 0.05; g.add(moat); }
  else if (T === 'ciudad') { const fac = new THREE.MeshStandardMaterial({ map: windowTex(), roughness: 0.9 }); for (let k = 0; k < 44; k++) { const a = k / 44 * 6.28 + rnd(-0.05, 0.05), rr = rnd(140, 220), hh = rnd(25, 85), w = rnd(14, 26);
      const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, hh, w), fac), Math.sin(a) * rr, hh / 2 - 1, Math.cos(a) * rr, a + rnd(-0.3, 0.3)); b.rotation.z = Math.random() < 0.2 ? rnd(-0.12, 0.12) : 0; } }
  else if (T === 'puerto') { // mar de tormenta, faro y barcos lejanos
    const sea = new THREE.Mesh(new THREE.RingGeometry(RA + 9, 260, 72), new THREE.MeshStandardMaterial({ color: 0x1e3448, roughness: 0.25, metalness: 0.4 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.4; g.add(sea);
    const lh = add(new THREE.Mesh(new THREE.CylinderGeometry(3, 4.5, 34, 10), M(0xe8e4dc, { r: 0.8 })), 0, 16, -RA - 60); const top = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 4, 10), glow(0xfff2b0, 2.2)); top.position.y = 19; lh.add(top);
    const hullM = M(0x3a2a22, { r: 0.8 }); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + 0.4, rr = rnd(170, 230), b = add(new THREE.Mesh(new THREE.BoxGeometry(12, 6, rnd(30, 50)), hullM), Math.sin(a) * rr, 0, Math.cos(a) * rr, a + rnd(-0.5, 0.5)); b.rotation.z = rnd(-0.25, 0.25); } }
  else if (T === 'base') { const mesa = M(0xa89068, { r: 0.95, flat: true }); for (let k = 0; k < 26; k++) { const a = rnd(0, 6.28), rr = rnd(160, 235); rock(Math.sin(a) * rr, Math.cos(a) * rr, rnd(14, 28), rnd(0.6, 1.4)); }
    const tw = M(0x5a5a4a, { r: 0.7, m: 0.4 }); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + 0.3, rr = RA + 22, t = new THREE.Group(); t.position.set(Math.sin(a) * rr, 0, Math.cos(a) * rr); g.add(t); // torres de vigilancia
      for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) t.add(box(0.3, 12, 0.3, tw, dx, 6, dz)); t.add(box(4.4, 2.4, 4.4, M(0x6a5a3a, { r: 0.9 }), 0, 13, 0)); const L = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), glow(0xfff0b0, 1.5)); L.position.set(0, 14.6, 0); t.add(L); } }
  else for (let k = 0; k < 34; k++) { const a = rnd(0, 6.28), rr = rnd(150, 230); rock(Math.sin(a) * rr, Math.cos(a) * rr, rnd(12, 26), rnd(1.2, 2.6)); } // mesetas lejanas
  // reparto de obstáculos (con semilla: igual para todos los jugadores)
  const rnd2 = (() => { let s = A.seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const r2 = (a, b) => a + rnd2() * (b - a);
  const free = (x, z, r) => Math.hypot(x, z) < RA - r - 6 && obs.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r + 5) && ramps.every(R => Math.hypot(R.x - x, R.z - z) > 12) && lava.every(L => Math.hypot(L.x - x, L.z - z) > L.r + r + 3);
  const place = (r, tries = 40) => { for (let t = 0; t < tries; t++) { const a = rnd2() * 6.28, d = 10 + rnd2() * (RA - 20); const x = Math.sin(a) * d, z = Math.cos(a) * d; if (free(x, z, r)) return [x, z]; } return null; };
  // rampas (el mismo reparto, girado distinto en cada arena)
  const rampM = new THREE.MeshStandardMaterial({ color: T === 'glaciar' ? 0x9ab8d0 : T === 'ciudad' ? 0x6a6a6c : 0x7a6a5a, map: rustTex(), roughness: 0.7, metalness: 0.5 });
  photoMat('placa', rampM, 1.5, 2.4, T === 'glaciar' ? 0xc8dcf0 : 0xd8d4d0, 2); rampM.roughness = 0.55; rampM.metalness = 0.7;
  const cr = Math.cos(A.rot), sr = Math.sin(A.rot);
  for (const [x0, z0, yaw0] of [[0, 26, 0], [-30, -18, 2.1], [32, -14, -2.0], [0, -44, Math.PI], [70, 40, -0.8], [-72, 38, 0.9], [62, -70, 2.6], [-66, -66, -2.4], [0, 88, Math.PI], [96, -10, -1.6], [-98, -4, 1.6]]) {
    const x = x0 * cr + z0 * sr, z = -x0 * sr + z0 * cr, yaw = yaw0 + A.rot;
    const L = 8, W = 5, H = 2.2, geo = new THREE.BufferGeometry(); // cuña
    const v = [-W / 2, 0, -L / 2, W / 2, 0, -L / 2, W / 2, H, L / 2, -W / 2, H, L / 2, -W / 2, 0, L / 2, W / 2, 0, L / 2];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex([0, 3, 2, 0, 2, 1, 4, 3, 0, 1, 2, 5, 4, 5, 2, 4, 2, 3]); geo.computeVertexNormals();
    const uv = [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0]; geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, rampM); m.position.set(x, 0, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; g.add(m);
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.9), new THREE.MeshBasicMaterial({ color: k % 2 ? 0x1a1a1a : 0xffc81a })); s.position.set((k - 1.5) * 1.1, H + 0.04, L / 2 - 0.5); m.add(s); }
    ramps.push({ x, z, yaw, L, W, H });
  }
  const scrap = new THREE.MeshStandardMaterial({ color: T === 'caldera' ? 0x2a2220 : T === 'glaciar' ? 0x6a7a88 : 0x5a4a40, map: rustTex(), roughness: 0.85, metalness: 0.5 });
  photoMat('chapa', scrap, 1, 1, T === 'caldera' ? 0x6a5a56 : T === 'glaciar' ? 0xb8c8d8 : 0xe0d8d0, 2);
  const cont = (T === 'glaciar' ? [0x7aa0c0, 0x5a7a9a, 0x9ac0dc, 0x6a8ab0] : [0xb04a30, 0x3a6a9a, 0x5a8a4a, 0xc8a040]).map(c => new THREE.MeshStandardMaterial({ color: c, map: rustTex(), roughness: 0.7, metalness: 0.45 }));
  const tireM = M(0x3a3734, { r: 0.85, m: 0 });
  const rocks = n => { for (let k = 0; k < n; k++) { const p = place(3.2); if (!p) continue; const s = r2(2.4, 3.4); rock(p[0], p[1], s, r2(0.9, 1.6)); obs.push({ x: p[0], z: p[1], r: s * 0.95 }); } };
  const long = (n, mats, L, H, W, r) => { for (let k = 0; k < n; k++) { const p = place(L / 2 + 0.7); if (!p) continue; // contenedores / autobuses (varios círculos a lo largo)
    const yaw = rnd2() * 3.14, m = L < 9 ? add(container(L, H, W, mats[k % mats.length].color.getHex()), p[0], 0, p[1], yaw) : add(new THREE.Mesh(new THREE.BoxGeometry(W, H, L), mats[k % mats.length]), p[0], H / 2, p[1], yaw);
    const nn = Math.max(2, Math.round(L / 3)); for (let j = 0; j < nn; j++) { const d = (j / (nn - 1) - 0.5) * (L - W); obs.push({ x: p[0] + Math.sin(yaw) * d, z: p[1] + Math.cos(yaw) * d, r }); } } return null; };
  const wrecks = (n, mats) => { for (let k = 0; k < n; k++) { const p = place(2.6); if (!p) continue; // autos chatarra aplastados
    const yaw = rnd2() * 6.28, c = new THREE.Group(); c.position.set(p[0], 0, p[1]); c.rotation.set(r2(-0.1, 0.1), yaw, r2(-0.2, 0.2)); g.add(c); const mt = mats[k % mats.length];
    const sh = crushed(k, mt.color.getHex(), T); if (sh) c.add(sh); else { c.add(box(2.1, 0.8, 4.0, mt, 0, 0.45, 0)); c.add(box(1.8, 0.5, 1.8, mt, 0, 1.0, -0.3)); } obs.push({ x: p[0], z: p[1], r: 2.1 }); } };
  const tires = n => { for (let k = 0; k < n; k++) { const p = place(1.4); if (!p) continue; const nn = 2 + Math.floor(rnd2() * 3);
    for (let j = 0; j < nn; j++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.32, 10, 26), tireM); t.rotation.x = Math.PI / 2; t.position.set(p[0], 0.32 + j * 0.6, p[1]); t.castShadow = true; g.add(t); } obs.push({ x: p[0], z: p[1], r: 1.15, soft: true }); } };
  if (xmas) { // Aldea Navideña: pinos con luces, regalos gigantes, bastones de caramelo y muñecos de nieve
    const pine = M(0x1e6a3a, { r: 0.8 }), trunk = M(0x5a3a22, { r: 0.9 }), star = glow(0xffd84a, 1.4), snowM = M(0xf6fbff, { r: 0.85 });
    const bulbs = [0xff3a3a, 0xffd84a, 0x4ad0ff, 0x7aff6a, 0xff7ad8].map(c => glow(c, 1.6));
    for (let k = 0; k < 11; k++) { const p = place(3.2); if (!p) continue; const sc = r2(1.1, 1.7);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * sc, 0.6 * sc, 1.6 * sc, 8), trunk); add(tr, p[0], 0.8 * sc, p[1]);
      for (let j = 0; j < 4; j++) { const rr = (3.2 - j * 0.65) * sc, hh = 2.6 * sc, y = (1.4 + j * 1.55) * sc, cone = new THREE.Mesh(new THREE.ConeGeometry(rr, hh, 10), pine); add(cone, p[0], y + hh / 2, p[1]);
        const sn = new THREE.Mesh(new THREE.ConeGeometry(rr * 0.98, hh * 0.25, 10), snowM); add(sn, p[0], y + hh * 0.86, p[1]);
        for (let b = 0; b < 7; b++) { const a = b / 7 * 6.28 + j, bl = new THREE.Mesh(new THREE.SphereGeometry(0.2 * sc, 8, 6), bulbs[(b + j) % bulbs.length]); add(bl, p[0] + Math.sin(a) * rr * 0.8, y + 0.5 * sc, p[1] + Math.cos(a) * rr * 0.8); } }
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.7 * sc, 0), star); add(st, p[0], (1.4 + 4 * 1.55) * sc + 0.9, p[1]); obs.push({ x: p[0], z: p[1], r: 3.0 * sc }); }
    const wraps = [[0xd8202a, 0xffd84a], [0x1e8a4a, 0xf4f4f4], [0x3a5ad8, 0xffd84a], [0x9a3ad8, 0x7aff6a], [0xffd84a, 0xd8202a]];
    for (let k = 0; k < 18; k++) { const p = place(2.6); if (!p) continue; const [a, b] = wraps[k % wraps.length], w = r2(2.4, 4), h = r2(1.8, 3.4), c = new THREE.Group(); c.position.set(p[0], 0, p[1]); c.rotation.y = r2(0, 3); g.add(c);
      const bx = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), M(a, { r: 0.6 })); bx.position.y = h / 2; bx.castShadow = true; c.add(bx);
      const rb = M(b, { r: 0.4, m: 0.3 }); for (const rot of [0, Math.PI / 2]) { const band = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 1.02, w * 0.16), rb); band.position.y = h / 2; band.rotation.y = rot; c.add(band); }
      for (const rot of [0.6, -0.6]) { const bow = new THREE.Mesh(new THREE.TorusGeometry(w * 0.18, w * 0.05, 6, 12), rb); bow.position.set(0, h + w * 0.12, 0); bow.rotation.set(0, rot + Math.PI / 2, rot); c.add(bow); }
      obs.push({ x: p[0], z: p[1], r: w * 0.62 }); }
    const red = M(0xe8202a, { r: 0.4 }), white = M(0xf8f8f8, { r: 0.4 });
    for (let k = 0; k < 10; k++) { const p = place(1.2); if (!p) continue; const c = new THREE.Group(); c.position.set(p[0], 0, p[1]); c.rotation.y = r2(0, 6.28); g.add(c);
      for (let j = 0; j < 10; j++) { const sg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 10), j % 2 ? red : white); sg.position.y = 0.3 + j * 0.6; c.add(sg); }
      const hook = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.45, 8, 14, Math.PI), red); hook.position.set(1.1, 6, 0); c.add(hook); obs.push({ x: p[0], z: p[1], r: 0.9 }); }
    for (let k = 0; k < 9; k++) { const p = place(1.6); if (!p) continue; const c = new THREE.Group(); c.position.set(p[0], 0, p[1]); c.rotation.y = r2(0, 6.28); g.add(c);
      [[1.5, 1.3], [1.1, 3.4], [0.8, 5.0]].forEach(([r, y]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), snowM); b.position.y = y; b.castShadow = true; c.add(b); });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8, 8), M(0xff8a2a)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 5.0, 0.95); c.add(nose);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12), M(0x1a1a22)); hat.position.y = 6.1; c.add(hat);
      const sc2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.2, 6, 14), red); sc2.rotation.x = Math.PI / 2; sc2.position.y = 4.2; c.add(sc2); obs.push({ x: p[0], z: p[1], r: 1.6 }); }
    wrecks(6, [scrap]);
  } else if (T === 'glaciar') {
    rocks(14);
    const crys = new THREE.MeshStandardMaterial({ color: 0x9fe0ff, roughness: 0.1, metalness: 0.2, emissive: 0x2a80c0, emissiveIntensity: 0.5, transparent: true, opacity: 0.88, flatShading: true });
    for (let k = 0; k < 16; k++) { const p = place(2.4); if (!p) continue; // picos de cristal de hielo
      for (let j = 0; j < 4; j++) { const hh = r2(2.5, 6.5), m = new THREE.Mesh(new THREE.ConeGeometry(r2(0.5, 1.0), hh, 5), crys); m.position.set(p[0] + r2(-1, 1), hh / 2 - 0.2, p[1] + r2(-1, 1)); m.rotation.set(r2(-0.35, 0.35), r2(0, 3), r2(-0.35, 0.35)); m.castShadow = true; g.add(m); }
      obs.push({ x: p[0], z: p[1], r: 1.9 }); }
    long(9, cont, 7.5, 3, 3, 1.9); // camiones y contenedores congelados
    wrecks(10, [scrap]);
    const snowM = M(0xf6fbff, { r: 0.85 }); for (let k = 0; k < 14; k++) { const p = place(1.6); if (!p) continue; const m = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 6, 0, 6.3, 0, 1.4), snowM); add(m, p[0], -0.2, p[1]); m.scale.y = 0.7; obs.push({ x: p[0], z: p[1], r: 1.4, soft: true }); } // montículos de nieve
  } else if (T === 'caldera') {
    // charcos de lava (no se chocan: queman)
    const lavaM = new THREE.MeshBasicMaterial({ color: 0xff6a12 }), crust = M(0x140c0a, { r: 1 }), hot = new THREE.MeshBasicMaterial({ color: 0xffd060 });
    for (let k = 0; k < 11; k++) { const r = r2(4.5, 8.5), p = place(r + 2); if (!p) continue;
      const rim = new THREE.Mesh(new THREE.CircleGeometry(r + 1.2, 24), crust); rim.rotation.x = -Math.PI / 2; rim.position.set(p[0], 0.02, p[1]); g.add(rim);
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), lavaM); m.rotation.x = -Math.PI / 2; m.position.set(p[0], 0.05, p[1]); g.add(m);
      const c2 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.45, 16), hot); c2.rotation.x = -Math.PI / 2; c2.position.set(p[0] + r2(-1, 1), 0.07, p[1] + r2(-1, 1)); g.add(c2);
      lava.push({ x: p[0], z: p[1], r, m, c2 }); }
    rocks(12);
    const bas = M(0x2a2220, { r: 0.85, m: 0.1 }), basT = glow(0xff5010, 0.8);
    for (let k = 0; k < 13; k++) { const p = place(2.6); if (!p) continue; // columnas de basalto
      for (let j = 0; j < 5; j++) { const hh = r2(1.5, 6), m = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, hh, 6), bas); add(m, p[0] + r2(-1.3, 1.3), hh / 2, p[1] + r2(-1.3, 1.3), r2(0, 3)); if (rnd2() < 0.4) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 6), basT); t.position.y = hh / 2 + 0.03; m.add(t); } }
      obs.push({ x: p[0], z: p[1], r: 2.1 }); }
    wrecks(10, [scrap]); tires(10); long(5, cont.slice(0, 2), 7.5, 3, 3, 1.9);
  } else if (T === 'ciudad') {
    const fac = new THREE.MeshStandardMaterial({ map: windowTex(), roughness: 0.9 }), roof = M(0x5a5650, { r: 0.95 });
    for (let k = 0; k < 9; k++) { const w = r2(8, 12), d = r2(8, 12), hh = r2(7, 16), p = place(Math.max(w, d) * 0.6); if (!p) continue; // edificios derrumbados
      const yaw = rnd2() * 3.14, b = add(new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), fac), p[0], hh / 2, p[1], yaw);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, hh * 0.25, d * 0.5), roof); top.position.set(w * 0.15, hh / 2 + hh * 0.08, -d * 0.1); top.rotation.z = 0.35; b.add(top);
      for (let j = 0; j < 6; j++) rock(p[0] + r2(-w, w) * 0.7, p[1] + r2(-d, d) * 0.7, r2(0.8, 1.8), 0.6); // escombros
      const cs = Math.cos(yaw), sn = Math.sin(yaw); for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) { const lx = ix * (w / 2 - 2), lz = iz * (d / 2 - 2); obs.push({ x: p[0] + lx * cs + lz * sn, z: p[1] - lx * sn + lz * cs, r: 2.9 }); } }
    const bus = [0xffd070, 0xff9080, 0x90c8ff].map(c => photoMat('chapa', new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0.4 }), 2, 1, c, 2));
    long(6, bus, 10, 3.2, 2.8, 1.8); // autobuses
    wrecks(14, [0xa03028, 0x2a5a8a, 0xd8d0c0, 0x2a2a2a, 0x4a7a4a].map(c => new THREE.MeshStandardMaterial({ color: c, map: rustTex(), roughness: 0.6, metalness: 0.5 })));
    const con = photoMat('concreto', M(0xc0bab0, { r: 0.9 }), 2.5, 0.6, 0xeee8e0); for (let k = 0; k < 14; k++) { const p = place(2.4); if (!p) continue; const yaw = rnd2() * 3.14; // barreras de concreto
      const m = add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 4.2), con), p[0], 0.55, p[1], yaw); for (const d of [-1.3, 1.3]) obs.push({ x: p[0] + Math.sin(yaw) * d, z: p[1] + Math.cos(yaw) * d, r: 1.0 }); }
    const pole = M(0x3a3a3a, { r: 0.6, m: 0.6 }), lampM = glow(0xffd890, 1.2); for (let k = 0; k < 12; k++) { const p = place(0.6); if (!p) continue; // farolas torcidas
      const pl = add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.5, 6), pole), p[0], 3.25, p[1]); pl.rotation.z = r2(-0.25, 0.25); const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 1.2), lampM); l.position.set(0, 3.2, 0.5); pl.add(l); obs.push({ x: p[0], z: p[1], r: 0.5 }); }
    rocks(8);
  } else if (T === 'puerto') {
    // canales de agua: no se chocan, frenan mucho y dañan poco
    const waterM = new THREE.MeshStandardMaterial({ color: 0x24506e, roughness: 0.15, metalness: 0.5, transparent: true, opacity: 0.92 }), foam = new THREE.MeshBasicMaterial({ color: 0x9ac0d8, transparent: true, opacity: 0.5 }), edge = M(0x4a4e52, { r: 0.9 });
    for (let k = 0; k < 8; k++) { const r = r2(5, 8.5), p = place(r + 2); if (!p) continue;
      const rim = new THREE.Mesh(new THREE.CircleGeometry(r + 1, 24), edge); rim.rotation.x = -Math.PI / 2; rim.position.set(p[0], 0.02, p[1]); g.add(rim);
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), waterM); m.rotation.x = -Math.PI / 2; m.position.set(p[0], 0.05, p[1]); g.add(m);
      const c2 = new THREE.Mesh(new THREE.RingGeometry(r * 0.5, r * 0.62, 24), foam); c2.rotation.x = -Math.PI / 2; c2.position.set(p[0], 0.07, p[1]); g.add(c2);
      lava.push({ x: p[0], z: p[1], r, m, c2, w: true }); }
    { // barco encallado: enorme, con varios puntos de choque
      const p = place(13) || [40, -40], yaw = rnd2() * 3.14, ship = new THREE.Group(); ship.position.set(p[0], -0.6, p[1]); ship.rotation.set(0, yaw, 0.14); g.add(ship);
      const hullM = new THREE.MeshStandardMaterial({ color: 0x5a2a22, map: rustTex(), roughness: 0.8, metalness: 0.4 }), deck = M(0x6a5038, { r: 0.9 }), wh = M(0xd8d4c8, { r: 0.8 });
      ship.add(box(7, 5.5, 24, hullM, 0, 2.6, 0)); const bow = new THREE.Mesh(new THREE.ConeGeometry(3.6, 7, 4), hullM); bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1, 1, 0.75); bow.position.set(0, 2.8, 15); ship.add(bow);
      ship.add(box(6.6, 0.3, 23, deck, 0, 5.5, 0)); ship.add(box(5, 4, 6, wh, 0, 7.6, -6)); ship.add(box(1.2, 5, 1.2, M(0x2a2a2a), 0, 11, -6));
      for (const o of ship.children) o.castShadow = o.receiveShadow = true;
      for (let j = -2; j <= 2; j++) obs.push({ x: p[0] + Math.sin(yaw) * j * 5, z: p[1] + Math.cos(yaw) * j * 5, r: 3.8 }); }
    const crane = M(0xd8a020, { r: 0.6, m: 0.5 }); for (let k = 0; k < 4; k++) { const p = place(4); if (!p) continue; const yaw = rnd2() * 6.28, c = new THREE.Group(); c.position.set(p[0], 0, p[1]); c.rotation.y = yaw; g.add(c); // grúas de puerto
      for (const [dx, dz] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) { c.add(box(0.6, 14, 0.6, crane, dx, 7, dz)); obs.push({ x: p[0] + dx * Math.cos(yaw) + dz * Math.sin(yaw), z: p[1] - dx * Math.sin(yaw) + dz * Math.cos(yaw), r: 0.8 }); }
      c.add(box(6, 1, 6, crane, 0, 14, 0)); c.add(box(1, 1, 22, crane, 0, 15, 6)); c.add(box(0.1, 8, 0.1, M(0x222222), 0, 10.5, 14)); c.add(box(2.4, 1.2, 2.4, scrap, 0, 6, 14)); for (const o of c.children) o.castShadow = true; }
    long(10, cont, 7.5, 3, 3, 1.9); // contenedores
    for (let k = 0; k < 5; k++) { const p = place(4.4); if (!p) continue; const yaw = rnd2() * 3.14; for (let j = 0; j < 2; j++) add(new THREE.Mesh(new THREE.BoxGeometry(3, 3, 7.5), cont[(k + j) % cont.length]), p[0], 1.5 + j * 3, p[1], yaw + j * 0.1); for (const d of [-2.2, 0, 2.2]) obs.push({ x: p[0] + Math.sin(yaw) * d, z: p[1] + Math.cos(yaw) * d, r: 1.9 }); } // pilas dobles
    const boatM = [0x2a6a8a, 0xd8d0c0, 0xa83a2a].map(c => new THREE.MeshStandardMaterial({ color: c, map: rustTex(), roughness: 0.7, metalness: 0.2 }));
    for (let k = 0; k < 7; k++) { const p = place(2.6); if (!p) continue; const yaw = rnd2() * 6.28, b = new THREE.Group(); b.position.set(p[0], 0, p[1]); b.rotation.set(0, yaw, r2(-0.4, 0.4)); g.add(b); // botes volcados en tierra
      b.add(box(2.2, 1.2, 5, boatM[k % 3], 0, 0.6, 0)); const pr = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 4), boatM[k % 3]); pr.rotation.set(Math.PI / 2, Math.PI / 4, 0); pr.position.set(0, 0.6, 3.3); b.add(pr); obs.push({ x: p[0], z: p[1], r: 2.2 }); }
    const crM = new THREE.MeshStandardMaterial({ map: crateTex(), roughness: 0.85 }); for (let k = 0; k < 12; k++) { const p = place(1.4); if (!p) continue; for (let j = 0; j < 3; j++) add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crM), p[0] + (j % 2) * 1.35 - 0.6, 0.65 + (j > 1 ? 1.3 : 0), p[1], r2(-0.2, 0.2)); obs.push({ x: p[0], z: p[1], r: 1.3, soft: true }); } // cajas de pescado
    rocks(6);
  } else if (T === 'base') {
    { const rw = canvasTex(64, 512, (c, w, h) => { c.fillStyle = '#4a4a48'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(0,0,0,${rnd(0.05, 0.2)})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } c.fillStyle = '#e8e8dc'; c.fillRect(2, 0, 3, h); c.fillRect(w - 5, 0, 3, h); for (let y = 0; y < h; y += 64) c.fillRect(w / 2 - 2, y, 4, 34); });
      rw.repeat.set(1, 6); const strip = new THREE.Mesh(new THREE.PlaneGeometry(18, RA * 2 - 8), new THREE.MeshStandardMaterial({ map: rw, roughness: 0.9 })); strip.rotation.set(-Math.PI / 2, 0, A.rot); strip.position.y = 0.03; strip.receiveShadow = true; g.add(strip); }
    const hang = new THREE.MeshStandardMaterial({ color: 0x6a7058, map: rustTex(), roughness: 0.7, metalness: 0.5, side: THREE.DoubleSide });
    for (let k = 0; k < 4; k++) { const p = place(10); if (!p) continue; const yaw = rnd2() * 3.14; // hangares: medio cilindro gigante
      const hg = new THREE.CylinderGeometry(7, 7, 16, 16, 1, true, -Math.PI / 2, Math.PI); hg.rotateX(-Math.PI / 2); add(new THREE.Mesh(hg, hang), p[0], 0, p[1], yaw);
      const back = new THREE.Mesh(new THREE.CircleGeometry(7, 16, 0, Math.PI), hang); back.position.set(p[0] - Math.sin(yaw) * 8, 0, p[1] - Math.cos(yaw) * 8); back.rotation.y = yaw; g.add(back);
      for (let j = -3; j <= 3; j++) for (const sd of [-1, 1]) { const lx = sd * 5.2, lz = j * 2.4; obs.push({ x: p[0] + lx * Math.cos(yaw) + lz * Math.sin(yaw), z: p[1] - lx * Math.sin(yaw) + lz * Math.cos(yaw), r: 1.8 }); }
      for (let j = -2; j <= 2; j++) obs.push({ x: p[0] - Math.sin(yaw) * 8 + Math.cos(yaw) * j * 2.6, z: p[1] - Math.cos(yaw) * 8 - Math.sin(yaw) * j * 2.6, r: 1.4 }); }
    const bag = M(0xa8986a, { r: 1 }); for (let k = 0; k < 12; k++) { const p = place(3.4); if (!p) continue; const yaw = rnd2() * 6.28; // trincheras de sacos en arco
      for (let j = 0; j < 7; j++) { const a = yaw + (j - 3) * 0.28, x = p[0] + Math.sin(a) * 3.2, z = p[1] + Math.cos(a) * 3.2; for (let l = 0; l < 2; l++) { const b = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.7, 3, 6), bag), x, 0.32 + l * 0.55, z, a + Math.PI / 2); b.rotation.z = Math.PI / 2; } if (j % 2 === 0) obs.push({ x, z, r: 0.9 }); } }
    const steel = M(0x3a3a38, { r: 0.6, m: 0.7 }); for (let k = 0; k < 20; k++) { const p = place(1.4); if (!p) continue; const e = new THREE.Group(); e.position.set(p[0], 0.9, p[1]); e.rotation.y = rnd2() * 3; g.add(e); // erizos antitanque
      for (const [rx, rz] of [[0.8, 0], [-0.8, 0], [0, 0.8]]) { const b = box(0.3, 2.6, 0.3, steel, 0, 0, 0); b.rotation.set(rx, 0, rz); b.castShadow = true; e.add(b); } obs.push({ x: p[0], z: p[1], r: 1.2 }); }
    { const p = place(6) || [-50, 50], yaw = rnd2() * 6.28, pl = new THREE.Group(); pl.position.set(p[0], 0.8, p[1]); pl.rotation.set(0.1, yaw, 0.25); g.add(pl); const pm = M(0x5a6450, { r: 0.6, m: 0.5 }); // avión estrellado
      const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.6, 14, 10), pm); fus.rotation.x = Math.PI / 2; pl.add(fus); pl.add(box(16, 0.3, 3, pm, 1.5, 0.2, 1)); pl.add(box(5, 0.25, 1.8, pm, 0, 0.4, -6)); pl.add(box(0.25, 2.4, 1.8, pm, 0, 1.4, -6.2));
      for (const o of pl.children) o.castShadow = true; for (let j = -2; j <= 2; j++) obs.push({ x: p[0] + Math.sin(yaw) * j * 3, z: p[1] + Math.cos(yaw) * j * 3, r: 1.6 }); obs.push({ x: p[0] + Math.cos(yaw) * 6, z: p[1] - Math.sin(yaw) * 6, r: 1.4 }); }
    { const p = place(2.5); if (p) { const r = new THREE.Group(); r.position.set(p[0], 0, p[1]); g.add(r); const rm = M(0xd8d8d0, { r: 0.5, m: 0.4 }); r.add(box(1, 5, 1, steel, 0, 2.5, 0)); const dish = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 8, 0, 6.3, 0, 1.1), rm); dish.material.side = THREE.DoubleSide; dish.position.y = 5.6; dish.rotation.x = -1.1; r.add(dish); obs.push({ x: p[0], z: p[1], r: 1.4 }); } } // radar
    long(6, [0x4a5a3a, 0x5a6448, 0x6a6a50].map(c => new THREE.MeshStandardMaterial({ color: c, map: rustTex(), roughness: 0.7, metalness: 0.45 })), 7.5, 3, 3, 1.9); // contenedores militares
    wrecks(8, [0x4a5a3a, 0x6a6a50].map(c => new THREE.MeshStandardMaterial({ color: c, map: rustTex(), roughness: 0.6, metalness: 0.5 }))); tires(6); rocks(6);
  } else {
    rocks(16); long(9, cont, 7.5, 3, 3, 1.9); wrecks(12, [scrap]); tires(14);
  }
  // trampas: prensa, grúa con electroimán y pozo de fuego (mismo lugar para todos)
  const traps = [];
  if (mode === 'trampas') for (let rep = 0; rep < 2; rep++) {
  { const p = place(7); if (p) { const T = makePress(); T.g.position.set(p[0], 0, p[1]); g.add(T.g); traps.push({ kind: 'prensa', x: p[0], z: p[1], ...T }); for (const [x, z] of [[-4.6, -4.6], [4.6, -4.6], [-4.6, 4.6], [4.6, 4.6]]) obs.push({ x: p[0] + x, z: p[1] + z, r: 0.7 }); } }
  { const p = place(14); if (p) { const T = makeMagnet(); T.g.position.set(p[0], 0, p[1]); T.g.rotation.y = rnd2() * 6.28; g.add(T.g); traps.push({ kind: 'iman', x: p[0], z: p[1], ...T }); obs.push({ x: p[0], z: p[1], r: 1.6 }); } }
  { const p = place(7); if (p) { const T = makeFirePit(); T.g.position.set(p[0], 0, p[1]); g.add(T.g); traps.push({ kind: 'pozo', x: p[0], z: p[1], ...T }); } }
  }
  // lugares de las cajas (fijos)
  const spots = []; for (let k = 0; k < 160 && spots.length < 24; k++) { const p = place(1.2); if (p && spots.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 16)) spots.push(p); }
  // cajas doradas: el poder especial de cada vehículo (pocas y repartidas)
  const gold = []; for (const [a0, d] of [[0.5, 52], [2.1, 60], [3.7, 55], [5.3, 62], [1.3, 95], [4.4, 92]]) { let a = a0 + A.rot, x = Math.sin(a) * d, z = Math.cos(a) * d, ok = false;
    for (let t = 0; t < 8 && !ok; t++) { ok = obs.every(o => Math.hypot(o.x - x, o.z - z) > o.r + 4) && lava.every(L => Math.hypot(L.x - x, L.z - z) > L.r + 4); if (!ok) { a += 0.12; x = Math.sin(a) * d; z = Math.cos(a) * d; } } if (ok) gold.push([x, z]); }
  // barriles explosivos
  const bm = M(T === 'glaciar' ? 0x2a70c8 : 0xc8301a, { r: 0.5, m: 0.5 }), bs = M(0xffc81a, { r: 0.6 });
  if (T !== 'glaciar') photoMat('barril', bm, 2, 1, 0xffffff, 1.5);
  for (let k = 0; k < 20; k++) { const p = place(0.9); if (!p) continue; const b = new THREE.Group(); b.position.set(p[0], 0, p[1]); g.add(b);
    const c = cyl(0.55, 0.55, 1.3, bm, 14); c.position.y = 0.65; b.add(c); const s = cyl(0.57, 0.57, 0.18, bs, 14); s.position.y = 0.9; b.add(s);
    const o = { x: p[0], z: p[1], r: 0.7, barrel: b, t: 0 }; obs.push(o); barrels.push(o); }
  // partículas de ambiente: polvo, nieve, brasas o ceniza
  const pc = { rain: [0xa8c0e0, 0.2, 0.7], dust: [0xe8c090, 0.25, 0.5], snow: [0xffffff, 0.32, 0.85], ember: [0xff8a30, 0.28, 0.9], ash: [0xb8b0a4, 0.22, 0.55] }[A.pfx] || [0xe8c090, 0.25, 0.5];
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 1500 }, (_, i) => i % 3 === 1 ? rnd(0.3, A.pfx === 'dust' || A.pfx === 'ash' ? 9 : 22) : rnd(-140, 140)), 3)), new THREE.PointsMaterial({ color: pc[0], size: pc[1], transparent: true, opacity: pc[2], depthWrite: false, blending: A.pfx === 'ember' ? THREE.AdditiveBlending : THREE.NormalBlending }));
  g.add(dust);
  return { g, obs, ramps, barrels, dust, spots, gold, lava, traps, grip: A.grip || 1, pfx: A.pfx };
}
function rampH(R, x, z) { // altura de la rampa en (x, z) y si estás encima
  const dx = x - R.x, dz = z - R.z, c = Math.cos(R.yaw), s = Math.sin(R.yaw);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  if (Math.abs(lx) > R.W / 2 || Math.abs(lz) > R.L / 2) return -1;
  return R.H * (lz + R.L / 2) / R.L;
}

// ---------- un vehículo en juego ----------
class Car {
  constructor(D, o) {
    Object.assign(this, { x: 0, z: 0, y: 0, vy: 0, yaw: 0, vx: 0, vz: 0, steerA: 0, item: null, n: 0, inv: 0, shieldT: 0, boostT: 0, fireT: 0, burst: 0, burstT: 0, dead: 0, kills: 0, deaths: 0, smokeT: 0, lost: 0, air: false, bump: 0, roll: 0, pitch: 0 }, o);
    this.D = D; this.V = withUp(vehicleById(this.vid), this.up); this.hp = this.V.hp;
    const B = buildVehicle(this.V, this.paint, undefined, this.sty); this.B = B; this.root = B.root; D.root.add(this.root);
    if (D.env) try { shineKart(this.root, D.env, D.gq === 'alta'); } catch (e) {}
    this.parts = []; B.body.traverse(m => { if (m.isMesh && m.userData.part) this.parts.push(m); });
    this.parts.sort(() => Math.random() - 0.5);
    this.mats = []; this.root.traverse(m => { if (m.isMesh && m.material && (!m.material.transparent || m.userData.decal)) { const m0 = m.material; m.material = m0.clone(); if (m0.onBeforeCompile) { m.material.onBeforeCompile = m0.onBeforeCompile; m.material.customProgramCacheKey = m0.customProgramCacheKey; } this.mats.push({ mt: m.material, c: m.material.color.clone() }); } });
    const lib = D.ctx.charLib();
    if (lib && !B.noDriver) { this.ch = seatDriver(B.body, lib, this.look, true); if (this.ch) { this.ch.root.position.set(0, B.seat[0], B.seat[1]); this.ch.root.scale.setScalar(this.ch.root.scale.x * 1.05); } }
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(2.2, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.scale.set(0.8, 1.2, 1); D.root.add(this.shadow);
    this.tag = null;
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get fwd() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  remove() { this.D.root.remove(this.root); this.D.root.remove(this.shadow); if (this.tag) this.tag.remove(); }
}

// ---------- la partida ----------
export class Derby {
  constructor(ctx) { this.ctx = ctx; this.active = false; this.cars = []; }

  start(opts) {
    this.endPreview(); const C = this.ctx; this.opts = opts; this.active = true; this.paused = false; this.over = false; this.gen = (this.gen || 0) + 1;
    this.root = new THREE.Group(); this.root.name = 'chatarreria';
    this.A = opts.pub ? publicArena(Math.floor(Date.now() / (ROUND_ON * 1000))) : arenaById(opts.arena);
    this._zone();
    C.scene.add(this.root);
    this.mode = opts.net ? 'clasico' : (opts.mode || 'clasico');
    const F = this.F = buildField(this, this.A, this.mode); this.root.add(F.g);
    this.fx = new THREE.Group(); this.root.add(this.fx); this.parts = []; this.poolA = []; this.poolN = []; this.poolS = []; this.poolSA = []; this.scorch = []; this.boomL = null; this.aimRet = null; this.shots = []; this.debris = []; this.crates = []; this.strikes = []; this.planes = []; this.tw = null; this._evSlot = undefined; this._evToast = false;
    // gráficas (como en las carreras): vehículos con reflejos y barniz, marcas y humo al derrapar, líneas con el nitro
    this.gq = C.gfx ? C.gfx() : 'media'; this.env = null;
    if (this.gq !== 'baja' && C.renderer && this.A.sky) try { this.env = skyEnv(C.renderer, this.A.sky.top, this.A.sky.bottom, (this.A.light && this.A.light.hemiGround) || 0x5c5040); } catch (e) { console.warn('reflejos', e); }
    this.skid = this.gq !== 'baja' ? new SkidMarks(C.scene, 500) : null; this.smoke = this.gq !== 'baja' ? new TireSmoke(C.scene, this.gq === 'alta' ? 90 : 45) : null;
    if (this.gq === 'alta' && this.A.sky && isDay(this.A.sky)) makeFlare().then(f => { if (!this.active || this.flare) return; this.flare = f; C.scene.add(f); }).catch(() => {});
    const sv = C.getSave() || {}, G = garageOf(sv);
    this.net = opts.net || null; if (this.net) this.net.hz = 20; this.ep = opts.ep || 0;
    const DG = derbyGarage(sv), pt = DPAINTS.find(p => p.id === DG.paint[opts.vehicle]) || STYLE.paint.find(p => p.id === DG.paint[opts.vehicle]), sty = { ...(DG.style && DG.style[opts.vehicle] || {}), paint: DG.paint[opts.vehicle] };
    this.me = new Car(this, { id: this.net ? this.net.me : 'me', name: (sv.name || 'Tú').slice(0, 16), you: true, vid: opts.vehicle, up: upOf(sv, opts.vehicle), paint: pt ? pt.c : null, sty, look: driverLook(sv, G.driver || 'hero') });
    this.cars = [this.me];
    const pool = DRIVERS.filter(d => d.id !== 'hero').sort(() => Math.random() - 0.5);
    this.bots = opts.bots ?? 5;
    if (!this.net) for (let k = 0; k < this.bots; k++) { const d = pool[k % pool.length]; this._addBot('cpu' + k, d, k); }
    for (const c of this.cars) this._spawn(c, true);
    this.crateMat = new THREE.MeshStandardMaterial({ map: crateTex(), roughness: 0.7, emissive: 0x332200, emissiveIntensity: 0.3 });
    for (let k = 0; k < this.F.spots.length; k++) this._crate(k);
    this.golds = []; this.goldMat = new THREE.MeshStandardMaterial({ map: crateTex(), color: 0xffd860, roughness: 0.35, metalness: 0.7, emissive: 0xc08000, emissiveIntensity: 0.55 });
    for (let k = 0; k < this.F.gold.length; k++) this._goldCrate(k);
    this._pairT = {}; this._frames = []; this._evs = []; this.best = null; this.replay = null; this.boss = null; this._bossRef = null; this.hill = null; this.firstKo = false; this.slowT = 0; this.killCam = null; this._sayT = 0; this.clock = 0; this.left = opts.endless ? 1e9 : opts.time || ROUND; this.camPos = null; this.phase = 'count'; this.st = 0;
    this.remotes = new Map();
    if (this.net) { this.net.onEvent((from, ev) => { try { this._onNet(from, ev); } catch (e) { console.warn('red', e); } }); }
    this._hud(true); C.music.play('chatarra', { fade: 1.2 }); C.audio.loadArena && C.audio.loadArena();
    this._boomLight(0, -50, 0, 0); // la luz de las explosiones existe desde el inicio: la primera explosión no traba
    const warm = new THREE.Group(); warm.position.set(0, -40, 0); // armas montadas y partículas: se compilan ya, no al agarrar la primera
    for (const id of ['metralla', 'cohete', 'misil', 'minas', 'bomba', 'fuego', 'reparar', 'escudo', 'nitro', 'sierra', 'iman', 'rayos', 'pulso']) { const m = makeMount(id, 3); if (m) { noRim(m); warm.add(m); } }
    for (const k of ['smoke', 'fire', 'spark', 'flash']) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTex()[k], transparent: true, depthWrite: false })); warm.add(sp); }
    for (const k of ['bala', 'cohete', 'misil', 'bomba', 'mina', 'regalo']) try { const m = this._shotModel(k); if (m) warm.add(m); } catch (e) {} /* proyectiles: que el primero que dispare el otro no tranque el juego (y se vea) */
    this.root.add(warm); this._warmG = warm;
    noRim(this.root);
    this._warm = null; const dropW = () => { const g = this._warmG; this._warmG = null; if (g && g.parent) setTimeout(() => { if (g.parent) g.parent.remove(g); }, 300); };
    try { if (C.warm) { const w = this._warm = C.warm(); const fin = () => { if (this._warm === w) this._warm = null; dropW(); }; w.then(fin, fin); } else { if (C.renderer) C.renderer.compile(C.scene, C.camera); setTimeout(dropW, 1500); } } catch (e) { this._warm = null; dropW(); }
  }
  _zone() {
    const A = this.A; this.ctx.loadRaceZone({ id: 'derby', arena: true, race: true, title: A.name, subtitle: A.sub, seed: 9, sky: A.sky, light: A.light,
      palette: {}, start: { id: 'salida', pos: [0, 0, 0], facing: 0 }, islands: [], houses: [], trees: [], lighthouses: [], props: [], pines: [], bigTrees: [], mushrooms: [], snow: 0, airships: [] });
    // luz de día más fuerte y natural que en el mundo de fantasía (se devuelve al salir)
    const sc = this.ctx.scene, hemi = sc.children.find(o => o.isHemisphereLight), sun = sc.children.find(o => o.isDirectionalLight);
    if (!this._li) this._li = { hemi, sun, hi: hemi && hemi.intensity, si: sun && sun.intensity };
    const icy = this.A.id === 'glaciar' || this.A.id === 'navidad', dark = this.A.id === 'caldera' || this.A.id === 'puerto';
    if (hemi) hemi.intensity = icy ? 0.5 : dark ? 1.0 : 0.85; if (sun) sun.intensity = icy ? 1.5 : dark ? 2.6 : 2.3;
  }
  _switchArena(A) { // arena pública: la ronda nueva puede ser en otro lugar
    if (!A || A.id === this.A.id) return;
    this.A = A; this.gen++; this._zone(); this._clearEvents();
    this.root.remove(this.F.g); for (const B of this.crates) this.root.remove(B.m); for (const B of this.golds) this.root.remove(B.m); this.crates = []; this.golds = [];
    for (const S of this.shots) this.fx.remove(S.g); this.shots = [];
    this.F = buildField(this, A); this.root.add(this.F.g);
    for (let k = 0; k < this.F.spots.length; k++) this._crate(k);
    for (let k = 0; k < this.F.gold.length; k++) this._goldCrate(k);
    for (const c of this.cars) if (!c.remote) this._spawn(c);
  }
  // ---------- eventos de cada arena: mismos momentos y lugares para todos (salen del reloj), cada uno daña solo a sus vehículos ----------
  _events(dt) {
    const E = this.A.ev; if (!E) return;
    if (E === 'tornado') this._tornado(dt);
    else { const per = { hielo: 6, lava: 5, misil: 7, rayo: 4.5, bombardeo: 13 }[E] || 6, slot = Math.floor(Date.now() / 1000 / per);
      if (slot !== this._evSlot) { if (this._evSlot !== undefined) this._spawnEvent(E, slot); this._evSlot = slot; } }
    if (!this._evToast && this.phase === 'fight') { this._evToast = true; setTimeout(() => this.active && this.A.evName && this._flash(this.A.evName, '#ffb070'), 2500); }
  }
  _spawnEvent(E, slot) {
    let sd = (slot * 9973 + this.A.seed) % 2147483647; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const spot = (rad = RA - 14) => { const a = rr() * 6.28, d = Math.sqrt(rr()) * rad; return [Math.sin(a) * d, Math.cos(a) * d]; };
    const alive = this.cars.filter(c => !c.dead).sort((a, b) => String(a.id).localeCompare(String(b.id)));
    if (E === 'hielo') for (let k = 0; k < 3; k++) { const [x, z] = spot(); this._strike(x, z, 4.5, 30, 1.8 + k * 0.4, 'hielo'); }
    else if (E === 'lava') for (let k = 0; k < 3; k++) { const [x, z] = spot(); this._strike(x, z, 5, 30, 1.7 + k * 0.35, 'lava'); }
    else if (E === 'misil') for (let k = 0; k < 2; k++) { const c = alive.length && alive[Math.floor(rr() * alive.length)]; const [x, z] = c ? [c.x + c.vx * 0.9 + (rr() - 0.5) * 4, c.z + c.vz * 0.9 + (rr() - 0.5) * 4] : spot(); this._strike(x, z, 5, 32, 1.9 + k * 0.5, 'misil'); }
    else if (E === 'rayo') { for (let k = 0; k < 2; k++) { const [x, z] = spot(); this._strike(x, z, 4, 28, 1.3 + k * 0.3, 'rayo'); } const c = alive.length && alive[Math.floor(rr() * alive.length)]; if (c && rr() < 0.6) this._strike(c.x + (rr() - 0.5) * 6, c.z + (rr() - 0.5) * 6, 4, 28, 1.5, 'rayo'); }
    else if (E === 'bombardeo') { const a = rr() * 6.28, off = (rr() - 0.5) * 80, dx = Math.sin(a), dz = Math.cos(a), px = Math.cos(a) * off, pz = -Math.sin(a) * off;
      for (let k = 0; k < 9; k++) { const s = (k - 4) * 16; this._strike(px + dx * s, pz + dz * s, 6.5, 34, 2.4 + k * 0.22, 'bomba'); }
      this._plane(px - dx * 150, pz - dz * 150, dx, dz, 2.4 - 4 * 0.22 + 0.9); }
  }
  _strike(x, z, r, dmg, t, kind) {
    if (Math.hypot(x, z) > RA - 3) return;
    const col = kind === 'hielo' ? 0x7ad8ff : kind === 'rayo' ? 0xc8e0ff : 0xff3a20;
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.45, r, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.12, z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.12, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.1, z);
    let obj = null;
    if (kind === 'hielo') { obj = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 6), new THREE.MeshStandardMaterial({ color: 0xbfeaff, emissive: 0x2a80c0, emissiveIntensity: 0.6, roughness: 0.1, flatShading: true })); obj.rotation.x = Math.PI; }
    else if (kind === 'lava') obj = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), new THREE.MeshStandardMaterial({ color: 0x3a1a10, emissive: 0xff5010, emissiveIntensity: 1.4, flatShading: true }));
    else if (kind === 'misil' || kind === 'bomba') { obj = new THREE.Group(); const m = M(kind === 'bomba' ? 0x3a4030 : 0x8a8a88, { r: 0.5, m: 0.6 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.6, 10), m); obj.add(b); const n = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 10), m); n.rotation.x = Math.PI; n.position.y = -1.7; obj.add(n); const f = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0xffa030 })); f.position.y = 2; obj.add(f); }
    else if (kind === 'rayo') { obj = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 60, 6), new THREE.MeshBasicMaterial({ color: 0xe8f2ff, transparent: true, opacity: 0.95 })); obj.visible = false; }
    if (obj) { obj.position.set(x, 60, z); this.fx.add(obj); }
    this.fx.add(ring); this.fx.add(disc);
    (this.strikes || (this.strikes = [])).push({ x, z, r, dmg, t, t0: t, kind, ring, disc, obj, gen: this.gen });
  }
  _plane(x, z, dx, dz, delay) {
    const pl = new THREE.Group(), m = M(0x4a5440, { r: 0.6, m: 0.5 }); const f = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.5, 12, 10), m); f.rotation.x = Math.PI / 2; pl.add(f);
    pl.add(box(16, 0.3, 2.6, m, 0, 0, 0.5)); pl.add(box(5, 0.25, 1.4, m, 0, 0.2, -5.4)); pl.add(box(0.25, 2, 1.4, m, 0, 1, -5.6)); pl.position.set(x, 34, z); pl.rotation.y = Math.atan2(dx, dz); this.fx.add(pl);
    (this.planes || (this.planes = [])).push({ g: pl, dx, dz, t: -delay + 4.5, life: 9 });
    setTimeout(() => this.active && this._sfx('nitro', this.me ? this.me.x : 0, this.me ? this.me.z : 0, 0.5, null, { rate: 0.55 }), Math.max(0, (delay - 1.5) * 1000));
  }
  _strikesTick(dt) {
    if (this.planes) for (let i = this.planes.length - 1; i >= 0; i--) { const P = this.planes[i]; P.life -= dt; P.g.position.x += P.dx * 34 * dt; P.g.position.z += P.dz * 34 * dt; if (P.life <= 0) { this.fx.remove(P.g); this.planes.splice(i, 1); } }
    if (!this.strikes) return;
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const S = this.strikes[i]; S.t -= dt; const k = 1 - S.t / S.t0;
      S.ring.material.opacity = 0.45 + 0.45 * Math.abs(Math.sin(this.clock * (6 + k * 14))); S.disc.material.opacity = 0.08 + k * 0.25; S.ring.scale.setScalar(1 + (1 - k) * 0.25);
      if (S.obj) { if (S.kind === 'rayo') { S.obj.visible = S.t < 0.12; S.obj.position.y = 30; } else { const f = Math.max(0, S.t / 0.7); S.obj.position.y = S.t < 0.7 ? 0.5 + f * f * 60 : 60; if (S.kind === 'lava') S.obj.rotation.x += dt * 4; } }
      if (S.t > 0) continue;
      this.fx.remove(S.ring); this.fx.remove(S.disc); if (S.obj) this.fx.remove(S.obj); this.strikes.splice(i, 1);
      if (S.gen !== this.gen) continue;
      this._explode(S.x, 0.5, S.z, S.r / 3.5);
      if (S.kind === 'hielo') { for (let j = 0; j < 10; j++) this._p(this._kg || (this._kg = new THREE.BoxGeometry(0.12, 0.12, 0.12)), 0xd8f4ff, { x: S.x, y: 1, z: S.z, vx: rnd(-10, 10), vy: rnd(4, 10), vz: rnd(-10, 10), life: rnd(0.5, 0.9), s0: 3, s1: 1, g: 22, a: 1 }); this._sfx('caja' + (1 + (i % 3)), S.x, S.z, 1, 'crack', { rate: 1.4 }); }
      else if (S.kind === 'rayo') { this._sfx('canon', S.x, S.z, 1, 'boom', { rate: 1.3 }); if (this.me && Math.hypot(this.me.x - S.x, this.me.z - S.z) < 40) { const fl = $('derbyHurt'); if (fl) { fl.style.boxShadow = 'inset 0 0 0 3000px rgba(225,238,255,.55)'; fl.style.opacity = 1; setTimeout(() => { fl.style.opacity = 0; setTimeout(() => fl.style.boxShadow = '', 200); }, 90); } } }
      else this._sfx(S.kind === 'bomba' ? 'explosion2' : 'explosion', S.x, S.z, 1, 'boom');
      for (const o of this.cars) { if (o.dead || o.remote) continue; const d = Math.hypot(o.x - S.x, o.z - S.z); if (d > S.r) continue; const f = 1 - d / S.r * 0.6;
        this._damage(o, S.dmg * f, null, S.kind === 'rayo' ? 'rayo' : 'cielo'); if (!o.V.tracks) { o.vy = Math.max(o.vy || 0, 8 * f); o.air = true; } if (o.you) this.ctx.input.rumble(160, 0.7); }
      if (!this.net || this.host) for (const o of this.F.barrels) if (!(o.t > 0) && Math.hypot(o.x - S.x, o.z - S.z) < S.r) this._barrelBoom(o, null);
    }
  }
  _tornado(dt) {
    const T = Date.now() / 1000, x = Math.sin(T * 0.05) * 62 + Math.sin(T * 0.13 + 1) * 24, z = Math.cos(T * 0.043) * 62 + Math.cos(T * 0.11) * 24;
    if (!this.tw) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xd8b088, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
      for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.4 + k * 1.6, 1.6 + k * 1.6, 4.2, 14, 1, true), m); c.position.y = 2 + k * 3.9; c.rotation.z = (k % 2 ? 0.06 : -0.06); g.add(c); }
      this.fx.add(g); this.tw = g; }
    const g = this.tw; g.position.set(x, 0, z); g.children.forEach((c, k) => { c.rotation.y += dt * (5 - k * 0.4); c.position.x = Math.sin(T * 2 + k) * 0.6 * k; });
    if (Math.random() < dt * 14) this._dust(x + rnd(-3, 3), z + rnd(-3, 3), 1);
    const R0 = 11;
    for (const c of this.cars) { if (c.dead || c.remote) continue; const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz); if (d > R0) continue; const f = 1 - d / R0, nx = dx / (d || 1), nz = dz / (d || 1);
      c.vx += (-nz * 26 - nx * 9) * f * dt; c.vz += (nx * 26 - nz * 9) * f * dt; this._damage(c, 7 * f * dt, null, 'tornado');
      if (f > 0.55 && !c.air && !c.V.tracks && Math.random() < dt * 1.5) { c.vy = 11; c.air = true; if (c.you) { this._sfx('onda', c.x, c.z, 0.7, 'dash'); this.ctx.input.rumble(200, 0.6); } } }
    if (this.me && (this._twS = (this._twS || 0) - dt) <= 0) { const d = Math.hypot(this.me.x - x, this.me.z - z); if (d < 45) { this._twS = 2.2; this._sfx('onda', x, z, 0.6, null, { rate: 0.6 }); } else this._twS = 1; }
  }
  _clearEvents() { for (const S of this.strikes || []) { this.fx.remove(S.ring); this.fx.remove(S.disc); if (S.obj) this.fx.remove(S.obj); } this.strikes = []; for (const P of this.planes || []) this.fx.remove(P.g); this.planes = []; if (this.tw) { this.fx.remove(this.tw); this.tw = null; } this._evSlot = undefined; this._evToast = false; }
  _lava(c, dt) { // la lava quema a quien la pisa
    if (c.air || c.y > 0.4) return; for (const L of this.F.lava) if (Math.hypot(c.x - L.x, c.z - L.z) < L.r - 0.4) {
      const w = L.w; this._damage(c, (w ? 4 : 16) * dt, null, w ? 'agua' : 'lava'); c.vx *= 1 - damp(w ? 2.6 : 1.2, dt); c.vz *= 1 - damp(w ? 2.6 : 1.2, dt);
      if ((c.lavaT = (c.lavaT || 0) - dt) <= 0) { c.lavaT = w ? 0.08 : 0.12; if (w) this._splash(c.x, c.z, 3); else this._sparks(c.x, c.y + 0.5, c.z, 2); }
      if (c.you && (c.lavaS = (c.lavaS || 0) - dt) <= 0) { c.lavaS = 1.2; if (!w) this._sfx('fuego', c.x, c.z, 0.5, 'fire'); this.ctx.input.rumble(90, w ? 0.2 : 0.4); }
      return; }
  }
  _addBot(id, d, k) {
    const sv = this.ctx.getSave() || {};
    const b = new Car(this, { id, name: i18t(d.name), cpu: true, drv: d.id, vid: (VV => VV[(k * 3 + Math.floor(Math.random() * VV.length)) % VV.length].id)(VEHICLES.filter(v => !v.season || xmasOn())), up: [0, 1, 2].map(() => Math.floor(Math.random() * 2.2)), paint: Math.random() < 0.5 ? DPAINTS[1 + Math.floor(Math.random() * (DPAINTS.length - 1))].c : null, sty: Math.random() < 0.45 ? { decal: STYLE.decal[1 + Math.floor(Math.random() * (STYLE.decal.length - 1))].id, rim: STYLE.rim[Math.floor(Math.random() * STYLE.rim.length)].id, trail: Math.random() < 0.5 ? STYLE.trail[1 + Math.floor(Math.random() * (STYLE.trail.length - 1))].id : 'fuego' } : null, look: driverLook(sv, d.id), skill: 0.82 + Math.random() * 0.15 });
    this.cars.push(b); return b;
  }
  _spawn(c, first = false) {
    let best = null, bd = -1;
    for (let t = 0; t < 24; t++) { const a = rnd(0, 6.28), d = rnd(18, RA - 10), x = Math.sin(a) * d, z = Math.cos(a) * d;
      if (this.F.obs.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 4)) continue;
      const near = Math.min(99, ...this.cars.filter(o => o !== c && !o.dead).map(o => Math.hypot(o.x - x, o.z - z)));
      if (near > bd) { bd = near; best = [x, z]; } }
    if (!best) best = [0, 0];
    c.x = best[0]; c.z = best[1]; c.y = 0; c.vy = 0; c.yaw = Math.atan2(-c.x, -c.z) + rnd(-0.6, 0.6); c.vx = c.vz = 0;
    c.hp = c.V.hp; c.dead = 0; c.inv = first ? 0 : 2.5; c.lost = 0; c.item = null; c.n = 0; c.fireT = 0; c.burst = 0; c.shieldT = 0; c.boostT = 0; c.lastBy = null; c.mgT = 0; c.rageT = 0; c.ringT = 0; c.slowT = 0; c.sawT = 0; c.magT = 0; if (c._saw) c._saw.visible = false; c.slam = false;
    c.root.visible = true; c.shadow.visible = true; this._restore(c);
  }
  _restore(c) { // vuelve a ponerle todas sus piezas
    this.debris = this.debris.filter(d => d.c !== c);
    for (const p of c.parts) { if (p.userData.home) { p.userData.home.parent.add(p); p.position.copy(p.userData.home.pos); p.quaternion.copy(p.userData.home.q); p.scale.setScalar(1); } p.visible = true; }
    for (const w of c.B.wheels) { w.piv.add(w.wh); w.wh.position.set(0, 0, 0); w.wh.rotation.set(0, 0, 0); w.wh.scale.setScalar(1); w.wh.visible = true; }
    for (const { mt, c: col } of c.mats) mt.color.copy(col);
    c.root.traverse(o => { if (o.userData.decal) o.visible = true; });
  }
  _crate(i) { // las cajas salen siempre en los mismos lugares (así todos los jugadores ven las mismas)
    if (this.crates.some(c => c.i === i)) return;
    const p = this.F.spots[i]; if (!p) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), this.crateMat); m.castShadow = true; this.root.add(m);
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.7, 24), new THREE.MeshBasicMaterial({ color: 0xffc81a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide })); halo.rotation.x = -Math.PI / 2; halo.position.y = -0.95; m.add(halo);
    this.crates.push({ m, i, x: p[0], z: p[1], t: 0, ph: i * 1.7 });
  }

  _goldCrate(i) { // caja dorada: el poder especial del vehículo que la toque
    if (this.golds.some(c => c.i === i)) return; const p = this.F.gold[i]; if (!p) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), this.goldMat); m.castShadow = true; this.root.add(m);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 30, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.position.y = 14; m.add(beam);
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.2, 28), new THREE.MeshBasicMaterial({ color: 0xffe070, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })); halo.rotation.x = -Math.PI / 2; halo.position.y = -1.15; m.add(halo);
    this.golds.push({ m, i, x: p[0], z: p[1], ph: i * 2.3, beam });
  }
  // ---------- poderes especiales ----------
  _special(c) {
    const id = c.V.id, A = this.ctx.audio, SP = SPECIALS[id];
    if (c.you) { this._flash(`★ ${SP.name}`, '#ffd27a'); this.ctx.input.rumble(260, 0.8); } this._sfx('especial', c.x, c.z, c.you ? 0.9 : 0.6, 'unlock');
    if (this.net && !c.remote) this.net.event({ t: 'sp', ep: this.ep, o: c.id });
    this._specialFx(c, false);
  }
  _specialFx(c, remote) { // remote: solo se ve (el daño lo cuenta el dueño)
    const id = c.V.id;
    if (id === 'chatarra') { c.mgT = 4; c.mgFire = 0; }
    else if (id === 'monstruo') { if (!remote) { c.vy = 17; c.air = true; c.slam = true; } else this._shock(c, 9, 0); }
    else if (id === 'ariete') { c.rageT = 5; if (!remote) c.boostT = 5; this._sfx('nitro', c.x, c.z, 0.9, null, { rate: 0.85 }); }
    else if (id === 'pincho') { if (!remote) for (let k = 0; k < 4; k++) setTimeout(() => { if (this.active && !c.dead) this._fire(c, 'misil'); }, k * 160); }
    else if (id === 'excavadora') this._shock(c, 13, remote ? 0 : 38);
    else if (id === 'cisterna') { c.ringT = 4; this._sfx('fuego', c.x, c.z, 1, null); setTimeout(() => { if (this.active && c.ringT > 0) this._sfx('fuego', c.x, c.z, 1, null); }, 2200); }
    else if (id === 'buggy') { const tg = this.cars.filter(o => o !== c && !o.dead && Math.hypot(o.x - c.x, o.z - c.z) < 48).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z)).slice(0, 3);
      tg.forEach((o, k) => setTimeout(() => { if (!this.active || o.dead) return; this._bolt(c, o); if (!remote) this._damage(o, 26, c, 'especial'); }, k * 180)); }
    else if (id === 'bolido') { c.ringT = 4; if (!remote) c.boostT = 4; this._sfx('nitro', c.x, c.z, 1, null, { rate: 0.8 }); this._sfx('fuego', c.x, c.z, 1, null); }
    else if (id === 'quitanieves') { this._shock(c, 16, remote ? 0 : 24, 0xbfeaff); for (const o of this.cars) if (o !== c && !o.dead && !o.remote && Math.hypot(o.x - c.x, o.z - c.z) < 16) o.slowT = 3.5; for (let k = 0; k < 30; k++) this._p(this._kg || (this._kg = new THREE.BoxGeometry(0.12, 0.12, 0.12)), 0xe8f8ff, { x: c.x + rnd(-8, 8), y: rnd(0.5, 3), z: c.z + rnd(-8, 8), vx: rnd(-6, 6), vy: rnd(1, 4), vz: rnd(-6, 6), life: rnd(0.8, 1.4), s0: 2, s1: 1, a: 1 }); }
    else if (id === 'autobus') { if (!remote) for (let k = 0; k < 6; k++) setTimeout(() => { if (!this.active || c.dead) return; const y0 = c.yaw; c.yaw += (k - 2.5) * 0.14; this._fire(c, 'cohete'); c.yaw = y0; const S = this.shots[this.shots.length - 1]; if (S) S.dmg = 20; }, k * 110); }
    else if (id === 'lava') { this._shock(c, 14, remote ? 0 : 30, 0xff6a20); c.ringT = 4; this._sfx('fuego', c.x, c.z, 1, null); }
    else if (id === 'escarcha') { this._shock(c, 19, remote ? 0 : 22, 0xbfeaff); for (const o of this.cars) if (o !== c && !o.dead && !o.remote && Math.hypot(o.x - c.x, o.z - c.z) < 19) o.slowT = 4; }
    else if (id === 'cosechadora') { c.sawT = 6; if (!remote) c.boostT = 3; this._sfx('nitro', c.x, c.z, 0.9, null, { rate: 0.75 }); }
    else if (id === 'corsario') { if (!remote) for (let k = 0; k < 8; k++) setTimeout(() => { if (!this.active || c.dead) return; const y0 = c.yaw; c.yaw += (k % 2 ? 1 : -1) * Math.PI / 2 + ((k >> 1) - 1.5) * 0.12; this._fire(c, 'cohete'); c.yaw = y0; const S = this.shots[this.shots.length - 1]; if (S) { S.dmg = 22; S.speed = 80; } }, k * 120); }
    else if (id === 'trineo') { this._sfx('lanzar', c.x, c.z, 1, null); if (c.you || this._near(c)) try { this.ctx.audio.playBuf('voz/hohoho', c.you ? 1.2 : 0.7); } catch (e) {}
      if (!remote) for (let k = 0; k < 5; k++) setTimeout(() => { if (!this.active || c.dead) return; const y0 = c.yaw; c.yaw += (k - 2) * 0.5; this._fire(c, 'regalo'); c.yaw = y0; }, 250 + k * 180); }
    else if (id === 'jengibre') { if (!remote) for (let k = 0; k < 5; k++) { const y0 = c.yaw; c.yaw += k / 5 * Math.PI * 2; this._fire(c, 'mina'); c.yaw = y0; } this._sfx('lanzar', c.x, c.z, 1, null); }
    else if (id === 'tanque') { if (!remote) for (let k = 0; k < 5; k++) setTimeout(() => { if (!this.active || c.dead) return; const y0 = c.yaw; c.yaw += (k - 2) * 0.17; this._fire(c, 'cohete'); c.yaw = y0; const S = this.shots[this.shots.length - 1]; if (S) { S.dmg = 22; S.speed = 85; } }, k * 120); }
  }
  _sawRing(c) { // cuatro discos de sierra alrededor del vehículo
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xd8dce4, metalness: 0.9, roughness: 0.25 }), geo = new THREE.CylinderGeometry(0.75, 0.75, 0.08, 12);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2, d = new THREE.Mesh(geo, m); d.position.set(Math.sin(a) * 3.1, 0.9, Math.cos(a) * 3.1); g.add(d);
      for (let t = 0; t < 8; t++) { const th = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 4), m); const b = t / 8 * Math.PI * 2; th.position.set(Math.sin(b) * 0.82, 0, Math.cos(b) * 0.82); th.rotation.set(Math.PI / 2, 0, -b); d.add(th); } }
    c.root.add(g); return g;
  }
  _bolt(a, b, col = 0x6aa8ff, small = false) {
    if (!this.replay && this._evs && a && b && a.id && b.id) this._evs.push([this.clock, 'bolt', a.id, b.id, col, small]); // rayo de un vehículo a otro: zigzag en arco que parpadea (núcleo blanco y halo de color)
    const A = new THREE.Vector3(a.x, a.y + 2.4, a.z), Bv = new THREE.Vector3(b.x, b.y + 1.2, b.z), d = A.distanceTo(Bv);
    const core = new THREE.MeshBasicMaterial({ color: 0xf4f0ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    const halo = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const g = new THREE.Group(); this.fx.add(g);
    const build = () => { for (const m of g.children) m.geometry.dispose(); g.clear();
      const n = Math.max(5, Math.min(18, Math.round(d / 2.5))), pts = [];
      for (let k = 0; k <= n; k++) { const f = k / n, p = A.clone().lerp(Bv, f); if (k && k < n) { p.x += rnd(-1, 1) * 1.2; p.z += rnd(-1, 1) * 1.2; p.y += rnd(-0.6, 0.6) + Math.sin(Math.PI * f) * Math.min(d * 0.15, 5); } pts.push(p); }
      const path = new THREE.CurvePath(); for (let k = 0; k < n; k++) path.add(new THREE.LineCurve3(pts[k], pts[k + 1]));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(path, n * 2, small ? 0.06 : 0.08, 4), core), new THREE.Mesh(new THREE.TubeGeometry(path, n * 2, small ? 0.26 : 0.36, 6), halo)); };
    build(); let t = 0;
    const tick = () => { t += 1; if (t % 4 === 0 && t < 14) build(); core.opacity = halo.opacity = Math.max(0, 1 - t / 16) * (t % 2 ? 0.7 : 1); halo.opacity *= 0.55;
      if (t < 16 && this.active && this.fx) requestAnimationFrame(tick); else { if (this.fx) this.fx.remove(g); for (const m of g.children) m.geometry.dispose(); core.dispose(); halo.dispose(); } };
    requestAnimationFrame(tick);
    this._sparks(b.x, b.y + 1, b.z, small ? 4 : 10); this._pop(b.x, b.y + 1, b.z, col, small ? 1.2 : 2.4); this._boomLight(b.x, b.y + 1.5, b.z, small ? 0.25 : 0.5, col);
    if (!small) this._sfx('canon', b.x, b.z, 0.8, 'boom', { rate: 1.4 });
  }
  _shock(c, r, dmg, col) { // onda expansiva: anillo de polvo que crece y empuja
    const ring = this._ringG || (this._ringG = new THREE.TorusGeometry(1, 0.18, 6, 40).rotateX(Math.PI / 2));
    this._p(ring, col || 0xffd8a0, { x: c.x, y: c.y + 0.4, z: c.z, life: 0.6, s0: 1, s1: r, a: 0.9, add: true });
    this._p(ring, col || 0xc89060, { x: c.x, y: c.y + 0.2, z: c.z, life: 0.9, s0: 1, s1: r * 1.1, a: 0.6 });
    this._dust(c.x, c.z, 24); this.shake = Math.max(this.shake || 0, this._near(c) ? 0.8 : 0); this._sfx('onda', c.x, c.z, 1, 'slam');
    if (!dmg) return;
    for (const o of this.cars) { if (o === c || o.dead) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d > r) continue;
      const f = 1 - d / r * 0.5; this._damage(o, dmg * f, c, 'especial'); if (!o.remote && !o.V.tracks) { o.vy = 9 * f; o.air = true; o.vx += dx / (d || 1) * 14 * f; o.vz += dz / (d || 1) * 14 * f; } }
    for (const o of this.F.barrels) if (!(o.t > 0) && Math.hypot(o.x - c.x, o.z - c.z) < r) this._barrelBoom(o, c);
  }
  // ---------- un paso ----------
  update(dt) {
    if (!this.active) return;
    if (this.paused && !this.net) return;
    if (this.replay) { try { this._replayTick(dt); } catch (e) { console.warn('repetición', e); this._replayStop(); } return; }
    if (this.slowT > 0) { this.slowT -= dt; if (this.killCam) this.killCam.t += dt; if (this.slowT <= 0) this.killCam = null; if (!this.net) dt *= this.slowT > 0.25 ? 0.3 : 0.65; } // cámara lenta (en línea el tiempo sigue normal)
    const C = this.ctx, safe = (n, f) => { try { f(); } catch (e) { console.warn('derby:' + n, e); if (C.onError) C.onError('derby:' + n, e); } };
    if (this.phase === 'count' && this._warm) return; // preparando gráficos: la cuenta regresiva espera
    this.clock += dt;
    if (this.phase === 'count') { this.st += dt; const n = 3 - Math.floor(this.st); if (n !== this._cnt) { this._cnt = n; if (n > 0) { this._flash(String(n), '#ffd27a'); C.audio.play('beep'); } } if (this.st >= 3) { this.phase = 'fight'; this._flash('¡A DESTROZAR!', '#ff8a4a'); C.audio.play('go'); this._say({ rey: 'rey', ultimo: 'ultimo' }[this.mode] || 'pelea', null, null, 1); if (this.mode === 'jefe') setTimeout(() => this.active && !this.over && this._bossSpawn(), 4000); } }
    else if (this.opts.endless) this._roundTick(dt);
    else if (!this.over) { const was = this.left; this.left -= dt; if (was > 60 && this.left <= 60 && this.phase === 'fight') { this._say('minuto', 'FINAL MINUTE!', '#ffd27a', 2); } if (this.left <= 0) { this.left = 0; this._end(); } }
    const go = this.phase === 'fight' && !this.over;
    if (this.net) safe('red', () => this._netTick(dt));
    safe('autos', () => {
      for (const c of this.cars) {
        if (c.remote) { this._remoteTick(c, dt); continue; }
        if (c.outT) continue;
        if (c.dead > 0) { if ((c.dead -= dt) <= 0) { if (c.boss) { c.gone = true; continue; } if (this.mode === 'ultimo' && (c.lives ?? 3) <= 0) { c.outT = this.clock; c.dead = 1; c.root.visible = false; c.shadow.visible = false; if (c.tag) c.tag.style.display = 'none'; this._lastCheck(); continue; } this._spawn(c); if (c.you) this._flash('¡De vuelta!', '#7affa0'); } continue; }
        if (c.gone) continue;
        const ctl = !go ? { steer: 0, throttle: 0, brake: 0, drift: false, use: false } : c.you ? this._myControls() : c.boss ? this._bossAI(c, dt) : this._bot(c, dt);
        if (ctl.use) this._use(c); c.thr = ctl.throttle || 0;
        this._drive(c, ctl, dt);
        if (this.F.lava.length && !c.dead) this._lava(c, dt);
      }
    });
    if (this.boss && this.boss.gone) { this._bossRef = this.boss; this.boss.remove(); this.cars = this.cars.filter(c => c !== this.boss); this.boss = null; $('bossBar') && $('bossBar').classList.add('hidden'); }
    if (go) safe('eventos', () => this._events(dt));
    safe('trampas', () => this._traps(dt, go));
    if (this.mode === 'rey') safe('colina', () => this._hillTick(dt, go));
    safe('caída', () => this._strikesTick(dt));
    safe('choques', () => this._collide(dt));
    safe('motor', () => this._engTick(dt));
    safe('armas', () => { this._weapons(dt); this._shotsTick(dt); this._crates(dt); this._barrels(dt); });
    safe('dibujo', () => { for (const c of this.cars) this._sync(c, dt); this._fxTick(dt); });
    safe('marcas', () => this._gfxTick(dt));
    safe('montajes', () => this._mounts(dt));
    safe('cámara', () => this._camera(dt));
    safe('pantalla', () => this._hudTick());
    if (!this.over) safe('grabación', () => this._rec());
  }
  _myControls() {
    const I = this.ctx.input, k = I.keys, touch = I.isTouch && !I.usingGamepad;
    const steer = -clamp(I.move.x, -1, 1);
    const back = !!(k.KeyS || k.ArrowDown || I._padDodge || this.tBrake || (!touch && I.move.y < -0.5));
    const throttle = touch ? (this.tBrake ? 0 : 1) : ((k.KeyW || k.ArrowUp || I._padJump || I.move.y > 0.35) ? 1 : 0);
    const jk = !!(k.Space || k.ShiftLeft || k.ShiftRight || I._padShield || this.tDrift), jump = jk && !this._jk; this._jk = jk; // en la arena el pedal azul es para saltar
    const drift = false;
    const use = !!(this.tUseP || ((!touch || I.usingGamepad) && (I.pressed('interact') || I.pressed('grapple') || (I.pressed('attack') && (I.usingGamepad || k.KeyJ))))); this.tUseP = false;
    const hold = !!(this.tUseH || k.KeyE || k.KeyJ);
    return { steer, throttle, brake: back ? 1 : 0, drift, use, hold, jump };
  }
  // ---------- conducción: sobre el suelo o en el aire, derrape y rampas ----------
  _drive(c, ctl, dt) {
    const V = c.V, sf = Math.sin(c.yaw), cf = Math.cos(c.yaw);
    let fwd = c.vx * sf + c.vz * cf, lat = c.vx * cf - c.vz * sf;
    const top = V.spd * (c.boostT > 0 ? 1.45 : 1) * (c.cpu ? c.skill || 0.9 : 1) * (c.hp < V.hp * 0.25 ? 0.9 : 1);
    if (c.boostT > 0) c.boostT -= dt;
    if (!c.air) {
      if (ctl.throttle > 0) fwd += V.acc * ctl.throttle * dt * (fwd < 0 ? 2 : 1);
      if (ctl.brake > 0) fwd -= (fwd > 1 ? 34 * (0.5 + this.F.grip * 0.5) : V.acc * 0.8) * dt;
      if (!ctl.throttle && !ctl.brake) fwd -= fwd * damp(0.9, dt);
      fwd = clamp(fwd, -V.spd * 0.45, top);
      if (c.boostT > 0) fwd = Math.max(fwd, top * 0.95);
      const grip = (ctl.drift ? 2.2 : 9) * ((V.id === 'quitanieves' || V.iceGrip) ? Math.max(0.9, this.F.grip) : this.F.grip); lat -= lat * damp(grip, dt);
      c.steerA += (ctl.steer - c.steerA) * damp(10, dt);
      const turn = V.turn * (ctl.drift ? 1.35 : 1) * clamp(Math.abs(fwd) / 7, 0, 1) * Math.sign(fwd || 1) * (1 - clamp(Math.abs(fwd) / (V.spd * 3), 0, 0.25));
      c.yaw += c.steerA * turn * dt;
    } else { c.steerA *= 0.98; c.yaw += c.steerA * 0.4 * dt; }
    const s2 = Math.sin(c.yaw), c2 = Math.cos(c.yaw);
    c.vx = s2 * fwd + c2 * lat; c.vz = c2 * fwd - s2 * lat;
    c.x += c.vx * dt; c.z += c.vz * dt;
    // altura: rampas y saltos
    let gh = 0; for (const R of this.F.ramps) { const h = rampH(R, c.x, c.z); if (h > gh) gh = h; }
    c.jumpT = Math.max(0, (c.jumpT || 0) - dt);
    if (c.slowT > 0) { c.slowT -= dt; c.vx *= 1 - damp(1.6, dt); c.vz *= 1 - damp(1.6, dt); if (Math.random() < dt * 8) this._p(this._kg || (this._kg = new THREE.BoxGeometry(0.12, 0.12, 0.12)), 0xe8f8ff, { x: c.x + rnd(-1, 1), y: c.y + 1.2, z: c.z + rnd(-1, 1), vy: rnd(0.5, 1.5), life: 0.6, s0: 2, s1: 0.5, a: 1 }); }
    if (ctl.jump && !c.air && c.jumpT <= 0 && !c.remote) { // salto: esquiva bombas y minas, y si caes encima de otro lo aplastas
      c.jumpT = 2.2; c.vy = V.tracks ? 10 : V.id === 'monstruo' || V.id === 'buggy' ? 15.5 : 13; c.air = true; c.hop = true; this._dust(c.x, c.z, 8);
      this._sfx('nitro', c.x, c.z, c.you ? 0.45 : 0.3, c.you ? 'dash' : null, { rate: 1.5 }); if (c.you) this.ctx.input.rumble(60, 0.3);
      if (this.net && !c.remote) this.net.event({ t: 'act', ep: this.ep, o: c.id, k: 'salto' }); }
    if (c.air) { c.vy -= 30 * dt; c.y += c.vy * dt; if (c.y <= gh) { const hard = -c.vy; c.y = gh; c.air = false; c.vy = 0; c.bump = clamp(hard / 14, 0, 1); if (c.slam) { c.slam = false; if (c.boss) { this._shock(c, 19, 38, 0xff7a3a); this._explode(c.x, 0.5, c.z, 1.2); if (this._near(c)) this.ctx.input.rumble(400, 1); } else this._shock(c, 10, 42); } if (c.hop) { c.hop = false; if (hard > 8) for (const o of this.cars) if (o !== c && !o.dead && Math.hypot(o.x - c.x, o.z - c.z) < 3.2) { this._damage(o, 24, c, 'aplastar'); this._sparks(o.x, o.y + 1.2, o.z, 12); this._sfx('choque2', o.x, o.z, 0.8, 'slam'); } } if (hard > 6) { this._dust(c.x, c.z, 10); if (this._near(c)) this.ctx.audio.play('land'); } } }
    else { const climb = (gh - c.y) / Math.max(dt, 1e-3); if (gh < c.y - 0.05) { c.air = true; c.vy = Math.max(0, c.lastClimb || 0) * (V.id === 'monstruo' ? 1.25 : 1); } else c.y = gh; c.lastClimb = climb; }
    c.fwdV = fwd; c.ctl = ctl;
  }
  _gfxTick(dt) {
    if (this.smoke) this.smoke.update(dt);
    const cam = this.ctx.camera;
    for (const c of this.cars) {
      if (!this.skid || c.dead || c.air || c.y > 0.5) { if (c._skL) c._skL[0].ok = c._skL[1].ok = false; continue; }
      const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), sp = Math.hypot(c.vx, c.vz);
      let dy = c.yaw - (c._yawP ?? c.yaw); dy = Math.atan2(Math.sin(dy), Math.cos(dy)); c._yawP = c.yaw; const turn = dt > 0 ? Math.abs(dy) / dt : 0; // giro fuerte a buena velocidad: las ruedas marcan el piso
      if (turn * sp > 17 && sp > 8 && Math.hypot(cam.position.x - c.x, cam.position.z - c.z) < 60) {
        c._skL = c._skL || [{}, {}]; c._sk = (c._sk || 0) + dt;
        if (c._sk > 0.03) { c._sk = 0; c._smk = !c._smk; [-0.95, 0.95].forEach((lx, k) => { const wx = c.x + cs * lx - sn * 1.25, wz = c.z - sn * lx - cs * 1.25;
          this.skid.seg(c._skL[k], wx, c.y, wz); if (this.smoke && c._smk) this.smoke.emit(wx, c.y, wz, c.vx, c.vz, 0xd8d0c4); }); }
      } else if (c._skL) c._skL[0].ok = c._skL[1].ok = false;
    }
    if (this.me) speedLines(this.over || this.me.dead ? 0 : this.me.boostT > 0 ? 0.55 : 0);
    if (this.flare) this.flare.position.copy(cam.position).addScaledVector(HD.sunDir, 450);
  }
  _collide(dt) {
    const F = this.F;
    for (const c of this.cars) {
      if (c.dead || c.remote) continue;
      // borde del campo
      const d = Math.hypot(c.x, c.z);
      const rw = c.rad || 1.6; if (d > RA - rw) { const nx = c.x / d, nz = c.z / d, vn = c.vx * nx + c.vz * nz; c.x = nx * (RA - rw); c.z = nz * (RA - rw); if (vn > 0) { c.vx -= nx * vn * 1.5; c.vz -= nz * vn * 1.5; this._wallHit(c, vn); } }
      for (const o of F.obs) {
        if (o.t > 0 || c.y > 2.6) continue;
        const dx = c.x - o.x, dz = c.z - o.z, dd = Math.hypot(dx, dz), R = o.r + (c.rad || 1.5);
        if (dd >= R || dd < 1e-4) continue;
        const nx = dx / dd, nz = dz / dd, vn = c.vx * nx + c.vz * nz; c.x = o.x + nx * R; c.z = o.z + nz * R;
        if (o.barrel) { this._barrelBoom(o, c); continue; }
        if (vn < 0) { c.vx -= nx * vn * (o.soft ? 1.4 : 1.6); c.vz -= nz * vn * (o.soft ? 1.4 : 1.6); if (!o.soft) this._wallHit(c, -vn); }
      }
    }
    // entre vehículos: empujones y embestidas
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const a = this.cars[i], b = this.cars[j]; if (a.dead || b.dead || (a.remote && b.remote) || Math.abs(a.y - b.y) > 2) continue;
      const dx = b.x - a.x, dz = b.z - a.z, dd = Math.hypot(dx, dz), R = (a.rad || 1.65) + (b.rad || 1.65);
      if (dd >= R || dd < 1e-4) continue;
      const nx = dx / dd, nz = dz / dd, ov = R - dd, ma = a.V.mass, mb = b.V.mass, ta = mb / (ma + mb), tb = ma / (ma + mb);
      if (!a.remote) { a.x -= nx * ov * (b.remote ? 1 : ta); a.z -= nz * ov * (b.remote ? 1 : ta); }
      if (!b.remote) { b.x += nx * ov * (a.remote ? 1 : tb); b.z += nz * ov * (a.remote ? 1 : tb); }
      const avn = a.vx * nx + a.vz * nz, bvn = b.vx * nx + b.vz * nz, rel = avn - bvn; // cuánto se acercan
      if (rel <= 0) continue;
      const imp = rel * 1.3;
      if (!a.remote) { a.vx -= nx * imp * ta; a.vz -= nz * imp * ta; }
      if (!b.remote) { b.vx += nx * imp * tb; b.vz += nz * imp * tb; }
      if (rel > 7 && (this._pairT[a.id + b.id] || 0) < this.clock) { // embestida: daña más al que recibe (quien va más rápido hacia el otro es el que embiste)
        this._pairT[a.id + b.id] = this.clock + 0.5;
        const pa = Math.max(0, avn), pb = Math.max(0, -bvn), tot = pa + pb || 1;
        const dmgB = (rel - 5) * 2.1 * a.V.ram * (a.rageT > 0 ? 2.5 : 1) * (pa / tot) / Math.sqrt(mb), dmgA = (rel - 5) * 2.1 * b.V.ram * (b.rageT > 0 ? 2.5 : 1) * (pb / tot) / Math.sqrt(ma);
        const kick = (x, y, d) => { if (d <= 2) return d; if (x.V.sawRam) d *= 1.35; if (x.V.freezeRam && !y.remote) y.slowT = Math.max(y.slowT || 0, 1.8); return d; }; // cuchillas: más daño · hielo: deja lento
        const dB = kick(a, b, dmgB), dA = kick(b, a, dmgA);
        if (dB > 2 && !b.remote) this._damage(b, dB, a, 'embestida'); if (dA > 2 && !a.remote) this._damage(a, dA, b, 'embestida'); // cada uno se cuenta sus propios golpes
        this._sparks((a.x + b.x) / 2, (a.y + b.y) / 2 + 1, (a.z + b.z) / 2, 14);
        this._sfx(Math.random() < 0.5 ? 'choque' : 'choque2', (a.x + b.x) / 2, (a.z + b.z) / 2, clamp(0.5 + (rel - 7) / 20, 0.5, 1), 'hitHeavy', { gap: 0.08 }); if (a.you || b.you) { this.ctx.input.rumble(220, 0.8); if (rel > 9 && (this._crT || 0) < this.clock) { this._crT = this.clock + 0.15; metalCrunch(this.ctx.audio.ctx, clamp((rel - 6) / 18, 0.4, 1) * (this.ctx.audio.volume ?? 0.7)); } }
      }
    }
  }
  _wallHit(c, vn) {
    if (vn > 11) { this._damage(c, (vn - 11) * 0.9, null, 'choque'); this._sparks(c.x, c.y + 0.8, c.z, 8); this._sfx('golpe', c.x, c.z, clamp(0.4 + (vn - 11) / 20, 0.4, 0.9), 'slam', { gap: 0.1 }); if (c.you) this.ctx.input.rumble(160, 0.6); }
  }
  _near(c) { const m = this.me; return c.you || Math.hypot(c.x - m.x, c.z - m.z) < 45; }
  // sonido grabado desde un lugar de la arena (si aún no cargó, usa el sintetizado)
  // cada vehículo dispara con su calibre: [sonido, variantes, volumen, tono, separación mínima]
  static GUNS = { chatarra: ['ligero', 3, 0.5, 1, 0.03], cisterna: ['ligero', 3, 0.5, 0.9, 0.03], monstruo: ['pesado', 3, 0.6, 1, 0.04], ariete: ['pesado', 3, 0.58, 1.06, 0.04], pincho: ['fusil', 3, 0.52, 1, 0.035], excavadora: ['autocanon', 2, 0.62, 1.05, 0.06], tanque: ['autocanon', 2, 0.65, 0.95, 0.06], buggy: ['ligero', 3, 0.48, 1.12, 0.03], bolido: ['fusil', 3, 0.5, 0.92, 0.035], quitanieves: ['pesado', 3, 0.6, 0.95, 0.04], autobus: ['pesado', 3, 0.62, 0.88, 0.04] };
  _gunSfx(c, x, z) { const G = Derby.GUNS[c.V.id] || ['mg', 3, 0.5, 1, 0.03]; const k = G[0] + (1 + Math.floor(Math.random() * G[1])); this._sfx(k, x, z, G[2] * (c.you ? 1.1 : 0.9), 'shoot', { gap: G[4], vary: 0.08, rate: G[3] }); }
  _sfx(key, x, z, vol = 1, alt = null, o = {}) { const A = this.ctx.audio; if (A.sample && A.sample(key, { vol, pos: { x, z }, ...o })) return; if (alt) A.play(alt, { x, z }); }

  // ---------- daño y destrucción ----------
  _damage(c, dmg, by, kind) {
    if (c.dead || dmg <= 0) return;
    if (c.remote) { // lo decide su dueño: le aviso
      if (this.net && by && !by.remote) this.net.event({ t: 'dhit', ep: this.ep, v: c.id, d: Math.round(dmg * 10) / 10, o: by.id, k: kind });
      if (by && by.you) this._flash(`-${Math.round(dmg)} a ${c.name}`, '#7affa0');
      return;
    }
    if (c.inv > 0) return;
    if (kind === 'fuego' && c.V.fireProof) return; // el Gigante de Lava no se quema
    if (c.rageT > 0 && kind !== 'choque') { this._sparks(c.x, c.y + 1, c.z, 4); return; }
    if (c.shieldT > 0) { this._pop(c.x, c.y + 1.2, c.z, 0x9fe3ff, 3); if (c.you) this.ctx.audio.play('reflect'); return; }
    c.hp -= dmg; if (by && by !== c) { c.lastBy = by.id; c.lastByT = this.clock; if (c.dmgBy) c.dmgBy[by.id] = (c.dmgBy[by.id] || 0) + dmg; }
    c.flashT = 0.12;
    if (c.you) { this.ctx.input.rumble(140, Math.min(1, dmg / 30)); this._hurtFx(dmg); }
    else if (by && by.you) this._flash(`-${Math.round(dmg)}`, '#ffd27a');
    // pierde piezas a medida que se rompe
    const lose = Math.floor((1 - Math.max(0, c.hp) / c.V.hp) * c.parts.length * 0.85);
    while (c.lost < lose) this._detach(c, c.parts[c.lost++], 1);
    if (c.hp <= 0) this._ko(c, kind);
  }
  _ko(c, kind) {
    c.hp = 0; c.dead = 3.2; c.deaths++; if (this.mode === 'ultimo' && !c.boss) { c.lives = (c.lives ?? 3) - 1; if (c.lives <= 0) { if (c.you) this._say('eliminado', 'ELIMINATED!', '#ff4a3a', 4); else this._flash(`☠ ${c.name} quedó fuera`, '#ffb09a'); } } c.vx = c.vz = 0; c.fwdV = 0; c.boostT = 0;
    const by = c.lastBy && this.clock - (c.lastByT || 0) < 8 ? this.cars.find(o => o.id === c.lastBy) : null;
    if (this._evs) this._evs.push([this.clock, 'ko', c.id]);
    this._explode(c.x, c.y + 1, c.z, 1.6);
    if (c.V.boom && !c.remote) { this._explode(c.x, c.y + 1, c.z, 2.4); this._blast({ x: c.x, y: c.y + 1, z: c.z, r: 8, dmg: 40, owner: c, kind: 'cisterna', remote: false }, null); }
    for (const p of c.parts.slice(c.lost)) this._detach(c, p, 1.6); c.lost = c.parts.length;
    for (const w of c.B.wheels) this._detach(c, w.wh, 1.3, true);
    c.root.traverse(o => { if (o.userData.decal) o.visible = false; }); if (c.ntrail) { this._fadeTrail(c.ntrail); c.ntrail = null; }
    for (const { mt } of c.mats) mt.color.setHex(0x1a1614);
    this._burst(c);
    this._wreck(c);
    if (by && by !== c) { if (!by.remote) by.kills++; if (by.you) { this._flash(`¡Destrozaste a ${c.name}!`, '#7affa0'); this.ctx.audio.play('unlock'); this._myKill(c, kind); const T = this.ctx.track; if (T) { T('kill'); if (kind === 'embestida' || kind === 'choque' || kind === 'aplastar') T('ram'); if (kind === 'especial') T('special'); T('streak', this.me.streak); if (this.me.multi === 2) T('multi'); } } }
    if (c.boss) { // ¡cayó el jefe!
      for (let k = 0; k < 5; k++) setTimeout(() => this.active && this._explode(c.x + rnd(-5, 5), 1 + rnd(0, 3), c.z + rnd(-5, 5), 2.2), 120 + k * 160);
      this._slowmo(c, 1.6); $('bossBar') && $('bossBar').classList.add('hidden');
      const mine = Math.round(c.dmgBy[this.me.id] || 0), share = Math.min(150, Math.round(mine / c.V.hp * 300));
      if (by && by.you) { this._say('jefe_ko', 'CRUSHER DESTROYED!', '#ffd700', 6); this._flash('¡Le diste el golpe final! +300 Monedas', '#ffd700'); try { this.ctx.addEcos(300); if (this.ctx.track) this.ctx.track('boss'); } catch (e) {} }
      else { this._flash(by ? `¡${by.name} derribó a El Triturador!` : '¡El Triturador cayó!', '#ffd27a'); this._say('jefe_ko', null, null, 5); }
      if (this.mode === 'jefe') setTimeout(() => this.active && !this.over && this._end(), 5000);
      if (share > 0) setTimeout(() => { try { this.ctx.addEcos(share); this._flash(`+${share} Monedas por tu daño al jefe`, '#7affa0'); } catch (e) {} }, 2200);
    }
    if (c.you) { this._flash(by ? `¡${by.name} te destrozó!` : '¡Quedaste hecho chatarra!', '#ff8a7a'); this.ctx.input.rumble(500, 1); c.streak = 0; c.nemesis = by && by !== c ? by.id : null; this._say('chatarra', null, null, 1); this._slowmo(c, 1.0); }
    else if (by && by.you) { if (this.net) { this.shake = Math.max(this.shake || 0, 0.8); this._punchT = 0.35; } else this._slowmo(c, 1.1); } // en línea el tiempo no se puede frenar para todos: golpe de cámara y sigues manejando
    if (!this.firstKo && by && by !== c) { this.firstKo = true; if (by.you) this._say('golpe', 'FIRST BLOOD!', '#ffd27a', 1); }
    this._feed(by, c);
    if (this.net && !c.remote) this.net.event({ t: 'ko', ep: this.ep, v: c.id, by: by ? by.id : null });
  }
  _engTick(dt) { // el motor del jugador: suena distinto en cada vehículo
    const A = this.ctx.audio, me = this.me; if (!A.ctx || !me) return;
    if (!this.eng || this.engVid !== me.V.id) { if (this.eng) this.eng.stop(); this.eng = new EngineSynth(A.ctx, engineOf(me.V.id)); this.engVid = me.V.id; }
    const on = !this.paused && !this.over && !me.dead && this.active;
    this.eng.update(dt, Math.min(1.2, Math.abs(me.fwd || 0) / me.V.spd), on ? me.thr || 0 : 0, me.boostT > 0, on ? (A.volume ?? 0.7) * (this.clock < (this._duckT || 0) ? 0.35 : 1) : 0, me.air); // baja cuando habla el locutor
  }
  // ---------- el jefe: El Triturador aparece en el último minuto y todos contra él ----------
  // ---------- trampas: van con el reloj (iguales para todos); cada uno solo daña a sus propios vehículos ----------
  _traps(dt, go) {
    const now = Date.now() / 1000;
    for (const T of this.F.traps || []) {
      if (T.kind === 'prensa') { // ciclo de 7 s: arriba, aviso (luz que parpadea), golpe seco y sube lento
        const ph = (now + T.x * 0.01) % 7; let y = 10;
        if (ph < 4.6) y = 10; else if (ph < 5.6) { y = 10 + Math.sin(ph * 40) * 0.08; } else if (ph < 5.75) y = 10 - (ph - 5.6) / 0.15 * 8.6; else if (ph < 6.1) y = 1.4; else y = 1.4 + (ph - 6.1) / 0.9 * 8.6;
        T.ram.position.y = y; T.lamp.material.emissiveIntensity = ph > 4.6 && ph < 5.75 ? (Math.sin(ph * 25) > 0 ? 3 : 0.3) : 0;
        const hit = ph >= 5.6 && ph < 5.8; if (hit && !T.boomed) { T.boomed = true; this._dust(T.x, T.z, 16); this._sparks(T.x, 1.2, T.z, 16); this._sfx('golpe', T.x, T.z, 1, 'slam'); if (Math.hypot(this.me.x - T.x, this.me.z - T.z) < 30) this.shake = Math.max(this.shake || 0, 0.5);
          if (go) for (const c of this.cars) { if (c.dead || c.remote || c.boss) continue; if (Math.abs(c.x - T.x) < T.r && Math.abs(c.z - T.z) < T.r && c.y < 3) { this._damage(c, 70, null, 'prensa'); c.squashT = 1.2; if (c.you) { this._flash('¡APLASTADO!', '#ff6a4a'); this.ctx.input.rumble(500, 1); } } } }
        if (!hit) T.boomed = false;
      } else if (T.kind === 'iman') { // gira buscando, baja, levanta a quien atrapa y lo suelta desde lo alto
        const ph = (now + T.z * 0.01) % 12; T.arm.rotation.y = now * 0.25;
        const mw = new THREE.Vector3(); T.mag.getWorldPosition(mw);
        let drop = ph < 3 ? 13 : ph < 4 ? 13 - (ph - 3) * 9 : ph < 6 ? 4 : ph < 7.5 ? 4 + (ph - 6) / 1.5 * 9 : 13; // altura del imán sobre el piso
        T.mag.position.y = -(18 - drop); T.cable.scale.y = Math.max(0.1, 18 - drop - 0.8); T.cable.position.set(0, -(18 - drop) / 2, 12);
        const on = ph > 3 && ph < 9.5; T.glow.material.opacity = on ? 0.5 + Math.sin(now * 20) * 0.3 : 0;
        if (on && go && !T.held) for (const c of this.cars) { if (c.dead || c.remote || c.boss) continue; if (Math.hypot(c.x - mw.x, c.z - mw.z) < 4 && ph > 4) { T.held = c; c.heldBy = T; if (c.you) { this._flash('¡El imán te atrapó!', '#80c8ff'); this.ctx.input.rumble(300, 0.7); } break; } }
        if (T.held) { const c = T.held; if (c.dead || !on) { c.heldBy = null; c.air = true; c.vy = 0; T.held = null; if (!c.dead) this._damage(c, 15, null, 'iman'); } else { c.x += (mw.x - c.x) * Math.min(1, dt * 8); c.z += (mw.z - c.z) * Math.min(1, dt * 8); c.y = Math.max(0, mw.y - 2.4); c.vx = c.vz = 0; c.vy = 0; c.air = true; } }
      } else if (T.kind === 'pozo') { // cada 6 s erupción de 1.6 s: llamas hacia arriba que queman y lanzan
        const ph = (now + T.x * 0.013) % 6, erupt = ph > 4.4; T.hot.material.emissiveIntensity = erupt ? 2.2 + Math.random() * 0.6 : ph > 3.6 ? 0.4 + (ph - 3.6) * 1.8 : 0.4;
        if (erupt && (T.pT = (T.pT || 0) - dt) <= 0) { T.pT = 0.03; for (let k = 0; k < 3; k++) { const a = rnd(0, 6.28), d = rnd(0, 4.2); this._p(null, Math.random() < 0.5 ? 0xffb030 : 0xff5010, { k: 'fire', x: T.x + Math.sin(a) * d, y: 0.6, z: T.z + Math.cos(a) * d, vx: rnd(-1, 1), vy: rnd(14, 22), vz: rnd(-1, 1), life: rnd(0.5, 0.9), s0: 1.4, s1: 3.4, a: 0.95, add: true }); } }
        if (erupt && !T.roar) { T.roar = true; this._sfx('fuego', T.x, T.z, 0.9); } if (!erupt) T.roar = false;
        if (erupt && go) for (const c of this.cars) { if (c.dead || c.remote || c.boss) continue; if (Math.hypot(c.x - T.x, c.z - T.z) < T.r && c.y < 4) { if (!c.air) { c.air = true; c.vy = 13; } c.burnT = 0.8; this._damage(c, 55 * dt, null, 'fuego'); } }
      }
    }
  }
  _lastCheck() { const alive = this.cars.filter(c => !c.boss && !c.outT); if (this.over) return; if (alive.length <= 1 || this.me.outT) setTimeout(() => this.active && !this.over && this._end(), this.me.outT && alive.length > 1 ? 2500 : 1500); }
  // ---------- repetición de la mejor jugada: posiciones de todos guardadas 20 veces por segundo ----------
  _rec() {
    this._rt = (this._rt || 0) + 1; if (this._rt % 3) return; // ~20 por segundo
    this._frames.push([this.clock, this.cars.map(c => [c.id, c.x, c.y, c.z, c.yaw, c.dead > 0 || c.outT ? 0 : 1, (c.fireT > 0 ? 1 : 0) | (c.burst > 0 || c.mgT > 0 || c.sawT > 0 ? 2 : 0) | (c.boostT > 0 ? 4 : 0) | (c.shieldT > 0 ? 8 : 0)]),
      this.shots.map(S => [S.id, S.kind, S.g.position.x, S.g.position.y, S.g.position.z, S.g.rotation.x, S.g.rotation.y, S.g.rotation.z, S.g.scale.z])]); // proyectiles en vuelo
    const cut = this.clock - 7; while (this._frames.length && this._frames[0][0] < cut) this._frames.shift(); while (this._evs.length && this._evs[0][0] < cut) this._evs.shift();
  }
  playBest(record) {
    const B = this.best; if (!B || !B.frames.length) return;
    $('raceEnd').classList.add('hidden'); $('raceHud').classList.add('replayOn');
    this.replay = { B, t: B.frames[0][0], ev: 0, rec: null };
    for (const S of this.shots) this.fx.remove(S.g); this.shots = [];
    for (const o of this.scorch) { this.fx.remove(o.m); o.m.material.dispose(); } this.scorch = []; /* marcas quemadas y restos de antes: fuera, para que aparezcan justo cuando pasa */
    for (const d of this.debris) { if (d.m.parent) d.m.parent.remove(d.m); } this.debris.length = 0;
    for (const c of this.cars) { this._restore(c); c.root.traverse(o => { if (o.userData.decal) o.visible = true; }); } // todos enteros otra vez: se rompen cuando toca
    if (record) this._recStart();
    const tag = $('replayTag') || (() => { const d = document.createElement('div'); d.id = 'replayTag'; document.body.appendChild(d); return d; })(); tag.innerHTML = `<b>● REPETICIÓN</b><span>${esc(B.lab)}</span>`; tag.classList.remove('hidden');
  }
  _replayTick(dt) {
    const R = this.replay, B = R.B, slow = R.t > B.kt - 0.9 && R.t < B.kt + 1.1; R.t += dt * (slow ? 0.3 : 1);
    const F = B.frames; let i = F.findIndex(f => f[0] > R.t); if (i < 0) { this._replayStop(); return; } const f1 = F[i], f0 = F[Math.max(0, i - 1)], k = f1[0] > f0[0] ? clamp((R.t - f0[0]) / (f1[0] - f0[0]), 0, 1) : 1;
    const m0 = new Map(f0[1].map(e => [e[0], e])); for (const e1 of f1[1]) { const c = this.cars.find(o => o.id === e1[0]) || (this._bossRef && this._bossRef.id === e1[0] ? null : null); if (!c) continue; const e0 = m0.get(e1[0]) || e1;
      const px = c.x, pz = c.z, pyaw = c.yaw;
      c.x = e0[1] + (e1[1] - e0[1]) * k; c.y = e0[2] + (e1[2] - e0[2]) * k; c.z = e0[3] + (e1[3] - e0[3]) * k; c.yaw = e0[4] + angD(e1[4], e0[4]) * k; c.root.visible = !!e1[5]; c.shadow.visible = !!e1[5]; c.vx = c.vz = 0;
      if (dt > 0) { const f = ((c.x - px) * Math.sin(c.yaw) + (c.z - pz) * Math.cos(c.yaw)) / dt; c._rfwd = Math.abs(f) < 80 ? f : 0; const st = clamp(angD(c.yaw, pyaw) / dt / 2.2, -1, 1); c._rst = (c._rst || 0) + (st - (c._rst || 0)) * Math.min(1, dt * 8); } } // en la repetición las ruedas giran según cómo se mueve cada uno
    while (R.ev < B.evs.length && B.evs[R.ev][0] <= R.t) { const e = B.evs[R.ev++]; if (e[1] === 'ko') { const c = this.cars.find(o => o.id === e[2]); if (c) this._koFx(c); }
      else if (e[1] === 'toys') this._toys(e[2], e[3], e[4], e[5] || 1);
      else if (e[1] === 'bolt') { const a = this.cars.find(o => o.id === e[2]), b = this.cars.find(o => o.id === e[3]); if (a && b) this._bolt(a, b, e[4], e[5]); } else this._explode(e[1], e[2], e[3], e[4], e[5] || 1); }
    // proyectiles: misiles, cohetes, balas trazadoras, bombas y minas tal como volaron
    const S0 = new Map((f0[2] || []).map(x => [x[0], x])), live = new Set(), pool = R.shots || (R.shots = new Map());
    for (const s1 of f1[2] || []) { const s0 = S0.get(s1[0]) || s1; live.add(s1[0]); let g = pool.get(s1[0]); if (!g) { g = this._shotModel(s1[1]); this.fx.add(g); pool.set(s1[0], g); }
      g.position.set(s0[2] + (s1[2] - s0[2]) * k, s0[3] + (s1[3] - s0[3]) * k, s0[4] + (s1[4] - s0[4]) * k); g.rotation.set(s1[5], s1[6], s1[7]); g.scale.z = s1[8] || 1;
      if ((s1[1] === 'misil' || s1[1] === 'cohete') && Math.random() < 0.7) this._p(null, 0xd8d0c8, { k: 'smoke', x: g.position.x, y: g.position.y, z: g.position.z, vx: rnd(-0.5, 0.5), vy: rnd(0.3, 1), vz: rnd(-0.5, 0.5), life: 0.8, s0: 0.6, s1: 2.2, a: 0.55 }); }
    for (const [id, g] of pool) if (!live.has(id)) { this.fx.remove(g); pool.delete(id); }
    for (const e1 of f1[1]) { if (!(e1[6] & 1) || !e1[5]) continue; const c = this.cars.find(o => o.id === e1[0]); if (!c) continue; // lanzallamas
      const gp = c.B.gun.getWorldPosition(new THREE.Vector3()); for (let q = 0; q < 2; q++) { const a = c.yaw + rnd(-0.25, 0.25), sp = rnd(16, 24); this._flame(gp.x + Math.sin(c.yaw) * 1.2, gp.y, gp.z + Math.cos(c.yaw) * 1.2, Math.sin(a) * sp, rnd(-1, 2), Math.cos(a) * sp); } }
    for (const e1 of f1[1]) { const c = this.cars.find(o => o.id === e1[0]); if (c && c._mount) tickMount(c._mount, dt, this.clock, !!(e1[6] & 2)); }
    for (const c of this.cars) this._sync(c, dt); this._fxTick(dt);
    const cam = this.ctx.camera, me = this.cars.find(o => o.you), near = R.t > B.kt - 1.4;
    if (!near && me) { const bx = me.x - Math.sin(me.yaw) * 11, bz = me.z - Math.cos(me.yaw) * 11; cam.position.lerp(new THREE.Vector3(bx, me.y + 5, bz), Math.min(1, dt * 5)); cam.lookAt(me.x, me.y + 1.5, me.z); }
    else { const a = (R.t - B.kt) * 0.9 + 0.6, P = new THREE.Vector3(B.kx + Math.sin(a) * 10, 4.5, B.kz + Math.cos(a) * 10); cam.position.lerp(P, Math.min(1, dt * 3)); cam.lookAt(B.kx, 1.2, B.kz); }
  }
  _koFx(c) { // la destrucción vista en la repetición: piezas al aire, chapa quemada y pintura volando
    for (const p of c.parts) this._detach(c, p, 1.6); for (const w of c.B.wheels) this._detach(c, w.wh, 1.3, true);
    c.root.traverse(o => { if (o.userData.decal) o.visible = false; }); for (const { mt } of c.mats) mt.color.setHex(0x1a1614); this._burst(c);
  }
  _replayStop() {
    const R = this.replay; this.replay = null; $('raceHud').classList.remove('replayOn'); if (R && R.shots) for (const g of R.shots.values()) this.fx.remove(g); $('replayTag') && $('replayTag').classList.add('hidden');
    if (R && R.rec) { try { R.rec.finish ? R.rec.finish() : R.rec.stop(); } catch (e) {} }
    if (this.active && this.over) $('raceEnd').classList.remove('hidden');
  }
  // video vertical 9:16 (TikTok, Shorts, Reels): acción a pantalla completa, marca arriba, jugada abajo y un cierre de 1,6 s con el logo del volante
  _recStart() {
    try { const gl = this.ctx.renderer, src = gl.domElement, ac = this.ctx.audio.ctx, W = 720, H = 1280, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      const boom = new Image(); boom.src = 'assets/emoji/explosion.webp?v=1'; const logo = new Image(); logo.src = 'assets/app/logo_badge.webp?v=7'; const LG = (x, y, w) => { if (logo.complete && logo.naturalWidth) g.drawImage(logo, x, y, w, w); }; const B = this.best, lab = (B && B.lab) || '', me = this.me, kills = me ? me.kills : 0, FONT = 'system-ui, -apple-system, sans-serif';
      const txt = (t, x, y, size, col = '#fff', w = 900, al = 'left') => { g.font = `${w} ${size}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size / 5; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
      const shade = (y0, y1, top) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(top ? 0 : 1, 'rgba(5,8,24,.8)'); gr.addColorStop(top ? 1 : 0, 'rgba(5,8,24,0)'); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); };
      const kTxt = (x, y, size, al) => { const t = `${kills} ${kills === 1 ? 'destrozado' : 'destrozados'}`; g.font = `800 ${size}px ${FONT}`; const w = g.measureText(t).width, ic = size * 1.3, x0 = al === 'center' ? W / 2 - (w + ic + 10) / 2 : x;
        if (boom.complete && boom.naturalWidth) g.drawImage(boom, x0, y - ic / 2, ic, ic); txt(t, x0 + ic + 10, y, size, '#ffd27a', 800); }; /* icono propio, no emoji del sistema */
      const short = lab.length > 40 ? lab.slice(0, 39) + '…' : lab; g.font = `900 42px ${FONT}`; const labSz = Math.max(28, Math.min(42, Math.floor(42 * (W - 72) / Math.max(1, g.measureText(short).width)))); /* el nombre de la jugada se achica para caber */
      /* estilo B: la acción a pantalla completa (recorte vertical del centro), marca discreta arriba y la jugada abajo sobre sombra suave */
      const frame = () => { const sw = src.width, sh = src.height, cw = Math.min(sw, sh * W / H), ch = cw * H / W; g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);
        shade(0, 260, true); shade(920, H, false); LG(26, 26, 116); txt('KART DESTRUCTION', 156, 70, 42, '#ffd27a'); txt('Junkyard · Destrucción', 158, 116, 26, '#cfe2ff', 700);
        g.font = `800 24px ${FONT}`; const pw = g.measureText('MEJOR JUGADA').width + 64; g.fillStyle = 'rgba(230,40,50,.92)'; g.beginPath(); g.roundRect ? g.roundRect(34, 1046, pw, 46, 23) : g.rect(34, 1046, pw, 46); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(58, 1069, 8, 0, 6.29); g.fill(); g.font = `800 24px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('MEJOR JUGADA', 76, 1070);
        txt(short, 34, 1140, labSz); kTxt(34, 1206, 36); };
      const orig = gl.render; gl.render = function (...a) { orig.apply(this, a); try { frame(); } catch (e) {} }; this._recUnhook = () => { gl.render = orig; };
      const endCard = () => { const gr = g.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 800); gr.addColorStop(0, '#2a3470'); gr.addColorStop(1, '#070a18'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        LG(W / 2 - 190, 150, 380); txt('KART DESTRUCTION', W / 2, 610, 72, '#ffd27a', 900, 'center'); kTxt(0, 710, 52, 'center'); txt('¿Me superas?', W / 2, 790, 52, '#9fd0ff', 900, 'center'); txt('Juega gratis: busca «Kart Destruction»', W / 2, 880, 30, '#c8d4ff', 700, 'center'); };
      const st = cv.captureStream(30);
      if (ac && ac.__bus && ac.createMediaStreamDestination) { const md = ac.createMediaStreamDestination(); ac.__bus.connect(md); for (const tr of md.stream.getAudioTracks()) st.addTrack(tr); this._recBus = md; } /* el sonido del juego también */
      const types = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'], type = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
      if (!type) { this._recUnhook(); this._flash('Tu navegador no puede grabar video', '#ffb09a'); return; }
      let rec; try { rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 5e6 }); } catch (e) { rec = new MediaRecorder(new MediaStream(st.getVideoTracks()), { mimeType: type }); } const chunks = []; rec.onerror = e => this._flash('Error al grabar: ' + ((e && e.error && e.error.name) || 'desconocido'), '#ffb09a'); rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = async () => { try { if (this._recBus) { this.ctx.audio.ctx.__bus.disconnect(this._recBus); this._recBus = null; } } catch (e) {} const base = type.split(';')[0], blob = new Blob(chunks, { type: base }), ext = base === 'video/mp4' ? 'mp4' : 'webm', file = new File([blob], `ecos_de_aethra_jugada.${ext}`, { type: base });
        this._vidReady(blob, file); };
      /* al terminar la repetición: se suelta el juego y se graban 1,6 s de cierre antes de cortar */
      rec.finish = () => { if (this._recUnhook) { this._recUnhook(); this._recUnhook = null; } const t0 = performance.now(); endCard(); const iv = setInterval(() => { endCard(); if (performance.now() - t0 > 1600) { clearInterval(iv); try { rec.stop(); } catch (e) {} } }, 33); };
      frame(); rec.start(250); this.replay.rec = rec; } catch (e) { console.warn('video', e); if (this._recUnhook) { this._recUnhook(); this._recUnhook = null; } this._flash('No se pudo grabar el video: ' + (e && e.name || e), '#ffb09a'); }
  }
  _vidReady(blob, file) {
    const old = $('vidReady'); if (old) old.remove(); const url = URL.createObjectURL(blob), d = document.createElement('div'); d.id = 'vidReady';
    const mb = (blob.size / 1048576).toFixed(1), canF = !!(navigator.canShare && (() => { try { return navigator.canShare({ files: [file] }); } catch (e) { return false; } })());
    d.innerHTML = `<div class="vrBox"><b>🎬 ¡Tu video está listo!</b><video src="${url}" playsinline muted autoplay loop></video><small id="vrMsg">${blob.size ? 'Toca «Compartir» y elige <b>Guardar video</b> (va a Fotos) o la app donde lo quieras subir: TikTok, YouTube, Instagram, WhatsApp…' : 'No se pudo grabar el video en este dispositivo 😕'}</small><div class="vrRow"><button class="btn small" id="vrSave">📲 Compartir / Guardar</button><button class="btn alt small" id="vrClose">Cerrar</button></div><small class="vrDbg">${file.type} · ${mb} MB · ${canF ? 'compartir ✓' : 'compartir ✗'}</small></div>`;
    document.body.appendChild(d);
    const msg = t => { $('vrMsg').innerHTML = t; }, close = () => { d.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
    $('vrClose').onclick = close;
    $('vrSave').onclick = () => { /* sin await antes de share: el iPhone exige que sea justo al tocar */
      if (navigator.share && canF) { navigator.share({ files: [file] }).then(close).catch(e => { if (e && e.name === 'AbortError') return; msg(`El iPhone no dejó compartir (${e && e.name}). Prueba de nuevo, o usa «Abrir video» y el botón Compartir de Safari.`); openIt(); }); return; }
      openIt(); };
    const openIt = () => { const b = $('vrSave'); b.textContent = '🎞 Abrir video'; b.onclick = () => { const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000); msg('Si se abre el video: toca el botón <b>Compartir</b> de Safari (cuadro con flecha ↑) y elige <b>Guardar video</b> o <b>Guardar en Archivos</b>.'); }; };
    if (!canF) msg('Toca «Compartir / Guardar» para descargar el video.');
  }
  _rank() { // orden de la tabla según el modo
    const L = this.cars.filter(c => !c.boss), b = this.boss || this._bossRef, dm = c => (b && b.dmgBy && b.dmgBy[c.id]) || 0;
    if (this.mode === 'jefe') return L.sort((a, c) => dm(c) - dm(a) || c.kills - a.kills);
    if (this.mode === 'rey') return L.sort((a, c) => (c.pts || 0) - (a.pts || 0) || c.kills - a.kills);
    if (this.mode === 'ultimo') return L.sort((a, c) => (a.outT ? 1 : 0) - (c.outT ? 1 : 0) || (c.outT || 0) - (a.outT || 0) || (c.lives ?? 3) - (a.lives ?? 3) || c.kills - a.kills);
    return L.sort((a, c) => c.kills - a.kills || a.deaths - c.deaths);
  }
  _score(c) { const b = this.boss || this._bossRef; return this.mode === 'jefe' ? `⚔${Math.round((b && b.dmgBy && b.dmgBy[c.id]) || 0)}` : this.mode === 'rey' ? `👑${Math.floor(c.pts || 0)}` : this.mode === 'ultimo' ? (c.outT ? '☠' : '♥'.repeat(c.lives ?? 3)) : `💥${c.kills}`; }
  // ---------- Rey de la colina: un círculo que cambia de lugar; suma quien está solo adentro ----------
  _hillTick(dt, go) {
    if (!this.hill) { const m = new THREE.Mesh(new THREE.RingGeometry(9.2, 10, 64), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.15; const fill = new THREE.Mesh(new THREE.CircleGeometry(9.2, 48), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.14, depthWrite: false })); fill.position.z = -0.01; m.add(fill);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 9.4, 30, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 15;
      const g = new THREE.Group(); g.add(m); g.add(beam); this.root.add(g); this.hill = { g, m, fill, r: 10, x: 0, z: 0, t: 0, n: -1 }; }
    const H = this.hill, slot = Math.floor(this.clock / 35);
    if (slot !== H.n) { H.n = slot; let best = [0, 0]; for (let k = 0; k < 30; k++) { const a = Math.random() * 6.28, d = 15 + Math.random() * (RA - 40), x = Math.sin(a) * d, z = Math.cos(a) * d; if (this.F.obs.every(o => Math.hypot(o.x - x, o.z - z) > o.r + 11) && this.F.lava.every(L => Math.hypot(L.x - x, L.z - z) > L.r + 11)) { best = [x, z]; break; } }
      H.x = best[0]; H.z = best[1]; H.g.position.set(H.x, 0, H.z); if (slot > 0) this._flash('👑 ¡La colina se movió!', '#ffd23a'); }
    const inside = this.cars.filter(c => !c.dead && !c.boss && Math.hypot(c.x - H.x, c.z - H.z) < H.r);
    const solo = inside.length === 1 ? inside[0] : null; if (go && solo) { solo.pts = (solo.pts || 0) + dt; if (solo.you && Math.floor(solo.pts) % 10 === 0 && Math.floor(solo.pts - dt) % 10 === 9) this._say('colina', null, null, 1); }
    if (!H.arrow) { const ar = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2, 4), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.9, depthTest: false })); ar.rotation.x = Math.PI / 2; const ag = new THREE.Group(); ag.add(ar); ar.renderOrder = 9; this.fx.add(ag); H.arrow = ag; } // flecha sobre tu auto que apunta a la colina
    { const me = this.me, d = Math.hypot(H.x - me.x, H.z - me.z); H.arrow.visible = !me.dead && d > H.r; H.arrow.position.set(me.x, me.y + 5.2 + Math.sin(this.clock * 5) * 0.3, me.z); H.arrow.rotation.y = Math.atan2(H.x - me.x, H.z - me.z); }
    const col = solo ? (solo.you ? 0x5aff7a : 0xff5a3a) : inside.length ? 0xffffff : 0xffd23a; H.m.material.color.setHex(col); H.fill.material.color.setHex(col); H.m.material.opacity = 0.6 + Math.sin(this.clock * 6) * 0.25;
  }
  _bossSpawn() {
    if (this.boss) return; const n = this.cars.length;
    const b = new Car(this, { id: 'boss', name: 'EL TRITURADOR', cpu: true, boss: true, vid: 'excavadora', up: [2, 2, 2], paint: 0x2a2624, sty: { decal: 'calavera', rim: 'rojo', trail: 'fuego' }, look: driverLook({}, 'hero') });
    const V = b.V; b.V = { ...V, hp: 900 + 230 * n, spd: V.spd * 0.95, acc: V.acc * 0.9, mass: 7, ram: 3.2, turn: V.turn * 0.85 }; b.hp = b.V.hp; b.rad = 3.4;
    b.root.scale.setScalar(2.1); if (b.ch && b.ch.root.parent) b.ch.root.parent.remove(b.ch.root); /* sin piloto a la vista */ b.shadow.scale.set(2, 2.6, 1); b.dmgBy = {}; b.atkT = 4; b.slamT = 6;
    this.cars.push(b); this.boss = b; noRim(b.root);
    // entra desde el borde, lejos de ti
    const a = Math.atan2(this.me.x, this.me.z) + Math.PI; b.x = Math.sin(a) * (RA - 8); b.z = Math.cos(a) * (RA - 8); b.yaw = a + Math.PI; b.y = 0; b.inv = 1.5;
    for (let k = 0; k < 3; k++) setTimeout(() => this.active && this._explode(b.x + rnd(-4, 4), 1, b.z + rnd(-4, 4), 1.4), k * 180);
    this._say('jefe', 'THE CRUSHER!', '#ff5a3a', 6); this._flash('¡Todos contra El Triturador!', '#ff8a6a'); this.ctx.input.rumble(500, 1);
    const bar = $('bossBar') || (() => { const d = document.createElement('div'); d.id = 'bossBar'; d.innerHTML = '<b>EL TRITURADOR</b><i><u></u></i>'; ($('raceHud') || document.body).appendChild(d); return d; })();
    bar.classList.remove('hidden'); this._bossHp();
  }
  _bossHp() { const b = this.boss, u = $('bossBar') && $('bossBar').querySelector('u'); if (b && u) u.style.width = Math.max(0, b.hp / b.V.hp * 100) + '%'; }
  _bossAI(c, dt) { // persigue al que más lo molesta, salta y aplasta, y dispara misiles y fuego
    this._bossHp();
    let tg = null, bs = 1e9; for (const o of this.cars) { if (o === c || o.dead || o.gone) continue; const d = Math.hypot(o.x - c.x, o.z - c.z) - ((c.dmgBy[o.id] || 0) * 0.15) - (o.you ? 6 : 0); if (d < bs) { bs = d; tg = o; } }
    const ctl = { steer: 0, throttle: 1, brake: 0, drift: false, use: false };
    if (!tg) return ctl;
    const dist = Math.hypot(tg.x - c.x, tg.z - c.z), want = Math.atan2(tg.x + tg.vx * 0.5 - c.x, tg.z + tg.vz * 0.5 - c.z), a = angD(want, c.yaw);
    ctl.steer = clamp(a * 1.6, -1, 1); if (Math.abs(a) > 1.8 && dist < 12) { ctl.throttle = 0; ctl.brake = 1; }
    if ((c.slamT -= dt) <= 0 && dist < 15 && !c.air) { c.slamT = rnd(6, 9); c.air = true; c.vy = 15; c.slam = true; this._sfx('golpe', c.x, c.z, 0.9, 'slam'); }
    if ((c.atkT -= dt) <= 0 && !c.item) { c.atkT = rnd(3.5, 5.5); const w = dist > 20 ? (Math.random() < 0.6 ? 'misil' : 'cohete') : (Math.random() < 0.5 ? 'fuego' : 'metralla'); c.item = w; c.n = WEAPONS[w].n; }
    if (c.item && Math.abs(a) < 0.35) ctl.use = true;
    if (c.hp < c.V.hp * 0.35 && !c.rage) { c.rage = true; c.boostT = 2; this._flash('¡El Triturador está furioso!', '#ff6a4a'); for (const m of c.mats) m.mt.emissive && m.mt.emissive.setHex(0x3a0800); }
    return ctl;
  }
  _myKill(c, kind = '') { // rachas y combos del jugador: el anunciador los canta
    const me = this.me, t = this.clock;
    me.streak = (me.streak || 0) + 1; me.multi = t - (me.lastKillT || -99) < 4.5 ? (me.multi || 1) + 1 : 1; me.lastKillT = t;
    { const WK = { misil: 9, cohete: 8, bomba: 8, especial: 10, regalo: 10, rayo: 7, fuego: 7, mina: 7, bala: 6, metralla: 6, sierra: 6, iman: 6, pulso: 6 }, sc = me.multi * 10 + (c.boss ? 60 : 0) + me.streak * 2 + (c.V.hp > 160 ? 3 : 0) + (WK[kind] || 0), vid = c.id, /* con armas: más vistosas */ lab = c.boss ? '¡Derribaste a El Triturador!' : me.multi < 2 && WK[kind] ? `${{ misil: 'Misil teledirigido', regalo: 'Regalo explosivo', cohete: 'Cohetazo', bomba: 'Bombazo', especial: 'Ataque especial', rayo: 'Rayo', fuego: 'Lanzallamas', mina: 'Mina', bala: 'Ráfaga de metralla', metralla: 'Ráfaga de metralla', sierra: 'Sierra', iman: 'Imán', pulso: 'Pulso' }[kind]} contra ${c.name}` : me.multi >= 2 ? `¡${['', '', 'Doble', 'Triple', 'Cuádruple'][Math.min(4, me.multi)]} destrucción!` : `Destrozaste a ${c.name}`;
      if (!this.best || sc >= this.best.sc) setTimeout(() => { if (!this.active || this.replay) return; const t0 = t - 4.2; this.best = { sc, vid, kx: c.x, kz: c.z, kt: t, lab, frames: this._frames.filter(f => f[0] >= t0).map(f => f.slice()), evs: this._evs.filter(e => e[0] >= t0) }; }, 1600); }
    if (me.nemesis && c.id === me.nemesis) { me.nemesis = null; return this._say('venganza', 'REVENGE!', '#ff6a4a', 3); }
    if (me.multi >= 4) return this._say('total', 'TOTAL DESTRUCTION!', '#ff4a2a', 4);
    if (me.multi === 3) return this._say('triple', 'TRIPLE DESTRUCTION!', '#ff7a2a', 3);
    if (me.multi === 2) return this._say('doble', 'DOUBLE DESTRUCTION!', '#ffa02a', 2);
    if (me.streak === 7) return this._say('leyenda', 'JUNKYARD LEGEND!', '#ffd700', 4);
    if (me.streak === 4) return this._say('imparable', 'UNSTOPPABLE!', '#ffcc33', 3);
  }
  _say(n, text, col, prio = 1) { // voz del anunciador con cartel grande; no se pisan: gana la más importante
    const now = this.clock; if (this._sayT && now - this._sayT < 1.4 && prio <= (this._sayP || 0)) return;
    this._sayT = now; this._sayP = prio;
    try { this.ctx.audio.playBuf('voz/' + n, 1.25); this._duckT = this.clock + 1.8; } catch (e) {}
    if (text) { const el = $('derbyCall') || (() => { const d = document.createElement('div'); d.id = 'derbyCall'; ($('raceHud') || document.body).appendChild(d); return d; })();
      el.textContent = text; el.style.color = col || '#fff'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  }
  _slowmo(c, dur) { // cámara lenta: la cámara gira alrededor del auto que revienta
    this.slowT = dur; this.killCam = { x: c.x, y: c.y, z: c.z, a: Math.atan2(this.ctx.camera.position.x - c.x, this.ctx.camera.position.z - c.z), t: 0 };
  }
  _burst(c) { // el auto revienta: trozos de chapa con su pintura, algunos ardiendo, y una lluvia de chispas
    const col = c.mats && c.mats[0] ? c.mats[0].c : new THREE.Color(c.V.color);
    const paintM = new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.8), map: rustTex(), roughness: 0.55, metalness: 0.6, side: THREE.DoubleSide });
    const darkM = this._chunkM || (this._chunkM = M(0x2a2624, { map: rustTex(), r: 0.9, m: 0.5 }));
    const G = this._shardG || (this._shardG = [0, 1, 2].map(k => { const g = new THREE.BufferGeometry(), v = []; for (let i = 0; i < 3; i++) v.push(rnd(-0.5, 0.5) * (1 + k * 0.3), rnd(-0.05, 0.05), rnd(-0.4, 0.4) * (1 + k * 0.2)); v.push(v[0] + rnd(-0.3, 0.3), rnd(-0.05, 0.05), v[2] + rnd(0.2, 0.5));
      g.setAttribute('position', new THREE.Float32BufferAttribute([...v.slice(0, 9), ...v.slice(0, 3), ...v.slice(6, 9), ...v.slice(9, 12)], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals(); return g; }));
    const n = LOW_MEM ? 8 : 14;
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(G[i % 3], i % 3 === 2 ? darkM : paintM); m.castShadow = true; m.position.set(c.x + rnd(-1, 1), c.y + rnd(0.8, 1.8), c.z + rnd(-1.5, 1.5)); m.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); m.scale.setScalar(rnd(0.8, 1.6)); this.fx.add(m);
      const a = rnd(0, 6.28), sp = rnd(5, 14); this.debris.push({ m, vx: Math.sin(a) * sp + c.vx * 0.3, vz: Math.cos(a) * sp + c.vz * 0.3, vy: rnd(8, 17), rx: rnd(-12, 12), rz: rnd(-12, 12), t: 0, life: rnd(3, 4.5), r: 0.06, c: null, chunk: true, burn: i % 3 === 0 ? 0.8 : 0 }); }
    this._sparks(c.x, c.y + 1.2, c.z, LOW_MEM ? 14 : 26);
    this._scorchAt(c.x, c.z, 4.2); noRim(this.fx);
  }
  _feed(by, c) {
    const el = $('derbyFeed'); if (!el) return;
    const row = document.createElement('div'); row.innerHTML = by ? `<b>${esc(by.name)}</b> 💥 ${esc(c.name)}` : `💥 ${esc(c.name)}`;
    el.prepend(row); while (el.children.length > 4) el.lastChild.remove(); setTimeout(() => row.remove(), 5000);
  }
  _wreck(c) { // el casco quemado queda humeando mientras vuelve a salir
    c.root.visible = true; c.wreckT = 3.2;
  }
  _detach(c, obj, power = 1, wheel = false) {
    if (!obj || !obj.parent) return;
    if (!obj.userData.home) obj.userData.home = { parent: obj.parent, pos: obj.position.clone(), q: obj.quaternion.clone() };
    const wp = obj.getWorldPosition(new THREE.Vector3()), wq = obj.getWorldQuaternion(new THREE.Quaternion());
    const piece = obj; obj.parent.remove(obj);
    this.fx.add(piece); piece.position.copy(wp); piece.quaternion.copy(wq);
    const a = rnd(0, 6.28), sp = rnd(4, 10) * power;
    this.debris.push({ m: piece, vx: Math.sin(a) * sp + c.vx * 0.5, vz: Math.cos(a) * sp + c.vz * 0.5, vy: rnd(6, 12) * power, rx: rnd(-8, 8), rz: rnd(-8, 8), t: 0, life: wheel ? 4 : 3, r: wheel ? (c.B.wr || c.V.wr) : 0.3, c });
  }

  // ---------- armas ----------
  _use(c) {
    if ((!c.item || c.n <= 0) && c.V.cannon) { // el tanque: cañonazo propio cada 3 s
      if ((c.canT || 0) > 0) { if (c.you) this.ctx.audio.play('powerFail'); return; }
      c.canT = 3; this._fire(c, 'cohete'); const S = this.shots[this.shots.length - 1]; if (S) { S.dmg = 20; S.speed = 85; S.r = 3; } this.shake = Math.max(this.shake || 0, c.you ? 0.25 : 0); return;
    }
    if (!c.item || c.n <= 0) return;
    const id = c.item, A = this.ctx.audio;
    if (id === 'especial') this._special(c);
    else if (id === 'metralla') { c.burst = 7; c.burstT = 0; }
    else if (id === 'cohete') this._fire(c, 'cohete');
    else if (id === 'misil') this._fire(c, 'misil');
    else if (id === 'minas') this._fire(c, 'mina');
    else if (id === 'bomba') this._fire(c, 'bomba');
    else if (id === 'fuego') { c.fireT = c.V.boom ? 3.6 : 2.4; this._sfx('fuego', c.x, c.z, 0.8, 'fire'); }
    else if (id === 'reparar') { c.hp = Math.min(c.V.hp, c.hp + c.V.hp * 0.5); this._restoreSome(c); this._pop(c.x, c.y + 1, c.z, 0x7affa0, 3); if (c.you) A.play('heal'); }
    else if (id === 'escudo') { c.shieldT = 7; if (c.you) A.play('shieldUp'); }
    else if (id === 'sierra') { c.sawT = 4; this._sfx('mg1', c.x, c.z, 0.7, null, { rate: 0.6 }); }
    else if (id === 'iman') { c.magT = 2.6; this._shock(c, 30, 0, 0xb08aff); if (c.you) A.play('energy'); }
    else if (id === 'rayos') { const tg = this.cars.filter(o => o !== c && !o.dead && Math.hypot(o.x - c.x, o.z - c.z) < 45).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z)).slice(0, 3);
      tg.forEach((o, k) => setTimeout(() => { if (!this.active || o.dead) return; this._bolt(c, o); this._damage(o, 22, c, 'especial'); }, k * 160)); if (!tg.length && c.you) this._flash('Nadie cerca para los rayos', '#bfe0ff'); }
    else if (id === 'pulso') { this._shock(c, 14, 30, 0xffd27a); this._sfx('explosion', c.x, c.z, 0.8, 'boom'); }
    else if (id === 'nitro') { c.boostT = c.V.id === 'bolido' ? 3.6 : 2.2; this._sfx('nitro', c.x, c.z, c.you ? 0.8 : 0.55, c.you ? 'dash' : null); if (c.you) this.ctx.input.rumble(140, 0.5); }
    if (--c.n <= 0) { c.item = null; c.n = 0; }
    if (this.net && !c.remote && /metralla|fuego|escudo|nitro|reparar|sierra|iman|rayos|pulso/.test(id)) this.net.event({ t: 'act', ep: this.ep, o: c.id, k: id });
  }
  _restoreSome(c) { // la reparación devuelve las piezas que correspondan a la vida que tiene
    const keep = Math.floor((1 - c.hp / c.V.hp) * c.parts.length * 0.85);
    while (c.lost > keep) { const p = c.parts[--c.lost]; const h = p.userData.home; if (h) { const k = this.debris.findIndex(d => d.m === p); if (k >= 0) this.debris.splice(k, 1); this.fx.remove(p); h.parent.add(p); p.position.copy(h.pos); p.quaternion.copy(h.q); p.scale.setScalar(1); } }
  }
  _weapons(dt) {
    for (const c of this.cars) {
      if (c.dead) { c.burst = 0; c.fireT = 0; continue; }
      c.inv = Math.max(0, c.inv - dt); if (c.shieldT > 0) c.shieldT -= dt; if (c.canT > 0) c.canT -= dt;
      if (c.burst > 0 && (c.burstT -= dt) <= 0) { c.burstT = 0.07; c.burst--; this._fire(c, 'bala'); }
      if (c.fireT > 0) { // lanzallamas: cono de fuego hacia adelante
        c.fireT -= dt;
        const gp = c.B.gun.getWorldPosition(new THREE.Vector3());
        for (let k = 0; k < 2; k++) { const a = c.yaw + rnd(-0.25, 0.25), sp = rnd(16, 24); this._flame(gp.x + Math.sin(c.yaw) * 1.2, gp.y, gp.z + Math.cos(c.yaw) * 1.2, Math.sin(a) * sp + c.vx, rnd(-1, 2), Math.cos(a) * sp + c.vz); }
        if (!c.remote) for (const o of this.cars) { if (o === c || o.dead) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d < 8.5 && Math.abs(angD(Math.atan2(dx, dz), c.yaw)) < 0.45) { o.burnT = 0.6; this._damage(o, 26 * dt, c, 'fuego'); } }
        if (!c.remote) for (const o of this.F.barrels) if (!(o.t > 0) && Math.hypot(o.x - c.x, o.z - c.z) < 8 && Math.abs(angD(Math.atan2(o.x - c.x, o.z - c.z), c.yaw)) < 0.45) this._barrelBoom(o, c);
      }
      if (c.burnT > 0) c.burnT -= dt;
      if (c.mgT > 0) { c.mgT -= dt; if ((c.mgFire -= dt) <= 0) { c.mgFire = 0.06; const y0 = c.yaw; c.yaw += (c.mgSide = -(c.mgSide || 0.05)); this._fire(c, 'bala'); c.yaw = y0; const S = this.shots[this.shots.length - 1]; if (S) S.dmg = 7; } }
      if (c.rageT > 0) { c.rageT -= dt; if (Math.random() < 0.6) this._flame(c.x + rnd(-1.2, 1.2), c.y + 1, c.z + rnd(-1.2, 1.2), 0, 2, 0); }
      if (c.sawT > 0) { c.sawT -= dt; // sierras que giran alrededor: dañan a quien toquen
        const S = c._saw || (c._saw = this._sawRing(c)); S.visible = true; S.rotation.y += dt * 18;
        if (Math.random() < 0.5) this._sparks(c.x + rnd(-2.5, 2.5), c.y + 0.6, c.z + rnd(-2.5, 2.5), 2);
        if (!c.remote) for (const o of this.cars) { if (o === c || o.dead) continue; if (Math.hypot(o.x - c.x, o.z - c.z) < 4.6) this._damage(o, 42 * dt, c, 'especial'); }
        if (c.sawT <= 0) S.visible = false; }
      if (c.magT > 0) { c.magT -= dt; // imán: atrae a los de cerca para embestirlos
        if ((c.magZ = (c.magZ || 0) - dt) <= 0) { c.magZ = 0.2; let n = 0; for (const o of this.cars) { if (o === c || o.dead || n >= 2) continue; if (Math.hypot(o.x - c.x, o.z - c.z) < 30) { this._bolt(c, o, 0xff5ac8, true); n++; } } } // rayo lila-magenta que los arrastra
        if (!c.remote) for (const o of this.cars) { if (o === c || o.dead || o.remote) continue; const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz); if (d < 30 && d > 3) { o.vx += dx / d * 26 * dt; o.vz += dz / d * 26 * dt; } } }
      if (c.ringT > 0) { c.ringT -= dt; // mar de fuego alrededor
        for (let k = 0; k < 4; k++) { const a = rnd(0, 6.28), r = rnd(3, 7); this._flame(c.x + Math.sin(a) * r, 0.5, c.z + Math.cos(a) * r, 0, rnd(2, 5), 0); }
        if (!c.remote) for (const o of this.cars) { if (o === c || o.dead) continue; if (Math.hypot(o.x - c.x, o.z - c.z) < 7.5) { o.burnT = 0.6; this._damage(o, 30 * dt, c, 'fuego'); } } }
    }
  }
  // el arma que llevas se ve montada en el techo (y cambia al agarrar otra); sin arma, el techo queda limpio
  _mounts(dt) {
    { const c = this.me; let tg = null; // con misiles en la mano: la mira roja marca a quién va a seguir
      if (c && !c.dead && (c.item === 'misil' || (c.item === 'especial' && c.V.id === 'pincho'))) { let bd = 1e9; for (const o of this.cars) { if (o === c || o.dead) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), a = Math.abs(angD(Math.atan2(dx, dz), c.yaw)); const sc = d * (1 + a * 1.5); if (a < 1.4 && d < 120 && sc < bd) { bd = sc; tg = o; } } }
      if (tg) { if (!this.aimRet) { this.aimRet = makeReticle(); this.fx.add(this.aimRet); } const k = 0.5 + 0.5 * Math.sin(this.clock * 6); this.aimRet.visible = true; this.aimRet.position.set(tg.x, tg.y + 1.5, tg.z); this.aimRet.scale.setScalar(3.4 - k * 0.6); this.aimRet.material.rotation = this.clock * 1.2; this.aimRet.material.opacity = 0.75 + 0.25 * k; }
      else if (this.aimRet) this.aimRet.visible = false; }
    if ((this._nrT = (this._nrT || 0) - dt) <= 0) { this._nrT = 2; noRim(this.root); }
    for (const c of this.cars) {
      const G = c.B && c.B.gun; if (!G) continue;
      const id = c.dead ? '' : c.mgT > 0 ? 'metralla' : c.item && c.item !== 'especial' ? c.item : '';
      const key = id + ':' + (['cohete', 'minas', 'bomba'].includes(id) ? c.n : 0);
      if (c._mKey !== key) {
        const fresh = !c._mKey || c._mKey.split(':')[0] !== id; c._mKey = key;
        if (c._mount) { G.remove(c._mount); c._mount = null; }
        const m = id ? makeMount(id, c.n) : null;
        if (m) { noRim(m); if (!fresh) m.userData.age = 1; G.add(m); c._mount = m; if (fresh && c.you) { const p = G.getWorldPosition(new THREE.Vector3()); this._sparks(p.x, p.y + 0.4, p.z, 8); } }
        for (const o of G.children) if (o.userData.baseGun) o.visible = !m && !!c.V.cannon;
      }
      if (c._mount) tickMount(c._mount, dt, this.clock, c.burst > 0 || c.mgT > 0 || c.sawT > 0 || c.fireT > 0);
    }
  }
  _fire(c, kind, spec = null) {
    const A = this.ctx.audio, gp = c.B.gun.getWorldPosition(new THREE.Vector3());
    const back = kind === 'mina', dir = c.yaw + (back ? Math.PI : 0) + (kind === 'bala' ? rnd(-0.04, 0.04) : 0);
    const g = this._shotModel(kind); this.fx.add(g);
    const S = { kind, g, owner: c, yaw: dir, t: 0, x: gp.x + Math.sin(dir) * (back ? 2.6 : 1.4), z: gp.z + Math.cos(dir) * (back ? 2.6 : 1.4), y: back ? 0.3 : gp.y, vy: 0, target: null };
    if (kind === 'bala') { S.speed = 130; S.life = 0.55; S.dmg = 6; }
    else if (kind === 'cohete' || kind === 'misil') {
      S.speed = kind === 'misil' ? 52 : 72; S.life = kind === 'misil' ? 5 : 2.4; S.dmg = kind === 'misil' ? 34 : 24; S.r = kind === 'misil' ? 4 : 3.5;
      if (kind === 'misil') { let best = null, bd = 1e9; for (const o of this.cars) { if (o === c || o.dead) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), a = Math.abs(angD(Math.atan2(dx, dz), c.yaw)); const sc = d * (1 + a * 1.5); if (a < 1.4 && sc < bd) { bd = sc; best = o; } } S.target = best; }
    } else if (kind === 'regalo') { // regalo teledirigido: sale del saco, sube y cae en picada sobre su rival (cada regalo busca a uno distinto)
      S.speed = 40; S.life = 6; S.dmg = 30; S.r = 4.5; S.y = gp.y + 1.2; S.vy = 7; S.spin = rnd(4, 8);
      const cand = this.cars.filter(o => o !== c && !o.dead && Math.hypot(o.x - c.x, o.z - c.z) < 90).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z)).slice(0, 3);
      S.target = cand.length ? cand[(c._gift = (c._gift || 0) + 1) % cand.length] : null;
    } else if (kind === 'mina') {
      S.speed = 0; S.life = 30; S.dmg = 32; S.r = 4.5; S.y = 0;
    } else if (kind === 'bomba') {
      S.speed = Math.max(0, c.fwdV || 0) + 18; S.vy = 9; S.life = 4; S.dmg = 34; S.r = 5.5; S.bounces = 0;
    }
    S.id = c.id + ':' + (this.sid = (this.sid || 0) + 1); S.remote = !!c.remote; // lo que dispara otro jugador solo se ve: el daño lo cuenta quien disparó
    if (spec) { S.remote = true; S.id = spec.id; S.x = +spec.x; S.z = +spec.z; S.yaw = +spec.yw; if (spec.tg) S.target = this.cars.find(o => o.id === spec.tg) || null; }
    else if (this.net && kind !== 'bala' && !c.remote) this.net.event({ t: 'dshot', ep: this.ep, id: S.id, k: kind, o: c.id, x: Math.round(S.x * 100) / 100, z: Math.round(S.z * 100) / 100, yw: Math.round(S.yaw * 1000) / 1000, tg: S.target ? S.target.id : null });
    if (kind === 'bala') { this._gunSfx(c, S.x, S.z); S.g.scale.z = 0.15; // fogonazo en la boca del arma y vaina que salta al costado
      this._p(null, 0xffd890, { k: 'flash', x: S.x, y: S.y, z: S.z, life: 0.07, s0: 0.7, s1: 1.6, a: 1 });
      if (Math.random() < 0.5) this._p(null, 0xffc060, { k: 'spark', x: S.x, y: S.y, z: S.z, vx: Math.sin(dir) * 14 + rnd(-3, 3), vy: rnd(0, 3), vz: Math.cos(dir) * 14 + rnd(-3, 3), life: 0.12, s0: 1, s1: 0.4, a: 1 });
      if (!LOW_MEM || Math.random() < 0.4) this._casing(c, gp, dir); }
    else if (kind === 'bomba') this._sfx('lanzar', S.x, S.z, 0.7, 'fire', { vary: 0.08 });
    else if (kind === 'cohete' && c.V.cannon && !c.item) this._sfx('canon', S.x, S.z, 0.9, 'fire');
    else if (kind === 'cohete' || kind === 'misil') this._sfx('cohete', S.x, S.z, 0.75, 'fire', { rate: kind === 'misil' ? 0.85 : 1 });
    else if (kind === 'regalo') this._sfx('cohete', S.x, S.z, 0.55, 'fire', { rate: 1.35 });
    else if (this._near(c)) A.play('swing');
    this.shots.push(S);
  }
  // modelos de proyectiles: se arman una vez y cada disparo es una copia (comparte geometría; la luz de cada mina/bomba es suya)
  _shotModel(kind) {
    const T = this._tpl || (this._tpl = {});
    if (!T[kind]) { const g = new THREE.Group();
      if (kind === 'bala') { // bala trazadora: núcleo blanco caliente, halo naranja y cabeza brillante; la cola queda detrás
        const add = (w, l, col, op) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, w, l).translate(0, 0, -l / 2 + 0.2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; g.add(m); return m; };
        add(0.08, 4.6, 0xfff6d8, 1); add(0.28, 5.2, 0xff9a30, 0.55); add(0.7, 2.2, 0xff6a10, 0.25);
        const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTex().spark, color: 0xffe0a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.setScalar(1.3); g.add(h); g.name = 'tracer'; }
      else if (kind === 'cohete' || kind === 'misil') { const col = kind === 'misil' ? 0xb070ff : 0xe8483c; const b = cyl(0.2, 0.22, 1.3, M(col, { e: col, ei: 0.3 }), 10); b.rotation.x = Math.PI / 2; g.add(b);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1, 8), new THREE.MeshBasicMaterial({ color: kind === 'misil' ? 0xd0a0ff : 0xffa040, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); fl.rotation.x = -Math.PI / 2; fl.position.z = -1.1; fl.name = 'flame'; g.add(fl); }
      else if (kind === 'regalo') { // caja de regalo con cinta dorada y moño (el color cambia en cada copia)
        const box0 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.1), M(0xd8282c, { r: 0.45, m: 0.1 })); box0.name = 'caja'; g.add(box0);
        const rib = M(0xffd040, { r: 0.25, m: 0.7, e: 0x806010, ei: 0.4 }); g.add(new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.04, 0.22), rib)); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.04, 1.14), rib));
        for (const a of [0.7, -0.7]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 6, 12), rib); l.position.set(Math.sin(a) * 0.18, 0.62, 0); l.rotation.set(0, Math.PI / 2, a); g.add(l); }
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTex().spark, color: 0xfff0a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.setScalar(2.4); g.add(gl); }
      else if (kind === 'mina') { const m = cyl(0.55, 0.65, 0.25, M(0x2a2a2a, { m: 0.6 }), 14); m.position.y = 0.12; g.add(m); const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3020 })); l.position.y = 0.3; l.name = 'led'; g.add(l); }
      else { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), M(0x22222c, { r: 0.4, m: 0.3 })); g.add(b); const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb040 })); f.position.y = 0.55; f.name = 'led'; g.add(f); }
      T[kind] = g; }
    const g = T[kind].clone(), led = g.getObjectByName('led'), fl = g.getObjectByName('flame');
    if (led) { led.material = led.material.clone(); g.userData.led = led; } if (fl) g.userData.flame = fl;
    if (kind === 'regalo') { const b = g.getObjectByName('caja'); b.material = b.material.clone(); b.material.color.setHex([0xd8282c, 0x2a9a3a, 0x2a6ad8, 0xa03ad0, 0xe87a1a][(this._gc = (this._gc || 0) + 1) % 5]); }
    return g;
  }
  _casing(c, gp, dir) { // vaina de bronce que sale despedida y rebota en el suelo
    const G = this._casG || (this._casG = new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6).rotateZ(Math.PI / 2)), Mt = this._casM || (this._casM = M(0xd8a848, { r: 0.3, m: 0.95 }));
    if (this.debris.length > (LOW_MEM ? 60 : 120)) return;
    const m = new THREE.Mesh(G, Mt); m.position.copy(gp); m.rotation.y = dir; this.fx.add(m);
    const sd = Math.random() < 0.5 ? 1 : -1, sp = rnd(3, 5); this.debris.push({ m, vx: Math.cos(dir) * sp * sd + c.vx, vz: -Math.sin(dir) * sp * sd + c.vz, vy: rnd(3, 6), rx: rnd(-20, 20), rz: rnd(-20, 20), t: 0, life: 1.1, r: 0.04, c: null, chunk: true });
  }
  _fadeTrail(m) { // la estela se apaga sola tras el impacto
    let t = 0; const tick = () => { t += 1; m.material.opacity = 1 - t / 18; if (t < 18 && this.active && this.fx) requestAnimationFrame(tick); else { if (this.fx) this.fx.remove(m); m.geometry.dispose(); m.material.dispose(); } }; requestAnimationFrame(tick);
  }
  _shotsTick(dt) {
    for (let k = this.shots.length - 1; k >= 0; k--) {
      const S = this.shots[k]; S.t += dt;
      if (S.kind === 'regalo') { const tg = S.target && !S.target.dead ? S.target : null, d = tg ? Math.hypot(tg.x - S.x, tg.z - S.z) : 99;
        if (tg) { const want = Math.atan2(tg.x - S.x, tg.z - S.z); S.yaw += clamp(angD(want, S.yaw), -4.2 * dt, 4.2 * dt); }
        const wy = tg && d < 12 ? tg.y + 1 : 4.5 + Math.sin(S.t * 3) * 0.4; S.vy += ((wy - S.y) * 6 - S.vy * 2.5) * dt; S.y = Math.max(0.6, S.y + S.vy * dt); S.speed = Math.min(56, S.speed + dt * 10);
        if (!S.trail) { S.trail = makeTrail(0xffb030, 0.3, LOW_MEM ? 14 : 22); this.fx.add(S.trail); } S.trail.userData.push(S.x - Math.sin(S.yaw) * 0.7, S.y, S.z - Math.cos(S.yaw) * 0.7, S.t);
        if ((S.zap = (S.zap || 0) - dt) <= 0) { S.zap = 0.05; this._p(null, [0xffffff, 0xff4a4a, 0x5aff7a, 0xffe060][Math.floor(Math.random() * 4)], { k: 'spark', x: S.x - Math.sin(S.yaw) * 0.9, y: S.y, z: S.z - Math.cos(S.yaw) * 0.9, vx: rnd(-2, 2), vy: rnd(-1, 2), vz: rnd(-2, 2), life: rnd(0.3, 0.6), s0: 1, s1: 0.2, a: 1 }); }
        if (tg) { if (!S.ret) { S.ret = makeReticle(); this.fx.add(S.ret); } const k = 0.5 + 0.5 * Math.sin(S.t * 18); S.ret.position.set(tg.x, tg.y + 1.5, tg.z); S.ret.scale.setScalar(3.6 - k * 1.2); }
        else if (S.ret) { this.fx.remove(S.ret); S.ret.material.dispose(); S.ret = null; } }
      if (S.kind === 'misil' && S.target && !S.target.dead) { const want = Math.atan2(S.target.x - S.x, S.target.z - S.z); S.yaw += clamp(angD(want, S.yaw), -3 * dt, 3 * dt); }
      S.x += Math.sin(S.yaw) * S.speed * dt; S.z += Math.cos(S.yaw) * S.speed * dt;
      if (S.kind === 'bomba') { S.vy -= 24 * dt; S.y += S.vy * dt; if (S.y <= 0.5) { S.y = 0.5; S.vy = Math.abs(S.vy) * 0.4; S.speed *= 0.6; S.bounces++; } S.g.userData.led.material.color.setHex(Math.sin(S.t * 30) > 0 ? 0xffffff : 0xff6020); }
      if (S.kind === 'mina') S.g.userData.led.material.color.setHex(S.t > 0.7 && Math.sin(S.t * 8) > 0 ? 0xff2010 : 0x401010);
      S.g.position.set(S.x, S.y, S.z); S.g.rotation.y = S.yaw + (S.kind === 'regalo' ? S.t * S.spin : 0); if (S.kind === 'regalo') S.g.rotation.z = Math.sin(S.t * 5) * 0.3;
      if (S.kind === 'bala' && S.g.scale.z < 1) S.g.scale.z = Math.min(1, S.g.scale.z + dt * 30);
      if (S.kind === 'misil') { // estela de rayo lila, destellos y la mira roja sobre el objetivo
        if (!S.trail) { S.trail = makeTrail(0xb070ff, 0.55, LOW_MEM ? 18 : 30); this.fx.add(S.trail); }
        S.trail.userData.push(S.x - Math.sin(S.yaw) * 0.9, S.y, S.z - Math.cos(S.yaw) * 0.9, S.t);
        if ((S.zap = (S.zap || 0) - dt) <= 0) { S.zap = 0.04; this._p(null, 0xc890ff, { k: 'spark', x: S.x - Math.sin(S.yaw) * 1.1, y: S.y, z: S.z - Math.cos(S.yaw) * 1.1, vx: rnd(-3, 3), vy: rnd(-1, 3), vz: rnd(-3, 3), life: rnd(0.2, 0.4), s0: 1.4, s1: 0.3, a: 1 }); this._p(null, 0x9a60ff, { k: 'flash', x: S.x - Math.sin(S.yaw) * 0.9, y: S.y, z: S.z - Math.cos(S.yaw) * 0.9, life: 0.18, s0: 0.5, s1: 1.1, a: 0.7 }); }
        const tg = S.target && !S.target.dead ? S.target : null;
        if (tg) { if (!S.ret) { S.ret = makeReticle(); this.fx.add(S.ret); } const k = 0.5 + 0.5 * Math.sin(S.t * 18); S.ret.position.set(tg.x, tg.y + 1.5, tg.z); S.ret.scale.setScalar(3.6 - k * 1.2); S.ret.material.rotation = k * Math.PI / 4; }
        else if (S.ret) { this.fx.remove(S.ret); S.ret.material.dispose(); S.ret = null; }
      }
      if (S.g.userData.flame) { S.g.userData.flame.scale.set(1, 0.8 + Math.random() * 0.5, 1); if ((S.puff = (S.puff || 0) - dt) <= 0) { S.puff = 0.03; this._smoke(S.x - Math.sin(S.yaw) * 1.3, S.y, S.z - Math.cos(S.yaw) * 1.3, 0xe8e0d8, 0.5); } }
      let hit = null, boom = false;
      if (Math.hypot(S.x, S.z) > RA + 1) boom = true;
      if (S.kind !== 'mina' && S.y < 3) for (const o of this.F.obs) { if (o.t > 0) continue; if (Math.hypot(o.x - S.x, o.z - S.z) < o.r + 0.3) { if (o.barrel) this._barrelBoom(o, S.owner); boom = true; break; } }
      if (S.kind === 'mina' && S.t < 0.7) { /* se arma */ }
      else for (const o of this.cars) {
        if (o.dead || (o === S.owner && S.t < (S.kind === 'mina' ? 1.5 : 0.4))) continue;
        if (Math.hypot(o.x - S.x, o.z - S.z) < (S.kind === 'mina' ? 2.4 : S.kind === 'bala' ? 1.8 : 2.0) + (o.rad ? o.rad - 1.65 : 0) && Math.abs(o.y + (o.boss ? 2.5 : 1) - S.y) < (o.boss ? 5 : 2.6)) { hit = o; break; }
      }
      if (hit || boom || S.t > S.life || (S.kind === 'bomba' && S.bounces >= 2)) {
        if (S.kind === 'bala') { if (hit && !S.remote) this._damage(hit, S.dmg, S.owner, 'bala');
          if (hit) { this._sparks(S.x, S.y, S.z, 6); this._p(null, 0xffe0a0, { k: 'flash', x: S.x, y: S.y, z: S.z, life: 0.1, s0: 0.6, s1: 1.4, a: 1 }); } // chispazo en la chapa
          else if (boom) { this._sparks(S.x, S.y, S.z, 4); } // rebote en un obstáculo
          else { this._p(null, this.F && this.F.dustCol || 0xc8a882, { k: 'smoke', x: S.x, y: 0.4, z: S.z, vx: rnd(-1, 1), vy: rnd(1, 2.5), vz: rnd(-1, 1), life: 0.6, s0: 0.3, s1: 1.2, a: 0.5 }); } } // polvo donde pega en el suelo
        else this._blast(S, hit);
        if (S.ret) { this.fx.remove(S.ret); S.ret.material.dispose(); } if (S.trail) this._fadeTrail(S.trail);
        if (S.g.userData.led) S.g.userData.led.material.dispose(); this.fx.remove(S.g); this.shots.splice(k, 1);
      }
    }
  }
  _blast(S, direct) {
    this._explode(S.x, S.y, S.z, S.r / (S.kind === 'regalo' ? 4.5 : 3.5)); if (S.kind === 'regalo') this._toys(S.x, S.y, S.z);
    if (S.remote) return;
    for (const o of this.cars) { if (o.dead) continue; const d = Math.hypot(o.x - S.x, o.z - S.z) - (o.rad ? o.rad - 1.65 : 0); if (o === direct || d < S.r) { const f = o === direct ? 1 : 1 - d / S.r * 0.6; this._damage(o, S.dmg * f, S.owner, S.kind); if (!o.remote && !o.V.tracks) { o.vy = Math.max(o.vy, 7 * f); o.air = true; const a = Math.atan2(o.x - S.x, o.z - S.z); o.vx += Math.sin(a) * 8 * f; o.vz += Math.cos(a) * 8 * f; } } }
    for (const o of this.F.barrels) if (!(o.t > 0) && Math.hypot(o.x - S.x, o.z - S.z) < S.r) this._barrelBoom(o, S.owner);
  }
  _barrelBoom(o, by) {
    if (o.t > 0) return; o.t = 20; o.barrel.visible = false;
    const S = { x: o.x, y: 0.8, z: o.z, r: 6, dmg: 30, owner: by, kind: 'barril', remote: by && by.remote };
    this._blast(S, null);
    if (this.net && by && !by.remote) this.net.event({ t: 'barril', ep: this.ep, i: this.F.barrels.indexOf(o) });
  }
  _barrels(dt) { for (const o of this.F.barrels) if (o.t > 0 && (o.t -= dt) <= 0) { o.t = 0; o.barrel.visible = true; o.barrel.scale.setScalar(0.01); } else if (o.barrel.scale.x < 1) o.barrel.scale.setScalar(Math.min(1, o.barrel.scale.x + dt * 2)); }
  _crates(dt) {
    const t = this.clock;
    for (let k = this.golds.length - 1; k >= 0; k--) {
      const B = this.golds[k]; B.m.position.set(B.x, 1.4 + Math.sin(t * 2 + B.ph) * 0.3, B.z); B.m.rotation.y = t * 1.6 + B.ph; B.beam.material.opacity = 0.12 + Math.sin(t * 3 + B.ph) * 0.05;
      for (const c of this.cars) {
        if (c.dead || c.remote || c.y > 3) continue;
        if (Math.hypot(c.x - B.x, c.z - B.z) < 2.8) {
          this.root.remove(B.m); this.golds.splice(k, 1); this._pop(B.x, 1.4, B.z, 0xffe070, 3);
          c.item = 'especial'; c.n = 1; c.botWait = rnd(0.2, 0.8);
          this._sfx('dorada', B.x, B.z, c.you ? 0.85 : 0.5, 'energy'); if (c.you) { setTimeout(() => this._sfx('especial', c.x, c.z, 0.6, null), 450); this._flash(`★ ${SPECIALS[c.V.id].name}`, '#ffd27a'); }
          const gen = this.gen; setTimeout(() => { if (this.active && this.gen === gen) this._goldCrate(B.i); }, 25000);
          if (this.net) this.net.event({ t: 'oro', ep: this.ep, i: B.i });
          break;
        }
      }
    }
    for (let k = this.crates.length - 1; k >= 0; k--) {
      const B = this.crates[k]; B.m.position.set(B.x, 1.1 + Math.sin(t * 2.2 + B.ph) * 0.2, B.z); B.m.rotation.y = t * 1.1 + B.ph;
      for (const c of this.cars) {
        if (c.dead || c.remote || c.y > 2.5) continue;
        if (Math.hypot(c.x - B.x, c.z - B.z) < 2.4) {
          this.root.remove(B.m); this.crates.splice(k, 1); this._pop(B.x, 1.1, B.z, 0xffc81a, 1.8); this._sfx('caja' + (1 + Math.floor(Math.random() * 3)), B.x, B.z, c.you ? 0.8 : 0.5, 'crack', { vary: 0.08 });
          if (!c.item && !c.boss) { const id = rollWeapon(c.hp / c.V.hp); c.item = id; c.n = WEAPONS[id].n; if (c.you) { this._flash(WEAPONS[id].name, '#ffd27a'); if (this.ctx.track) this.ctx.track('box'); } c.botWait = rnd(0.3, 1.2); }
                    const gen = this.gen; setTimeout(() => { if (this.active && this.gen === gen) this._crate(B.i); }, 6000);
          if (this.net) this.net.event({ t: 'caja', ep: this.ep, i: B.i });
          break;
        }
      }
    }
  }

  // ---------- la CPU ----------
  _bot(c, dt) {
    const tgtCar = () => { let best = null, bs = 1e9; for (const o of this.cars) { if (o === c || o.dead) continue; const d = Math.hypot(o.x - c.x, o.z - c.z) * (o.you ? 0.8 : 1) * (0.6 + o.hp / o.V.hp * 0.6); if (d < bs) { bs = d; best = o; } } return best; };
    if ((c.thinkT = (c.thinkT || 0) - dt) <= 0) { c.thinkT = 0.5 + Math.random() * 0.4; c.foe = this.mode === 'jefe' && this.boss && !this.boss.dead && Math.random() < 0.75 ? this.boss : tgtCar();
      if (!c.item || c.item !== 'especial' && Math.random() < 0.3) { let bc = null, bd = 1e9; for (const B of this.crates) { const d = Math.hypot(B.x - c.x, B.z - c.z); if (!c.item && d < bd) { bd = d; bc = B; } } for (const B of this.golds) { const d = Math.hypot(B.x - c.x, B.z - c.z) * 0.6; if (d < bd) { bd = d; bc = B; } } c.goal = bc && (!c.foe || bd < Math.hypot(c.foe.x - c.x, c.foe.z - c.z) * 1.4 || bd < 25) ? { x: bc.x, z: bc.z } : null; }
      else if (c.item) c.goal = null; }
    const F = c.foe, ctl = { steer: 0, throttle: 1, brake: 0, drift: false, use: false };
    let tx, tz;
    const H = this.mode === 'rey' && this.hill; if (H && !c.goal && Math.hypot(H.x - c.x, H.z - c.z) > H.r * 0.5 && !(F && Math.hypot(F.x - c.x, F.z - c.z) < 10)) { tx = H.x; tz = H.z; } else if (c.goal) { tx = c.goal.x; tz = c.goal.z; } else if (F) { const lead = Math.hypot(F.x - c.x, F.z - c.z) / 60; tx = F.x + F.vx * lead; tz = F.z + F.vz * lead; } else { tx = 0; tz = 0; }
    // si lleva minas, se adelanta y las deja delante del rival
    let want = Math.atan2(tx - c.x, tz - c.z);
    // esquiva obstáculos que tiene delante
    for (const o of this.F.obs) { if (o.t > 0) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d > 12 || d < 0.1) continue; const a = angD(Math.atan2(dx, dz), c.yaw); if (Math.abs(a) < 0.6) want += (a > 0 ? -1 : 1) * (1 - d / 12) * 1.1; }
    for (const L of this.F.lava) { const dx = L.x - c.x, dz = L.z - c.z, d = Math.hypot(dx, dz) - L.r; if (d > 14) continue; const a = angD(Math.atan2(dx, dz), c.yaw); if (Math.abs(a) < 0.9) want += (a > 0 ? -1 : 1) * (1 - Math.max(0, d) / 14) * 1.4; }
    for (const S of this.strikes || []) { const dx = S.x - c.x, dz = S.z - c.z, d = Math.hypot(dx, dz) - S.r; if (d > 10) continue; const a = angD(Math.atan2(dx, dz), c.yaw); if (Math.abs(a) < 1.2) want += (a > 0 ? -1 : 1) * 1.6; }
    if (this.tw) { const dx = this.tw.position.x - c.x, dz = this.tw.position.z - c.z, d = Math.hypot(dx, dz); if (d < 24) { const a = angD(Math.atan2(dx, dz), c.yaw); if (Math.abs(a) < 1.1) want += (a > 0 ? -1 : 1) * 1.4; } }
    const dist = Math.hypot(c.x, c.z); if (dist > RA - 12) want = angD(want, 0) * 0 + Math.atan2(-c.x, -c.z) * 0.5 + want * 0.5;
    const e = angD(want, c.yaw); ctl.steer = clamp(e * 2.2, -1, 1); ctl.drift = Math.abs(e) > 1.2 && c.speed > 12;
    if (!c.air && (c.jumpT || 0) <= 0 && this.shots.some(S => S.owner !== c && (S.kind === 'mina' || S.kind === 'bomba') && Math.hypot(S.x - c.x, S.z - c.z) < 9) && Math.random() < 0.15) ctl.jump = true;
    if (Math.abs(e) > 2.2 && c.speed < 6) { ctl.throttle = 0; ctl.brake = 1; ctl.steer = -ctl.steer; } // da marcha atrás para girar
    // atascado contra algo: retrocede un momento
    if (c.speed < 2 && !c.air) c.stuck = (c.stuck || 0) + dt; else c.stuck = 0;
    if (c.stuck > 1.2) c.rev = 1.0;
    if (c.rev > 0) { c.rev -= dt; ctl.throttle = 0; ctl.brake = 1; ctl.steer = 1; }
    // usar el arma
    if (!c.item && c.V.cannon && !(c.canT > 0) && F) { const dx = F.x - c.x, dz = F.z - c.z; if (Math.hypot(dx, dz) < 50 && Math.abs(angD(Math.atan2(dx, dz), c.yaw)) < 0.12) ctl.use = true; }
    if (c.item && (c.botWait = (c.botWait || 0) - dt) <= 0 && F) {
      const dx = F.x - c.x, dz = F.z - c.z, d = Math.hypot(dx, dz), a = Math.abs(angD(Math.atan2(dx, dz), c.yaw)), behind = Math.abs(angD(Math.atan2(dx, dz), c.yaw + Math.PI)) < 0.6;
      const id = c.item; let go = false;
      if (id === 'metralla') go = d < 40 && a < 0.12; else if (id === 'cohete') go = d < 50 && a < 0.1; else if (id === 'misil') go = d < 60 && a < 0.9;
      else if (id === 'bomba') go = d > 8 && d < 26 && a < 0.2; else if (id === 'fuego') go = d < 8 && a < 0.4; else if (id === 'minas') go = behind && d < 18;
      else if (id === 'especial') go = ['pincho', 'tanque', 'chatarra'].includes(c.V.id) ? d < 45 && a < 0.25 : d < 12;
      else if (id === 'reparar') go = c.hp < c.V.hp * 0.45; else if (id === 'escudo') go = c.hp < c.V.hp * 0.6 && d < 20; else if (id === 'nitro') go = d > 25 || (a < 0.2 && d < 18);
      if (!go && Math.random() < 0.004) go = true;
      if (go) { ctl.use = true; c.botWait = rnd(0.25, 0.8); }
    }
    return ctl;
  }

  // ---------- dibujo ----------
  _sync(c, dt) {
    if (c.dead > 0) {
      c.wreckT -= dt; c.root.visible = c.wreckT > 0.6; c.shadow.visible = false;
      if (c.root.visible && (c.smokeT -= dt) <= 0) { c.smokeT = 0.05; this._smoke(c.x + rnd(-1, 1), c.y + 1.4, c.z + rnd(-1, 1), 0x2a2622, 1.1); if (Math.random() < 0.4) this._flame(c.x + rnd(-1, 1), c.y + 1, c.z + rnd(-1, 1), rnd(-1, 1), rnd(3, 6), rnd(-1, 1)); }
      return;
    }
    const R = c.root; R.visible = !(c.inv > 0 && Math.floor(this.clock * 12) % 2 === 0);
    R.position.set(c.x, c.y, c.z); R.rotation.y = c.yaw;
    const fwd = this.replay ? (c._rfwd || 0) : (c.fwdV ?? c.fwd), lat = c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw);
    c.roll += (clamp(-lat * 0.025 - c.steerA * fwd * 0.004, -0.25, 0.25) - c.roll) * damp(6, dt);
    let pitch = c.air ? clamp(-c.vy * 0.03, -0.4, 0.4) : 0; for (const Rm of this.F.ramps) if (rampH(Rm, c.x, c.z) >= 0) pitch = -Math.atan2(Rm.H, Rm.L) * Math.cos(angD(c.yaw, Rm.yaw));
    c.pitch += (pitch - c.pitch) * damp(8, dt); R.rotation.x = c.pitch; R.rotation.z = c.roll;
    c.bump = Math.max(0, c.bump - dt * 3); c.B.body.position.y = -c.bump * 0.35 + Math.sin(this.clock * 30) * 0.015 * clamp(c.speed / 20, 0, 1);
    for (const w of c.B.wheels) { w.wh.rotation.x += fwd * dt / (w.r || c.B.wr || c.V.wr); if (w.front) w.piv.rotation.y = (this.replay ? (c._rst || 0) : c.steerA) * 0.45; }
    if (c.B.deer) { gallop(c.B, this.clock, Math.abs(fwd), c.air); if (c.V.id === 'trineo' && Math.abs(fwd) > 6 && (c.jT = (c.jT || 0) - dt) <= 0) { c.jT = 0.06; const a = c.yaw + rnd(-0.4, 0.4); this._p(null, Math.random() < 0.5 ? 0xffffff : 0xfff0a0, { k: 'spark', x: c.x - Math.sin(c.yaw) * 2.4 + Math.cos(a) * rnd(-1, 1), y: c.y + rnd(0.2, 0.8), z: c.z - Math.cos(c.yaw) * 2.4, vx: rnd(-1, 1), vy: rnd(0.5, 2), vz: rnd(-1, 1), life: rnd(0.4, 0.8), s0: 0.6, s1: 0.1, a: 1 }); } } // estela de nieve brillante
    c.shadow.position.set(c.x, 0.04 + (c.y > 0.1 ? c.y * 0 : 0), c.z); c.shadow.rotation.z = -c.yaw; c.shadow.material.opacity = 0.3 * clamp(1 - c.y / 8, 0.2, 1);
    { let gh = 0; for (const Rm of this.F.ramps) { const h = rampH(Rm, c.x, c.z); if (h > gh) gh = h; } c.shadow.position.y = gh + 0.04; }
    // daños: humo cuando está mal y fuego cuando está muy mal
    const f = c.hp / c.V.hp;
    if (f < 0.5 && (c.smokeT -= dt) <= 0) { c.smokeT = f < 0.25 ? 0.05 : 0.11; const gp = c.B.gun.getWorldPosition(new THREE.Vector3()); this._smoke(gp.x + rnd(-0.5, 0.5), gp.y - 0.3, gp.z, f < 0.25 ? 0x262220 : 0x6a6460, 0.7); if (f < 0.25 && Math.random() < 0.5) this._flame(gp.x + rnd(-0.5, 0.5), gp.y - 0.4, gp.z, rnd(-1, 1) - c.vx * 0.3, rnd(2, 4), rnd(-1, 1) - c.vz * 0.3); }
    // destello rojo al recibir un golpe y escudo
    const dmg = c.dead ? 0 : clamp(1 - c.hp / (c.maxHp || c.V.hp), 0, 1), dk = Math.round(dmg * 10); // la chapa se ennegrece y chamusca con el daño
    if (c.flashT > 0 || c._fl || (c._dk !== dk && !c.dead)) { c.flashT -= dt; const on = c.flashT > 0; c._dk = dk; const D = this._dkC || (this._dkC = new THREE.Color(0x24201c)); for (const { mt, c: col } of c.mats) on ? mt.color.setHex(0xff5040) : mt.color.copy(col).lerp(D, dmg * 0.6); c._fl = on; }
    if (!c.dead && dmg > 0.6 && Math.random() < dt * (dmg - 0.5) * 14) { const a = rnd(0, 6.28); this._p(null, 0xffd890, { k: 'spark', x: c.x + Math.sin(a) * 1.1, y: c.y + rnd(0.8, 1.8), z: c.z + Math.cos(a) * 1.1, vx: rnd(-4, 4), vy: rnd(1, 5), vz: rnd(-4, 4), life: 0.3, s0: 1, s1: 0.2, a: 1, g: 14 }); } // chisporrotea cuando está por reventar
    if (c.shieldT > 0) { if (!c.bubble) { c.bubble = new THREE.Mesh(new THREE.SphereGeometry(2.8, 20, 14), new THREE.MeshBasicMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })); c.bubble.position.y = 1.2; R.add(c.bubble); } c.bubble.scale.setScalar(1 + Math.sin(this.clock * 6) * 0.04); }
    else if (c.bubble) { R.remove(c.bubble); c.bubble = null; }
    const TR = c.sty && c.sty.trail && c.sty.trail !== 'fuego' ? styleBy('trail', c.sty.trail) : null;
    if (c.boostT > 0 && (c.puffT = (c.puffT || 0) - dt) <= 0) { c.puffT = 0.03; const bx = c.x - Math.sin(c.yaw) * 2.4, bz = c.z - Math.cos(c.yaw) * 2.4;
      if (!TR) this._flame(bx, c.y + 0.9, bz, -Math.sin(c.yaw) * 6, 1, -Math.cos(c.yaw) * 6);
      else { const col = TR.f ? TR.f[Math.random() < 0.5 ? 0 : 1] : new THREE.Color().setHSL((this.clock * 0.8 + Math.random() * 0.15) % 1, 1, 0.6).getHex(); this._p(null, col, { k: 'fire', x: bx, y: c.y + 0.9, z: bz, vx: -Math.sin(c.yaw) * 6, vy: 1, vz: -Math.cos(c.yaw) * 6, life: rnd(0.25, 0.45), s0: 0.8, s1: 2.2, a: 0.9, add: true }); } }
    if (TR && c.boostT > 0 && !c.dead) { if (!c.ntrail) { c.ntrail = makeTrail(TR.c < 0 ? 0xffffff : TR.c, 0.45, LOW_MEM ? 14 : 24); this.fx.add(c.ntrail); }
      if (TR.c < 0) c.ntrail.userData.C.setHSL(this.clock * 0.6 % 1, 1, 0.55); c.ntrail.userData.push(c.x - Math.sin(c.yaw) * 2.2, c.y + 0.8, c.z - Math.cos(c.yaw) * 2.2); }
    else if (c.ntrail) { this._fadeTrail(c.ntrail); c.ntrail = null; }
    if (!c.air && c.speed > 10 && (c.dustT = (c.dustT || 0) - dt) <= 0) { c.dustT = c.ctl && c.ctl.drift ? 0.03 : 0.12; this._smoke(c.x - Math.sin(c.yaw) * 2, 0.4, c.z - Math.cos(c.yaw) * 2, 0xd8b088, 0.9); }
    if (c.burnT > 0 && Math.random() < 0.5) this._flame(c.x + rnd(-1, 1), c.y + 1.2, c.z + rnd(-1, 1), 0, 3, 0);
    if (c.ch && c.ch.mixer) c.ch.mixer.update(0);
    if (c.tag) { const p = new THREE.Vector3(c.x, c.y + 4, c.z).project(this.ctx.camera); const vis = p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1; c.tag.style.display = vis ? '' : 'none'; if (vis) { c.tag.style.transform = `translate(-50%,-100%) translate(${(p.x + 1) / 2 * innerWidth}px,${(1 - p.y) / 2 * innerHeight}px)`; c.tagHp.style.width = Math.max(0, f * 100) + '%'; } }
  }
  // partículas: humo, llamas, chispas, polvo y explosiones (todas en una lista)
  // las partículas se reciclan (dos reservas: normales y luminosas) para no crear ni tirar objetos en cada explosión
  _p(geo, col, o) {
    if (o.k) return this._sp(col, o);
    const P = o.add ? (this.poolA || (this.poolA = [])) : (this.poolN || (this.poolN = [])), cap = o.add ? 200 : 220;
    let m = P.pop();
    if (!m) { if (this.parts.filter(q => !q.spr && !q.ring && q.add === !!o.add).length >= cap) { const k = this.parts.findIndex(q => !q.spr && !q.ring && q.add === !!o.add); const q = this.parts.splice(k, 1)[0]; m = q.m; }
      else { m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.frustumCulled = false; this.fx.add(m); } }
    m.geometry = geo; m.material.color.setHex(col); m.material.opacity = o.a ?? 0.8; m.visible = true; m.position.set(o.x, o.y, o.z); m.scale.setScalar(o.s0 ?? 1);
    this.parts.push({ m, add: !!o.add, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, t: 0, life: o.life, s0: o.s0 ?? 1, s1: o.s1 ?? 2, g: o.g ?? 0, a: o.a ?? 0.8 });
  }
  // partículas con textura (humo suave, fuego, chispas, destellos): sprites reciclados
  _sp(col, o) {
    const T = fxTex(), add = o.k !== 'smoke', P = add ? (this.poolSA || (this.poolSA = [])) : (this.poolS || (this.poolS = [])), cap = LOW_MEM ? (add ? 160 : 140) : (add ? 320 : 260);
    let m = P.pop();
    if (!m) { const n = this.parts.reduce((a, q) => a + (q.spr && q.add === add ? 1 : 0), 0);
      if (n >= cap) { const k = this.parts.findIndex(q => q.spr && q.add === add); m = this.parts.splice(k, 1)[0].m; }
      else { m = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: true, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.frustumCulled = false; this.fx.add(m); } }
    const K = { smoke: 1.35, fire: 1.25, spark: 0.4, flash: 2.3 }[o.k] || 1;
    m.material.map = T[o.k]; m.material.color.setHex(col); m.material.opacity = 0; m.material.rotation = Math.random() * 6.28; m.visible = true;
    m.position.set(o.x, o.y, o.z); m.scale.setScalar((o.s0 ?? 1) * K);
    this.parts.push({ m, spr: true, k: o.k, K, add, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, t: 0, life: o.life, s0: o.s0 ?? 1, s1: o.s1 ?? 2, g: o.g ?? 0, a: o.a ?? 0.8, rs: o.k === 'smoke' ? rnd(-0.6, 0.6) : o.k === 'fire' ? rnd(-2, 2) : 0, drag: o.drag || 0 });
  }
  _smoke(x, y, z, col, s = 1, life = 1) { this._p(null, col, { k: 'smoke', x, y, z, vy: rnd(1, 2.5), vx: rnd(-0.5, 0.5), vz: rnd(-0.5, 0.5), life: rnd(0.8, 1.4) * life, s0: 0.6 * s, s1: 2.4 * s, a: 0.62 }); }
  _flame(x, y, z, vx, vy, vz) { this._p(null, Math.random() < 0.5 ? 0xffb050 : 0xff7030, { k: 'fire', x, y, z, vx, vy, vz, life: rnd(0.25, 0.45), s0: 0.8, s1: 2.2, a: 0.9, add: true }); }
  _sparks(x, y, z, n) { for (let i = 0; i < n; i++) this._p(null, 0xffd890, { k: 'spark', x, y, z, vx: rnd(-9, 9), vy: rnd(2, 9), vz: rnd(-9, 9), life: rnd(0.3, 0.6), s0: 1, s1: 0.4, g: 22, a: 1, add: true }); }
  _splash(x, z, n) { for (let i = 0; i < n; i++) this._p(null, 0xe4f0fa, { k: 'smoke', x: x + rnd(-1.2, 1.2), y: 0.3, z: z + rnd(-1.2, 1.2), vx: rnd(-3, 3), vy: rnd(3, 6), vz: rnd(-3, 3), life: rnd(0.4, 0.7), s0: 0.5, s1: 1.1, g: 18, a: 0.7 }); }
  _dust(x, z, n) { for (let i = 0; i < n; i++) this._p(null, this.F && this.F.dustCol || 0xd8b088, { k: 'smoke', x: x + rnd(-1.5, 1.5), y: 0.3, z: z + rnd(-1.5, 1.5), vx: rnd(-4, 4), vy: rnd(0.5, 2), vz: rnd(-4, 4), life: rnd(0.6, 1), s0: 0.8, s1: 2.6, a: 0.55 }); }
  _pop(x, y, z, col, r) { this._p(null, col, { k: 'flash', x, y, z, life: 0.45, s0: 0.3, s1: r, a: 0.85, add: true }); }
  // la explosión de un regalo suelta juguetes que rebotan por el suelo (peluches, autitos, muñecas, pelotas, soldaditos, patitos) y confeti
  // la repetición vuelve a «tirar los dados» con la misma semilla, así juguetes y explosiones salen idénticos cada vez
  _seeded(seed, fn) { const R0 = Math.random; let a = seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; try { fn(); } finally { Math.random = R0; } }
  _toys(x, y, z, seed) {
    if (seed == null) { seed = (Math.random() * 2147483647) | 0; if (!this.replay && this._evs) this._evs.push([this.clock, 'toys', x, y, z, seed]); }
    this._seeded(seed, () => this._toys0(x, y, z));
  }
  _toys0(x, y, z) {
    const T = this._toyT || (this._toyT = (() => { const L = [], mk = f => { const g = new THREE.Group(); f(g); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); L.push(g); };
      const S = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), M(c, { r: 0.85, m: 0 })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
      const Bx = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, { r: 0.4, m: 0.2 })); m.position.set(x, y, z); return m; };
      const Cy = (r1, r2, h, c, x, y, z, rz = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 12), M(c, { r: 0.5, m: 0.1 })); m.position.set(x, y, z); m.rotation.z = rz; return m; };
      for (const fur of [0x9a6a3a, 0xe8c8a0]) mk(g => { /* osito de peluche */
        g.add(S(0.32, fur, 0, 0, 0, 1, 1.1, 0.9), S(0.24, fur, 0, 0.45, 0.02), S(0.09, fur, -0.18, 0.64, 0), S(0.09, fur, 0.18, 0.64, 0), S(0.1, 0xf0dcc0, 0, 0.42, 0.22), S(0.035, 0x1a1210, 0, 0.47, 0.31), S(0.03, 0x1a1210, -0.08, 0.53, 0.2), S(0.03, 0x1a1210, 0.08, 0.53, 0.2));
        for (const sd of [-1, 1]) g.add(S(0.11, fur, sd * 0.3, 0.08, 0.05, 1, 1.4, 1), S(0.12, fur, sd * 0.16, -0.3, 0.1, 1, 1, 1.3)); g.add(Bx(0.36, 0.08, 0.1, 0xd8282c, 0, 0.24, 0.18)); });
      for (const col of [0xe82a2a, 0x2a7ae8, 0xf0c020]) mk(g => { /* autito de juguete */
        g.add(Bx(0.5, 0.2, 0.9, col, 0, 0, 0), Bx(0.42, 0.18, 0.45, col, 0, 0.18, -0.05), Bx(0.43, 0.12, 0.3, 0x9adcff, 0, 0.2, 0.12));
        for (const [wx, wz] of [[-0.27, 0.28], [0.27, 0.28], [-0.27, -0.28], [0.27, -0.28]]) g.add(Cy(0.12, 0.12, 0.08, 0x1a1a1a, wx, -0.1, wz, Math.PI / 2)); });
      for (const dress of [0xe85aa8, 0x8a5ae8]) mk(g => { /* muñeca */
        g.add(Cy(0.08, 0.3, 0.55, dress, 0, 0, 0), S(0.17, 0xf8d8c0, 0, 0.42, 0), S(0.18, 0xf0c040, 0, 0.47, -0.03, 1, 0.9, 1), S(0.025, 0x1a1210, -0.06, 0.44, 0.15), S(0.025, 0x1a1210, 0.06, 0.44, 0.15));
        for (const sd of [-1, 1]) g.add(Cy(0.04, 0.04, 0.3, 0xf8d8c0, sd * 0.14, 0.12, 0, sd * 0.5), Cy(0.045, 0.045, 0.2, 0xf8d8c0, sd * 0.08, -0.36, 0)); });
      mk(g => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.302, 12, 9, 0, Math.PI * 2, 0, Math.PI / 2.6), M(0xffffff, { r: 0.6, m: 0 })), c2 = new THREE.Mesh(b.geometry, M(0x2a6ad8, { r: 0.6, m: 0 })); c2.rotation.x = Math.PI; g.add(S(0.3, 0xe82a2a, 0, 0, 0), b, c2); }); /* pelota */
      mk(g => { g.add(Cy(0.13, 0.13, 0.4, 0xd02020, 0, 0, 0), Cy(0.13, 0.13, 0.26, 0x1a2a6a, 0, -0.32, 0), S(0.12, 0xf8d8c0, 0, 0.3, 0), Cy(0.12, 0.13, 0.3, 0x111111, 0, 0.5, 0), Bx(0.28, 0.04, 0.26, 0xf0c020, 0, 0.05, 0)); }); /* soldadito */
      mk(g => { const bk = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 8).rotateX(Math.PI / 2), M(0xff7a10, { r: 0.6 })); bk.position.set(0, 0.25, 0.38); g.add(S(0.26, 0xffd020, 0, 0, 0, 1.2, 0.9, 1.3), S(0.17, 0xffd020, 0, 0.27, 0.18), bk); }); /* patito */
      return L; })());
    const n = LOW_MEM ? 5 : 9;
    for (let i = 0; i < n; i++) { if (this.debris.length > (LOW_MEM ? 70 : 140)) break; const m = T[Math.floor(Math.random() * T.length)].clone(); m.scale.setScalar(rnd(1.5, 2.1)); m.position.set(x + rnd(-0.5, 0.5), Math.max(0.6, y), z + rnd(-0.5, 0.5)); m.rotation.set(rnd(0, 3), rnd(0, 6), rnd(0, 3)); this.fx.add(m);
      const a = rnd(0, 6.28), sp = rnd(4, 11); this.debris.push({ m, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: rnd(9, 16), rx: rnd(-8, 8), rz: rnd(-8, 8), t: 0, life: rnd(4, 6), r: 0.45, c: null, chunk: true }); }
    const G = this._cfG || (this._cfG = new THREE.PlaneGeometry(0.22, 0.12));
    for (let i = 0; i < (LOW_MEM ? 16 : 34); i++) { const a = rnd(0, 6.28), sp = rnd(3, 10); this._p(G, [0xff3a3a, 0x3aff6a, 0x3a8aff, 0xffe040, 0xff6ad8, 0xffffff][i % 6], { x, y: y + 0.6, z, vx: Math.sin(a) * sp, vy: rnd(5, 12), vz: Math.cos(a) * sp, life: rnd(1.2, 2), s0: 1.1, s1: 0.8, a: 1, g: 9 }); }
    this._p(null, 0xfff4c0, { k: 'flash', x, y: y + 0.5, z, life: 0.25, s0: 2, s1: 6, a: 1 });
    if (Math.hypot(this.me.x - x, this.me.z - z) < 50) this._sfx('juguetes', x, z, 0.35, 'unlock');
  }
  _explode(x, y, z, s = 1, seed) {
    if (seed == null) { seed = (Math.random() * 2147483647) | 0; if (!this.replay && this._evs) this._evs.push([this.clock, x, y, z, s, seed]); }
    this._seeded(seed, () => this._explode0(x, y, z, s));
  }
  _explode0(x, y, z, s = 1) {
    const big = s >= 1.4, lo = LOW_MEM;
    this._pop(x, y, z, 0xfff0c0, 5 * s); this._pop(x, y + 0.5, z, 0xff8030, 3.6 * s);
    // bola de fuego que sube y se abre
    for (let i = 0; i < (lo ? 7 : 12) * s; i++) { const a = rnd(0, 6.28), sp = rnd(2, 7) * s; this._p(null, Math.random() < 0.5 ? 0xffc060 : 0xff7a30, { k: 'fire', x: x + rnd(-0.6, 0.6) * s, y: y + rnd(0, 1) * s, z: z + rnd(-0.6, 0.6) * s, vx: Math.sin(a) * sp, vy: rnd(2, 7), vz: Math.cos(a) * sp, life: rnd(0.45, 0.85), s0: 1.2 * s, s1: 3.2 * s, a: 0.95, drag: 2.5 }); }
    for (let i = 0; i < (lo ? 8 : 14) * s; i++) { const a = rnd(0, 6.28), sp = rnd(6, 15) * s; this._flame(x, y, z, Math.sin(a) * sp, rnd(2, 10), Math.cos(a) * sp); }
    // humo negro que sube en columna y se aclara
    for (let i = 0; i < (lo ? 6 : 11) * s; i++) this._p(null, i % 3 ? 0x2e2a26 : 0x4a4440, { k: 'smoke', x: x + rnd(-1.4, 1.4) * s, y: y + rnd(0.5, 2), z: z + rnd(-1.4, 1.4) * s, vx: rnd(-1.2, 1.2), vy: rnd(2, 5), vz: rnd(-1.2, 1.2), life: rnd(1.6, 2.8), s0: 1.2 * s, s1: rnd(4, 6) * s, a: 0.7, drag: 0.6 });
    // polvo levantado del suelo
    if (y < 3) for (let i = 0; i < (lo ? 6 : 10) * s; i++) { const a = rnd(0, 6.28), sp = rnd(5, 11) * s; this._p(null, 0xc8a882, { k: 'smoke', x: x + Math.sin(a), y: 0.4, z: z + Math.cos(a), vx: Math.sin(a) * sp, vy: rnd(0.3, 1.5), vz: Math.cos(a) * sp, life: rnd(0.7, 1.2), s0: 0.9 * s, s1: 3 * s, a: 0.5, drag: 3 }); }
    this._sparks(x, y, z, Math.round((lo ? 10 : 18) * s));
    if (y < 3) { this._ringFx(x, z, 7 * s); this._scorchAt(x, z, 2.6 * s); }
    this._rubble(x, y, z, Math.round((lo ? 2 : 4) * s));
    this._boomLight(x, y + 1.5, z, s);
    const m = this.me, d = Math.hypot(m.x - x, m.z - z);
    this._sfx(s >= 1.5 ? 'ko' : Math.random() < 0.5 ? 'explosion' : 'explosion2', x, z, Math.min(1, 0.6 + s * 0.3), 'slam', { gap: 0.05 });
    if (d < 60) this.shake = Math.max(this.shake || 0, clamp(1 - d / 30, 0, 1) * 0.6 * s);
    if (d < 22 && !m.dead) this.ctx.input.rumble(Math.round(60 + 140 * s * (1 - d / 22)), clamp((1 - d / 22) * 0.5 * s, 0.15, 1)); // retumba en las manos
  }
  _ringFx(x, z, r) { // onda expansiva plana a ras del suelo
    const g = this._rg || (this._rg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: fxTex().ring, transparent: true, depthWrite: false, opacity: 0.8, color: 0xffe8c8 })); m.position.set(x, 0.12, z); m.renderOrder = 2; this.fx.add(m);
    this.parts.push({ m, ring: true, t: 0, life: 0.55, s0: 0.5, s1: r, a: 0.8, vx: 0, vy: 0, vz: 0, g: 0 });
  }
  _scorchAt(x, z, r) { // marca quemada que queda en el suelo un rato
    const g = this._scg || (this._scg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: fxTex().scorch, transparent: true, depthWrite: false, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, 0.05 + this.scorch.length * 0.002 % 0.04, z); m.rotation.y = rnd(0, 6.28); m.scale.setScalar(r); m.renderOrder = 1; this.fx.add(m);
    this.scorch.push({ m, t: 0 }); if (this.scorch.length > (LOW_MEM ? 10 : 22)) { const o = this.scorch.shift(); this.fx.remove(o.m); o.m.material.dispose(); }
  }
  _rubble(x, y, z, n) { // piedras y trozos de metal que salen volando
    const G = this._rubG || (this._rubG = [new THREE.DodecahedronGeometry(0.22, 0), new THREE.BoxGeometry(0.5, 0.08, 0.32), new THREE.TetrahedronGeometry(0.26, 0)]);
    const Mt = this._rubM || (this._rubM = [M(0x6a5a4a, { r: 0.95, m: 0 }), M(0x55504a, { map: rustTex(), r: 0.6, m: 0.7 }), M(0x3a3430, { r: 0.9, m: 0.1 })]);
    for (let i = 0; i < n; i++) { const k = i % 3, m = new THREE.Mesh(G[k], Mt[k]); m.castShadow = true; m.position.set(x + rnd(-0.6, 0.6), y + 0.5, z + rnd(-0.6, 0.6)); m.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); m.scale.setScalar(rnd(0.7, 1.5)); this.fx.add(m);
      const a = rnd(0, 6.28), sp = rnd(5, 13); this.debris.push({ m, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: rnd(6, 15), rx: rnd(-10, 10), rz: rnd(-10, 10), t: 0, life: rnd(2, 3.2), r: 0.12, c: null, chunk: true, burn: Math.random() < 0.35 ? 0.9 : 0 }); }
  }
  _boomLight(x, y, z, s, col = 0xffa050) { // destello que ilumina el entorno (una sola luz reutilizada)
    if (!this.boomL) { this.boomL = new THREE.PointLight(0xffa050, 0, 30, 1.6); this.fx.add(this.boomL); }
    const L = this.boomL; L.color.setHex(col); L.position.set(x, y, z); L.distance = 18 + 14 * s; L.userData.i = Math.max(L.userData.i || 0, (LOW_MEM ? 25 : 45) * s); L.intensity = L.userData.i;
  }
  _fxTick(dt) {
    for (let k = this.parts.length - 1; k >= 0; k--) {
      const p = this.parts[k]; p.t += dt; const q = p.t / p.life;
      if (q >= 1 && p.ring) { this.fx.remove(p.m); p.m.material.dispose(); this.parts.splice(k, 1); continue; }
      if (q >= 1) { p.m.visible = false; (p.spr ? (p.add ? this.poolSA : this.poolS) : (p.add ? this.poolA : this.poolN)).push(p.m); this.parts.splice(k, 1); continue; }
      p.vy -= p.g * dt; if (p.drag) { const f = 1 - Math.min(1, p.drag * dt); p.vx *= f; p.vz *= f; if (p.vy > 0) p.vy *= f; }
      p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      if (p.ring) { p.m.scale.setScalar(p.s0 + (p.s1 - p.s0) * (1 - Math.pow(1 - q, 3))); p.m.material.opacity = p.a * (1 - q); continue; }
      if (p.spr) { const e = 1 - Math.pow(1 - q, 2.2); p.m.scale.setScalar((p.s0 + (p.s1 - p.s0) * (p.k === 'smoke' ? e : q)) * p.K); p.m.material.rotation += p.rs * dt;
        p.m.material.opacity = p.a * (p.k === 'smoke' ? Math.min(1, q * 7) * Math.pow(1 - q, 1.4) : p.k === 'fire' ? Math.min(1, q * 10) * (1 - q * q) : 1 - q); continue; }
      p.m.scale.setScalar(p.s0 + (p.s1 - p.s0) * q); p.m.material.opacity = p.a * (1 - q);
    }
    if (this.boomL && this.boomL.userData.i > 0) { const L = this.boomL; L.userData.i = Math.max(0, L.userData.i - dt * 160); L.intensity = L.userData.i; }
    for (const o of this.scorch) { o.t += dt; if (o.t > 14) o.m.material.opacity = Math.max(0, 0.9 - (o.t - 14) * 0.3); }
    for (let k = this.debris.length - 1; k >= 0; k--) { // piezas sueltas que rebotan por el suelo
      const d = this.debris[k]; d.t += dt; d.vy -= 26 * dt;
      if (d.burn && d.t < d.life * d.burn && (d.bT = (d.bT || 0) - dt) <= 0) { d.bT = LOW_MEM ? 0.09 : 0.05; const P = d.m.position; this._flame(P.x, P.y, P.z, rnd(-0.5, 0.5), rnd(1, 2.5), rnd(-0.5, 0.5)); if (Math.random() < 0.5) this._smoke(P.x, P.y + 0.2, P.z, 0x2a2622, 0.55, 0.9); }
      d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt; d.m.rotation.x += d.rx * dt; d.m.rotation.z += d.rz * dt;
      if (d.m.position.y < d.r) { d.m.position.y = d.r; d.vy = Math.abs(d.vy) * 0.35; d.vx *= 0.7; d.vz *= 0.7; d.rx *= 0.7; d.rz *= 0.7; }
      if (d.t > d.life) { d.m.scale.multiplyScalar(0.9); if (d.t > d.life + 0.6) { this.fx.remove(d.m); this.debris.splice(k, 1); } }
    }
    // polvo en el aire, a la deriva
    const P = this.F.dust.geometry.attributes.position, pf = this.F.pfx, vy = pf === 'snow' ? -2.2 : pf === 'rain' ? -26 : pf === 'ember' ? 1.6 : 0, wx = pf === 'snow' ? 1.5 : pf === 'rain' ? 5 : 3;
    for (let i = 0; i < P.count; i++) { let x = P.getX(i) + dt * wx, z = P.getZ(i) + dt * 1.2; if (x > 140) x -= 280; if (z > 140) z -= 280; P.setX(i, x); P.setZ(i, z);
      if (vy) { let y = P.getY(i) + vy * dt; if (y < 0) y += 22; if (y > 22) y -= 22; P.setY(i, y); } } P.needsUpdate = true;
    for (const L of this.F.lava) { const k = 0.85 + Math.sin(this.clock * 2.4 + L.x) * 0.15; L.c2.scale.setScalar(k); }
  }
  _camera(dt) {
    const cam = this.ctx.camera, c = this.me;
    const follow = c.dead > 0 && c.lastBy ? this.cars.find(o => o.id === c.lastBy && !o.dead) : null; // al quedar destrozado, mira a quien te destrozó
    const T = follow || c, back = this.lookBack ? -1 : 1, dist = (innerWidth < innerHeight * 2.4 && this.ctx.input.isTouch ? 12 : 10) + clamp(T.speed / 30, 0, 1) * 2.5;
    const want = new THREE.Vector3(T.x - Math.sin(T.yaw) * dist * back, T.y + 5, T.z - Math.cos(T.yaw) * dist * back);
    if (c.dead > 0 && !follow) want.set(c.x + Math.sin(this.clock * 0.6) * 12, 9, c.z + Math.cos(this.clock * 0.6) * 12);
    if (this.phase === 'count') { const a = this.st * 0.9; want.set(c.x + Math.sin(c.yaw + Math.PI + 2.4 - a) * 14, 6 + (3 - this.st) * 3, c.z + Math.cos(c.yaw + Math.PI + 2.4 - a) * 14); }
    const d = Math.hypot(want.x, want.z); if (d > RA - 3) { want.x *= (RA - 3) / d; want.z *= (RA - 3) / d; want.y += Math.min(6, (d - RA + 3) * 0.6); } // sin meterse en las rocas del borde
    if (!this.camPos) this.camPos = want.clone();
    this.camPos.lerp(want, damp(this.phase === 'count' ? 3 : 6, dt));
    cam.position.copy(this.camPos);
    if (this.shake > 0) { this.shake -= dt * 1.5; cam.position.x += rnd(-1, 1) * this.shake; cam.position.y += rnd(-1, 1) * this.shake; }
    cam.lookAt(T.x + Math.sin(T.yaw) * 4 * back, T.y + 1.5, T.z + Math.cos(T.yaw) * 4 * back);
    if (this._punchT > 0) this._punchT -= dt;
    const fov = 66 + clamp(T.speed / 30, 0, 1.3) * 8 + (T.boostT > 0 ? 6 : 0) - (this._punchT > 0 ? 9 * this._punchT / 0.35 : 0); cam.fov += (fov - cam.fov) * damp(4, dt); cam.updateProjectionMatrix();
    if (this.killCam) { const K = this.killCam, a = K.a + K.t * 0.9, r = 9 - K.t * 1.5; // gira alrededor de la explosión
      const P = new THREE.Vector3(K.x + Math.sin(a) * r, K.y + 3.2 + K.t, K.z + Math.cos(a) * r); const d = Math.hypot(P.x, P.z); if (d > RA - 3) { P.x *= (RA - 3) / d; P.z *= (RA - 3) / d; }
      cam.position.lerp(P, Math.min(1, 0.25 + K.t)); cam.lookAt(K.x, K.y + 1, K.z); this.camPos.copy(cam.position); }
  }

  // ---------- en línea ----------
  _pack(c) { const r = v => Math.round(v * 100) / 100; return [r(c.x), r(c.y), r(c.z), r(c.yaw), r(c.fwdV || 0), Math.round(c.hp), c.dead > 0 ? 1 : 0, (c.shieldT > 0 ? 1 : 0) | (c.boostT > 0 ? 2 : 0) | (c.fireT > 0 ? 4 : 0) | (c.air ? 8 : 0), c.kills, c.deaths, r(c.steerA)]; }
  _netTick(dt) {
    const N = this.net, sv = this.ctx.getSave() || {}, me = this.me, G = garageOf(sv);
    // con pocos jugadores, el anfitrión (el de identificador menor) llena la arena con vehículos de la CPU
    const humans = N.others().filter(p => p.pres && p.pres.s === 'derby' && p.pres.ep === this.ep), ids = [me.id, ...humans.map(p => p.id)].sort();
    const host = this.host = ids[0] === me.id, want = host ? Math.max(0, 4 - ids.length) : 0, mine = this.cars.filter(c => c.cpu && !c.remote);
    if (host && (this._botT = (this._botT || 0) - dt) <= 0) { this._botT = 2;
      if (mine.length < want) { const used = new Set(this.cars.map(c => c.name)), d = DRIVERS.filter(x => x.id !== 'hero' && !used.has(x.name))[0] || DRIVERS[1], b = this._addBot(me.id + '-b' + (this.bid = (this.bid || 0) + 1), d, this.bid); this._spawn(b, true); this._tagFor(b); }
      else if (mine.length > want) { const b = mine[mine.length - 1]; b.remove(); this.cars.splice(this.cars.indexOf(b), 1); } }
    N.set({ n: me.name, s: 'derby', ep: this.ep, v: me.V.id, u: me.V.up, pa: me.paint ?? null, sy: me.sty || null, d: G.driver || 'hero', h: sv.hero || 'lia', c: sv.custom || {}, st: this._pack(me),
      b: host ? this.cars.filter(c => c.cpu && !c.remote).map(c => [c.id, c.name, c.V.id, c.drv || '', ...this._pack(c)]) : [] });
    N.tick(dt);
    const seen = new Set(), list = [];
    for (const p of N.others()) {
      const P = p.pres || {}; if (P.s !== 'derby' || P.ep !== this.ep || !Array.isArray(P.st)) continue;
      list.push({ id: p.id, P, st: P.st });
      if (Array.isArray(P.b)) for (const b of P.b) if (Array.isArray(b) && b.length > 8) list.push({ id: String(b[0]), P: { n: b[1], v: b[2], d: b[3] || 'kael', h: 'lia', c: {} }, st: b.slice(4), bot: true });
    }
    for (const it of list) {
      const p = { id: it.id }, P = it.P; seen.add(p.id);
      let c = this.cars.find(o => o.id === p.id);
      if (!c) { c = new Car(this, { id: p.id, name: String(P.n || 'Jugador').slice(0, 16), remote: true, human: !it.bot, vid: vehicleById(P.v).id, up: Array.isArray(P.u) ? P.u : [0, 0, 0], paint: typeof P.pa === 'number' ? P.pa : null, sty: P.sy && typeof P.sy === 'object' ? { decal: String(P.sy.decal || ''), rim: String(P.sy.rim || ''), trail: String(P.sy.trail || ''), paint: String(P.sy.paint || '') } : null, look: driverLook({ hero: P.h || 'lia', custom: P.c || {} }, P.d || 'hero') }); this.cars.push(c); this._tagFor(c); if (!it.bot) this._chat(`${c.name} entró a la arena`); }
      const a = it.st; if (!c.net || c.net.x !== +a[0] || c.net.z !== +a[2]) c.netT = this.clock; c.net = { x: +a[0], y: +a[1], z: +a[2], yaw: +a[3] }; c.fwdV = +a[4] || 0; c.hp = +a[5] || 0;
      const dead = !!a[6]; if (dead && !c.dead) { c.dead = 99; this._explode(c.x, c.y + 1, c.z, 1.6); for (const pp of c.parts.slice(c.lost)) this._detach(c, pp, 1.6); c.lost = c.parts.length; for (const w of c.B.wheels) this._detach(c, w.wh, 1.3, true); for (const { mt } of c.mats) mt.color.setHex(0x1a1614); c.wreckT = 3.2; this._burst(c); }
      if (!dead && c.dead) { c.dead = 0; this._restore(c); c.lost = 0; c.x = c.net.x; c.z = c.net.z; }
      if (!dead) { const lose = Math.floor((1 - Math.max(0, c.hp) / c.V.hp) * c.parts.length * 0.85); while (c.lost < lose) this._detach(c, c.parts[c.lost++], 1); }
      const f = a[7] | 0; c.shieldT = f & 1 ? 0.5 : 0; c.boostT = f & 2 ? 0.3 : 0; c.fireT = f & 4 ? 0.2 : 0; c.air = !!(f & 8); c.kills = a[8] | 0; c.deaths = a[9] | 0; c.steerA = +a[10] || 0; c.seenT = this.clock;
    }
    for (const c of [...this.cars]) if (c.remote && !seen.has(c.id) && this.clock - (c.seenT || 0) > (c.human ? 4 : 1.5)) { if (c.human) this._chat(`${c.name} se fue`); c.remove(); this.cars.splice(this.cars.indexOf(c), 1); }
  }
  _remoteTick(c, dt) {
    if (!c.net) return; if (c.dead > 0) return;
    const t = c.net, k = 1 - Math.exp(-8 * dt), age = Math.min(0.35, this.clock - (c.netT ?? this.clock) + 0.07); // se adelanta lo que tardó el dato
    const px = t.x + Math.sin(t.yaw) * c.fwdV * age, pz = t.z + Math.cos(t.yaw) * c.fwdV * age;
    const err = Math.hypot(px - c.x, pz - c.z);
    if (err > 40) { c.x = px; c.z = pz; c.y = t.y; } /* solo salta si es enorme */
    else if (err > 6) { const kk = 1 - Math.exp(-6 * dt); c.x += (px - c.x) * kk; c.z += (pz - c.z) * kk; c.y += (t.y - c.y) * kk; }
    else { c.x += Math.sin(c.yaw) * c.fwdV * dt + (px - c.x) * k; c.z += Math.cos(c.yaw) * c.fwdV * dt + (pz - c.z) * k; c.y += (t.y - c.y) * k; }
    c.yaw += angD(t.yaw, c.yaw) * k; c.vx = Math.sin(c.yaw) * c.fwdV; c.vz = Math.cos(c.yaw) * c.fwdV;
  }
  _onNet(from, ev) {
    if (ev.ep !== this.ep) return;
    const o = this.cars.find(c => c.id === (ev.o || from));
    if (ev.t === 'dshot' && o) this._fire(o, ev.k, ev);
    else if (ev.t === 'sp' && o) this._specialFx(o, true);
    else if (ev.t === 'oro') { const k = this.golds.findIndex(B => B.i === ev.i); if (k >= 0) { const B = this.golds[k], gen = this.gen; this.root.remove(B.m); this.golds.splice(k, 1); this._pop(B.x, 1.4, B.z, 0xffe070, 3); this._sfx('dorada', B.x, B.z, 0.5, null); setTimeout(() => { if (this.active && this.gen === gen) this._goldCrate(B.i); }, 25000); } }
    else if (ev.t === 'act' && o) { if (ev.k === 'sierra') o.sawT = 4; else if (ev.k === 'iman') { o.magT = 2.6; this._shock(o, 30, 0, 0xb08aff); } else if (ev.k === 'pulso') this._shock(o, 14, 0, 0xffd27a); else if (ev.k === 'rayos') { for (const t of this.cars.filter(q => q !== o && !q.dead && Math.hypot(q.x - o.x, q.z - o.z) < 45).slice(0, 3)) this._bolt(o, t); }
      if (ev.k === 'metralla') { o.burst = 7; o.burstT = 0; } else if (ev.k === 'fuego') { o.fireT = o.V.boom ? 3.6 : 2.4; this._sfx('fuego', o.x, o.z, 0.8, null); } else if (ev.k === 'nitro') this._sfx('nitro', o.x, o.z, 0.55, null); else if (ev.k === 'salto') { this._dust(o.x, o.z, 8); this._sfx('nitro', o.x, o.z, 0.3, null, { rate: 1.5 }); } }
    else if (ev.t === 'dhit') { const v = this.cars.find(c => c.id === ev.v && !c.remote), by = this.cars.find(c => c.id === ev.o); if (v) this._damage(v, Math.min(80, +ev.d || 0), by, ev.k); } // a mí o a uno de mis vehículos de la CPU
    else if (ev.t === 'ko') { const v = this.cars.find(c => c.id === ev.v), by = ev.by && this.cars.find(c => c.id === ev.by); if (by && by.you) { by.kills++; this._flash(`¡Destrozaste a ${v ? v.name : 'un rival'}!`, '#7affa0'); this.ctx.audio.play('unlock'); } if (v) this._feed(by || null, v); }
    else if (ev.t === 'barril') { const b = this.F.barrels[ev.i]; if (b && !(b.t > 0)) { b.t = 20; b.barrel.visible = false; this._explode(b.x, 0.8, b.z, 1.2); } }
    else if (ev.t === 'caja') { const k = this.crates.findIndex(B => B.i === ev.i); if (k >= 0) { const B = this.crates[k], gen = this.gen; this.root.remove(B.m); this.crates.splice(k, 1); this._pop(B.x, 1.1, B.z, 0xffc81a, 1.8); this._sfx('caja' + (1 + (ev.i % 3)), B.x, B.z, 0.5, null); setTimeout(() => { if (this.active && this.gen === gen) this._crate(B.i); }, 6000); } }
  }
  _tagFor(c) {
    const el = document.createElement('div'); el.className = 'derbyTag'; el.innerHTML = `<span>${esc(c.name)}</span><i><b></b></i>`; $('raceHud').appendChild(el); c.tag = el; c.tagHp = el.querySelector('b');
  }
  _chat(t) { const el = $('derbyFeed'); if (!el) return; const row = document.createElement('div'); row.className = 'sys'; row.textContent = t; el.prepend(row); setTimeout(() => row.remove(), 5000); }

  // ---------- interfaz (usa la de las carreras) ----------
  _hud(on) {
    { const T = document.getElementById('raceTip'); if (T) { T.textContent = ''; T.classList.add('hidden'); } }
    document.body.classList.toggle('racing', on); document.body.classList.toggle('derby', on); document.body.classList.remove('starting');
    $('raceHud').classList.toggle('hidden', !on); $('raceEnd').classList.add('hidden'); $('racePause').classList.add('hidden');
    if (on) {
      if (!$('derbyHp')) $('raceHud').insertAdjacentHTML('beforeend', '<div id="derbyHp"><i><b></b></i><span></span></div><div id="derbyFeed"></div><div id="derbyHurt"></div>');
      $('derbyFeed').innerHTML = '';
      if (!this._wired) {
        this._wired = true;
        const hold = (id, key) => { const el = $(id);
          el.addEventListener('touchstart', e => { if (!this.active) return; e.preventDefault(); this[key] = true; el.classList.add('on'); }, { passive: false });
          const up = e => { if (!this.active) return; e.preventDefault(); this[key] = false; el.classList.remove('on'); };
          el.addEventListener('touchend', up, { passive: false }); el.addEventListener('touchcancel', up, { passive: false }); };
        hold('rtDrift', 'tDrift'); hold('rtBrake', 'tBrake');
        const u = $('rtUse'); u.addEventListener('touchstart', e => { if (!this.active) return; e.preventDefault(); this.tUseP = true; }, { passive: false }); u.addEventListener('mousedown', () => { if (this.active) this.tUseP = true; });
      }
      for (const c of this.cars) if (!c.you && !c.tag) this._tagFor(c);
      $('racePause').querySelector('h2').textContent = 'Arena en pausa'; this._labels(true);
    } else { for (const c of this.cars) if (c.tag) { c.tag.remove(); c.tag = null; } $('racePause').querySelector('h2').textContent = 'Carrera en pausa'; this._labels(false); }
    this.tDrift = this.tBrake = false; if (this.ctx.input.resetTouch) this.ctx.input.resetTouch();
  }
  _labels(on) { // los botones de la pantalla de carreras, con sus nombres para la arena
    const L = { bRaceTrack: ['Cambiar pista', 'Cambiar vehículo'], bRaceTrack2: ['Cambiar pista', 'Cambiar vehículo'], bRaceEndLeave: ['Salir de la carrera', 'Salir de la arena'], bRaceLeave: ['Salir de la carrera', 'Salir de la arena'], bRaceRestart: ['Repetir carrera', 'Otra ronda'] };
    for (const [id, t] of Object.entries(L)) { const el = $(id); if (!el) continue; const n = [...el.childNodes].reverse().find(x => x.nodeType === 3); if (n) n.nodeValue = ' ' + t[on ? 1 : 0]; }
    { const d = $('rtDrift'); if (d) { d.innerHTML = on ? '⤒<br>SALTO' : '↯<br>DERRAPE'; d.classList.remove('cool'); } }
    if (this.net) { const r = $('bRaceRestart'); if (r) r.classList.toggle('hidden', on); } else { const r = $('bRaceRestart'); if (r) r.classList.remove('hidden'); }
  }
  _hurtFx(dmg) { const el = $('derbyHurt'); if (!el) return; el.style.opacity = Math.min(0.7, 0.2 + dmg / 40); clearTimeout(this._hurtT); this._hurtT = setTimeout(() => { el.style.opacity = 0; }, 160); }
  _hudTick() {
    { const d = $('rtDrift'), me = this.me; if (d && me) d.classList.toggle('cool', (me.jumpT || 0) > 0 || !!me.air); }
    const me = this.me, f = clamp(me.hp / me.V.hp, 0, 1);
    const hb = $('derbyHp'); hb.querySelector('b').style.width = (f * 100) + '%'; hb.querySelector('b').style.background = f > 0.5 ? '#6ad04a' : f > 0.25 ? '#ffc83a' : '#ff4a3a';
    hb.querySelector('span').textContent = me.dead > 0 ? `Vuelves en ${Math.ceil(me.dead)}…` : `${Math.ceil(me.hp)} / ${me.V.hp}`;
    const sorted = this._rank(), place = sorted.indexOf(me) + 1;
    setH($('racePlace'), `${place}<small>.º/${sorted.length}</small>`);
    setH($('raceLap'), this._score(me));
    const t = Math.ceil(this.left); $('raceTime').textContent = `${Math.floor(Math.max(0, t) / 60)}:${String(Math.max(0, t) % 60).padStart(2, '0')}`;
    setH($('raceSpeed'), `${Math.round(me.speed * 4)}<small> km/h</small>`);
    const key = (me.item || '') + me.n + (me.V.cannon && !me.item ? (me.canT > 0 ? 'c' + Math.ceil(me.canT) : 'cok') : '');
    if (key !== this._itemKey) { this._itemKey = key; const W = me.item && (me.item === 'especial' ? { ...SPECIALS[me.V.id], icon: '★' } : WEAPONS[me.item]); $('raceItem').innerHTML = W ? `<span class="ic">${W.icon}</span><small>${W.name}${me.n > 1 ? ' ×' + me.n : ''}</small>` : me.V.cannon ? `<span class="ic">🎯</span><small>${me.canT > 0 ? Math.ceil(me.canT) + ' s' : 'Cañón'}</small>` : '<span class="q">?</span>'; $('raceItem').classList.toggle('has', !!W || (me.V.cannon && !(me.canT > 0))); }
    if ((this._boardT = (this._boardT || 0) - 1) <= 0) { this._boardT = 15;
      setH($('raceBoard'), sorted.slice(0, 8).map((c, k) => `<div class="${c.you ? 'me' : ''}"><b>${k + 1}</b> ${esc(c.name).slice(0, 14)} <em>${this._score(c)}</em></div>`).join('')); }
  }
  _flash(text, color) { const el = $('raceMsg'); el.textContent = text; el.style.color = color; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
  _end() {
    this.over = true; const C = this.ctx;
    const sorted = this._rank(), place = sorted.indexOf(this.me) + 1;
    const rew = [180, 120, 80][place - 1] || 40 + this.me.kills * 10;
    $('raceEndTitle').innerHTML = place === 1 ? '🏆 ¡Rey de la Chatarrería!' : `${place}.º lugar`;
    const k = this.me.kills, dd = this.me.deaths; $('raceEndSub').textContent = LANG === 'es' ? `${k} ${k === 1 ? 'destrozado' : 'destrozados'} · ${dd === 0 ? 'nunca te hicieron chatarra' : dd === 1 ? 'te hicieron chatarra 1 vez' : `te hicieron chatarra ${dd} veces`} · +${rew} Monedas` : `${k} wrecked · ${dd === 0 ? 'you never got scrapped' : dd === 1 ? 'you got scrapped 1 time' : `you got scrapped ${dd} times`} · +${rew} Coins`;
    $('raceEndList').innerHTML = sorted.map((c, k) => `<li class="${c.you ? 'me' : ''}"><b>${k < 3 ? ['🥇', '🥈', '🥉'][k] : (k + 1) + '.º'}</b> <span>${esc(c.name)}</span> <em>${this.mode === 'clasico' ? `💥 ${c.kills} · ✖ ${c.deaths}` : `${this._score(c)} · 💥 ${c.kills}`}</em></li>`).join('');
    $('bRaceAgain').innerHTML = this.net ? '↻ Otra ronda' : '↻ Otra ronda';
    $('raceEnd').classList.remove('hidden'); document.body.classList.add('raceover'); C.audio.play(place <= 3 ? 'unlock' : 'checkpoint'); if (place === 1) setTimeout(() => this._say('campeon', null, null, 5), 600); if (C.track) { C.track('dgame'); if (place === 1) C.track('dwin'); }
    offerChest(this.net ? 0 : place, C, C.getSave());
    offerDouble(this.net ? 0 : rew, n => { C.addEcos(n); C.save && C.save(); }); // anuncio con premio: ×2 Monedas
    try { if (C.addXP) { const h = C.addXP(raceXP(place, sorted.length)); if (h) $('raceEndSub').insertAdjacentHTML('beforeend', h); } } catch (e) { console.warn('nivel', e); }
    try { C.addEcos(rew); if (place <= 2 && C.addGems) setTimeout(() => C.addGems([2, 1][place - 1], 'podio en Destrucción'), 1800); const sv = C.getSave(); if (sv) { const d = sv.derby = sv.derby || {}; d.games = (d.games || 0) + 1; d.kills = (d.kills || 0) + this.me.kills; if (place === 1) d.wins = (d.wins || 0) + 1; C.save && C.save(); } } catch (e) {}
    { let row = $('replayRow'); if (!row) { row = document.createElement('div'); row.id = 'replayRow'; row.className = 'arenaRow'; const L = $('raceEndList'); L.parentNode.insertBefore(row, L.nextSibling); }
      row.innerHTML = this.best ? `<button class="btn small" id="bReplay">▶ Ver mi mejor jugada</button><button class="btn alt small" id="bReplayRec">🎬 Guardar como video</button>` : ''; row.classList.toggle('hidden', !this.best);
      if (this.best) { $('bReplay').onclick = () => { C.audio.play('open'); this.playBest(false); }; $('bReplayRec').onclick = () => { C.audio.play('open'); this.playBest(true); }; } }
    if (C.onFinish) setTimeout(() => { try { C.onFinish(); } catch (e) {} }, 5000);
  }
  // ---------- arena pública: rondas por la hora, resultados y ranking semanal ----------
  _roundTick(dt) {
    const now = Date.now(), rid = Math.floor(now / (ROUND_ON * 1000));
    if (this.rid === undefined) { this.rid = rid; this.played = 0; }
    this.left = (rid + 1) * ROUND_ON - now / 1000;
    if (!this.over) this.played += dt;
    if (rid !== this.rid && !this.over) { this.rid = rid; this._roundEnd(); }
    if (this.over && now >= this.restAt) { // ronda nueva: todos empiezan de cero
      this.over = false; this.me.kills = 0; this.me.deaths = 0; for (const c of this.cars) if (!c.remote) { c.kills = 0; c.deaths = 0; }
      $('raceEnd').classList.add('hidden'); document.body.classList.remove('raceover'); this.played = 0; this.ctx.audio.play('go');
      const nA = this.opts.pub ? publicArena(this.rid) : this.A, moved = nA.id !== this.A.id; if (moved) this._switchArena(nA); else this._spawn(this.me);
      this._flash(moved ? `¡Ronda nueva! ${nA.icon} ${nA.name}` : '¡Ronda nueva!', '#ff8a4a');
    }
  }
  _roundEnd() {
    this.over = true; this.restAt = Date.now() + 10000; const C = this.ctx, me = this.me;
    const sorted = [...this.cars].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths), place = sorted.indexOf(me) + 1;
    const rew = me.kills > 0 ? ([150, 100, 70][place - 1] || 30) + me.kills * 8 : 10;
    $('raceEndTitle').innerHTML = place === 1 && me.kills > 0 ? '🏆 ¡Ganaste la ronda!' : `${place}.º en la ronda`;
    $('raceEndSub').innerHTML = (LANG === 'es' ? `${me.kills} ${me.kills === 1 ? 'destrozado' : 'destrozados'} · +${rew} Monedas` : `${me.kills} wrecked · +${rew} Coins`) + `<br><span id="derbyRank">${this.played > 45 ? 'Sumando al ranking semanal…' : 'Juega una ronda más larga para sumar al ranking'}</span><br>Ronda nueva en unos segundos`;
    $('raceEndList').innerHTML = sorted.slice(0, 10).map((c, k) => `<li class="${c.you ? 'me' : ''}"><b>${k < 3 ? ['🥇', '🥈', '🥉'][k] : (k + 1) + '.º'}</b> <span>${esc(c.name)}</span> <em>💥 ${c.kills} · ✖ ${c.deaths}</em></li>`).join('');
    $('bRaceAgain').classList.add('hidden'); offerDouble(0); offerChest(0);
    $('raceEnd').classList.remove('hidden'); document.body.classList.add('raceover'); C.audio.play(place <= 3 ? 'unlock' : 'checkpoint'); if (place === 1) setTimeout(() => this._say('campeon', null, null, 5), 600);
    try { if (C.addXP) { const h = C.addXP(raceXP(place, sorted.length)); if (h) $('raceEndSub').insertAdjacentHTML('beforeend', h); } } catch (e) { console.warn('nivel', e); }
    try { C.addEcos(rew); if (place <= 2 && C.addGems) setTimeout(() => C.addGems([2, 1][place - 1], 'podio en Destrucción'), 1800); const sv = C.getSave(); if (sv) { const d = sv.derby = sv.derby || {}; d.games = (d.games || 0) + 1; d.kills = (d.kills || 0) + me.kills; if (place === 1 && me.kills > 0) d.wins = (d.wins || 0) + 1; C.save && C.save(); } } catch (e) {}
    if (this.played > 45) this.submit(me.kills, me.deaths).then(r => { const el = $('derbyRank'); if (el) el.innerHTML = r && r.ok ? `Ranking de la semana: <b>${r.rank}.º general</b> · ${r.rankZona}.º en ${esc(r.zonaNombre || '')} · llevas 💥 ${r.kills} en ${r.rondas} ${r.rondas === 1 ? 'ronda' : 'rondas'}` : 'No se pudo enviar al ranking'; });
  }
  async submit(kills, deaths) {
    try { const sv = this.ctx.getSave() || {}; const r = await fetch(httpURL('/arena/resultado'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ disp: localStorage.getItem('aethra_disp') || '', nombre: (sv.name || 'Jugador').slice(0, 16), kills: Math.min(40, kills | 0), deaths: Math.min(60, deaths | 0) }) }); return await r.json(); } catch (e) { return null; }
  }
  // vista de la arena elegida detrás del menú de Destrucción: la cámara la recorre despacio (sin autos ni partida)
  preview(id) {
    if (this.active) return; const A = arenaById(id); if (this.pv && this.pv.id === A.id) return; this.endPreview();
    this.A = A; this._zone(); const root = new THREE.Group(); root.name = 'vista_arena';
    try { const F = buildField(this, A, 'clasico'); root.add(F.g); } catch (e) { console.warn('vista arena', e); }
    noRim(root); this.ctx.scene.add(root); this.pv = { id: A.id, root, t: Math.random() * 20 };
  }
  previewTick(dt) {
    const P = this.pv; if (!P || this.active) return; P.t += Math.min(dt, 0.05); const cam = this.ctx.camera, a = P.t * 0.09, r = RA * (0.78 + Math.sin(P.t * 0.11) * 0.12);
    cam.position.set(Math.sin(a) * r, 16 + Math.sin(P.t * 0.17) * 5, Math.cos(a) * r); cam.up.set(0, 1, 0); cam.lookAt(Math.sin(a + 2.2) * RA * 0.25, 2, Math.cos(a + 2.2) * RA * 0.25);
  }
  endPreview() {
    const P = this.pv; if (!P) return; this.pv = null; this.ctx.scene.remove(P.root); P.root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    if (!this.active && this._li) { const L = this._li; if (L.hemi) L.hemi.intensity = L.hi; if (L.sun) L.sun.intensity = L.si; this._li = null; }
  }
  togglePause() { if (this.over) return; this.paused = !this.paused; $('racePause').classList.toggle('hidden', !this.paused); }
  again() { const o = this.opts; this.exit(true); this.start(o); }
  exit(keep) {
    if (this.replay) this._replayStop(); $('replayRow') && $('replayRow').classList.add('hidden');
    const C = this.ctx; this.active = false; if (this.eng) { this.eng.stop(); this.eng = null; } this.boss = null; $('bossBar') && $('bossBar').classList.add('hidden');
    for (const c of this.cars) { try { unshine(c.root); } catch (e) {} c.remove(); } this.cars = [];
    if (this.skid) { this.skid.dispose(); this.skid = null; } if (this.smoke) { this.smoke.dispose(); this.smoke = null; } if (this.flare) { this.ctx.scene.remove(this.flare); this.flare.dispose(); this.flare = null; } speedLines(0);
    C.scene.remove(this.root); this.root = null;
    if (this._li) { const L = this._li; if (L.hemi) L.hemi.intensity = L.hi; if (L.sun) L.sun.intensity = L.si; this._li = null; }
    this._hud(false); document.body.classList.remove('raceover'); $('bRaceAgain').classList.remove('hidden');
    /* lo propio de Destrucción no se queda en el HUD (si no, el cartel «DOUBLE DESTRUCTION!» reaparecía al empezar una carrera) */
    for (const id of ['derbyCall', 'bossBar', 'derbyHp', 'derbyFeed', 'derbyHurt']) { const el = $(id); if (el) el.remove(); }
    document.querySelectorAll('#raceHud .derbyTag').forEach(el => el.remove());
    if (!keep && this.net) { try { this.net.close(); } catch (e) {} this.net = null; }
  }
}
