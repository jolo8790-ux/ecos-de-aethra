# Traducción de Kart Destruction

- `js/i18n.js` traduce al vuelo lo que se ve (DOM, lienzos, avisos). `js/i18n_en.js` es el diccionario.
- Textos nuevos: `node tools/i18n/extract2.mjs index.html js/*.js` (desde la raíz) genera `keys.json` con los textos
  numerados; agregar la traducción en un `en_N.txt` (`número<TAB>inglés`, `=` para dejarlo igual) o en `extra.txt`
  (`español<TAB>inglés`), y regenerar con `python3 tools/i18n/build.py` (desde la raíz).
- Ojo: si se regenera `keys.json`, los números cambian; para textos sueltos es más simple usar `extra.txt`.
