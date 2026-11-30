# Sonidos de las carreras (cada acción física con su sonido), sintetizados por capas → assets/sfx/race/*.mp3
# Uso: python3 tools/sfx/make_race_sfx.py
import numpy as np, subprocess, os, wave
from scipy import signal

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'sfx', 'race'); os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng(11)

def t(d): return np.arange(int(SR * d)) / SR
def noise(d): return R.uniform(-1, 1, int(SR * d))
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, min(hi, SR / 2 - 100)], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'highpass', fs=SR, output='sos'), x)
def env(d, a, dec): tt = t(d); return np.minimum(1, tt / max(a, 1e-4)) * np.exp(-np.maximum(0, tt - a) / dec)
def sweep(f0, f1, d, curve=1.0):  # seno con frecuencia que va de f0 a f1
    q = (t(d) / d) ** curve; f = f0 * (f1 / f0) ** q; return np.sin(2 * np.pi * np.cumsum(f) / SR)
def place(buf, x, at):
    p = int(SR * at)
    if p >= len(buf): return
    n = min(len(x), len(buf) - p); buf[p:p + n] += x[:n]
def bell(f, d, dec, ratio=2.76):
    tt = t(d); return (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * ratio * tt) * np.exp(-tt / (dec * 0.4))) * np.exp(-tt / dec)
def metal(f0, d, dec, parts=(1, 2.71, 4.53, 6.8)):
    tt = t(d); y = np.zeros_like(tt)
    for k, r in enumerate(parts): y += np.sin(2 * np.pi * f0 * r * R.uniform(0.98, 1.02) * tt + R.uniform(0, 6)) * np.exp(-tt / (dec / (1 + k))) * 0.75 ** k
    return y
def room(x, d=0.6, wet=0.18, bright=4000):
    ir = noise(d) * np.exp(-t(d) / (d / 5)); ir = lp(ir, bright); ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    return x + wet * signal.fftconvolve(x, ir)[:len(x)]
def sat(x, k=1.8): return np.tanh(x * k) / np.tanh(k)
def save(name, x, fade=0.08, loop=False):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.92
    if not loop: n = int(SR * fade); x[-n:] *= np.linspace(1, 0, n)
    wav = os.path.join('/tmp', name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
    ext = 'wav' if loop else 'mp3'  # los bucles en WAV (el MP3 agrega silencio y el bucle «salta»)
    if loop: import shutil; shutil.copy(wav, os.path.join(OUT, name + '.wav'))
    else: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-b:a', '112k', os.path.join(OUT, name + '.mp3')], check=True)

# ---------- burbuja escudo: se infla (blup que sube, aire y brillo) ----------
d = 0.8; y = np.zeros(int(SR * d))
blup = sweep(240, 980, 0.34, 0.6) * env(0.34, 0.02, 0.16) * (1 + 0.25 * np.sin(2 * np.pi * 28 * t(0.34))); place(y, blup * 0.8, 0)
place(y, bp(noise(0.5), 500, 2600) * env(0.5, 0.12, 0.12) * 0.35, 0)
for k, f in enumerate([1568, 2093, 2637, 3136]): place(y, bell(f, 0.5, 0.18) * 0.12, 0.18 + k * 0.05)
save('burbuja_on', room(y, 0.5, 0.2, 7000))

# ---------- burbuja que revienta: chasquido, «plop» que cae y gotitas ----------
d = 0.6; y = np.zeros(int(SR * d))
place(y, hp(noise(0.004), 3000) * 1.2, 0)
place(y, sweep(1500, 380, 0.05) * env(0.05, 0.001, 0.02) * 0.9, 0.001)
for _ in range(9): place(y, sweep(R.uniform(1400, 3200), R.uniform(2500, 4800), 0.03) * env(0.03, 0.001, 0.008) * R.uniform(0.08, 0.25), R.uniform(0.04, 0.35))
place(y, bp(noise(0.25), 1500, 6000) * env(0.25, 0.005, 0.05) * 0.3, 0.005)
save('burbuja_pop', room(y, 0.4, 0.15, 8000))

# ---------- estrella: encendido mágico (arpegio de campanitas que sube, soplo y destellos) ----------
d = 1.4; y = np.zeros(int(SR * d))
for k, f in enumerate([523, 659, 784, 1047, 1319, 1568, 2093, 2637]): place(y, bell(f, 0.9, 0.35) * (0.22 + 0.02 * k), k * 0.055)
place(y, bp(noise(0.7), 800, 6000) * env(0.7, 0.3, 0.15) * 0.25, 0)
place(y, sweep(180, 720, 0.45) * env(0.45, 0.05, 0.2) * 0.3, 0)
for _ in range(18): place(y, bell(R.uniform(2500, 6000), 0.2, 0.05) * R.uniform(0.04, 0.1), R.uniform(0.25, 1.0))
save('estrella_on', room(sat(y, 1.3), 0.8, 0.25, 9000))

# ---------- estrella: brillo mientras dura (bucle de 2 s, sin saltos) ----------
d = 2.0; n = int(SR * d); y = np.zeros(n)
def place_wrap(x, at):
    p = int(SR * at) % n
    for i, v in enumerate(x): y[(p + i) % n] += v
ch = sum(np.sin(2 * np.pi * f * t(d)) for f in [523.25, 659.25, 783.99]) / 3 * (0.5 + 0.5 * np.sin(2 * np.pi * 8 * t(d))) * 0.25  # acorde con trémolo (8 Hz: 16 ciclos exactos)
y += ch
for k in range(16): place_wrap(bell(R.choice([1568, 1760, 2093, 2349, 2637, 3136]) * 1.0, 0.25, 0.07) * R.uniform(0.15, 0.3), k * d / 16 + R.uniform(0, 0.03))
y += bp(R.uniform(-1, 1, n), 4000, 10000) * 0.04
save('estrella_loop', y, loop=True)

# ---------- estrella: atropellar a alguien (golpe con resorte y chispas) ----------
d = 0.7; y = np.zeros(int(SR * d))
place(y, sweep(320, 110, 0.18) * env(0.18, 0.002, 0.07), 0)
place(y, lp(noise(0.15), 600) * env(0.15, 0.002, 0.04) * 0.8, 0)
for k, f in enumerate([1319, 1760, 2349]): place(y, bell(f, 0.4, 0.12) * 0.2, 0.03 + k * 0.035)
save('estrella_golpe', room(sat(y, 2), 0.4, 0.15))

# ---------- reloj lento: tic-tacs que se frenan y el tiempo que «se estira» ----------
d = 1.7; y = np.zeros(int(SR * d)); at = 0; gap = 0.1
for k in range(9):
    f = 2600 if k % 2 == 0 else 2100
    tk = np.zeros(int(SR * 0.06)); place(tk, bp(noise(0.02), f * 0.7, f * 1.3) * env(0.02, 0.0005, 0.004), 0); tk += metal(f * 0.6, 0.06, 0.012) * 0.3
    place(y, tk * (0.7 - k * 0.04), at); at += gap; gap *= 1.22
warp = (sweep(900, 140, 1.4, 0.8) + 0.6 * sweep(906, 141, 1.4, 0.8)) * env(1.4, 0.1, 0.6) * 0.35; place(y, warp, 0.05)
place(y, lp(noise(1.2), 400) * env(1.2, 0.3, 0.4) * 0.3, 0.1)
save('reloj', room(y, 1.0, 0.3, 3000))

# ---------- rayo: chasquido eléctrico y trueno ----------
d = 2.2; y = np.zeros(int(SR * d))
for k in range(6): place(y, hp(noise(0.02), 2000) * env(0.02, 0.0005, 0.004) * R.uniform(0.6, 1.2), R.uniform(0, 0.06))
place(y, bp(noise(0.25), 1500, 9000) * env(0.25, 0.001, 0.05) * 0.9, 0.005)
rum = lp(noise(2.0), 180, 3) * env(2.0, 0.08, 0.55) * 3.0; rum *= 1 + 0.6 * lp(noise(2.0), 4) * 30; place(y, rum, 0.06)
place(y, sweep(90, 40, 0.8) * env(0.8, 0.01, 0.3) * 0.8, 0.03)
save('rayo', room(sat(y, 1.6), 1.2, 0.3, 3000))

# ---------- derrape: chirrido de goma que arranca ----------
d = 0.55; y = np.zeros(int(SR * d))
sq = bp(noise(d), 1500, 2800, 4) * (0.7 + 0.3 * np.sin(2 * np.pi * 37 * t(d))) * env(d, 0.04, 0.2)
tone = np.sin(2 * np.pi * np.cumsum(1150 + 60 * np.sin(2 * np.pi * 9 * t(d)) + R.normal(0, 25, int(SR * d))) / SR) * env(d, 0.05, 0.18) * 0.35
place(y, sq + tone, 0); place(y, lp(noise(0.2), 500) * env(0.2, 0.01, 0.05) * 0.3, 0)
save('derrape', y)

# ---------- miniturbo: petardeo del escape y soplido que sube ----------
d = 0.8; y = np.zeros(int(SR * d))
for k, at in enumerate([0, 0.07, 0.16]): place(y, (lp(noise(0.08), 900) * env(0.08, 0.001, 0.018) * 1.3 + sweep(120, 60, 0.08) * env(0.08, 0.001, 0.03)) * (1 - k * 0.2), at)
wh = noise(0.7); out = np.zeros_like(wh); B = 1024
for i in range(0, len(wh), B):
    q = i / len(wh); f = 500 + 3500 * q; out[i:i + B] = bp(wh[max(0, i - 256):i + B], f * 0.6, f * 1.5)[-len(wh[i:i + B]):]
place(y, out * np.sin(np.pi * t(0.7) / 0.7) * 0.6, 0.05)
save('miniturbo', room(sat(y, 1.8), 0.4, 0.12))

# ---------- placa de impulso: zumbido eléctrico que acelera ----------
d = 0.7; y = np.zeros(int(SR * d))
saw = signal.sawtooth(2 * np.pi * np.cumsum(150 * (12 ** (t(d) / d))) / SR) * env(d, 0.02, 0.3)
place(y, bp(saw, 300, 4000) * 0.4, 0)
place(y, sweep(400, 2200, 0.5, 1.4) * env(0.5, 0.02, 0.25) * 0.35, 0)
place(y, hp(noise(0.5), 3000) * env(0.5, 0.05, 0.15) * 0.2, 0)
save('impulso', room(y, 0.4, 0.15, 6000))

# ---------- salto en rampa: la suspensión que se estira y el aire ----------
d = 0.55; y = np.zeros(int(SR * d))
place(y, sweep(150, 260, 0.12) * env(0.12, 0.003, 0.05) * 0.8, 0)
place(y, metal(330, 0.25, 0.06, (1, 2.4, 3.9)) * 0.25, 0.01)  # resortes
wh = bp(noise(0.5), 400, 2500) * np.sin(np.pi * t(0.5) / 0.5) * 0.4; place(y, wh, 0.04)
save('salto', room(y, 0.3, 0.1))

# ---------- aterrizaje: golpe de goma, amortiguador y traqueteo ----------
d = 0.6; y = np.zeros(int(SR * d))
place(y, sweep(85, 42, 0.25) * env(0.25, 0.002, 0.08) * 1.1, 0)
place(y, lp(noise(0.2), 700) * env(0.2, 0.002, 0.04) * 0.9, 0)
for _ in range(7): place(y, metal(R.uniform(600, 1400), 0.05, 0.01) * R.uniform(0.05, 0.15), R.uniform(0.01, 0.18))
place(y, metal(240, 0.3, 0.08, (1, 2.2, 3.7)) * 0.2, 0.02)
save('aterriza', room(sat(y, 2), 0.3, 0.1))

# ---------- choque entre karts: chapa contra chapa ----------
d = 0.55; y = np.zeros(int(SR * d))
place(y, metal(260, 0.4, 0.08) * 0.7, 0); place(y, metal(410, 0.3, 0.05) * 0.45, 0.004)
place(y, lp(noise(0.15), 900) * env(0.15, 0.001, 0.03) * 0.9, 0)
place(y, hp(noise(0.01), 3000) * 0.5, 0)
save('topeton', room(sat(y, 2.2), 0.35, 0.12))

# ---------- trompo: gomas que derrapan dando vueltas ----------
d = 1.0; y = np.zeros(int(SR * d))
w = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 2.6 * t(d)))  # sube y baja con cada vuelta
sq = bp(noise(d), 1300, 2600, 4) * w * env(d, 0.02, 0.45)
tone = np.sin(2 * np.pi * np.cumsum(1000 + 180 * np.sin(2 * np.pi * 2.6 * t(d))) / SR) * w * env(d, 0.02, 0.4) * 0.3
place(y, sq + tone, 0); place(y, lp(noise(0.25), 400) * env(0.25, 0.002, 0.06) * 0.8, 0)
save('trompo', room(y, 0.4, 0.12))

# ---------- agua: chapuzón con burbujas ----------
d = 1.0; y = np.zeros(int(SR * d))
place(y, lp(noise(0.5), 1800) * env(0.5, 0.005, 0.12) * 0.9, 0)
place(y, lp(noise(0.25), 300) * env(0.25, 0.003, 0.06) * 0.9, 0)
for _ in range(14): place(y, sweep(R.uniform(300, 700), R.uniform(900, 1800), 0.05) * env(0.05, 0.002, 0.015) * R.uniform(0.08, 0.25), R.uniform(0.1, 0.8))
save('agua', room(y, 0.5, 0.2, 5000))

# ---------- bomba que se suelta: golpe de metal y mecha chisporroteando ----------
d = 0.8; y = np.zeros(int(SR * d))
place(y, metal(190, 0.35, 0.07, (1, 2.9, 5.2)) * 0.7, 0)
fz = hp(noise(0.7), 3500) * (0.4 + 0.6 * (R.uniform(0, 1, int(SR * 0.7)) > 0.97)) * env(0.7, 0.05, 0.3) * 0.35; place(y, fz, 0.05)
save('bomba_suelta', room(y, 0.3, 0.1))

# ---------- seto que se rompe: hojas y ramitas ----------
d = 0.7; y = np.zeros(int(SR * d))
rus = bp(noise(0.6), 1800, 7000) * (R.uniform(0, 1, int(SR * 0.6)) ** 3) * env(0.6, 0.01, 0.18) * 1.4; place(y, rus, 0)
for _ in range(6): place(y, bp(noise(0.02), 900, 5000) * env(0.02, 0.0005, 0.005) * R.uniform(0.3, 0.8), R.uniform(0, 0.25))
place(y, lp(noise(0.2), 500) * env(0.2, 0.002, 0.05) * 0.5, 0)
save('seto', room(y, 0.3, 0.1))
print('ok')
