import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HD, rigGenerated, setSkeletonClone, genClips, HD_CHARS } from './hd.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { glbBuffer, shrinkTextures, LOW_MEM } from './glbload.js';

// Personajes con malla y esqueleto reales (KayKit Adventurers, CC0, de Kay Lousberg)
// y animaciones compartidas en un solo archivo (assets/characters/anims.glb).

const BASE = 'assets/characters/';
const MODELS = ['lia', 'kael', 'marta', 'tomas'];

export async function loadCharacterLibrary(onProgress, opts) {
  const loader = new GLTFLoader();
  let done = 0;
  const total = MODELS.length + 1;
  // Los modelos van dentro de módulos .js (base64) para poder publicarse como página; se decodifican aquí.
  const load = async f => {
    const g = await loader.parseAsync(await glbBuffer(new URL(`../${BASE}${f}.glb.js`, import.meta.url)), '');
    done++; onProgress && onProgress(done / total);
    return g;
  };
  const [anims, ...models] = await Promise.all([load('anims'), ...MODELS.map(load)]);
  const lib = { clips: {}, models: {} };
  for (const c of anims.animations) lib.clips[c.name] = c;
  MODELS.forEach((m, i) => { lib.models[m] = models[i].scene; });
  lib.genClips = {}; lib.swap = {};
  if (HD.on && !(opts && opts.deferHD)) await addHDChars(lib);
  return lib;
}

// personajes HD (más pesados): se pueden bajar después, con el juego ya andando (Kart Destruction)
export function addHDChars(lib) { // la misma promesa para todos: el taller y la carrera esperan a que lleguen los pilotos
  if (!HD.on) return Promise.resolve(); if (lib.hdP) return lib.hdP;
  return lib.hdP = _addHD(lib);
}
// ¿el piloto todavía no bajó? (los modelos del juego viejo no deben verse en su lugar)
const HD_REPL = new Set(HD_CHARS.map(c => c.replaces));
export function lookReady(lib, look) { const L = typeof look === 'object' ? look : LOOKS[look]; if (!L || !HD.on || !lib) return true; const m = L.model; if (HD_REPL.has(m)) return !!(lib.swap && lib.swap[m] && lib.models[lib.swap[m]]); return !L.fallback || !!lib.models[m]; }
// espera a que bajen estos pilotos (o se rinde a los ms indicados)
export function waitLooks(lib, looks, ms = 15000) {
  if (!lib || !HD.on) return Promise.resolve(); const ok = () => looks.every(l => lookReady(lib, l)); if (ok()) return Promise.resolve();
  lib.need = lib.need || new Set(); for (const l of looks) { const L = typeof l === 'object' ? l : LOOKS[l]; if (L) lib.need.add(L.model); }
  return new Promise(res => { const t = setTimeout(res, ms); (lib.onModel = lib.onModel || []).push(() => { if (ok()) { clearTimeout(t); res(); } }); if (lib.hdP) lib.hdP.then(() => { clearTimeout(t); res(); }); });
}
let _hdBusy = null; export const setHDBusy = f => { _hdBusy = f; }; // mientras se corre, los pilotos que no hacen falta esperan (prepararlos traba la imagen)
async function _addHD(lib) {
  lib.hdDone = true;
  const loader = new GLTFLoader();
  setSkeletonClone(SkeletonUtils.clone);
  for (const C of [...HD_CHARS].sort((a, b) => !!b.F - !!a.F)) { // primero los pilotos de Kart Destruction
    while (_hdBusy && _hdBusy() && !(lib.need && lib.need.has(C.replaces))) await new Promise(r => setTimeout(r, 1000));
    try {
      const g = await loader.parseAsync(await glbBuffer(new URL(`../assets/props/${C.id}.glb.js`, import.meta.url)), '');
      if (LOW_MEM) shrinkTextures(g.scene, 1024);
      const m = rigGenerated(g.scene, lib.models[C.rig || C.replaces] || lib.models.lia, C.id === 'heroina' ? 'Heroina' : C.id, C.F);
      lib.models[C.id] = m; lib.genClips[C.id] = genClips(lib.clips, m.userData.hipsY); lib.swap[C.replaces] = C.id;
      for (const f of lib.onModel || []) try { f(C.id); } catch (e) {} for (const f of lib.onHD || []) try { f(C.id); } catch (e) {} // el taller y la carrera se enteran de cada piloto que llega
    } catch (e) { console.warn('personaje HD', C.id, e); }
  }
}


// Recolorea la textura de paleta: cambia los tonos dentro de un rango a otro tono.
export function recolor(texture, rules) {
  const img = texture.image;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, cv.width, cv.height), px = d.data;
  const c = new THREE.Color(), hsl = {};
  for (let i = 0; i < px.length; i += 4) {
    c.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
    c.getHSL(hsl);
    const deg = hsl.h * 360;
    for (const r of rules) {
      if (hsl.s >= (r.minSat ?? 0.15) && hsl.s <= (r.maxSat ?? 1) && deg >= r.from[0] && deg <= r.from[1] && hsl.l >= (r.minLight ?? 0) && hsl.l <= (r.maxLight ?? 1)) {
        const h = r.shift != null ? ((deg + r.shift) % 360 + 360) % 360 : (r.to ?? deg); // shift: gira el tono conservando las variaciones
        c.setHSL(h / 360, Math.min(1, r.setSat ?? hsl.s * (r.sat ?? 1)), Math.min(0.95, r.lightTo != null ? r.lightTo * hsl.l / r.lightRef : hsl.l * (r.light ?? 1)));
        px[i] = c.r * 255; px[i + 1] = c.g * 255; px[i + 2] = c.b * 255;
        break;
      }
    }
  }
  ctx.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.flipY = texture.flipY; t.colorSpace = texture.colorSpace; t.wrapS = texture.wrapS; t.wrapT = texture.wrapT;
  t.magFilter = texture.magFilter; t.minFilter = texture.minFilter;
  return t;
}

// Apariencia de cada personaje del juego.
export const LOOKS = {
  lia: { model: 'lia', scale: 1.0 },
  kael: { model: 'kael', scale: 1.0, recolor: [{ from: [70, 185], to: 275, sat: 0.9, light: 0.85 }],
    recolorHD: [{ from: [120, 205], minSat: 0.08, to: 275, sat: 0.9, light: 0.9 }] }, // el modelo HD viste turquesa
  marta: { model: 'marta', scale: 1.0, recolor: [{ from: [230, 320], to: 215, sat: 0.9, light: 0.9 }], hat: 'captain', recolorHD: [] }, // el modelo HD ya viste de azul
  tomas: { model: 'tomas', scale: 1.0 },
  // Kart Destruction: el gato, el perro y el robot del banner (modelos propios; mientras bajan se ve el de Lía)
  gato: { model: 'gato', scale: 0.7, recolorHD: [], fallback: 'lia', tuck: true },
  perro: { model: 'perro', scale: 0.85, recolorHD: [], fallback: 'lia', hat: 'casco', tuck: true }, // ya trae casco (sin gorrito navideño encima)
  robot: { model: 'robot', scale: 0.85, recolorHD: [], fallback: 'tomas' },
  // Brasa, la herrera de Ignis: la túnica de Marta en rojo fuego, sin sombrero
  // Nerea, la buzo de Mareth: túnica turquesa
  nerea: { model: 'marta', scale: 1.0, recolor: [{ from: [230, 320], to: 178, sat: 0.95, light: 1.05 }], recolorHD: [{ from: [195, 240], minSat: 0.35, to: 178, sat: 0.95, light: 1.1 }] },
  brasa: { model: 'marta', scale: 1.0, recolor: [{ from: [230, 320], to: 14, sat: 1, light: 0.95 }], recolorHD: [{ from: [195, 240], minSat: 0.35, to: 8, sat: 1, light: 1.0 }] },
  // el eco del abuelo Ilan: figura azul pálida
  ilan: { model: 'tomas', scale: 1.0, recolor: [{ from: [0, 360], minSat: 0, to: 200, setSat: 0.35, light: 1.25 }] },
  // villanos de las Carreras
  brumanegra: { model: 'marta', scale: 1.04, hat: 'captain', recolor: [{ from: [230, 320], to: 350, sat: 0.9, light: 0.55 }], recolorHD: [{ from: [195, 240], minSat: 0.35, to: 350, sat: 0.9, light: 0.5 }] },
  escarcha: { model: 'marta', scale: 1.02, recolor: [{ from: [230, 320], to: 195, sat: 0.55, light: 1.45 }], recolorHD: [{ from: [195, 240], minSat: 0.35, to: 190, sat: 0.5, light: 1.5 }] },
  sombra: { model: 'kael', scale: 1.0, recolor: [{ from: [0, 360], minSat: 0.2, to: 270, sat: 0.7, light: 0.45 }], recolorHD: [{ from: [0, 360], minSat: 0.25, maxLight: 0.8, to: 270, sat: 0.7, light: 0.45 }] },
  // Vaelor: armadura gris oscura con reflejos morados, capa granate y pelo oscuro; la piel no se toca
  vaelor: { model: 'tomas', scale: 1.3, recolor: [
    { from: [0, 360], minSat: 0, maxSat: 0.12, to: 265, setSat: 0.16, light: 0.62 },   // metal gris
    { from: [340, 360], minSat: 0.35, to: 330, sat: 0.9, light: 0.55 },                 // capa roja
    { from: [0, 12], minSat: 0.45, to: 330, sat: 0.9, light: 0.55 },
    { from: [36, 60], minSat: 0.3, to: 25, sat: 0.5, light: 0.45 },                      // pelo rubio
    { from: [180, 260], minSat: 0.15, to: 270, sat: 0.9, light: 0.7 },                   // detalles azules
  ], recolorHD: [ // el caballero HD: acero azulado, detalles azules, capa roja y pelo rubio
    { from: [170, 260], minSat: 0, maxSat: 0.45, to: 265, setSat: 0.14, light: 0.62 },
    { from: [170, 260], minSat: 0.45, to: 275, sat: 0.9, light: 0.7 },
    { from: [330, 360], minSat: 0.35, maxLight: 0.46, to: 330, sat: 0.9, light: 0.55 }, // capa (la piel sonrojada es más clara)
    { from: [0, 12], minSat: 0.45, maxLight: 0.46, to: 330, sat: 0.9, light: 0.55 },
    { from: [28, 44], minSat: 0.4, minLight: 0.45, to: 22, sat: 0.4, light: 0.38 },
  ] },
};
LOOKS.vaelor_piloto = { ...LOOKS.vaelor, scale: 1.08 };
// pilotos exclusivos de Gemas: el gato, el perro y el robot con otros colores
{ const v = (base, rules) => ({ ...LOOKS[base], recolor: rules, recolorHD: rules });
  LOOKS.gato_oro = v('gato', [{ from: [10, 50], minSat: 0.2, to: 45, setSat: 0.95, light: 0.95 }]);
  LOOKS.gato_noche = v('gato', [{ from: [10, 50], minSat: 0.25, to: 262, sat: 0.75, light: 0.6 }]);
  LOOKS.perro_astro = v('perro', [{ from: [340, 360], minSat: 0.3, to: 268, sat: 1, light: 0.9 }, { from: [0, 20], minSat: 0.3, to: 268, sat: 1, light: 0.9 }]);
  LOOKS.perro_nieve = v('perro', [{ from: [18, 55], minSat: 0.2, to: 205, setSat: 0.12, light: 1.45 }, { from: [340, 360], minSat: 0.3, to: 195, sat: 0.9, light: 1.1 }, { from: [0, 18], minSat: 0.3, to: 195, sat: 0.9, light: 1.1 }]);
  LOOKS.robot_oro = v('robot', [{ from: [25, 70], minSat: 0.2, to: 210, setSat: 0.06, light: 1.25 }]); // cromado: el amarillo pasa a metal plateado
  LOOKS.robot_neon = v('robot', [{ from: [25, 70], minSat: 0.2, to: 125, sat: 1, light: 1.1 }, { from: [0, 360], minSat: 0, maxSat: 0.2, to: 240, setSat: 0.2, light: 0.45 }]); }
// pilotos de los eventos por tiempo limitado
LOOKS.kael_neon = { model: 'kael', scale: 1.0, recolor: [{ from: [70, 185], to: 305, sat: 1, light: 1.1 }], recolorHD: [{ from: [120, 205], minSat: 0.08, to: 305, sat: 1, light: 1.15 }] };
LOOKS.marta_tormenta = { model: 'marta', scale: 1.0, hat: 'captain', recolor: [{ from: [230, 320], to: 50, sat: 1, light: 1.1 }], recolorHD: [{ from: [195, 240], minSat: 0.35, to: 50, sat: 1, light: 1.15 }] };
LOOKS.tomas_oro = { model: 'tomas', scale: 1.0, recolor: [{ from: [0, 360], minSat: 0, maxSat: 0.15, to: 44, setSat: 0.7, light: 1.05 }], recolorHD: [{ from: [170, 260], minSat: 0, maxSat: 0.45, to: 44, setSat: 0.75, light: 1.05 }] }; // en las carreras, a la escala de los demás pilotos (el jefe final sigue siendo enorme)

const findBone = (root, name) => { let b = null; root.traverse(o => { if (!b && o.isBone && o.name === name) b = o; }); return b; };

// ---------- personalización de la protagonista ----------
export const CUSTOM = {
  estilos: [['lia', 'Exploradora'], ['kael', 'Encapuchado'], ['marta', 'Maga'], ['tomas', 'Caballero']],
  ropa: [['verde', 'Verde', null, 0x0f8345], ['azul', 'Azul', 70, 0x1f5fb3], ['morado', 'Morado', 120, 0x6a2fb3], ['rojo', 'Rojo', 210, 0xb32f3a], ['naranja', 'Naranja', 245, 0xc8641e], ['turquesa', 'Turquesa', 30, 0x16a39a], ['negro', 'Negro', 'negro', 0x2a2a30]],
  // pelo: [id, nombre, [tono, saturación, luz] destino o null = el del estilo, muestra]
  pelo: [['natural', 'Natural', null, 0x9b5a45], ['castano', 'Castaño', [16, 0.42, 0.4], 0x8a4f38], ['negro', 'Negro', [20, 0.12, 0.15], 0x2a2420], ['rubio', 'Rubio', [42, 0.62, 0.64], 0xd8b25a], ['pelirrojo', 'Pelirrojo', [14, 0.78, 0.45], 0xc0451e], ['blanco', 'Blanco', [30, 0.06, 0.84], 0xe6e2dc], ['rosa', 'Rosa', [330, 0.62, 0.66], 0xe07ab0], ['azul', 'Azul', [215, 0.6, 0.55], 0x4a7ad8]],
  piel: [['clara', 'Clara', 1, 0xf6c09c], ['media', 'Media', 0.86, 0xd8a07a], ['morena', 'Morena', 0.7, 0xb0784e], ['oscura', 'Oscura', 0.52, 0x7a4a2c]],
  // aura: color del nombre en la Arena y del brillo de los poderes; título: se ve bajo el nombre
  aura: [['dorado', 'Dorada', 0xffd27a], ['azul', 'Azul', 0x6ac8ff], ['violeta', 'Violeta', 0xb07aff], ['rojo', 'Roja', 0xff5a5a], ['verde', 'Verde', 0x6aff9a], ['rosa', 'Rosa', 0xff8ad0], ['blanco', 'Blanca', 0xf0f4ff]],
  titulo: [['ninguno', 'Sin título'], ['aventurera', 'Aventurera'], ['eco', 'Maestra del Eco'], ['viento', 'Domadora del Viento'], ['sombras', 'Cazadora de Sombras'], ['guardiana', 'Guardiana'], ['fuego', 'Señora del Fuego'], ['hielo', 'Reina del Hielo'], ['arena', 'Leyenda de la Arena']],
  planeador: [['teal', 'Turquesa', 0x2f9fae], ['dorado', 'Dorado', 0xd8a83a], ['rojo', 'Rojo', 0xc8404a], ['violeta', 'Violeta', 0x8a5ad8], ['blanco', 'Blanco', 0xe8eef2]],
};
export const DEFAULT_CUSTOM = { estilo: 'lia', ropa: 'verde', pelo: 'natural', piel: 'clara', planeador: 'teal', aura: 'dorado', titulo: 'ninguno' };
export const auraOf = c => (CUSTOM.aura.find(o => o[0] === (c && c.aura)) || CUSTOM.aura[0])[2];
export const titleOf = c => { const t = CUSTOM.titulo.find(o => o[0] === (c && c.titulo)); return t && t[0] !== 'ninguno' ? t[1] : ''; };
const pick = (list, id) => list.find(o => o[0] === id) || list[0];
export function customLook(cfg = {}) {
  const c = { ...DEFAULT_CUSTOM, ...cfg }, rules = [];
  const base = LOOKS[pick(CUSTOM.estilos, c.estilo)[0]] || LOOKS.lia;
  // piel: tonos anaranjados muy saturados y claros
  const pk = pick(CUSTOM.piel, c.piel)[2];
  if (pk !== 1) rules.push({ parts: ['Head', 'Arm', 'Body'], from: [14, 32], minSat: 0.7, minLight: 0.62, light: pk, sat: pk < 0.8 ? 0.85 : 1 });
  // pelo: marrones de saturación media y oscuros
  const hp = pick(CUSTOM.pelo, c.pelo)[2];
  if (hp) { // el pelo de cada estilo es de otro color: castaño (exploradora), casi negro (maga) o rubio (caballero)
    const [h, sat, l] = hp, t = { parts: ['Head'], to: h, setSat: sat, lightTo: l };
    rules.push({ ...t, from: [8, 22], minSat: 0.3, maxSat: 0.6, maxLight: 0.56, lightRef: 0.44 });
    rules.push({ ...t, from: [280, 340], minSat: 0.02, maxSat: 0.12, minLight: 0.06, maxLight: 0.3, lightRef: 0.21 });
    rules.push({ ...t, from: [28, 36], minSat: 0.45, maxSat: 0.62, minLight: 0.6, maxLight: 0.72, lightRef: 0.67 });
  }
  // ropa: verdes, turquesas y amarillos de la paleta
  const rp = pick(CUSTOM.ropa, c.ropa)[2];
  if (rp === 'negro') rules.push({ from: [40, 300], minSat: 0.2, setSat: 0.12, light: 0.55 });
  else if (rp != null) rules.push({ from: [40, 300], minSat: 0.2, shift: rp });
  const out = { model: base.model, scale: 1.0, recolor: rules.length ? [...rules, ...(base.recolor || [])] : base.recolor, glider: pick(CUSTOM.planeador, c.planeador)[2] };
  out.recolorHD = customHD(base, c, hp, pk, pick(CUSTOM.ropa, c.ropa));
  return out;
}

// Zonas de color de cada modelo HD (medidas en su textura): pelo, piel y ropa. La primera regla que coincide gana.
const HD_ZONES = {
  lia: { hair: [{ from: [6, 21], minSat: 0.56, maxSat: 0.9, minLight: 0.2, maxLight: 0.49 }], hairRef: 0.38,
    skin: [{ from: [6, 34], minSat: 0.28, maxSat: 0.85, minLight: 0.49, maxLight: 0.92 }],
    clothes: [{ from: [40, 175], minSat: 0.16 }] },
  kael: { hair: [{ from: [196, 230], minSat: 0.06, maxSat: 0.4, maxLight: 0.55 }], hairRef: 0.18,
    skin: [{ from: [12, 26], minSat: 0.38, maxSat: 0.7, minLight: 0.56 }],
    clothes: [{ from: [140, 196], minSat: 0.12 }] },
  marta: { hair: [{ from: [196, 330], minSat: 0.02, maxSat: 0.3, maxLight: 0.62 }], hairRef: 0.22,
    skin: [{ from: [14, 38], minSat: 0.42, maxSat: 0.72, minLight: 0.5 }],
    clothes: [{ from: [204, 234], minSat: 0.32 }] },
  tomas: { hair: [{ from: [27, 41], minSat: 0.5, minLight: 0.5, maxLight: 0.76 }], hairRef: 0.62,
    skin: [{ from: [6, 22], minSat: 0.55, minLight: 0.6 }],
    clothes: [{ from: [204, 236], minSat: 0.24, maxLight: 0.46 }, { from: [344, 360], minSat: 0.5 }, { from: [0, 12], minSat: 0.5, maxLight: 0.45 }],
    armor: [{ from: [198, 242], minSat: 0, maxSat: 0.4 }] },
};
function customHD(base, c, hp, pk, ropa) {
  const Z = HD_ZONES[base.model]; if (!Z) return base.recolorHD;
  const rules = [];
  // la piel va primero (sus sombras se parecen al pelo pelirrojo) y se protege aunque no cambie
  for (const r of Z.skin) rules.push(pk !== 1 ? { ...r, light: pk, sat: pk < 0.8 ? 0.85 : 1 } : { ...r, light: 1 });
  if (hp) { const [h, sat, l] = hp; for (const r of Z.hair) rules.push({ ...r, to: h, setSat: sat, lightTo: l, lightRef: Z.hairRef }); }
  if (ropa[2] == null) return [...rules, ...(base.recolorHD || [])]; // ropa «Verde»: el color propio del estilo
  const col = new THREE.Color(ropa[3]), hsl = {}; col.getHSL(hsl); const T = hsl.h * 360;
  const black = ropa[2] === 'negro';
  for (const r of Z.clothes) rules.push(black ? { ...r, setSat: 0.08, light: 0.45 } : { ...r, to: T, sat: 1.8 });
  if (Z.armor && black) for (const r of Z.armor) rules.push({ ...r, setSat: 0.05, light: 0.42 }); // armadura pavonada; con otros colores queda de acero
  return rules;
}

// luz de contorno: un brillo cálido en los bordes de los personajes para que destaquen del fondo
const rimKey = () => 'rim1';
function rimLight(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float rimF = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
    totalEmissiveRadiance += vec3(1.0, 0.93, 0.82) * pow(rimF, 2.6) * 0.55 * diffuseColor.rgb; }`);
}

// ---------- párpados: los ojos están pintados en la textura, así que el parpadeo es un párpado 3D del color de la piel que baja sobre cada ojo ----------
// ojos de cada modelo en su pose de reposo (x, y, medio ancho, medio alto), medidos de frente con la escala s
const EYES = { gato: { s: 0.7, e: [[0.1206, 1.0022, 0.0812, 0.0503], [-0.1206, 1.0022, 0.0812, 0.0503]] }, perro: { s: 0.85, flat: [0.85, 0.95], e: [[0.1176, 1.221, 0.0615, 0.0665], [-0.1176, 1.221, 0.0615, 0.0665]] },
  robot: { s: 0.85, src: 1.3, e: [[0.0979, 1.2739, 0.0564, 0.0349], [-0.0979, 1.2739, 0.0564, 0.0349]], screen: 1 }, heroina: { s: 1, src: -2.1, e: [[0.1121, 1.5295, 0.0606, 0.0456], [-0.1121, 1.5295, 0.0606, 0.0456]] },
  kael_hd: { s: 1, src: -2.0, e: [[0.0959, 1.5342, 0.0553, 0.0308], [-0.0959, 1.5342, 0.0553, 0.0308]] }, marta_hd: { s: 1, src: -2.1, e: [[0.1149, 1.5073, 0.0615, 0.033], [-0.1149, 1.5073, 0.0615, 0.033]] },
  tomas_hd: { s: 1, src: -2.0, e: [[0.1112, 1.4886, 0.0585, 0.0376], [-0.1112, 1.4886, 0.0585, 0.0376]] } };
const _px = new WeakMap();
function texColor(map, uv) { // color de la textura en ese punto (la piel justo encima del ojo)
  try { const img = map && map.image; if (!img || !uv) return null; let d = _px.get(img);
    if (!d) { const w = Math.min(512, img.width || 512), h = Math.min(512, img.height || 512), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); d = { w, h, a: x.getImageData(0, 0, w, h).data }; _px.set(img, d); }
    const u = ((uv.x % 1) + 1) % 1, v = map.flipY === false ? ((uv.y % 1) + 1) % 1 : 1 - (((uv.y % 1) + 1) % 1), i = (Math.min(d.h - 1, Math.floor(v * d.h)) * d.w + Math.min(d.w - 1, Math.floor(u * d.w))) * 4;
    return new THREE.Color().setRGB(d.a[i] / 255, d.a[i + 1] / 255, d.a[i + 2] / 255, THREE.SRGBColorSpace);
  } catch (e) { return null; }
}
const _lidCache = new Map();
// la cara en pose de reposo, solo los triángulos alrededor de los ojos (sin huesos): medir ahí es cientos de veces más rápido que sobre el personaje entero
function faceRegion(root, model, E, k) {
  const xs = E.e.map(e => Math.abs(e[0]) + e[2] * 1.6), X = Math.max(...xs) * k, ys = E.e.map(e => e[1]), ry = Math.max(...E.e.map(e => e[3])) * k;
  const y0 = Math.min(...ys) * k - ry * 3.4, y1 = Math.max(...ys) * k + ry * 3.4, out = [], v = new THREE.Vector3();
  model.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const G = o.geometry, A = G.attributes.position, UV = G.attributes.uv, I = G.index, n = I ? I.count : A.count;
    const P = new Float32Array(A.count * 3); for (let q = 0; q < A.count; q++) { if (o.isSkinnedMesh && o.getVertexPosition) o.getVertexPosition(q, v); else v.fromBufferAttribute(A, q); v.applyMatrix4(o.matrixWorld); P[q * 3] = v.x; P[q * 3 + 1] = v.y; P[q * 3 + 2] = v.z; }
    const pos = [], uv = [];
    for (let t = 0; t < n; t += 3) { const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2;
      const cx = (P[a * 3] + P[b * 3] + P[c * 3]) / 3, cy = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3; if (Math.abs(cx) > X || cy < y0 || cy > y1) continue;
      for (const q of [a, b, c]) { pos.push(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); uv.push(UV ? UV.getX(q) : 0, UV ? UV.getY(q) : 0); } }
    if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.name = o.name; m.userData.src = o; out.push(m);
  });
  return out;
}
function addLids(root, model, head, E, scale, orig = null, modelId = '') {
  if (!E || !head) return null;
  root.updateMatrixWorld(true); const k = scale / E.s, ck = modelId + ':' + scale;
  let D = _lidCache.get(ck);
  if (!D) D = _lidCache.set(ck, measureLids(root, model, E, k)).get(ck); // una sola vez por modelo: después, cada piloto copia lo medido
  if (!D || !D.eyes.length) return null;
  const face = model.getObjectByName(D.mesh) || null; if (!face || !face.material) return null;
  const fm = face.material, U = { uC: { value: 0 } }, lids = [];
  const mat = fm.clone(); mat.side = THREE.FrontSide; const prevC = fm.onBeforeCompile;
  if (E.flat) { const c = D.flatUV && texColor(fm.map, D.flatUV); mat.map = null; mat.color = (c || new THREE.Color(0xc98a45)).multiplyScalar(0.94); } // pelaje con manchas: un solo tono, el de al lado del ojo
  mat.onBeforeCompile = (sh, r) => { if (prevC) prevC(sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec3 aLid;\nvarying vec3 vLid;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLid = aLid;');
    sh.fragmentShader = 'uniform float uC;\nvarying vec3 vLid;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float nx = vLid.x, e = vLid.z; if (e > 1.0) discard;
        float edge = uC * (1.0 + 0.22 * (1.0 - nx * nx)); // el borde del párpado baja curvo (más abajo en el centro)
        if (vLid.y > edge) discard;
        float lash = smoothstep(edge - 0.16, edge - 0.02, vLid.y) * smoothstep(0.05, 0.3, uC); // pestañas: una línea oscura en el borde
        float sh = smoothstep(0.55, 1.0, e) * 0.25; // un poco de sombra hacia los costados, como un párpado redondo
        diffuseColor.rgb *= (1.0 - 0.78 * lash) * (1.0 - sh) * 0.96; }`); };
  mat.customProgramCacheKey = () => 'lid1';
  for (const A of D.eyes) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A.P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(A.UV, 2)); g.setAttribute('aLid', new THREE.BufferAttribute(A.L, 3)); g.setAttribute('normal', new THREE.BufferAttribute(A.N, 3));
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = false; m.userData.lid = true; root.add(m); head.attach(m); lids.push(m);
  }
  if (lids.length) lids.U = U;
  return lids.length ? lids : null;
}
function measureLids(root, model, E, k) {
  const reg = faceRegion(root, model, E, k), rc = new THREE.Raycaster(), D = { mesh: null, flatUV: null, eyes: [] };
  const hit = (x, y) => { rc.set(new THREE.Vector3(x, y, -5), new THREE.Vector3(0, 0, 1)); const h = rc.intersectObjects(reg, false)[0]; return h || null; };
  for (const [ex, ey, rx0, ry0] of E.e) {
    const cx = ex * k, cy = ey * k, rx = rx0 * k * (E.screen ? 1.25 : 1.12), ry = ry0 * k * (E.screen ? 1.45 : 1.15), h0 = hit(cx, cy); if (!h0) continue;
    if (!D.mesh) { D.mesh = h0.object.name; if (E.flat) { const p = hit(cx + Math.sign(cx) * rx * E.flat[0], cy + ry * E.flat[1]); D.flatUV = p && p.uv ? p.uv.clone() : null; } }
    // malla pegada a la cara: cada punto toma la profundidad de la cara y la textura de la piel justo encima del ojo
    const NX = 26, NY = 18, pos = [], uv = [], lid = [], idx = [], src = (x, y) => hit(x, y);
    const up = window.__lidUp != null ? window.__lidUp : ry * (E.src ?? 2.05); // de dónde se copia la piel: arriba del ojo (o la mejilla, si arriba hay cejas, pelo o casco)
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const nx = i / NX * 2 - 1, ny = j / NY, x = cx + nx * rx, y = cy + ry - ny * 2 * ry, d = hit(x, y) || h0, sk = src(x, y + up) || d;
      const ey = (y - cy) / ry; pos.push(x, y, d.point.z - 0.0035); uv.push(sk.uv ? sk.uv.x : 0, sk.uv ? sk.uv.y : 0); lid.push(nx, ny, Math.sqrt(nx * nx + ey * ey));
      if (i < NX && j < NY) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, dd = c + 1; idx.push(a, b, c, b, dd, c); }
    }
    // triángulo por triángulo: si cruza una costura de la textura (sus puntos caen en zonas lejanas del dibujo), toma un solo color y no dibuja una raya
    const gi = new THREE.BufferGeometry(); gi.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gi.setIndex(idx); gi.computeVertexNormals(); const NN = gi.attributes.normal.array; // normales suaves (de la malla unida)
    const P2 = [], UV2 = [], L2 = [], N2 = [];
    for (let t = 0; t < idx.length; t += 3) { const v = [idx[t], idx[t + 1], idx[t + 2]]; let far = false;
      for (let a = 0; a < 3 && !far; a++) for (let b = a + 1; b < 3; b++) if (Math.hypot(uv[v[a] * 2] - uv[v[b] * 2], uv[v[a] * 2 + 1] - uv[v[b] * 2 + 1]) > 0.03) { far = true; break; }
      for (const q of v) { P2.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]); const u = far ? v[0] : q; UV2.push(uv[u * 2], uv[u * 2 + 1]); L2.push(lid[q * 3], lid[q * 3 + 1], lid[q * 3 + 2]); N2.push(NN[q * 3], NN[q * 3 + 1], NN[q * 3 + 2]); } }
    D.eyes.push({ P: new Float32Array(P2), UV: new Float32Array(UV2), L: new Float32Array(L2), N: (() => { const n = new Float32Array(N2); for (let q = 0; q < n.length; q += 3) if (n[q + 2] > 0) { n[q] = -n[q]; n[q + 1] = -n[q + 1]; n[q + 2] = -n[q + 2]; } return n; })() }); // normales hacia afuera de la cara (-z)
  }
  for (const m of reg) m.geometry.dispose();
  return D;
}
// parpadeo natural: cada 2,5 a 5,5 s, a veces doble
export function blinkTick(ch, dt, force = null) {
  const L = ch && ch.lids; if (!L) return; const B = ch.blink || (ch.blink = { t: 0, next: 1 + Math.random() * 3, dbl: false });
  B.next -= dt; if (B.next <= 0 && B.t <= 0) { B.t = 0.0001; }
  let c = 0; if (B.t > 0) { B.t += dt; const T = B.t; c = T < 0.06 ? T / 0.06 : T < 0.1 ? 1 : T < 0.18 ? 1 - (T - 0.1) / 0.08 : 0;
    if (T >= 0.18) { B.t = 0; if (!B.dbl && Math.random() < 0.18) { B.dbl = true; B.next = 0.12; } else { B.dbl = false; B.next = 2.5 + Math.random() * 3; } } }
  if (force != null) c = force;
  if (L.U) L.U.uC.value = c; // el párpado siempre está «puesto» (con el corte en 0 no se ve nada): así el teléfono lo prepara al empezar y no se traba en el primer parpadeo
}
let texCache = new WeakMap();
export function createCharacter(lib, lookName) {
  texCache = new WeakMap(); // texturas teñidas compartidas entre las partes de este personaje
  const look = typeof lookName === 'object' ? lookName : (LOOKS[lookName] || LOOKS.lia);
  // en la versión HD, los modelos que ya tienen versión generada con Artlist se reemplazan (con todas sus variantes de color)
  let modelId = (lib.swap && lib.swap[look.model] && !look.noSwap) ? lib.swap[look.model] : look.model;
  if (!lib.models[modelId] && look.fallback) modelId = (lib.swap && lib.swap[look.fallback]) || look.fallback; // su modelo todavía no bajó
  const model = SkeletonUtils.clone(lib.models[modelId]);
  const recol = (modelId !== look.model && look.recolorHD !== undefined) ? look.recolorHD : look.recolor; // la textura HD tiene otra paleta
  model.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = false;
      o.frustumCulled = false; // los huesos mueven la malla fuera de su caja original
      if (recol && recol.length) {
        // reglas por parte: el pelo solo en la cabeza, la piel en cabeza y brazos (evita teñir el cuero del mismo tono)
        const rules = recol.filter(r => !r.parts || r.parts.some(p => (o.name || '').includes(p)));
        if (rules.length && o.material.map) {
          const key = JSON.stringify(rules);
          texCache.set(o.material.map, texCache.get(o.material.map) || new Map());
          const m = texCache.get(o.material.map);
          if (!m.has(key)) m.set(key, recolor(o.material.map, rules));
          o.material = o.material.clone(); o.material.map = m.get(key);
        }
      }
      if (!o.material.userData.rim) { if (!(recol && recol.length)) o.material = o.material.clone(); o.material.userData.rim = true; o.material.onBeforeCompile = rimLight; o.material.customProgramCacheKey = rimKey; }
    }
  });
  const root = new THREE.Group();          // posición y orientación en el mundo
  root.userData.charRoot = true;
  const pivot = new THREE.Group();         // inclinaciones y voltereta, pivote en la cadera
  const HIP = (lib.models[modelId].userData.hipsY ? lib.models[modelId].userData.hipsY * 1.1 : 0.42) * look.scale; // pivote a la altura de la cadera de cada modelo (la voltereta gira sobre el centro del cuerpo)
  pivot.position.y = HIP; root.add(pivot);
  model.position.y = -HIP; model.scale.setScalar(look.scale); model.rotation.y = Math.PI; pivot.add(model); // los modelos miran a +z; el juego usa -z

  const bones = { hips: findBone(model, 'hips'), spine: findBone(model, 'spine'), chest: findBone(model, 'chest'), head: findBone(model, 'head') };
  if (look.hat === 'captain' && bones.head) {
    // se coloca en el espacio del modelo y luego se cuelga del hueso conservando la posición (el hueso tiene otra escala)
    const hat = captainHat();
    model.add(hat); hat.position.set(0, 1.64, -0.02); hat.rotation.x = -0.08; hat.scale.setScalar(1.3);
    model.updateMatrixWorld(true);
    bones.head.attach(hat);
    hat.position.set(0, 0.78, -0.02); hat.rotation.set(-0.12, 0, 0); hat.scale.setScalar(1.75); // ajustado mirándolo en una GPU real: encima del pelo, sin tapar los ojos
    if (lib.genClips && lib.genClips[modelId]) { hat.position.set(0, 0.46, -0.02); hat.scale.setScalar(1.1); } // cabeza del modelo HD (más chica)
  }

  let lids = null; try { lids = addLids(root, model, bones.head, EYES[modelId], look.scale, lib.models[modelId], modelId); } catch (e) { lids = null; window.__lidErr = String(e && e.stack || e).slice(0, 300); }
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const [name, clip] of Object.entries(lib.genClips && lib.genClips[modelId] ? lib.genClips[modelId] : lib.clips)) {
    const a = mixer.clipAction(clip);
    a.enabled = true; a.setEffectiveWeight(0);
    actions[name] = a;
  }
  return { root, pivot, model, mixer, actions, bones, modelId, lids, scale: look.scale, HIP, hd: !!(lib.genClips && lib.genClips[modelId]) };
}

function captainHat() {
  const g = new THREE.Group();
  const navy = new THREE.MeshStandardMaterial({ color: 0x1f2f4f, roughness: 0.7 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.8 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 0.5, roughness: 0.4 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(0.36, 0.34, 0.2, 20), white, 0, 0.1, 0);
  add(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 20), navy, 0, 0.21, 0);
  add(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 20), navy, 0, 0.0, 0);
  const visor = add(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20, 1, false, -Math.PI / 2, Math.PI), navy, 0, -0.03, 0.12); // visera hacia +z (el frente del modelo)
  visor.rotation.x = 0.25;
  add(new THREE.BoxGeometry(0.14, 0.08, 0.02), gold, 0, 0.1, 0.355);
  return g;
}

// ---------------------------------------------------------------------------------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const smooth01 = t => t * t * (3 - 2 * t);
const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);

// Mezclador: pesos suaves por acción + acciones de una sola vez (recoger, celebrar, aterrizar...).
class Blender {
  constructor(ch) {
    this.ch = ch; this.w = {}; this.oneShot = null;
    for (const a of Object.values(ch.actions)) a.play();
  }
  // targets: { nombreAcción: peso }
  apply(dt, targets, k = 12) {
    const os = this.oneShot;
    let osW = 0;
    if (os) {
      os.t += dt * os.speed;
      const a = this.ch.actions[os.name];
      const end = os.dur;
      const fadeIn = clamp(os.t / os.fadeIn, 0, 1), fadeOut = clamp((end - os.t) / os.fadeOut, 0, 1);
      osW = Math.min(fadeIn, fadeOut) * os.strength;
      a.time = Math.min(os.start + os.t, a.getClip().duration - 1e-3);
      a.setEffectiveWeight(osW);
      if (os.t >= end) { a.setEffectiveWeight(0); this.oneShot = null; osW = 0; }
    }
    for (const [name, a] of Object.entries(this.ch.actions)) {
      if (os && name === os.name) continue;
      const t = (targets[name] || 0) * (1 - osW);
      const cur = this.w[name] || 0;
      const nw = cur + (t - cur) * damp(k, dt);
      this.w[name] = nw < 1e-3 && t === 0 ? 0 : nw;
      a.setEffectiveWeight(this.w[name]);
    }
  }
  play(name, { speed = 1, start = 0, end = null, fadeIn = 0.12, fadeOut = 0.2, strength = 1 } = {}) {
    const a = this.ch.actions[name]; if (!a) return;
    if (this.oneShot && this.oneShot.name !== name) this.ch.actions[this.oneShot.name].setEffectiveWeight(0);
    a.timeScale = 0; // la controlamos a mano
    const dur = (end ?? a.getClip().duration) - start;
    this.oneShot = { name, t: 0, start, dur, speed, fadeIn, fadeOut, strength };
  }
  get busy() { return !!this.oneShot; }
}

// ---------------------------------------------------------------------------------
// Lía: caminar/correr sincronizados, salto, caída, aterrizaje, voltereta, mirada e inclinaciones.
export class HeroModelAnimator {
  constructor(ch) {
    this.ch = ch; this.b = new Blender(ch);
    this.phase = 0; this.t = 0; this.prevSin = 0;
    this.runW = 0; this.moveW = 0; this.air = 0; this.airTime = 0;
    this.flip = -1; this.lean = 0; this.turnLean = 0; this.prevFacing = 0;
    this.prevVel = new THREE.Vector3(); this._v = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._q2 = new THREE.Quaternion();
    this.look = { yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, t: 2 };
    this.lockedT = 0;
    for (const n of ['Walking_A', 'Running_B', 'Running_A', 'Idle', 'Jump_Idle']) if (ch.actions[n]) ch.actions[n].timeScale = 0;
  }
  // gesto puntual: 'PickUp', 'Interact', 'Cheer', 'Use_Item'
  gesture(name, opts) { this.b.play(name, opts); }

  update(dt, c) {
    const A = this.ch.actions, ev = { footstep: false, run: false, skid: false };
    this.t += dt;
    const sp = Math.hypot(c.vel.x, c.vel.z);
    this.airTime = c.grounded ? 0 : this.airTime + dt;
    const inAir = this.airTime > 0.06;

    this.moveW += (clamp(sp / 1.2, 0, 1) - this.moveW) * damp(10, dt);
    this.runW += (clamp((sp - 3.0) / 2.4, 0, 1) - this.runW) * damp(7, dt);
    this.air += ((inAir ? 1 : 0) - this.air) * damp(inAir ? 18 : 25, dt);

    // fase común de caminar y correr (misma duración de ciclo): avanza con la velocidad
    const cadence = sp < 0.05 ? 0 : 0.85 + sp * 0.22;
    if (c.grounded) this.phase = (this.phase + dt * cadence) % 1;
    const walk = A.Walking_A, run = A.Running_B, idle = A.Idle, jumpIdle = A.Jump_Idle;
    walk.time = this.phase * walk.getClip().duration;
    run.time = this.phase * run.getClip().duration;
    idle.time = (this.t * 0.9) % idle.getClip().duration;
    jumpIdle.time = (this.t) % jumpIdle.getClip().duration;
    const s = Math.sin(this.phase * TAU * 2);
    if (c.grounded && this.moveW > 0.4 && Math.sign(s) !== Math.sign(this.prevSin) && this.prevSin !== 0) { ev.footstep = true; ev.run = this.runW > 0.5; }
    this.prevSin = s;

    const g = 1 - this.air;
    // encogerse durante la voltereta del doble salto (y estirarse al final)
    const tk = this.flip >= 0 ? Math.pow(Math.sin(Math.PI * Math.min(1, this.flip * 1.15)), 0.6) * 0.9 : 0;
    this.tuck = (this.tuck || 0) + (tk - (this.tuck || 0)) * damp(20, dt);
    if (A.Sit_Floor_Idle) A.Sit_Floor_Idle.time = 0.2;
    if (this.tuck > 0.01 && A.Jump_Land && !(this.b.oneShot && this.b.oneShot.name === 'Jump_Land')) A.Jump_Land.time = 0.12;
    // escudo: mantiene la pose de bloqueo mientras se protege
    this.shieldW = (this.shieldW || 0) + ((c.shielding ? 1 : 0) - (this.shieldW || 0)) * damp(14, dt);
    const sw = this.shieldW, block = A.Block;
    if (block) block.time = block.getClip().duration * 0.42;
    // planeador y garfio: brazos en alto sujetando el armazón o la cuerda
    this.armsUp = (this.armsUp || 0) + (((c.gliding || c.grappling) ? 1 : 0) - (this.armsUp || 0)) * damp(10, dt);
    const raise = A.Spellcast_Raise, au = this.armsUp;
    if (raise && au > 0.01) raise.time = raise.getClip().duration * 0.55 + Math.sin(this.t * 3) * 0.04;
    // antes de tener el bastón, Lía usa el reposo sin arma
    const unarmed = c.canFight === false && A.Unarmed_Idle ? 1 : 0;
    if (A.Unarmed_Idle) A.Unarmed_Idle.time = (this.t * 0.9) % A.Unarmed_Idle.getClip().duration;
    const idleW = g * (1 - this.moveW) * (1 - sw);
    this.b.apply(dt, {
      Idle: idleW * (1 - unarmed),
      Unarmed_Idle: idleW * unarmed,
      Walking_A: g * this.moveW * (1 - this.runW) * (1 - sw * 0.6),
      Running_B: g * this.moveW * this.runW * (1 - sw),
      Jump_Idle: this.air * (1 - au * 0.7) * (1 - this.tuck),
      Sit_Floor_Idle: this.tuck * 0.55, // voltereta: rodillas al pecho (piernas al frente + agachada)
      ...(this.tuck > 0.01 && !(this.b.oneShot && this.b.oneShot.name === 'Jump_Land') ? { Jump_Land: this.tuck * 0.6 } : {}),
      Spellcast_Raise: au * Math.max(this.air, 0.3) * 0.85,
      Block: g * sw,
    }, 14);

    // gestos de espera: si Lía se queda quieta un rato, mira algo o se acomoda
    if (c.grounded && sp < 0.1 && !c.busy && !c.shielding && !c.lookAt) this.idleT = (this.idleT || 0) + dt; else this.idleT = 0;
    if (this.idleT > 7 && !this.b.busy) {
      this.idleT = -Math.random() * 4;
      this.b.play(Math.random() < 0.5 ? 'Use_Item' : 'Interact', { speed: 0.9, fadeIn: 0.35, fadeOut: 0.45, strength: 0.65 });
    }

    // eventos de salto / aterrizaje
    if (c.landed) {
      const hard = clamp(c.landSpeed / 20, 0.3, 1);
      this.b.play('Jump_Land', { speed: lerp(1.9, 1.3, hard), start: 0.05, fadeIn: 0.03, fadeOut: 0.22, strength: lerp(0.9, 0.35, this.moveW) * (0.6 + hard * 0.4) });
    }
    if (c.jumped && !this.b.busy) this.b.play('Jump_Start', { speed: 2.4, start: 0.3, fadeIn: 0.02, fadeOut: 0.1, strength: 0.8 });

    restorePose(this.ch);
    this.ch.mixer.update(0.0001); // aplica los pesos y tiempos fijados a mano
    relaxArms(this.ch);
    savePose(this.ch);

    // derrape
    const inLen = Math.hypot(c.input.x, c.input.z);
    const skid = c.grounded && sp > 4 && inLen > 0.5 && (c.input.x * c.vel.x + c.input.z * c.vel.z) / (sp * inLen) < -0.35;
    if (skid) ev.skid = true;

    // inclinaciones (pivote en la cadera)
    const acc = this._v.copy(c.vel).sub(this.prevVel).divideScalar(Math.max(dt, 1e-4));
    this.prevVel.copy(c.vel);
    const fwdAcc = -(acc.x * Math.sin(c.facing) + acc.z * Math.cos(c.facing));
    const turnRate = angDiff(c.facing, this.prevFacing) / Math.max(dt, 1e-4); this.prevFacing = c.facing;
    this.lean += ((skid ? -0.35 : clamp(fwdAcc * 0.01, -0.15, 0.18)) * (c.grounded ? 1 : 0.3) + (c.grounded ? this.runW * 0.08 : 0) - this.lean) * damp(7, dt);
    this.turnLean += (clamp(-turnRate * 0.05 * clamp(sp / 6, 0, 1), -0.35, 0.35) - this.turnLean) * damp(8, dt);

    // voltereta del doble salto
    if (c.doubleJumped) this.flip = 0;
    let flipA = 0;
    if (this.flip >= 0) {
      this.flip += dt / 0.52;
      if (this.flip >= 1 || c.grounded) this.flip = -1; else flipA = -TAU * smooth01(this.flip);
    }
    const P = this.ch.pivot;
    P.rotation.x = flipA + this.lean;
    P.rotation.z = this.turnLean * (c.grounded ? 1 : 0.4);

    // mirada: gira la cabeza (y un poco el pecho) hacia el objetivo
    const L = this.look;
    if (c.lookAt && this.ch.bones.head) {
      const hp = this.ch.bones.head.getWorldPosition(this._v);
      const dx = c.lookAt.x - hp.x, dy = c.lookAt.y - hp.y, dz = c.lookAt.z - hp.z;
      const rel = angDiff(Math.atan2(-dx, -dz), c.facing);
      L.tyaw = Math.abs(rel) < 2.1 ? clamp(rel, -1.0, 1.0) : 0;
      L.tpitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.45, 0.35);
      L.t = 2;
    } else {
      L.t -= dt;
      if (L.t <= 0) {
        const idle = this.moveW < 0.3;
        L.tyaw = idle && Math.random() < 0.65 ? (Math.random() * 2 - 1) * 0.7 : 0;
        L.tpitch = idle ? Math.random() * 0.2 - 0.05 : 0;
        L.t = 2 + Math.random() * 3.5;
      }
      if (this.moveW > 0.5) { L.tyaw *= 0.9; L.tpitch *= 0.9; }
    }
    if (this.flip >= 0) { L.tyaw = 0; L.tpitch = 0; }
    L.yaw += (L.tyaw - L.yaw) * damp(5, dt);
    L.pitch += (L.tpitch - L.pitch) * damp(5, dt);
    turnBone(this.ch.bones.head, L.yaw * 0.75, L.pitch * 0.7, this._q, this._q2);
    turnBone(this.ch.bones.chest, L.yaw * 0.25, 0, this._q, this._q2);
    return ev;
  }
}

// La mezcladora de Three.js solo escribe un hueso cuando su valor animado cambia. Como la cabeza
// y el pecho se giran a mano después, hay que devolverlos a la pose animada antes de cada mezcla:
// si no, el giro se acumula fotograma a fotograma y la cabeza da vueltas o se cae.
// Los modelos generados heredan las animaciones de KayKit, que corren con los brazos muy abiertos (sus cuerpos son anchos).
// Aquí se bajan los brazos hacia el cuerpo, girándolos sobre el eje frontal del personaje: corren y esperan con naturalidad.
const _aq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _mq = new THREE.Quaternion(), _ax = new THREE.Vector3();
export function relaxArms(ch, amount = 0.64) {
  if (typeof window !== 'undefined' && window.__relax != null) amount = window.__relax;
  const m = ch.model; if (!m || !m.userData.hipsY) return;
  if (!ch._arms) ch._arms = [['upperarml', -1], ['upperarmr', 1]].map(([n, sg]) => [findBone(m, n), sg]).filter(a => a[0]);
  if (!ch._arms.length) return;
  m.getWorldQuaternion(_mq); _ax.set(0, 0, 1).applyQuaternion(_mq);
  for (const [b, sg] of ch._arms) {
    b.parent.getWorldQuaternion(_pq);
    _aq.setFromAxisAngle(_ax, sg * amount);
    // local' = padre⁻¹ · R · padre · local
    b.quaternion.premultiply(_pq).premultiply(_aq).premultiply(_pq.invert());
  }
}
export function restorePose(ch) { for (const b of [ch.bones.head, ch.bones.chest]) if (b && b.userData.baseQ) b.quaternion.copy(b.userData.baseQ); }
export function savePose(ch) { for (const b of [ch.bones.head, ch.bones.chest]) if (b) (b.userData.baseQ || (b.userData.baseQ = new THREE.Quaternion())).copy(b.quaternion); }

// Gira un hueso en el espacio del mundo (yaw sobre el eje vertical, pitch sobre el eje lateral del personaje)
function turnBone(bone, yaw, pitch, q, q2) {
  if (!bone || (Math.abs(yaw) < 1e-4 && Math.abs(pitch) < 1e-4)) return;
  const parent = bone.parent;
  parent.updateWorldMatrix(true, false);
  const pq = parent.getWorldQuaternion(q2);
  const bw = q.copy(pq).multiply(bone.quaternion);          // rotación del hueso en el mundo
  const charQ = bone.parent.parent ? getRootQuat(bone) : new THREE.Quaternion();
  const side = new THREE.Vector3(1, 0, 0).applyQuaternion(charQ);
  const rot = new THREE.Quaternion().setFromAxisAngle(UP, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(side, pitch));
  bw.premultiply(rot);
  bone.quaternion.copy(pq.invert().multiply(bw));
}
const _rq = new THREE.Quaternion();
function getRootQuat(bone) {
  let o = bone; while (o.parent && !o.userData.charRoot) o = o.parent;
  return o.getWorldQuaternion(_rq);
}

// ---------------------------------------------------------------------------------
// Personajes del pueblo: reposo, miran a Lía, se giran al hablar y gesticulan.
export class NpcModelAnimator {
  constructor(ch, baseYaw, opts = {}) {
    this.ch = ch; this.b = new Blender(ch); this.t = Math.random() * 5;
    this.yaw = baseYaw; this.baseYaw = baseYaw; this.talking = false; this.wasTalking = false;
    this.lively = opts.style === 'lively';
    this.look = { yaw: 0, pitch: 0 };
    this._q = new THREE.Quaternion(); this._q2 = new THREE.Quaternion(); this.gestT = 0;
    ch.actions.Idle.timeScale = 0;
    ch.root.userData.charRoot = true;
  }
  update(dt, playerPos) {
    const ch = this.ch; this.t += dt;
    const wp = ch.root.position;
    const dx = playerPos.x - wp.x, dz = playerPos.z - wp.z, dist = Math.hypot(dx, dz);
    const toPlayer = Math.atan2(-dx, -dz);
    this.yaw += angDiff(this.talking ? toPlayer : this.baseYaw, this.yaw) * damp(this.talking ? 6 : 1.5, dt);
    ch.root.rotation.y = this.yaw;

    // saludo cuando Lía se acerca por primera vez en un rato
    this.greetCd = Math.max(0, (this.greetCd || 0) - dt);
    if (!this.talking && dist < 4.5 && !this.near && this.greetCd <= 0 && !this.b.busy) { this.b.play(this.lively ? 'Cheer' : 'Interact', { speed: 1.15, fadeIn: 0.2, fadeOut: 0.35, strength: 0.75 }); this.greetCd = 20; }
    this.near = dist < 6;
    if (this.talking && !this.wasTalking) { this.b.play(this.lively ? 'Cheer' : 'Interact', { speed: 1.1, fadeIn: 0.2, fadeOut: 0.35, strength: 0.9 }); this.gestT = 3 + Math.random() * 2; }
    if (this.talking) {
      this.gestT -= dt;
      if (this.gestT <= 0 && !this.b.busy) { this.b.play('Interact', { speed: 1, start: 0.1, fadeIn: 0.25, fadeOut: 0.4, strength: 0.6 }); this.gestT = 3.5 + Math.random() * 3; }
    }
    this.wasTalking = this.talking;

    ch.actions.Idle.time = (this.t * (this.lively ? 1.25 : 0.85)) % ch.actions.Idle.getClip().duration;
    this.b.apply(dt, { Idle: 1 }, 8);
    restorePose(ch);
    ch.mixer.update(0.0001);
    relaxArms(ch);
    savePose(ch);

    let tyaw = 0, tpitch = 0;
    if (dist < 7) {
      const rel = angDiff(toPlayer, this.yaw);
      if (Math.abs(rel) < 2) { tyaw = clamp(rel, -1, 1); tpitch = ch.scale < 0.9 ? 0.25 : -0.06; } // los niños miran hacia arriba
    }
    this.look.yaw += (tyaw - this.look.yaw) * damp(4, dt);
    this.look.pitch += (tpitch - this.look.pitch) * damp(4, dt);
    const nod = this.talking ? Math.sin(this.t * 5) * 0.05 : 0;
    turnBone(ch.bones.head, this.look.yaw * 0.75, this.look.pitch + nod, this._q, this._q2);
    turnBone(ch.bones.chest, this.look.yaw * 0.25, 0, this._q, this._q2);
  }
}
