# Semáforo de salida: cada luz que se enciende (golpe de relé + tono eléctrico que sube) y el apagón final.
# Uso: python3 tools/sfx/make_lights.py → assets/sfx/kart/luz_1..5.wav, apagon.wav
import numpy as np, os
from scipy import signal
from scipy.io import wavfile
SR = 44100; rng = np.random.default_rng(3)
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'sfx', 'kart')
def t(d): return np.arange(int(SR * d)) / SR
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f): return signal.sosfilt(signal.butter(2, f, 'lowpass', fs=SR, output='sos'), x)
def at(x, s, total): y = np.zeros(int(SR * total)); i = int(SR * s); y[i:i + len(x)] += x[:len(y) - i]; return y
def room(x, wet=0.2, dur=0.9):
    ir = rng.normal(0, 1, int(SR * dur)) * np.exp(-t(dur) * 6); ir = lp(ir, 4500); ir /= np.sqrt(np.sum(ir ** 2)); return x + wet * signal.fftconvolve(x, ir)[:len(x)]
def save(name, x, peak=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak; os.makedirs(OUT, exist_ok=True)
    wavfile.write(os.path.join(OUT, name + '.wav'), 22050, (signal.resample_poly(x, 1, 2) * 32767).astype(np.int16))
def relay(d=0.08, f=1800):  # golpe seco del relé del semáforo
    tt = t(d); return bp(rng.normal(0, 1, len(tt)), f * 0.5, f * 1.6) * np.exp(-tt * 90) + 0.8 * np.sin(2 * np.pi * 95 * tt) * np.exp(-tt * 45)
def tone(f, d=0.42):  # tono eléctrico: cuadrada suave con zumbido
    tt = t(d); e = np.minimum(1, tt / 0.004) * np.exp(-tt * 5.5); sq = np.tanh(3 * np.sin(2 * np.pi * f * tt)) + 0.3 * np.sin(2 * np.pi * f * 2 * tt)
    return lp(sq * e, 3500) * 0.55 + 0.12 * np.sin(2 * np.pi * 100 * tt) * e
base = 392.0
for i in range(5):
    f = base * 2 ** (i * 2 / 12)  # sube un tono por luz
    save(f'luz_{i + 1}', room(at(relay(), 0, 0.6) + at(tone(f) * (0.8 + 0.08 * i), 0.005, 0.6), 0.15), 0.8 + 0.02 * i)
# apagón: todos los relés a la vez, golpe grave, ráfaga de aire y acorde brillante que sale disparado
D = 1.6; tt = t(D)
boom = np.sin(2 * np.pi * (48 + 60 * np.exp(-tt * 12)) * tt) * np.exp(-tt * 3.2) * 1.3
whoosh = bp(rng.normal(0, 1, len(tt)), 600, 6000) * (np.minimum(1, tt / 0.03) * np.exp(-tt * 3.5)) * 0.5
chord = sum(np.tanh(2 * np.sin(2 * np.pi * f * tt)) for f in (523.3, 659.3, 784.0, 1046.5)) * np.exp(-tt * 2.4) * 0.22 * np.minimum(1, tt / 0.01)
riser = np.sin(2 * np.pi * np.cumsum(600 + 900 * tt / D) / SR) * np.exp(-tt * 2) * 0.12
clunks = sum(at(relay(0.06, 1500 + 300 * k), 0.006 * k, D) for k in range(5)) * 0.7
save('apagon', room(boom + whoosh + lp(chord, 6000) + riser + clunks, 0.22, 1.2), 0.95)
print('ok')
