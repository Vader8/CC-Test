#!/usr/bin/env python3
"""Звук для стінгера UC RL: синтез без сторонніх бібліотек (лише стандартна бібліотека Python).

Таймінги збігаються з кадрами у src/Stinger.jsx (60 fps):
  0.00–0.47 с  свист м'яча на бусті (зліва направо)
  0.38–0.63 с  «втягування» перед ударом (емблема летить із камери)
  0.633 с      удар емблеми (кадр 38): саб-бум, клац, металевий дзвін
  0.80–0.90 с  розсічення кадру (лінія зліва направо)
  0.90–1.67 с  виліт шарів
Запуск: python3 scripts/gen-stinger-audio.py  →  public/stinger.wav
"""
import math
import os
import random
import struct
import wave

SR = 48000
DUR = 100 / 60
N = int(SR * DUR)
FPS = 60
T_IMPACT = 38 / FPS
T_SLASH = 48 / FPS
T_OUT = 54 / FPS

rng = random.Random(1991)
noise_l = [rng.uniform(-1, 1) for _ in range(N)]
noise_r = [rng.uniform(-1, 1) for _ in range(N)]
noise_m = [rng.uniform(-1, 1) for _ in range(N)]

L = [0.0] * N
R = [0.0] * N


class Biquad:
    """RBJ-фільтр зі змінною частотою (коефіцієнти перераховуються на кожному семплі)."""

    def __init__(self, kind):
        self.kind = kind
        self.x1 = self.x2 = self.y1 = self.y2 = 0.0

    def __call__(self, x, f, q):
        f = min(max(f, 10.0), SR * 0.45)
        w0 = 2 * math.pi * f / SR
        cw, sw = math.cos(w0), math.sin(w0)
        a = sw / (2 * q)
        if self.kind == 'bp':
            b0, b1, b2 = a, 0.0, -a
        elif self.kind == 'hp':
            b0, b1, b2 = (1 + cw) / 2, -(1 + cw), (1 + cw) / 2
        else:  # lp
            b0, b1, b2 = (1 - cw) / 2, 1 - cw, (1 - cw) / 2
        a0, a1, a2 = 1 + a, -2 * cw, 1 - a
        y = (b0 * x + b1 * self.x1 + b2 * self.x2 - a1 * self.y1 - a2 * self.y2) / a0
        self.x2, self.x1 = self.x1, x
        self.y2, self.y1 = self.y1, y
        return y


def pan_gains(p):
    """p від -1 (ліво) до 1 (право), рівнопотужне панорамування."""
    a = (p + 1) * math.pi / 4
    return math.cos(a), math.sin(a)


def span(t0, t1):
    return range(max(0, int(t0 * SR)), min(N, int(t1 * SR)))


# 1. Свист м'яча: смуговий шум 280 → 3400 Гц, наростає, панорама зліва направо
bl, br, rum = Biquad('bp'), Biquad('bp'), Biquad('lp')
for i in span(0, 0.58):
    t = i / SR
    p = min(t / 0.47, 1.0)
    f = 280 * (3400 / 280) ** (p ** 1.4)
    env = p ** 2.4 if t < 0.47 else math.exp(-(t - 0.47) / 0.035)
    gl, gr = pan_gains(-0.85 + 1.7 * p)
    low = rum(noise_m[i], 180 + 220 * p, 0.7) * 0.9
    L[i] += (bl(noise_l[i], f, 1.3) * 1.6 + low) * env * gl * 0.9
    R[i] += (br(noise_r[i], f * 1.03, 1.3) * 1.6 + low) * env * gr * 0.9

# 2. Втягування перед ударом: верхній шум, що різко наростає й обривається
hl, hr = Biquad('hp'), Biquad('hp')
for i in span(0.38, T_IMPACT):
    t = i / SR
    p = (t - 0.38) / (T_IMPACT - 0.38)
    env = p ** 3.2 * 0.55
    L[i] += hl(noise_l[i], 2500 + 3000 * p, 0.7) * env
    R[i] += hr(noise_r[i], 2600 + 3000 * p, 0.7) * env

# 3. Удар: саб-бум зі спадом частоти, клац, тіло, металевий «дзвін» м'яча
ph = 0.0
cl, body = Biquad('hp'), Biquad('bp')
for i in span(T_IMPACT, DUR):
    tau = i / SR - T_IMPACT
    f = 36 + 74 * math.exp(-tau / 0.055)
    ph += 2 * math.pi * f / SR
    att = min(1.0, tau / 0.002)
    boom = math.tanh(1.8 * math.sin(ph)) * math.exp(-tau / 0.34) * att * 0.95
    click = cl(noise_m[i], 2200, 0.7) * math.exp(-tau / 0.004) * 1.4
    thud = body(noise_m[i], 950, 0.8) * math.exp(-tau / 0.085) * 1.3
    ring_l = (math.sin(2 * math.pi * 1046 * tau) * 0.5 + math.sin(2 * math.pi * 1571 * tau) * 0.35
              + math.sin(2 * math.pi * 2637 * tau) * 0.2) * math.exp(-tau / 0.2) * 0.11
    ring_r = (math.sin(2 * math.pi * 1049 * tau) * 0.5 + math.sin(2 * math.pi * 1566 * tau) * 0.35
              + math.sin(2 * math.pi * 2641 * tau) * 0.2) * math.exp(-tau / 0.2) * 0.11
    L[i] += boom + click + thud + ring_l
    R[i] += boom + click + thud + ring_r

# 4. Розсічення: швидкий «вжух» угору по частоті + металевий призвук, зліва направо
sl, sr_ = Biquad('bp'), Biquad('bp')
for i in span(T_SLASH, T_SLASH + 0.28):
    tau = i / SR - T_SLASH
    p = min(tau / 0.1, 1.0)
    f = 1800 * (9000 / 1800) ** p
    env = min(1.0, tau / 0.006) * (math.exp(-(tau - 0.1) / 0.05) if tau > 0.1 else 1.0) * 0.55
    shing = (math.sin(2 * math.pi * 3150 * tau) * 0.6 + math.sin(2 * math.pi * 4720 * tau) * 0.4) \
        * math.exp(-tau / 0.09) * 0.07
    gl, gr = pan_gains(-0.7 + 1.4 * p)
    L[i] += (sl(noise_l[i], f, 2.0) * 1.8 * env + shing) * gl
    R[i] += (sr_(noise_r[i], f, 2.0) * 1.8 * env + shing) * gr

# 5. Виліт шарів: широкий стерео-свист 2600 → 320 Гц
ol, orr, orum = Biquad('bp'), Biquad('bp'), Biquad('lp')
for i in span(T_OUT, DUR):
    tau = i / SR - T_OUT
    p = min(tau / 0.5, 1.0)
    f = 2600 * (320 / 2600) ** (p ** 0.8)
    env = min(1.0, tau / 0.045) * math.exp(-tau / 0.24) * 0.95
    low = orum(noise_m[i], 260, 0.7) * 0.7
    L[i] += (ol(noise_l[i], f, 1.1) * 1.6 + low) * env
    R[i] += (orr(noise_r[i], f * 0.97, 1.1) * 1.6 + low) * env


# 6. Простір: невеликий ревер Шредера (4 гребінчасті + 2 all-pass)
def reverb(x, combs=(1557, 1617, 1491, 1422), aps=(225, 556), fb=0.78, damp=0.3):
    out = [0.0] * len(x)
    for d in combs:
        buf = [0.0] * d
        idx, lp = 0, 0.0
        for i, s in enumerate(x):
            y = buf[idx]
            lp = y * (1 - damp) + lp * damp
            buf[idx] = s + lp * fb
            idx = (idx + 1) % d
            out[i] += y * 0.25
    for d in aps:
        buf = [0.0] * d
        idx = 0
        for i in range(len(out)):
            b = buf[idx]
            y = -out[i] + b
            buf[idx] = out[i] + b * 0.5
            idx = (idx + 1) % d
            out[i] = y
    return out


wl = reverb(L)
wr = reverb(R, combs=(1580, 1640, 1514, 1445))
L = [d + w * 0.22 for d, w in zip(L, wl)]
R = [d + w * 0.22 for d, w in zip(R, wr)]

# 7. Мастер: м'яке обмеження, нормалізація до -1 дБ, згасання в кінці
L = [math.tanh(s * 1.15) for s in L]
R = [math.tanh(s * 1.15) for s in R]
peak = max(max(abs(s) for s in L), max(abs(s) for s in R)) or 1.0
g = 0.89 / peak
fade = int(0.08 * SR)
frames = bytearray()
for i in range(N):
    k = g * (min(1.0, (N - 1 - i) / fade))
    frames += struct.pack('<hh', int(L[i] * k * 32767), int(R[i] * k * 32767))

out = os.path.join(os.path.dirname(__file__), '..', 'public', 'stinger.wav')
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(bytes(frames))
print('stinger.wav', DUR, 's, peak gain', round(g, 3))
