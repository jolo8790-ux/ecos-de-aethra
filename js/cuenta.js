// Cuenta del jugador en el servidor: guarda sus trofeos, sus logros (la partida) y resuelve los desafíos.
// No hay contraseña: cada navegador tiene una llave secreta de 16 letras, que también es el «código de jugador»
// para recuperar la cuenta en otro dispositivo. Si el servidor no responde, el juego sigue con lo guardado aquí.
import { SERVER } from './net.js';

const BASE = SERVER.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
const K_TOK = 'aethra_tok', K_ID = 'aethra_pid';
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };

export const Cuenta = { tok: ls(K_TOK), id: ls(K_ID), ok: false, nombre: null, err: null, guardado: 0 };
export const codeOf = tok => String(tok || '').match(/.{1,4}/g)?.join('-') || '';

async function post(p, d, ms = 9000) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(BASE + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d), signal: ctl.signal });
    const j = await r.json().catch(() => ({ ok: false, error: 'respuesta' })); if (!r.ok && j.ok !== false) j.ok = false; return j;
  } catch (e) { return { ok: false, error: 'sin conexión', net: true }; } finally { clearTimeout(to); }
}
const withTok = (p, d = {}, ms) => post(p, { ...d, tok: Cuenta.tok }, ms);

// entra (o crea la cuenta la primera vez) y devuelve los trofeos del servidor; null si no se pudo
let busy = null;
export function conectar(nombre, localTrophies = []) {
  return busy || (busy = (async () => {
    try {
      if (!Cuenta.tok) { const n = await post('/cuenta/nueva', { nombre }); if (!n.ok) { Cuenta.ok = false; Cuenta.err = n.error; return null; } Cuenta.tok = n.tok; Cuenta.id = n.id; ls(K_TOK, n.tok); ls(K_ID, n.id); }
      let r = await withTok('/cuenta/entrar', { nombre });
      if (!r.ok) { Cuenta.ok = false; Cuenta.err = r.error; return null; }
      Cuenta.ok = true; Cuenta.id = r.id; ls(K_ID, r.id); Cuenta.nombre = r.nombre; Cuenta.guardado = r.guardado || 0; Cuenta.err = null;
      if (!r.migrado) { const L = localTrophies.filter(t => !t.srv).map(t => ({ k: t.k, m: t.m, d: t.d })); const m = await withTok('/cuenta/migrar', { trofeos: L }); if (m.ok) r.trofeos = m.trofeos; }
      return r.trofeos || [];
    } finally { busy = null; }
  })());
}
export async function recuperar(code) { // otro dispositivo: el código de jugador trae trofeos y partida
  const tok = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (tok.length !== 16) return { ok: false, error: 'El código tiene 16 letras y números' };
  const r = await post('/cuenta/entrar', { tok, conDatos: true });
  if (!r.ok) return r;
  Cuenta.tok = tok; Cuenta.id = r.id; Cuenta.ok = true; Cuenta.nombre = r.nombre; ls(K_TOK, tok); ls(K_ID, r.id);
  return r;
}
let lastSaved = '', saveT = 0;
export async function guardarDatos(save, force = false) { // copia de la partida (logros, progreso, taller…)
  if (!Cuenta.ok || !save) return false;
  const now = Date.now(); if (!force && now - saveT < 60000) return false;
  const s = JSON.stringify(save); if (s === lastSaved || s.length > 370000) return false;
  saveT = now; const r = await withTok('/cuenta/guardar', { datos: save }); if (r.ok) { lastSaved = s; Cuenta.guardado = r.guardado; } return r.ok;
}
export const copaInicio = cup => Cuenta.ok ? withTok('/copa/inicio', { cup }) : Promise.resolve({ ok: false });
export const copaFin = (ticket, puesto) => withTok('/copa/fin', { ticket, puesto });
export const apuestaEntrar = (ep, u, n) => withTok('/apuesta/entrar', { ep, u, n });
export const apuestaFin = (ep, gana) => withTok('/apuesta/fin', { ep, gana });
export const apuestaEstado = ep => withTok('/apuesta/estado', { ep });
// los trofeos del servidor, en el formato de la partida
export const fromServer = L => (L || []).map(t => ({ u: t.u, k: t.k, m: t.m, d: t.d, ...(t.f ? { f: t.f } : {}), ...(t.estado ? { e: t.estado } : {}), srv: 1 }));
// ---------- amigos ----------
export const setNick = nick => withTok('/cuenta/nick', { nick });
export const amigosLista = () => Cuenta.ok ? withTok('/amigos/lista') : Promise.resolve({ ok: false, error: 'sin cuenta' });
export const amigosPedir = a => withTok('/amigos/pedir', { a });
export const amigosResponder = (codigo, si) => withTok('/amigos/responder', { codigo, si });
export const amigosQuitar = codigo => withTok('/amigos/quitar', { codigo });
export const amigosVitrina = codigo => withTok('/amigos/vitrina', { codigo });
export const setSala = sala => Cuenta.ok ? withTok('/amigos/sala', { sala }) : Promise.resolve({ ok: false });
export const setAvatar = avatar => Cuenta.ok ? withTok('/cuenta/avatar', { avatar }) : Promise.resolve({ ok: false });
