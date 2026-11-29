# Bucles de motor a partir de una grabación con aceleración (ralentí → subida → bajada):
# se sigue el tono del motor, se «endereza» un tramo de la subida a un tono fijo y se corta en ciclos enteros.
# Uso: python3 loops_from_recording.py <audio> <carpeta_salida>
import sys, os, subprocess, numpy as np
from scipy import signal
from scipy.io import wavfile
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
SR = 44100; tmp = '/tmp/_rec.wav'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', str(SR), tmp], check=True)
_, x = wavfile.read(tmp); x = x.astype(np.float64) / 32768
# seguimiento de tono (autocorrelación) cada 5 ms
hop, W = SR // 200, 4096; T, F, C = [], [], []
for s in range(0, len(x) - W, hop):
    seg = x[s:s + W] - x[s:s + W].mean(); r = np.fft.irfft(np.abs(np.fft.rfft(seg, 2 * W)) ** 2)[:W]; r /= r[0] + 1e-12
    lo, hi = SR // 260, SR // 33; L = lo + np.argmax(r[lo:hi])
    if 1 <= L - lo < hi - lo - 1:  # interpolación parabólica
        a, b, c = r[L - 1], r[L], r[L + 1]; L = L + 0.5 * (a - c) / (a - 2 * b + c + 1e-12)
    T.append((s + W / 2) / SR); F.append(SR / L); C.append(r[int(round(L))])
T, F, C = map(np.array, (T, F, C)); F = signal.medfilt(F, 9)
def straighten(t0, t1, fc, cycles):
    # fase acumulada del motor y remuestreo para que el tono quede fijo en fc
    m = (T >= t0) & (T <= t1); tt, ff = T[m], F[m]
    ph = np.concatenate([[0], np.cumsum(ff[1:] * np.diff(tt))])
    # tramo de 'cycles' ciclos centrado donde el tono vale fc
    k = np.argmin(np.abs(ff - fc)); pc = ph[k]; p0, p1 = pc - cycles / 2, pc + cycles / 2
    n = int(round(cycles / fc * SR)); target = np.linspace(p0, p1, n, endpoint=False)
    times = np.interp(target, ph, tt); y = np.interp(times * SR, np.arange(len(x)), x)
    return y
def loopify(y, fade=0.04):
    # funde el final con el principio para que el bucle no tenga corte
    nf = int(fade * SR); z = y[:-nf].copy(); z[:nf] = z[:nf] * np.linspace(0, 1, nf) + y[-nf:] * np.linspace(1, 0, nf); return z
def save(name, y):
    y = y / (np.max(np.abs(y)) + 1e-9) * 0.9; P = 2048
    z = signal.resample_poly(np.concatenate([y[-P:], y, y[:P]]), 1, 2)[P // 2:-P // 2]
    wavfile.write(os.path.join(out, name + '.wav'), SR // 2, (np.clip(z, -1, 1) * 32767).astype(np.int16))
# ralentí: tramo inicial tal cual (3 s), en bucle
save('motor_0', loopify(x[int(0.3 * SR):int(3.3 * SR)], 0.12))
info = []
for i, fc in enumerate([45, 62, 80, 98]):
    cyc = int(round(0.7 * fc)); y = straighten(12.3, 18.2, fc, cyc + int(0.04 * fc) + 1)
    save(f'motor_{i + 1}', loopify(y)); info.append((f'motor_{i + 1}', round(fc * 60)))
print(info)
