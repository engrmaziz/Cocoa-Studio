# Self-generated ambient score (no samples, no third-party audio): warm detuned pad + soft felt-piano plucks + brown-noise air.
import numpy as np, wave, sys
SR = 48000; DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 36.0; OUT = sys.argv[1]
t = np.arange(int(SR * DUR)) / SR
rng = np.random.default_rng(3)
def env(t0, a, r, length):
    e = np.zeros_like(t); m = (t >= t0)
    tt = t[m] - t0; e[m] = np.minimum(tt / a, 1) * np.exp(-np.maximum(tt - a, 0) / r); return e
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
chords = [[50, 57, 62, 64, 69], [46, 53, 58, 62, 65], [43, 50, 55, 58, 62], [45, 52, 57, 61, 64]]  # Dm9, Bbmaj7, Gm9, A7sus-ish
L = np.zeros_like(t); R = np.zeros_like(t); seg = DUR / len(chords)
for ci, ch in enumerate(chords):
    t0 = ci * seg; fade = np.clip((t - t0 + 1.5) / 3, 0, 1) * np.clip((t0 + seg + 1.5 - t) / 3, 0, 1)
    for k, n in enumerate(ch):
        for det, pan in ((-6, 0.3), (6, 0.7)):
            f = hz(n) * 2 ** (det / 1200); ph = rng.uniform(0, 6.28)
            s = np.sin(2 * np.pi * f * t + ph) + 0.25 * np.sin(4 * np.pi * f * t + ph) + 0.08 * np.sin(6 * np.pi * f * t)
            amp = 0.035 / (1 + k * 0.35) * fade * (0.8 + 0.2 * np.sin(2 * np.pi * (0.07 + k * 0.013) * t))
            L += s * amp * (1 - pan); R += s * amp * pan
# felt piano plucks on chord tones
for i in range(int(DUR / 1.5)):
    t0 = 0.8 + i * 1.5 + rng.uniform(-0.05, 0.05); ch = chords[min(int(t0 / seg), len(chords) - 1)]
    n = ch[rng.integers(1, len(ch))] + 12 * rng.integers(1, 3); f = hz(n); e = env(t0, 0.006, 1.4, 3)
    s = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-(t - t0).clip(0) * 4)) * e * 0.05
    p = rng.uniform(0.25, 0.75); L += s * (1 - p); R += s * p
# brown noise "air", low-passed
w = rng.standard_normal(len(t)); b = np.cumsum(w); b -= np.convolve(b, np.ones(4801) / 4801, 'same'); b /= np.abs(b).max()
L += b * 0.02; R += np.roll(b, 2400) * 0.02
# simple feedback-delay reverb
for d, g in ((0.113, 0.35), (0.271, 0.25), (0.419, 0.18), (0.733, 0.1)):
    n = int(d * SR); L[n:] += R[:-n] * g; R[n:] += L[:-n] * g
fade = np.clip(t / 2.5, 0, 1) * np.clip((DUR - t) / 3, 0, 1)
L *= fade; R *= fade; m = max(np.abs(L).max(), np.abs(R).max()); L /= m / 0.7; R /= m / 0.7
pcm = (np.stack([L, R], 1) * 32767).astype(np.int16)
with wave.open(OUT, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())
print('wrote', OUT, DUR)
