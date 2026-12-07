import { isBad } from './badwords.js';
// Cuenta del jugador en el servidor: guarda sus trofeos, sus logros (la partida) y resuelve los desafíos.
// No hay contraseña: cada navegador tiene una llave secreta de 16 letras, que también es el «código de jugador»
// para recuperar la cuenta en otro dispositivo. Si el servidor no responde, el juego sigue con lo guardado aquí.
import { SERVER } from './net.js';

const BASE = SERVER.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
const K_TOK = 'aethra_tok', K_ID = 'aethra_pid', K_CLAIM = 'aethra_tok_slot'; // llave vieja (una por navegador): pasa a la partida que la usaba
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };

export const Cuenta = { tok: null, id: null, ok: false, nombre: null, err: null, guardado: 0, tienePin: false, nick: null };
// cada partida (ranura) tiene su propia cuenta en el servidor, guardada dentro de la partida (sv.cta)
export function usar(sv, slotN) {
  if (!sv) return;
  if (!sv.cta) { const g = ls(K_TOK), claimed = ls(K_CLAIM); if (g && (!claimed || claimed === String(slotN))) { sv.cta = { tok: g, id: ls(K_ID) }; ls(K_CLAIM, String(slotN)); } }
  const tok = (sv.cta && sv.cta.tok) || null;
  if (tok !== Cuenta.tok || !tok) { Cuenta.tok = tok; Cuenta.id = (sv.cta && sv.cta.id) || null; Cuenta.ok = false; Cuenta.guardado = 0; Cuenta.tienePin = false; Cuenta.nick = null; lastSaved = ''; saveT = 0; }
}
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
      if (!Cuenta.tok) { const n = await post('/cuenta/nueva', { nombre }); if (!n.ok) { Cuenta.ok = false; Cuenta.err = n.error; return null; } Cuenta.tok = n.tok; Cuenta.id = n.id; }
      let r = await withTok('/cuenta/entrar', { nombre });
      if (!r.ok) { Cuenta.ok = false; Cuenta.err = r.error; return null; }
      Cuenta.ok = true; Cuenta.id = r.id; Cuenta.nombre = r.nombre; Cuenta.guardado = r.guardado || 0; Cuenta.err = null; Cuenta.tienePin = !!r.tienePin; Cuenta.nick = r.nick || null;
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
  Cuenta.tok = tok; Cuenta.id = r.id; Cuenta.ok = true; Cuenta.nombre = r.nombre; Cuenta.guardado = r.guardado || 0; Cuenta.tienePin = !!r.tienePin; Cuenta.nick = r.nick || null;
  return r;
}
let lastSaved = '', saveT = 0;
const nube = sv => { const o = { ...sv }; delete o.cta; delete o.sync; return o; }; // la llave no viaja dentro de la copia
// copia de la partida en el servidor (logros, progreso, taller…): como mucho cada 15 s; «salida» = al cerrar o pasar a otra app
export async function guardarDatos(save, force = false, salida = false) {
  if (!Cuenta.ok || !save) return false;
  const now = Date.now(); if (!force && now - saveT < 15000) return false;
  const datos = nube(save), s = JSON.stringify(datos); if (s === lastSaved || s.length > 370000) return false;
  saveT = now;
  if (salida && s.length < 60000) { // keepalive: el envío sigue aunque se cierre la página
    try { fetch(BASE + '/cuenta/guardar', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ datos, tok: Cuenta.tok }) }); lastSaved = s; save.sync = now; } catch (e) {}
    return true;
  }
  const r = await withTok('/cuenta/guardar', { datos }); if (r.ok) { lastSaved = s; Cuenta.guardado = r.guardado; save.sync = r.guardado; } return r.ok;
}
export async function bajarDatos() { const r = await withTok('/cuenta/entrar', { conDatos: true }); return r.ok ? { datos: r.datos, guardado: r.guardado || 0 } : null; }
export const marcarSubido = save => { lastSaved = JSON.stringify(nube(save)); };
// entrar desde otro dispositivo: nick (o código de amigo) + PIN
export async function entrarConPin(a, pin) {
  const r = await post('/cuenta/login', { a, pin });
  if (r.ok) { Cuenta.tok = r.tok; Cuenta.id = r.id; Cuenta.ok = true; Cuenta.nombre = r.nombre; Cuenta.nick = r.nick; Cuenta.tienePin = true; Cuenta.guardado = r.guardado || 0; }
  return r;
}
export const crearPin = pin => withTok('/cuenta/pin', { pin }).then(r => { if (r.ok) Cuenta.tienePin = true; return r; });
// mudanza: el juego viejo sube todo lo guardado y la dirección nueva lo baja con un código de un solo uso
export const subirTraspaso = datos => post('/traspaso/subir', { datos }, 20000);
export const bajarTraspaso = cod => post('/traspaso/bajar', { cod }, 20000);
export const copaInicio = cup => Cuenta.ok ? withTok('/copa/inicio', { cup }) : Promise.resolve({ ok: false });
export const copaFin = (ticket, puesto) => withTok('/copa/fin', { ticket, puesto });
export const apuestaEntrar = (ep, u, n) => withTok('/apuesta/entrar', { ep, u, n });
export const apuestaFin = (ep, gana) => withTok('/apuesta/fin', { ep, gana });
export const apuestaEstado = ep => withTok('/apuesta/estado', { ep });
// los trofeos del servidor, en el formato de la partida
export const fromServer = L => (L || []).map(t => ({ u: t.u, k: t.k, m: t.m, d: t.d, ...(t.f ? { f: t.f } : {}), ...(t.estado ? { e: t.estado } : {}), srv: 1 }));
// ---------- amigos ----------
export const setNick = nick => isBad(nick) ? Promise.resolve({ ok: false, error: 'Ese nick no está permitido' }) : withTok('/cuenta/nick', { nick });
export const amigosLista = () => Cuenta.ok ? withTok('/amigos/lista') : Promise.resolve({ ok: false, error: 'sin cuenta' });
export const amigosPedir = a => withTok('/amigos/pedir', { a });
export const amigosResponder = (codigo, si) => withTok('/amigos/responder', { codigo, si });
export const amigosQuitar = codigo => withTok('/amigos/quitar', { codigo });
export const amigosVitrina = codigo => withTok('/amigos/vitrina', { codigo });
export const amigosInvitar = (codigo, sala, tipo = 'carrera') => withTok('/amigos/invitar', { codigo, sala, tipo });
export const invitaciones = () => Cuenta.ok ? withTok('/amigos/invitaciones') : Promise.resolve({ ok: false });
export const setSala = sala => Cuenta.ok ? withTok('/amigos/sala', { sala }) : Promise.resolve({ ok: false });
export const setAvatar = avatar => Cuenta.ok ? withTok('/cuenta/avatar', { avatar }) : Promise.resolve({ ok: false });

// ---------- Clasificación general de carreras (todos los jugadores): puntos por puesto en cada carrera ----------
export const GEN_PTS = [10, 8, 6, 5, 4, 3, 2, 1];
export const generalResultado = (puesto, corredores) => withTok('/general/resultado', { puesto, corredores });
export const generalTabla = (n = 20) => post('/general/tabla', { tok: Cuenta.ok ? Cuenta.tok : undefined, n });
// ---------- comunidades ----------
export const comMia = () => Cuenta.ok ? withTok('/comunidad/mia') : Promise.resolve({ ok: false, error: 'sin cuenta' });
export const comCrear = (nombre, lema, escudo) => isBad(nombre) || isBad(lema) ? Promise.resolve({ ok: false, error: 'Ese nombre no está permitido' }) : withTok('/comunidad/crear', { nombre, lema, escudo });
export const comUnirse = codigo => withTok('/comunidad/unirse', { codigo });
export const comSalir = () => withTok('/comunidad/salir');
export const comEditar = (lema, escudo) => isBad(lema) ? Promise.resolve({ ok: false, error: 'Ese lema no está permitido' }) : withTok('/comunidad/editar', { lema, escudo });
export const comExpulsar = k => withTok('/comunidad/expulsar', { k });
export const comLista = (q = '') => post('/comunidad/lista', { q });
