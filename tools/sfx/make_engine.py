# Motor de kart al estilo scooter clásico de dos tiempos (tipo Vespa de los 60): nasal, zumbón, con su «ring-ding».
# (antes: motor de kart monocilíndrico de dos tiempos) sintetizado por explosiones: cada encendido es un golpe de presión
# que excita las resonancias del escape (cámara de expansión) y del cárter. Se generan bucles a varias rpm que el juego
# mezcla y acelera según la velocidad.  Uso: python3 tools/sfx/make_engine.py → assets/sfx/kart/motor_*.wav
import numpy as np, subprocess, os
from scipy import signal
SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'sfx', 'kart')
rng = np.random.default_rng(11)
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'highpass', fs=SR, output='sos'), x)
def reson(x, f, q):  # resonancia (filtro pico)
    b, a = signal.iirpeak(f, q, fs=SR); return signal.lfilter(b, a, x)

def engine(rpm, dur, load=1.0):
    fire = rpm / 60.0                      # dos tiempos: una explosión por vuelta
    n = int(SR * dur * 2); x = np.zeros(n); t = 0.0
    T = int(SR * 0.03); tt = np.arange(T) / SR
    while t < n / SR - 0.03:
        i = int(t * SR); a = (0.85 + rng.normal(0, 0.12)) * (0.6 + 0.4 * load)
        # golpe: chasquido corto + cuerpo grave que decae rápido
        k = np.exp(-tt * (900 + rpm * 0.05)) * (rng.normal(0, 1, T) * 0.6) + 0.45 * np.exp(-tt * (260 + rpm * 0.02)) * np.sin(2 * np.pi * (fire * 1.0 + 70) * tt) + np.exp(-tt * 2500) * 1.4
        x[i:i + T] += a * k
        t += (1.0 / fire) * (1 + rng.normal(0, 0.018 if rpm < 4000 else 0.008))
    # resonancias del escape y del cárter (suben un poco con las rpm, como el tubo caliente)
    y = (reson(x, 95 + rpm * 0.004, 4) * 0.9 + reson(x, 420, 6) * 0.8 + reson(x, 720 + rpm * 0.02, 9) * 1.1 + reson(x, 1450 + rpm * 0.03, 10) * 0.8 * load + reson(x, 2600, 9) * 0.35 * load)
    # «ring-ding»: el tintineo metálico del dos tiempos
    y = y + 0.18 * reson(hp(x, 2000), 3900, 25) * (1.2 - load)
    y = lp(y, 3400 + rpm * 0.3, 2) + 0.25 * lp(x, 400)
    # aspiración: soplido modulado por los encendidos
    hiss = bp(rng.normal(0, 1, n), 1800, 5200) * (0.04 + 0.05 * load) * (0.6 + 0.4 * np.abs(np.sin(np.pi * fire * np.arange(n) / SR)))
    y = y + hiss
    y = np.tanh(y / (np.std(y) * 2.2 + 1e-9) * 1.4)   # saturación suave (suena «lleno»)
    y = hp(y, 45)
    # bucle sin corte: la mitad final se funde con el principio
    m = n // 2; fade = np.linspace(0, 1, m // 4)
    out = y[:m].copy(); tail = y[m:m + len(fade)]
    out[:len(fade)] = out[:len(fade)] * fade + tail * (1 - fade)
    return out / (np.max(np.abs(out)) + 1e-9) * 0.9

def save(name, x):
    os.makedirs(OUT, exist_ok=True); wav = os.path.join(OUT, name + '.wav')
    # WAV a 22 kHz: los mp3 agregan silencio al principio y al final, y el bucle haría «clic»
    from scipy.io import wavfile; P = 2048; y = signal.resample_poly(np.concatenate([x[-P:], x, x[:P]]), 1, 2)[P // 2:-P // 2]; wavfile.write(wav, SR // 2, (np.clip(y, -1, 1) * 32767).astype(np.int16))

# Timbre de referencia: envolvente espectral media (dB por bandas logarítmicas de 60 a 9000 Hz) medida en una grabación
# de una Vespa clásica andando (solo como guía de ecualización; no se usa ningún sonido de la grabación).
REF = [24.5, 24.5, 25.1, 21.2, 17.8, 16.4, 15.1, 16.1, 16.5, 14.2, 10.4, 14.4, 15, 11.7, 7.7, 8.4, 9, 9, 11.3, 10.4, 11.7, 11.9, 7.4, 7.4, 4.7, 6.4, 7, 3.8, 0.8, 2.1, -1.2, -4.2, -5.5, -5.2, -7.2, -9.4, -10.2, -11, -8.8, -13.6]
EDGES = [60 * (9000 / 60) ** (i / 40) for i in range(41)]
def bands(y):
    N = 4096; acc = np.zeros(40); n = 0
    for s0 in range(0, len(y) - N, N // 2):
        w = y[s0:s0 + N] * np.hanning(N); P = np.abs(np.fft.rfft(w)) ** 2
        for b in range(40):
            i0 = round(EDGES[b] * N / SR); i1 = max(i0 + 1, round(EDGES[b + 1] * N / SR)); acc[b] += 10 * np.log10(P[i0:i1].mean() + 1e-12)
        n += 1
    return acc / n
def match(y, it=3):
    for _ in range(it):
        d = np.array(REF) - bands(y); d -= d.mean(); d = np.convolve(d, [0.25, 0.5, 0.25], 'same')
        cf = [np.sqrt(EDGES[b] * EDGES[b + 1]) for b in range(40)]
        f = [0] + cf + [SR / 2]; g = [10 ** (d[0] / 20)] + [10 ** (v / 20) for v in d] + [10 ** (d[-1] / 20) * 0.5]
        h = signal.firwin2(2047, np.array(f) / (SR / 2), g); y = signal.fftconvolve(np.concatenate([y[-1023:], y, y[:1023]]), h, 'valid')[:len(y)]
    return y / (np.max(np.abs(y)) + 1e-9) * 0.9
# más ronco: graves medios reforzados, saturación (armónicos ásperos) y un raspado de escape en cada explosión
def ronco(y0, load):
    P = 4096; y = np.concatenate([y0[-P:], y0, y0[:P]]); n = len(y)  # se procesa «en círculo» para que el bucle no haga clic
    env = np.abs(signal.hilbert(lp(y, 300))); env /= env.max() + 1e-9
    rasp = bp(rng.normal(0, 1, n), 700, 2600) * env ** 1.5 * (0.22 + 0.12 * load)
    z = y + 0.55 * bp(y, 120, 420) + rasp
    z = np.tanh(z * 2.4) / np.tanh(2.4)
    z = (z + 0.3 * lp(z, 250))[P:-P]
    return z / (np.max(np.abs(z)) + 1e-9) * 0.9
for name, rpm, load in [('motor_1', 2500, 0.4), ('motor_2', 3500, 0.65), ('motor_3', 4700, 0.85), ('motor_4', 6000, 1.0)]:
    y = ronco(match(engine(rpm, 1.6, load)), load); save(name, y); print(name, rpm, 'dif media dB', round(float(np.abs(np.array(REF) - bands(y) - (np.array(REF) - bands(y)).mean()).mean()), 1))
