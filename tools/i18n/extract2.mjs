import fs from 'fs'; import * as acorn from 'acorn'; import * as walk from 'acorn-walk'; import { parseFragment } from 'parse5';
const files = process.argv.slice(2); const keys = new Map();
const norm = s => s.replace(/\s+/g, ' ').trim();
const looksText = s => { s = norm(s); if (s.length < 2) return false; if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ¿¡]{2}/.test(s)) return false;
  if (/^[\w.\-/#:?=&%]+$/.test(s) && !/^[A-ZÁÉÍÓÚÑ¡¿][a-záéíóúñ]+[!.]?$/.test(s) && !/[áéíóúñ¿¡]/.test(s)) return false; // ids, rutas, clases
  if (/^(rgba?|#|url\(|var\(|translate|scale|rotate|cubic|linear|calc)/.test(s)) return false;
  if (/[{};]\s*$/.test(s) && /:/.test(s)) return false; // css
  if (/^[a-z]+(\s[a-z-]+)+$/.test(s) && !/[áéíóúñ]/.test(s) && !/\b(de|la|el|y|con|tu|en|los|las|del|al|un|una|que|sin|para|por|se|más)\b/.test(s)) return false; // listas de clases
  return true; };
const addText = (t, where) => { for (const piece of t.split(/\u0001/).length ? [t] : []) {
  const k = norm(piece); if (looksText(k)) { if (!keys.has(k)) keys.set(k, where); } } };
const fromHtmlish = (s, where) => {
  if (/<[a-z]/i.test(s)) { const frag = parseFragment(s); const visit = n => { if (n.nodeName === '#text') addText(n.value, where); for (const a of (n.attrs || [])) if (['title', 'placeholder', 'aria-label', 'alt'].includes(a.name)) addText(a.value, where); (n.childNodes || []).forEach(visit); }; visit(frag); }
  else addText(s, where);
};
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  if (f.endsWith('.html')) { fromHtmlish(src.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, ''), f); continue; }
  let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' }); } catch (e) { console.error('parse', f, e.message); continue; }
  walk.full(ast, n => {
    if (n.type === 'Literal' && typeof n.value === 'string') fromHtmlish(n.value, f);
    if (n.type === 'TemplateLiteral') fromHtmlish(n.quasis.map(q => q.value.cooked).join('\u0002'), f);
  });
}
// \u0002 = hueco ${...}
const out = [...keys.entries()].map(([k, f]) => [k.replace(/\u0002/g, '{x}'), f]);
const by = {}; for (const [, f] of out) by[f] = (by[f] || 0) + 1; console.log(by, out.length);
fs.writeFileSync('keys.json', JSON.stringify(out));
