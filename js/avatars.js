// Galería de avatares (ilustrados con Artlist): el jugador elige uno; se ve en su perfil, en la lista de amigos y en las salas.
// Algunos se ganan jugando.
export const AVATARS = [
  ['exploradora', 'Exploradora'], ['encapuchado', 'Encapuchado'], ['capitana', 'Capitana'], ['caballero', 'Caballero'], ['maga', 'Maga'], ['buzo', 'Buzo de los Arrecifes'],
  ['herrera', 'Herrera del Volcán'], ['abuelo', 'Abuelo Eco'], ['zorro', 'Zorro espíritu'], ['ballena', 'Ballena del cielo'], ['golem', 'Gólem'], ['buho', 'Búho piloto'],
  ['gato', 'Gato aviador'], ['robot', 'Robot mecánico'], ['kart', 'Velero'], ['casco', 'Casco de fuego'], ['bandera', 'Bandera y llave'], ['isla', 'Isla feliz'],
  ['engranajes', 'Ciudad de engranajes'], ['cristal', 'Cristal'], ['volcan', 'Volcán'], ['nitro', 'Nitro'], ['monstruo', 'Monstruo'], ['buggy', 'Buggy de púas'],
  ['pirata', 'Capitán pirata'], ['sombra', 'Sombra'], ['oscuro', 'Caballero oscuro'], ['dragon', 'Dragoncito'], ['trofeo', 'Trofeo de oro'], ['tanque', 'Tanque'], ['ovni', 'Visitante'],
].map(([id, name]) => ({ id, name }));
const R = sv => (sv && sv.race) || {}, D = sv => (sv && sv.derby) || {};
export const AVATAR_LOCKS = {
  pirata: { t: 'Vence al Capitán Niebla en las Misiones', ok: sv => !!(R(sv).duels || {}).brumanegra },
  sombra: { t: 'Vence al Sombra Oscura en las Misiones', ok: sv => !!(R(sv).duels || {}).sombra },
  oscuro: { t: 'Vence a Barón Negro en las Misiones', ok: sv => !!(R(sv).duels || {}).vaelor },
  dragon: { t: 'Gana 5 carreras', ok: sv => (R(sv).wins || 0) >= 5 },
  trofeo: { t: 'Gana un trofeo en las Copas', ok: sv => ((sv && sv.trophies) || []).length > 0 },
  tanque: { t: 'Destroza 40 vehículos en la arena', ok: sv => (D(sv).kills || 0) >= 40 },
  ovni: { t: 'Gana en la Base de los Ovnis', ok: sv => !!(R(sv).wonAt || {}).ovni },
};
export const avatarOk = (sv, id) => !AVATAR_LOCKS[id] || AVATAR_LOCKS[id].ok(sv);
export const avatarSrc = id => `assets/avatars/${AVATARS.some(a => a.id === id) ? id : 'exploradora'}.webp`;
