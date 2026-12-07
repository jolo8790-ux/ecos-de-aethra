// Partituras sintetizadas (las toca js/music.js): las músicas de menú y carrera son grabaciones (assets/music);
// aquí quedan solo los remates cortos (victoria, derrota…).
// chords: un acorde por compás. Pistas: pad, bass (R raíz, F quinta, O octava), arp, mel, drum (x golpe), stab.
export const SONGS = {};
export const STINGERS = {
  victoria: { bpm: 120, len: 6, vol: 1, parts: [
    ['brass', 'D5:0.5 F#5:0.5 A5:0.5 D6:2.5'],
    ['strings', '.:1.5 D4+F#4+A4:3'],
    ['bell', '.:1.5 D6:3'],
  ] },
  derrota: { bpm: 80, len: 4, vol: 0.9, parts: [
    ['strings', 'A4:1 F4:1 D4:2'],
    ['bass', 'D3:4'],
  ] },
  capitulo: { bpm: 90, len: 6, vol: 1, parts: [
    ['harp', 'A4:0.5 D5:0.5 E5:0.5 F#5:0.5 A5:2'],
    ['strings', '.:2 D4+A4+F#5:4'],
  ] },
  hallazgo: { bpm: 110, len: 3, vol: 0.8, parts: [
    ['bell', 'A5:0.5 D6:0.5 F#6:2'],
  ] },
};

