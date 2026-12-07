// Logros: se guardan para todo el juego (no por ranura). El modo Automático no los desbloquea.
const KEY = 'aethra_logros_v1';
// tier: trofeo (grandes metas), medalla (hazañas), insignia (primeros pasos). goal/key: barra de progreso.

export const LOGROS = []; // Kart Destruction: sin logros de historia

// Los logros viven dentro de cada partida (save.logros). Las partidas de versiones anteriores
// heredan una vez los logros que antes eran comunes a todo el juego.
export function loadLogros() { // logros antiguos, comunes
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.got) return d; } catch (e) {}
  return { got: {}, n: {} };
}
export function storeOf(sv) {
  if (!sv) return { got: {}, n: {} };
  if (!sv.logros) { const old = loadLogros(); sv.logros = { got: { ...old.got }, n: { ...old.n } }; }
  return sv.logros;
}
// Devuelve el logro si se acaba de conseguir (para avisar); null si ya lo tenía o no cuenta.
export function unlock(sv, id, blocked = false) {
  if (blocked || !sv) return null;
  const d = storeOf(sv); if (d.got[id]) return null;
  const L = LOGROS.find(x => x.id === id); if (!L) return null;
  d.got[id] = Date.now(); return L;
}
// Contadores (avispas vencidas, rocas pisadas...). Devuelve el valor nuevo.
export function bump(sv, key, by = 1) { const d = storeOf(sv); d.n[key] = (d.n[key] || 0) + by; return d.n[key]; }
export function addTo(sv, key, val) { const d = storeOf(sv); const st = new Set(d.n[key] || []); st.add(val); d.n[key] = [...st]; return st.size; }
