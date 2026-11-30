# Sonidos de las carreras y de las cajas hechos con GRABACIONES REALES (no síntesis), mezclando capas.
# Fuente: FilmCow Royalty Free Sound Effects Library (más de 4.000 grabaciones; uso libre, también comercial,
# sin obligación de crédito). Copia en GitHub: https://github.com/mcdoolz/filmcow-recorded-sounds
# Uso: python3 tools/sfx/make_race_real.py /ruta/a/filmcow-recorded-sounds
#   → assets/sfx/race/*.mp3 (+ estrella_loop.wav) y assets/sfx/arena/caja1..3.mp3
import sys, os, glob, wave, subprocess, numpy as np, soundfile as sf
from scipy import signal

SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/sfxsrc/fc'
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SR = 44100
_cache = {}
def load_user(path):
    """Grabación propia del juego (p. ej. el derrape de Jorge), en mono a 44,1 kHz."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ROOT, path), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16) / 32768.0

def load(name):
    """Una grabación por su nombre («crashing through debris 2»), en mono a 44,1 kHz."""
    if name in _cache: return _cache[name].copy()
    f = glob.glob(os.path.join(SRC, '*', name + '.wav'))[0]
    x, sr = sf.read(f, always_2d=True); x = x.mean(1)
    if sr != SR: g = np.gcd(sr, SR); x = signal.resample_poly(x, SR // g, sr // g)
    _cache[name] = x; return x.copy()
def onset(x, th=0.06):
    a = np.abs(x); i = np.argmax(a > a.max() * th); return max(0, i - int(SR * 0.004))
def cut(x, start=None, dur=None, fin=0.004, fout=0.06):
    s = onset(x) if start is None else int(SR * start); y = x[s:] if dur is None else x[s:s + int(SR * dur)]
    y = y.copy(); n = min(len(y), int(SR * fin)); y[:n] *= np.linspace(0, 1, n)
    n = min(len(y), int(SR * fout)); y[-n:] *= np.linspace(1, 0, n); return y
def norm(x, db=0): return x / (np.max(np.abs(x)) + 1e-9) * 10 ** (db / 20)
def pitch(x, r):  # r > 1 más agudo (y más corto), como acelerar la cinta
    return signal.resample(x, int(len(x) / r))
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'highpass', fs=SR, output='sos'), x)
def mix(layers, dur=None):
    n = max(int(SR * at) + len(x) for x, at in layers) if dur is None else int(SR * dur); y = np.zeros(n)
    for x, at in layers:
        p = int(SR * at); m = min(len(x), n - p)
        if m > 0: y[p:p + m] += x[:m]
    return y
def save(path, x, peak_db=-1.0, fout=0.05, loop=False):
    x = norm(x, peak_db)
    if not loop: n = int(SR * fout); x[-n:] *= np.linspace(1, 0, n)
    wav = '/tmp/_s.wav'
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    out = os.path.join(ROOT, path)
    if loop: import shutil; shutil.copy(wav, out)
    else: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-b:a', '128k', out], check=True)
    print('ok', path, f'{len(x) / SR:.2f}s')

# ---------- cajas de madera que se rompen: SOLO madera (golpe seco madera contra madera, tabla grave, la madera
# que se quiebra, el crujido de la caja que se abre y los pedazos de madera que caen al suelo) ----------
def seg(name, around, dur, pre=0.03):  # un trozo alrededor de un momento de la grabación (p. ej. el crujido más fuerte)
    return cut(load(name), start=max(0, around - pre), dur=dur, fin=0.003, fout=0.05)
for i, L in enumerate([
    [('wood hitting tree 12', None, 0.35, 0, -3, 1), ('wood hit 4', None, 0.4, 0, 0, 0.65), ('wood break 1', None, 0.5, 0.012, -1, 1), (('crate open 7', 1.627), 0.3, 0.03, -5, 1),
     ('wood hitting ground 3', None, 0.3, 0.19, -8, 1), ('wood hitting ground 10', None, 0.45, 0.31, -10, 1), ('wood hitting ground 4', None, 0.35, 0.44, -14, 1)],
    [('wood hitting tree 4', None, 0.3, 0, -3, 1), ('wood hit 2', None, 0.35, 0, 0, 0.7), ('wood break 1', None, 0.5, 0.015, -2, 1.1), (('crate open 3', 0.554), 0.3, 0.025, -4, 1),
     ('wood hitting ground 17', None, 0.4, 0.2, -8, 1), ('wood hitting ground 5', None, 0.4, 0.34, -12, 1)],
    [('wood hitting tree 8', None, 0.3, 0, -3, 1), ('wood hit 9', None, 0.45, 0, 0, 0.6), (('crate open 5', 0.63), 0.3, 0.01, -3, 1), ('wood break 1', None, 0.5, 0.02, -2, 0.9),
     ('wood hitting ground 13', None, 0.5, 0.22, -9, 1), ('wood hitting ground 3', None, 0.3, 0.41, -13, 1)]]):
    layers = []
    for it in L:
        if isinstance(it[0], tuple): (nm, ar), dur, at, db, rate = it; x = seg(nm, ar, dur)
        else: nm, _, dur, at, db, rate = it; x = cut(load(nm), dur=dur)
        if rate != 1: x = pitch(x, rate)
        layers.append((norm(x, db), at))
    save(f'assets/sfx/arena/caja{i + 1}.mp3', lp(hp(mix(layers), 70), 6500)) # sin los agudos más ásperos: madera con cuerpo

R = 'assets/sfx/race/'
# ---------- burbuja: soplido de burbuja + aire ----------
save(R + 'burbuja_on.mp3', mix([(norm(cut(load('blowing bubbles 5'), dur=0.6)), 0), (norm(cut(load('bubbles 12'), dur=0.5), -6), 0.12), (norm(hp(cut(load('air duster 1'), dur=0.4), 2000), -16), 0)]))
# ---------- burbuja que revienta: globo que estalla (agudo) + burbujitas ----------
save(R + 'burbuja_pop.mp3', mix([(norm(hp(cut(load('balloon 25'), dur=0.35), 900)), 0), (norm(cut(load('balloon 5'), dur=0.3), -8), 0.0), (norm(cut(load('bubbles 15'), dur=0.5), -12), 0.03)]))
# ---------- estrella: golpe metálico que resuena + cristales + destello ----------
save(R + 'estrella_on.mp3', mix([(norm(cut(load('hit with melodic resonance 5'), dur=1.3, fout=0.4)), 0), (norm(cut(load('glass ding 8'), dur=0.9, fout=0.3), -4), 0.06),
                                 (norm(cut(load('glass ding 3'), dur=0.8, fout=0.3), -6), 0.16), (norm(cut(load('glass full of beads 1'), dur=0.8), -12), 0.1), (norm(cut(load('woosh 3'), dur=0.4), -10), 0)]))
# ---------- estrella: brillo mientras dura (cuentas de cristal en un vaso, en bucle sin saltos) ----------
a = cut(load('glass full of beads 2'), dur=1.3, fin=0.05, fout=0.05); b = cut(load('glass full of beads 3'), dur=1.3, fin=0.05, fout=0.05)
L = int(SR * 2.4); loop = np.zeros(L); xf = int(SR * 0.25)
for k, (seg, at) in enumerate([(a, 0.0), (b, 1.1)]):
    p = int(SR * at); m = min(len(seg), L - p); loop[p:p + m] += seg[:m]
    if p + len(seg) > L: loop[:p + len(seg) - L] += seg[L - p:]  # lo que sobra vuelve al principio
save(R + 'estrella_loop.wav', lp(loop, 9000), peak_db=-4, loop=True)
# ---------- estrella atropella: golpe seco + chapa + cristal ----------
save(R + 'estrella_golpe.mp3', mix([(norm(cut(load('punch 4'), dur=0.4)), 0), (norm(cut(load('body hits metal 12'), dur=0.45), -4), 0.0), (norm(cut(load('glass ding 6'), dur=0.6, fout=0.2), -8), 0.02)]))
# ---------- reloj: clics de una perilla, cada vez más espaciados, y el aire que se frena ----------
k = load('knob clicky turn 8'); a = np.abs(k); w = int(SR * 0.01)
env = np.array([a[i:i + w].max() for i in range(0, len(a) - w, w)]); thr = env.max() * 0.35
peaks = [i * w for i in range(1, len(env) - 1) if env[i] > thr and env[i] >= env[i - 1] and env[i] > env[i + 1]]
clicks = [k[max(0, p - int(SR * 0.004)):p + int(SR * 0.05)] for p in peaks[:10]]
layers, at, gap = [], 0.0, 0.11
for j, c in enumerate(clicks[:9]): layers.append((norm(c * np.linspace(1, 0.3, len(c)), -2 - j * 0.6), at)); at += gap; gap *= 1.2
layers.append((norm(lp(pitch(cut(load('rumbling 11'), dur=0.9), 0.55), 900), -14), 0.05))
save(R + 'reloj.mp3', mix(layers))
# ---------- rayo: chasquido seco y trueno (retumbos reales, más graves) ----------
crack = mix([(norm(hp(cut(load('wood break 1'), dur=0.3), 1500)), 0), (norm(hp(cut(load('metal hits metal 12'), dur=0.25), 2500), -5), 0.003)])
thunder = norm(lp(pitch(cut(load('rumbling 13'), start=0.4, dur=2.6, fout=0.8), 0.6), 700), -2)
save(R + 'rayo.mp3', mix([(crack, 0), (thunder, 0.05), (norm(lp(pitch(cut(load('rumbling 7'), start=3.6, dur=1.4, fout=0.6), 0.5), 400), -6), 0.15)]))
# ---------- derrape y trompo: la grabación de derrape de Jorge (tools/sfx/fuentes/derrape_principal.mp3) ----------
DER = load_user('tools/sfx/fuentes/derrape_principal.mp3')
def tramo(x, t0, dur, fin=0.004, fout=0.12):
    y = x[int(SR * t0):int(SR * (t0 + dur))].copy(); n = int(SR * fin); y[:n] *= np.linspace(0, 1, n); n = int(SR * fout); y[-n:] *= np.linspace(1, 0, n); return y
save(R + 'derrape.mp3', hp(tramo(DER, 0.33, 0.62, fout=0.2), 120))
sp = tramo(DER, 0.06, 1.2, fout=0.35); tt = np.arange(len(sp)) / SR
save(R + 'trompo.mp3', mix([(norm(hp(sp, 120) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 2.2 * tt)))), 0), (norm(cut(load('scraping across floor 4'), start=0.3, dur=1.0, fout=0.4), -14), 0.0)]))
# ---------- miniturbo: golpe grave del escape + chorro de aire + soplido ----------
save(R + 'miniturbo.mp3', mix([(norm(lp(cut(load('punch 6'), dur=0.3), 400), -2), 0), (norm(cut(load('air duster 3'), dur=0.6)), 0.02), (norm(cut(load('woosh 3'), dur=0.45), -3), 0.05)]))
# ---------- placa de impulso: arrancada brusca en el asfalto = chirrido corto de llantas + el motor que sube de golpe
# (el motor es la grabación de 2 tiempos del propio juego, assets/sfx/kart/motor_2.wav) ----------
def rev(x, r0, r1, dur):  # acelera la grabación de r0 a r1 veces su velocidad (el motor sube de vueltas)
    n = int(SR * dur); rate = r0 + (r1 - r0) * (1 - (1 - np.arange(n) / n) ** 2); ph = np.cumsum(rate); ph = ph[ph < len(x) - 2]
    i = ph.astype(int); f = ph - i; return x[i] * (1 - f) + x[i + 1] * f
mot = sf.read(os.path.join(ROOT, 'assets', 'sfx', 'kart', 'motor_2.wav'), always_2d=True)[0].mean(1); mot = np.tile(mot, 6)
rv = rev(mot, 1.0, 1.75, 1.0); rv = rv * np.minimum(1, np.arange(len(rv)) / (SR * 0.02)) * np.exp(-np.maximum(0, np.arange(len(rv)) / SR - 0.55) / 0.25)
sq = tramo(DER, 2.38, 0.95, fin=0.003, fout=0.35)  # el tramo más fuerte del chillido de llantas
save(R + 'impulso.mp3', mix([(norm(hp(sq, 150)), 0), (norm(hp(rv, 60), -11), 0.03), (norm(lp(cut(load('punch 6'), dur=0.25), 250), -14), 0.0)]))  # el chillido manda; el motor, debajo
# ---------- salto: resorte metálico + aire ----------
save(R + 'salto.mp3', mix([(norm(cut(load('metal device extended 6'), start=0.3, dur=0.35)), 0), (norm(cut(load('woosh 9'), dur=0.45), -3), 0.03)]))
# ---------- aterrizaje: golpe en el suelo + chapa + traqueteo ----------
save(R + 'aterriza.mp3', mix([(norm(cut(load('body fall 6'), dur=0.5)), 0), (norm(cut(load('metal hit floor medium 3'), dur=0.5), -8), 0.0), (norm(cut(load('shelves rattling 3'), start=0.25, dur=0.35), -14), 0.03)]))
# ---------- choque entre karts: chapa contra chapa ----------
save(R + 'topeton.mp3', mix([(norm(cut(load('body hits metal 11'), dur=0.5)), 0), (norm(cut(load('metal hits metal 12'), dur=0.4), -6), 0.004)]))
# ---------- agua: chapuzón grande + objeto que se hunde ----------
save(R + 'agua.mp3', mix([(norm(cut(load('splash big 8'), dur=1.3, fout=0.5)), 0), (norm(cut(load('object dropped in water 1'), dur=0.6), -6), 0.0)]))
# ---------- bomba soltada: lata metálica que cae + mecha encendida ----------
save(R + 'bomba_suelta.mp3', mix([(norm(cut(load('gas canister dropped 4'), dur=0.6)), 0), (norm(cut(load('match 4'), dur=0.9, fout=0.3), -7), 0.1)]))
# ---------- seto: madera entre arbustos + hojas ----------
save(R + 'seto.mp3', mix([(norm(cut(load('wood falling into bush 2'), dur=1.0, fout=0.35)), 0), (norm(cut(load('bushes 4'), dur=0.8, fout=0.3), -3), 0.02)]))

# ---------- fuegos artificiales (a lo lejos): silbido que sube, estallido grave con eco y chisporroteo ----------
def outdoor(x, dur=2.6, wet=0.5):
    """Eco al aire libre: cola larga y oscura, como un estallido que rebota a lo lejos."""
    n = int(SR * dur); rng = np.random.default_rng(5); ir = rng.uniform(-1, 1, n) * np.exp(-np.arange(n) / SR / (dur / 5)); ir = lp(ir, 1800); ir /= np.sqrt(np.sum(ir ** 2))
    return mix([(x, 0), (wet * signal.fftconvolve(x, ir), 0)])
# (sin silbido al subir: solo el estallido)
if False: save(R + 'fw_lanza.mp3', mix([(norm(hp(pitch(cut(load('slide whistle 10'), start=0.12, dur=0.68), 1.7), 900)), 0), (norm(cut(load('swoosh 8'), dur=0.7), -4), 0.0)]))
for i, (thump, tail) in enumerate([('body fall with lots of bass 4', 'rumbling 12'), ('punch 6', 'rumbling 13')]):
    boom = norm(lp(pitch(cut(load(thump), dur=0.6), 0.55), 900))
    tl = norm(lp(pitch(cut(load(tail), start=0.3, dur=1.6, fout=0.7), 0.5), 500), -7)
    save(R + f'fw_boom{i + 1}.mp3', outdoor(mix([(boom, 0), (tl, 0.04)]))[:int(SR * 3.2)], fout=0.6)
save(R + 'fw_chispas.mp3', mix([(norm(hp(pitch(cut(load('plastic cascade 4'), dur=0.9, fout=0.3), 1.25), 1500)), 0), (norm(hp(cut(load('sugar thrown 1'), dur=0.9, fout=0.3), 3000), -6), 0.05)]), fout=0.3)
