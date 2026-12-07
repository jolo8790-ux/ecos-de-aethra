// Filtro de palabras ofensivas para nicks, nombres de comunidad y chat (requisito de los portales de juegos).
// Normaliza (minúsculas, sin tildes, números leet → letras, sin repeticiones ni separadores) y busca raíces.
// Para Poki: sumar aquí su lista oficial de malas palabras cuando la entreguen (BAD es ampliable).
const BAD = [
  // inglés
  'fuck', 'fuk', 'fck', 'shit', 'bitch', 'bastard', 'cunt', 'dick', 'cock', 'pussy', 'asshole', 'arsehole', 'whore', 'slut', 'nigger', 'nigga', 'faggot', 'fag',
  'retard', 'rape', 'rapist', 'nazi', 'hitler', 'porn', 'penis', 'vagina', 'boob', 'tits', 'cum', 'jizz', 'wank', 'twat', 'motherfucker', 'dildo', 'anal', 'sex',
  'kys', 'killyourself', 'pedo', 'molest', 'kkk', 'cracker', 'spic', 'chink', 'kike', 'tranny',
  // español
  'puta', 'puto', 'pendej', 'mierda', 'pendejo', 'pendeja', 'cabron', 'cabrona', 'verga', 'pija', 'pinga', 'chinga', 'chingada', 'culo', 'coño', 'cono', 'concha', 'joder',
  'marica', 'maricon', 'mamon', 'mamada', 'polla', 'zorra', 'idiota', 'imbecil', 'estupido', 'estupida', 'gilipollas', 'hijodeputa', 'hdp', 'malparido', 'gonorrea',
  'carajo', 'boludo', 'pelotudo', 'forro', 'culiao', 'culiado', 'huevon', 'weon', 'violar', 'violador', 'nazi', 'sexo', 'porno', 'teta', 'tetas', 'pene', 'vagina',
  'mogolico', 'subnormal', 'retrasado', 'negrata', 'sudaca', 'panchito', 'travelo', 'kaka', 'caca', 'pucha', 'tarado', 'tarada',
].map(w => w.normalize('NFD').replace(/[̀-ͯ]/g, ''));
// palabras que contienen una raíz pero son inocentes (no se bloquean)
const OK = ['cocktail', 'peacock', 'scunthorpe', 'analisis', 'analysis', 'canal', 'banal', 'sussex', 'essex', 'cumbre', 'cumple', 'acumul', 'documento', 'circumst', 'cucumber', 'concha marina',
  'dickens', 'hancock', 'shitake', 'cockpit', 'conocer', 'reconoc', 'escultura', 'culminar', 'calculo', 'calcul', 'vehiculo', 'pelicula', 'particula', 'articulo', 'matricula', 'ridiculo', 'curriculum',
  'cono de', 'cono helado', 'comput', 'disputa', 'diputado', 'reputacion', 'imputa', 'sexto', 'sexta', 'pijama', 'grape', 'drape', 'trapec', 'scrape', 'conoc', 'tetera', 'cacahu', 'cacao', 'pucha'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't' };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[0-9@$!|+]/g, c => LEET[c] || c);
const squash = s => s.replace(/[^a-zñ]/g, '').replace(/(.)\1+/g, '$1');
export function isBad(text) {
  const n = norm(text); if (!n.trim()) return false;
  let t = n; for (const w of OK) t = t.split(w).join(' ');
  const flat = squash(t), words = t.split(/[^a-zñ]+/).filter(Boolean).map(squash);
  return BAD.some(b => { const bb = squash(b); return bb.length <= 3 ? words.includes(bb) : bb.length === 4 ? words.some(w => w.startsWith(bb)) : flat.includes(bb); });
}
// tapa con ★ lo ofensivo (para mostrar nombres o mensajes de otros jugadores)
export function clean(text) {
  const s = String(text || ''); if (!isBad(s)) return s;
  return s.split(/(\s+)/).map(w => (/\s/.test(w) || !isBad(w)) ? w : w[0] + '★'.repeat(Math.max(1, w.length - 1))).join('').replace(/^.*$/, m => isBad(m) ? '★★★' : m);
}
