# Sonidos de los menús: marimba y madera suaves (mover, elegir pestaña, aceptar, volver, abrir).
# Uso: python3 tools/sfx/make_ui.py → assets/sfx/ui/*.wav
import numpy as np, os
from scipy import signal
from scipy.io import wavfile
SR = 44100; rng = np.random.default_rng(5)
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'sfx', 'ui')
def t(d): return np.arange(int(SR * d)) / SR
def lp(x, f): return signal.sosfilt(signal.butter(2, f, 'lowpass', fs=SR, output='sos'), x)
def bp(x, lo, hi): return signal.sosfilt(signal.butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def marimba(f, d=0.35, dec=9.0, bright=0.35):
    tt = t(d); e = np.exp(-tt * dec) * np.minimum(1, tt / 0.002)
    return e * (np.sin(2 * np.pi * f * tt) + bright * np.exp(-tt * dec * 3) * np.sin(2 * np.pi * f * 3.93 * tt) + 0.12 * np.exp(-tt * dec * 5) * np.sin(2 * np.pi * f * 9.2 * tt))
def tick(f=1900, d=0.05):
    tt = t(d); return bp(rng.normal(0, 1, len(tt)), f * 0.7, f * 1.4) * np.exp(-tt * 140) * 0.8 + np.sin(2 * np.pi * f * 0.55 * tt) * np.exp(-tt * 90) * 0.5
def at(x, start, total):
    y = np.zeros(int(SR * total)); i = int(SR * start); y[i:i + len(x)] += x[:len(y) - i]; return y
def room(x, wet=0.12):
    ir = rng.normal(0, 1, int(SR * 0.35)) * np.exp(-t(0.35) * 14); ir = lp(ir, 5000); ir /= np.sqrt(np.sum(ir ** 2))
    return x + wet * signal.fftconvolve(x, ir)[:len(x)]
def save(name, x, peak=0.85):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak; os.makedirs(OUT, exist_ok=True)
    wavfile.write(os.path.join(OUT, name + '.wav'), 22050, (signal.resample_poly(x, 1, 2) * 32767).astype(np.int16))
E5, G5, B5, D6, E6, G6, B6 = 659.3, 784.0, 987.8, 1174.7, 1318.5, 1568.0, 1975.5
save('mover', room(tick(2100, 0.06) + 0.35 * marimba(B6, 0.06, 60, 0.1)), 0.55)
save('lado', room(at(bp(rng.normal(0, 1, int(SR * 0.09)), 2500, 7000) * np.hanning(int(SR * 0.09)) * 0.35, 0, 0.16) + at(tick(1600, 0.05), 0.05, 0.16) + at(0.3 * marimba(G6, 0.1, 40, 0.2), 0.05, 0.16)), 0.6)
save('aceptar', room(at(marimba(E6, 0.4, 10), 0, 0.5) + at(marimba(B6, 0.4, 9) * 0.9, 0.07, 0.5) + at(0.25 * marimba(E6 * 2, 0.3, 12, 0.1), 0.09, 0.5), 0.18), 0.8)
save('atras', room(at(marimba(B5, 0.3, 12), 0, 0.42) + at(marimba(E5, 0.32, 10) * 0.9, 0.07, 0.42)), 0.7)
save('abrir', room(at(bp(rng.normal(0, 1, int(SR * 0.22)), 900, 4200) * np.linspace(0, 1, int(SR * 0.22)) ** 2 * 0.25, 0, 0.6) + at(marimba(G5, 0.3, 9), 0.18, 0.6) + at(marimba(D6, 0.3, 9), 0.23, 0.6) + at(marimba(G6, 0.35, 8) * 0.8, 0.28, 0.6), 0.22), 0.75)
print('ok')
