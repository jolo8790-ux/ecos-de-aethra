// Comunidades: grupos de jugadores con nombre, lema y escudo propio. Los puntos de la comunidad son la suma de los
// puntos de la clasificación general de la semana de todos sus miembros (máximo 30 por comunidad).
import { P as ICONS } from './icons.js';

export const ESC_COLORS = ['#e8483c', '#ff8a2a', '#ffd24a', '#7ad04a', '#2ab08a', '#2ad0e0', '#3a7aff', '#7a4aff', '#d84ab8', '#f4f2ee', '#3a3a4a', '#8a5a32'];
export const ESC_EMBLEMS = [['estrella', 'estrella'], ['corona', 'corona'], ['rayo', 'rayo'], ['llama', 'fuego'], ['escudo', 'escudo'], ['espada', 'espada'], ['ancla', 'ancla'], ['hoja', 'hoja'],
  ['copo', 'hielo'], ['luna', 'luna'], ['sol', 'sol'], ['calavera', 'fantasma'], ['corazon', 'corazon'], ['dragon', 'volcan'], ['rueda', 'rueda'], ['bandera', 'meta']];
export const ESC_SHAPES = ['Clásico', 'Redondo', 'Cometa', 'Estandarte', 'Hexágono'];
export const ESC_PATTERNS = ['Liso', 'Partido', 'Cortado', 'Cheurón', 'Banda', 'Cuartelado'];
export const COM_COST = 2000; // Ecos para fundar una comunidad (unirse es gratis)

const SHAPE = [
  'M50 4 L92 14 L92 52 C92 80 70 98 50 108 C30 98 8 80 8 52 L8 14 Z',
  'M50 6 A48 48 0 1 1 49.9 6 Z',
  'M50 2 L94 30 L50 110 L6 30 Z',
  'M10 4 H90 V82 L50 106 L10 82 Z',
  'M50 4 L92 28 V80 L50 106 L8 80 V28 Z',
];
// el escudo dibujado (SVG): forma, dos colores con un diseño, y el emblema en el centro
export function escudoSVG(e = {}, size = 64) {
  const f = SHAPE[e.f | 0] || SHAPE[0], c1 = e.c1 || '#3a7aff', c2 = e.c2 || '#ffd24a', c3 = e.c3 || '#f4f2ee', id = 'e' + Math.random().toString(36).slice(2, 8);
  const pat = [
    '', `<rect x="50" y="0" width="50" height="112" fill="${c2}"/>`, `<rect x="0" y="56" width="100" height="56" fill="${c2}"/>`,
    `<path d="M0 70 L50 34 L100 70 V112 H0 Z" fill="${c2}"/>`, `<path d="M-10 20 L20 -10 L110 80 L80 110 Z" fill="${c2}"/>`,
    `<rect x="50" y="0" width="50" height="56" fill="${c2}"/><rect x="0" y="56" width="50" height="56" fill="${c2}"/>`][e.p | 0] || '';
  const em = (ESC_EMBLEMS.find(x => x[0] === e.e) || ESC_EMBLEMS[0])[1], path = ICONS[em] || '';
  return `<svg class="escudo" viewBox="0 0 100 112" width="${size}" height="${Math.round(size * 1.12)}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${f}"/></clipPath>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs>
    <g clip-path="url(#${id})"><rect width="100" height="112" fill="${c1}"/>${pat}<rect width="100" height="112" fill="url(#${id}g)"/></g>
    <path d="${f}" fill="none" stroke="#ffd98a" stroke-width="5"/><path d="${f}" fill="none" stroke="#5a3a12" stroke-width="1.5" opacity=".6"/>
    <g transform="translate(26 30) scale(2)" fill="none" stroke="#1a1a26" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity=".55">${path}</g>
    <g transform="translate(26 30) scale(2)" fill="none" stroke="${c3}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:${c3}">${path.replace(/class="d"/g, `fill="${c3}" opacity=".35" stroke="none"`)}</g></svg>`;
}
export const randomEscudo = () => { const r = a => a[Math.floor(Math.random() * a.length)]; return { f: Math.floor(Math.random() * 5), p: Math.floor(Math.random() * 6), e: r(ESC_EMBLEMS)[0], c1: r(ESC_COLORS), c2: r(ESC_COLORS), c3: '#f4f2ee' }; };
