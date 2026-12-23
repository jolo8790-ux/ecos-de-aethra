// Portales de juegos (Poki y CrazyGames). Fuera de un portal todo esto no hace nada.
// - Poki se detecta por la dirección (poki.com / poki-gdn.com) o con ?poki=1 para probar.
// - CrazyGames por la dirección (crazygames.*) o con ?crazy=1; la versión para subir allí trae window.__CG_BUILD.
// - Avisa cuándo terminó la carga, cuándo se está jugando y cuándo no, y pide una pausa publicitaria
//   antes de cada carrera o ronda (Poki decide si de verdad muestra un anuncio).
const onPoki = !!window.__POKI_BUILD || /(^|\.)poki(-gdn)?\.(com|io|net)$/i.test(location.hostname) || /[?&]poki=1\b/.test(location.search) ||
  (() => { try { return /poki/i.test(document.referrer); } catch (e) { return false; } })();
const onCrazy = !onPoki && (!!window.__CG_BUILD || /(^|\.)crazygames\./i.test(location.hostname) || /[?&]crazy=1\b/.test(location.search) ||
  (() => { try { return /crazygames/i.test(document.referrer); } catch (e) { return false; } })());
let sdk = null, ready = null, playing = false, inAd = false, mute = null, cgBlock = false;
let inviteCode = null, firstPlayRes = null; const firstPlay = new Promise(r => { firstPlayRes = r; }); // la primera vez que se juega: lo que no hace falta para empezar se baja después (el portal mide la carga hasta ese momento)
// lo mismo con cada SDK: empezar/parar de jugar, terminó la carga, pausa publicitaria y anuncio con premio
const CG = () => window.CrazyGames && window.CrazyGames.SDK;
const cgAd = (type, onStart) => new Promise(res => { try { CG().ad.requestAd(type, { adStarted: () => onStart && onStart(), adFinished: () => res(true), adError: () => res(false) }); } catch (e) { res(false); } });
const cgBlockCheck = () => Promise.resolve(CG().ad.hasAdblock()).then(v => { cgBlock = !!v; }, () => {});
const API = onCrazy ? {
  src: 'https://sdk.crazygames.com/crazygames-sdk-v3.js',
  init: async () => { await CG().init(); try { CG().game.loadingStart(); } catch (e) {} try { cgBlock = !!(await CG().ad.hasAdblock()); } catch (e) {}
    try { const loc = String((CG().user.systemInfo || {}).locale || ''), want = /^es/i.test(loc) ? 'es' : 'en', q = /[?&]lang=/.test(location.search), saved = localStorage.getItem('kd_lang'); // idioma: el que dice CrazyGames (si el jugador no eligió otro)
      if (loc && !q && !saved && document.documentElement.lang !== want) { localStorage.setItem('kd_lang', want); location.reload(); } } catch (e) {}
    return CG(); },
  loaded: () => CG().game.loadingStop(), start: () => CG().game.gameplayStart(), stop: () => CG().game.gameplayStop(),
  brk: onStart => cgAd('midgame', onStart), rew: onStart => cgAd('rewarded', onStart).then(ok => ok || !cgBlock), blocked: () => cgBlock, // si CrazyGames no tiene anuncio (o están apagados al principio), el premio se da igual
} : {
  src: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js',
  init: () => window.PokiSDK.init().then(() => window.PokiSDK, () => window.PokiSDK),
  loaded: () => sdk.gameLoadingFinished(), start: () => sdk.gameplayStart(), stop: () => sdk.gameplayStop(),
  brk: onStart => sdk.commercialBreak(onStart), rew: onStart => sdk.rewardedBreak({ size: 'medium', onStart }).then(ok => !!ok, () => false), blocked: () => !!(sdk.isAdBlocked && sdk.isAdBlocked()),
};

export const portal = {
  name: onPoki ? 'poki' : onCrazy ? 'crazygames' : null,
  // tipo de equipo según CrazyGames ('desktop' | 'tablet' | 'mobile'), para elegir los controles sin adivinar por el toque
  device() { try { return onCrazy && CG() ? String(((CG().user.systemInfo || {}).device || {}).type || '') : ''; } catch (e) { return ''; } },
  // el jugador (o CrazyGames) apagó el chat
  chatOff() { try { return !!(onCrazy && CG() && CG().game.settings && CG().game.settings.disableChat); } catch (e) { return false; } },
  // multijugador de CrazyGames: enlace y botón de invitar a la sala, entrar por invitación y «multijugador al instante»
  inviteLink(code) { try { return onCrazy && sdk ? CG().game.inviteLink({ roomId: code }) : null; } catch (e) { return null; } },
  // estado de la sala para CrazyGames (reemplaza al viejo botón de invitar): en qué sala está, si se puede unir gente y con qué datos se invita
  // (y el botón «Invitar» clásico de CrazyGames mientras la sala recibe gente; se esconde al empezar la carrera o al salir)
  showInvite(code) { try { if (onCrazy && sdk) { const G = CG().game; inviteCode = code; G.updateRoom({ roomId: code, isJoinable: true, inviteParams: { roomId: code } }); G.inviteLink({ roomId: code }); if (G.showInviteButton) G.showInviteButton({ roomId: code }); } } catch (e) {} },
  roomJoinable(on) { try { if (onCrazy && sdk) { const G = CG().game; G.updateRoom({ isJoinable: !!on }); if (on && inviteCode && G.showInviteButton) G.showInviteButton({ roomId: inviteCode }); else if (!on && G.hideInviteButton) G.hideInviteButton(); } } catch (e) {} },
  hideInvite() { try { if (onCrazy && sdk) { const G = CG().game; inviteCode = null; if (G.hideInviteButton) G.hideInviteButton(); G.leftRoom(); } } catch (e) {} },
  // invitación aceptada con el juego ya abierto
  onJoinRoom(fn) { try { if (onCrazy && sdk) CG().game.addJoinRoomListener(p => { try { fn(p && (p.roomId || p.roomName) || ''); } catch (e) {} }); } catch (e) {} },
  inviteRoom() { try { return onCrazy && sdk ? CG().game.getInviteParam('roomId') || CG().game.getInviteParam('roomName') || '' : ''; } catch (e) { return ''; } },
  instantMP() { try { return !!(onCrazy && sdk && CG().game.isInstantMultiplayer); } catch (e) { return false; } },
  ready() { return ready || Promise.resolve(); },
  // carga el SDK (no bloquea el juego si falla o si hay bloqueador de anuncios)
  init(hooks) {
    mute = hooks && hooks.mute; // mute(true|false): silencia/recupera el sonido del juego durante el anuncio
    if (!onPoki && !onCrazy) return Promise.resolve();
    ready = new Promise(res => {
      if (onCrazy && window.__cgInit) { window.__cgInit.then(S => { if (S) { sdk = S; try { cgBlockCheck(); } catch (e) {} } res(); }, () => res()); setTimeout(res, 6000); return; } // ya lo arrancó la página (index.html)
      const s = document.createElement('script'); s.src = API.src;
      s.onload = () => { try { Promise.resolve(API.init()).then(x => { sdk = x; res(); }, () => res()); } catch (e) { res(); } };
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
  loaded() { if (ready) ready.then(() => { try { sdk && API.loaded(); } catch (e) {} }); },
  // dentro de un portal: lo que no hace falta para la primera partida espera a que empiece (fuera de un portal, enseguida)
  get played() { return !(onPoki || onCrazy) || !firstPlayRes; },
  afterFirstPlay() { return onPoki || onCrazy ? firstPlay : Promise.resolve(); },
  // se llama en cada fotograma con «¿se está jugando ahora?»
  tick(isPlaying) {
    if (!sdk || inAd || isPlaying === playing) return;
    playing = isPlaying;
    if (playing && firstPlayRes) { const r = firstPlayRes; firstPlayRes = null; setTimeout(r, 1500); }
    try { if (playing) API.start(); else API.stop(); } catch (e) {}
  },
  // pausa publicitaria y después sigue (fn) — en carreras en línea no se usa: el semáforo es para todos a la vez
  breakThen(fn) {
    if (!sdk) { fn(); return; }
    if (playing) { playing = false; try { API.stop(); } catch (e) {} }
    inAd = true; const shield = adShield(true);
    let done = false; const go = () => { if (done) return; done = true; inAd = false; adShield(false, shield); mute && mute(false); fn(); };
    try { API.brk(() => { mute && mute(true); }).then(go, go); } catch (e) { go(); }
    setTimeout(go, 45000); // por si el anuncio nunca avisa que terminó
  },
  // ¿se pueden ofrecer anuncios con premio? (dentro de un portal y sin bloqueador de anuncios)
  canReward() { try { return !!sdk && !API.blocked(); } catch (e) { return !!sdk; } },
  // anuncio con premio (true = lo vio entero)
  rewarded(size = 'medium') {
    if (!sdk) return Promise.resolve(false);
    if (playing) { playing = false; try { API.stop(); } catch (e) {} }
    inAd = true; const shield = adShield(true);
    return API.rew(() => { mute && mute(true); }).then(ok => ok, () => false)
      .then(ok => { inAd = false; adShield(false, shield); mute && mute(false); return !!ok; });
  },
};
// capa invisible que bloquea toques y teclas mientras hay un anuncio
function adShield(on, el) {
  if (!on) { if (el) el.remove(); return null; }
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:transparent'; document.body.appendChild(d);
  return d;
}
