// Portales de juegos (Poki; CrazyGames más adelante). Fuera de un portal todo esto no hace nada.
// - Poki se detecta por la dirección (poki.com / poki-gdn.com) o con ?poki=1 para probar.
// - Avisa cuándo terminó la carga, cuándo se está jugando y cuándo no, y pide una pausa publicitaria
//   antes de cada carrera o ronda (Poki decide si de verdad muestra un anuncio).
const onPoki = !!window.__POKI_BUILD || /(^|\.)poki(-gdn)?\.(com|io|net)$/i.test(location.hostname) || /[?&]poki=1\b/.test(location.search) ||
  (() => { try { return /poki/i.test(document.referrer); } catch (e) { return false; } })();
let sdk = null, ready = null, playing = false, inAd = false, mute = null;

export const portal = {
  name: onPoki ? 'poki' : null,
  // carga el SDK (no bloquea el juego si falla o si hay bloqueador de anuncios)
  init(hooks) {
    mute = hooks && hooks.mute; // mute(true|false): silencia/recupera el sonido del juego durante el anuncio
    if (!onPoki) return Promise.resolve();
    ready = new Promise(res => {
      const s = document.createElement('script'); s.src = 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js';
      s.onload = () => { try { window.PokiSDK.init().then(() => { sdk = window.PokiSDK; res(); }).catch(() => { sdk = window.PokiSDK; res(); }); } catch (e) { res(); } };
      s.onerror = () => res();
      document.head.appendChild(s);
      setTimeout(res, 6000); // si tarda, el juego sigue igual
    });
    // que las flechas y el espacio no muevan la página dentro del portal
    addEventListener('keydown', e => { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key) && e.target === document.body) e.preventDefault(); });
    addEventListener('wheel', e => e.preventDefault(), { passive: false });
    for (const ev of ['keydown', 'keyup']) addEventListener(ev, e => { if (inAd) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); // sin teclado durante el anuncio
    return ready;
  },
  loaded() { if (ready) ready.then(() => { try { sdk && sdk.gameLoadingFinished(); } catch (e) {} }); },
  // se llama en cada fotograma con «¿se está jugando ahora?»
  tick(isPlaying) {
    if (!sdk || inAd || isPlaying === playing) return;
    playing = isPlaying;
    try { if (playing) sdk.gameplayStart(); else sdk.gameplayStop(); } catch (e) {}
  },
  // pausa publicitaria y después sigue (fn) — en carreras en línea no se usa: el semáforo es para todos a la vez
  breakThen(fn) {
    if (!sdk) { fn(); return; }
    if (playing) { playing = false; try { sdk.gameplayStop(); } catch (e) {} }
    inAd = true; const shield = adShield(true);
    let done = false; const go = () => { if (done) return; done = true; inAd = false; adShield(false, shield); mute && mute(false); fn(); };
    try { sdk.commercialBreak(() => { mute && mute(true); }).then(go, go); } catch (e) { go(); }
    setTimeout(go, 45000); // por si el anuncio nunca avisa que terminó
  },
  // ¿se pueden ofrecer anuncios con premio? (dentro de Poki y sin bloqueador de anuncios)
  canReward() { try { return !!sdk && !(sdk.isAdBlocked && sdk.isAdBlocked()); } catch (e) { return !!sdk; } },
  // anuncio con premio (true = lo vio entero)
  rewarded(size = 'medium') {
    if (!sdk) return Promise.resolve(false);
    if (playing) { playing = false; try { sdk.gameplayStop(); } catch (e) {} }
    inAd = true; const shield = adShield(true);
    return sdk.rewardedBreak({ size, onStart: () => { mute && mute(true); } }).then(ok => ok, () => false)
      .then(ok => { inAd = false; adShield(false, shield); mute && mute(false); return !!ok; });
  },
};
// capa invisible que bloquea toques y teclas mientras hay un anuncio
function adShield(on, el) {
  if (!on) { if (el) el.remove(); return null; }
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:transparent'; document.body.appendChild(d);
  return d;
}
