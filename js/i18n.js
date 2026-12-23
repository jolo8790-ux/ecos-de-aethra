// Idioma de Kart Destruction: el juego está escrito en español y aquí se traduce al vuelo lo que se ve
// (textos de la página, lo que se dibuja en lienzos y los avisos), sin tocar el resto del código.
// Idioma: el elegido en Ajustes / portada; si no, el del navegador (español → español, cualquier otro → inglés).
import { EXACT, TPL } from './i18n_en.js';

if (window.__cgBoot) await window.__cgBoot; // CrazyGames: esperar a saber el idioma del jugador (como mucho 3 s)
const KEY = 'kd_lang';
const q = /[?&]lang=(en|es)\b/.exec(location.search);
let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
export const LANG = (q && q[1]) || saved || (/^es\b/i.test(navigator.language || '') ? 'es' : 'en');
export function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); }
document.documentElement.lang = LANG;

const ord = n => { const v = +n % 100; return n + (v > 10 && v < 14 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[v % 10] || 'th'); };
const MAP = new Map(Object.entries(EXACT));
const RX = TPL.map(([es, en]) => {
  const raw = es.split('{x}'), ordi = []; // «{x}.º» → 1st, 2nd, 3rd…
  for (let i = 1; i < raw.length; i++) if (/^\.[ºª]/.test(raw[i])) { ordi[i - 1] = true; raw[i] = raw[i].slice(2); }
  const parts = raw.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return [new RegExp('^' + parts.map((p, i) => i && ordi[i - 1] ? '\\.[ºª]' + p : p).join('([\\s\\S]*?)') + '$'), en, ordi];
});
const cache = new Map(), OUT = new Set(Object.values(EXACT).map(v => v.replace(/\s+/g, ' ').trim())); // lo ya traducido no se vuelve a traducir
const ord0 = n => { const v = +n % 100; return n + (v > 10 && v < 14 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[v % 10] || 'th'); };
const fix = s => s.replace(/^\.[ºª](?=\/)/, '').replace(/(\d+)\.º/g, (m, n) => ord(n)).replace(/(\d+)\.ª/g, (m, n) => ord(n));

const SPANISH = /[áéíóúñ¿¡]|\b(de|la|el|los|las|con|para|tu|tus|que|sin|del|una|un|en|y|se|al|por|es|más)\b/i;
const grp = g => { const k = g.trim(); if (!k) return g; const t2 = MAP.get(k); if (t2 !== undefined) return g.replace(k, t2);
  { const t3 = MAP.get(k[0].toUpperCase() + k.slice(1)); if (t3 !== undefined && k[0] !== k[0].toUpperCase()) return g.replace(k, t3.toLowerCase()); } /* «pintura noche» → «paint night» */ const c = SPANISH.test(k) ? core(k, true) : k; return c == null ? null : g.replace(k, c); };
function core(s, inner) {
  const k = s.replace(/\s+/g, ' ');
  const e = MAP.get(k); if (e !== undefined) return e;
  for (const [rx, en, ordi] of RX) {
    const m = rx.exec(k); if (!m) continue;
    const gs = m.slice(1).map((g, i) => ordi[i] && /^\d+$/.test(g) ? ord(g) : grp(g)); if (gs.some(g => g == null)) continue; // un hueco con texto en español sin traducir: no es esta plantilla
    let i = 0; return en.replace(/\{x\}/g, () => gs[i++] || '');
  }
  const lead = /^([^\wÁÉÍÓÚÑáéíóúñ¿¡«(]+)([\s\S]+)$/.exec(k); // emoji o símbolo delante
  if (lead) { const c = core(lead[2], true); if (c != null) return lead[1] + c; }
  for (const sep of [' → ', ' · ', ' | ']) if (k.includes(sep)) { const ps = k.split(sep).map(p => { const c = p.trim() ? core(p.trim(), true) : p; return c == null ? (SPANISH.test(p) ? null : p) : c; }); if (!ps.some(p => p == null)) return ps.join(sep); }
  const tp = /^([\s\S]+?)(\s*[.,:;!·]+)$/.exec(k); // con un punto o coma al final
  if (tp) { const c = core(tp[1], true); if (c != null) return c + tp[2]; }
  const ss = k.split(/(?<=[.!?)])\s+(?=[A-ZÁÉÍÓÚÑ¡¿(])/); // varias oraciones juntas
  if (ss.length > 1) { const ps = ss.map(p => core(p, true) ?? (SPANISH.test(p) ? null : p)); if (!ps.some(p => p == null)) return ps.join(' '); }
  return null;
}
export function t(s) {
  if (LANG !== 'en' || typeof s !== 'string' || !/[A-Za-zÁÉÍÓÚÑáéíóúñ¿¡º]/.test(s)) return s;
  let r = cache.get(s); if (r !== undefined) return r;
  const nk = s.replace(/\s+/g, ' ').trim(); if (OUT.has(nk)) return s;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  const c = core(m[2]);
  r = c == null ? fix(s) : m[1] + fix(c) + m[3];
  if (cache.size > 5000) cache.clear();
  cache.set(s, r); if (r !== s) { OUT.add(r.replace(/\s+/g, ' ').trim()); cache.set(r, r); } return r;
}

if (LANG === 'en') {
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT']);
  const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
  const doText = n => { const p = n.parentNode; if (!p || SKIP.has(p.nodeName) || (p.closest && p.closest('[data-noi18n]'))) return; const v = n.data, r = t(v); if (r !== v) n.data = r; };
  const doAttrs = el => { for (const a of ATTR) { const v = el.getAttribute && el.getAttribute(a); if (v) { const r = t(v); if (r !== v) el.setAttribute(a, r); } } };
  const walk = root => {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP.has(root.nodeName)) return;
    doAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  };
  const go = () => {
    walk(document.body);
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName); if (v) { const r = t(v); if (r !== v) m.target.setAttribute(m.attributeName, r); } }
        else for (const n of m.addedNodes) walk(n);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  };
  if (document.body) go(); else addEventListener('DOMContentLoaded', go);
  // lo que se dibuja en lienzos (letreros de pista, video de la mejor jugada…)
  const C2 = CanvasRenderingContext2D.prototype;
  for (const f of ['fillText', 'strokeText', 'measureText']) { const o = C2[f]; C2[f] = function (s, ...a) { return o.call(this, t(s), ...a); }; }
  // avisos del navegador y compartir
  for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f]; if (o) window[f] = (s, ...a) => o.call(window, t(String(s ?? '')), ...a); }
  if (navigator.share) { const o = navigator.share.bind(navigator); navigator.share = d => o(d ? { ...d, title: d.title && t(d.title), text: d.text && t(d.text) } : d); }
}
