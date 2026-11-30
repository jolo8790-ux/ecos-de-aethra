# Caja de madera que se rompe (síntesis por modos de madera): golpe seco, tablas que crujen y se parten,
# astillas, y trozos que caen y rebotan en el suelo. Tres variantes → assets/sfx/arena/caja1..3.mp3
# Uso: python3 tools/sfx/make_crate.py
import numpy as np, subprocess, os, wave
from scipy import signal

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'sfx', 'arena')

def t(d): return np.arange(int(SR * d)) / SR
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'highpass', fs=SR, output='sos'), x)

def wood(r, f0, dec, amp, d=0.5, bright=1.0):
    """Golpe en una tabla: varios modos de vibración (no armónicos), cada uno con su caída; los agudos se apagan antes."""
    tt = t(d); y = np.zeros_like(tt)
    for k, ratio in enumerate([1.0, 2.32, 3.86, 5.41, 7.1]):
        f = f0 * ratio * r.uniform(0.96, 1.04)
        y += np.sin(2 * np.pi * f * tt + r.uniform(0, 6)) * np.exp(-tt / (dec / (1 + k * 0.9 * bright))) * (0.8 ** k) * r.uniform(0.6, 1)
    exc = bp(r.uniform(-1, 1, len(tt)), 400, 5000) * np.exp(-tt / 0.004) * 0.6  # el contacto
    return (y + exc) * amp

def place(buf, x, at):
    p = int(SR * at)
    if p >= len(buf): return
    n = min(len(x), len(buf) - p); buf[p:p + n] += x[:n]

def crate(seed, d=1.1):
    r = np.random.default_rng(seed); y = np.zeros(int(SR * d))
    # 1) golpe contra la caja: «tok» grave de la caja entera + cuerpo de aire
    place(y, wood(r, r.uniform(150, 180), 0.06, 1.0, 0.4, 0.8), 0)
    place(y, lp(r.uniform(-1, 1, int(SR * 0.2)), 300) * np.exp(-t(0.2) / 0.035) * 1.1, 0)
    # 2) las tablas se parten: crujidos rapidísimos (fibras que ceden) y dos o tres chasquidos fuertes
    for k in range(int(r.integers(2, 4))):
        at = 0.012 + k * r.uniform(0.02, 0.05)
        sn = r.uniform(-1, 1, int(SR * 0.09)); sn = bp(sn, 900, 6000) * np.exp(-t(0.09) / r.uniform(0.008, 0.02))
        # fibras: microchasquidos encadenados
        for j in range(int(r.integers(6, 14))):
            q = int(SR * r.uniform(0, 0.05)); g = hp(r.uniform(-1, 1, 90), 2500) * r.uniform(0.2, 0.7); sn[q:q + 90] += g[:max(0, len(sn) - q)]
        place(y, sn * r.uniform(0.7, 1.0), at)
        place(y, wood(r, r.uniform(380, 620), 0.025, 0.55, 0.2, 1.4), at)  # la tabla que vibra al partirse
    # 3) astillas que salen volando (chasquidos finos y secos)
    for _ in range(int(r.integers(14, 24))):
        at = r.uniform(0.03, 0.35); n = int(SR * 0.012)
        g = bp(r.uniform(-1, 1, n), 2500, 9000) * np.exp(-t(0.012) / 0.002) * r.uniform(0.05, 0.22); place(y, g, at)
    # 4) trozos que caen y rebotan: «toc» cada vez más suaves y más seguidos
    for piece in range(int(r.integers(3, 6))):
        at = r.uniform(0.22, 0.42); gap = r.uniform(0.09, 0.16); a = r.uniform(0.25, 0.45); f0 = r.uniform(300, 900)
        for b in range(int(r.integers(2, 5))):
            place(y, wood(r, f0, 0.018, a, 0.12, 1.2), at); at += gap; gap *= r.uniform(0.55, 0.75); a *= r.uniform(0.45, 0.65)
    # 5) un poco de sala (rebote corto) y saturación suave
    ir = r.uniform(-1, 1, int(SR * 0.35)) * np.exp(-t(0.35) / 0.06); ir = lp(ir, 3500); ir /= np.sqrt(np.sum(ir ** 2))
    y = y + 0.12 * signal.fftconvolve(y, ir)[:len(y)]
    y = np.tanh(y * 1.6) / np.tanh(1.6)
    y = hp(y, 60)
    return y

def save(name, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.95; n = int(SR * 0.12); x[-n:] *= np.linspace(1, 0, n)
    wav = os.path.join('/tmp', name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-b:a', '112k', os.path.join(OUT, name + '.mp3')], check=True)

for i, seed in enumerate([101, 202, 303]):
    save(f'caja{i + 1}', crate(seed))
print('ok')
