"""Realistic procedural sound effects (numpy only, no samples, no downloads). Imported by tools/mix.py.

Every function returns a STEREO array (n, 2) at SR. They are built the way a sound designer layers a real effect:
a transient (the attack you feel), a body (the pitch / resonance you recognise) and a tail (debris, ring, rumble),
then mix.py puts the whole effects bus through a short room reverb so they sit in the same workshop.

  boom (big explosion) · smallboom (a weak pop) · poof (little puffs) · clank (heavy metal drop / lid) · clink (light
  metal) · clunk (piston knock) · tick (valve click) · ratchet (screwing in, freewheel) · chain (chain rattle) ·
  metalslide (a part sliding in) · creak (metal under stress) · whoosh (pan sweep) · gasrush (hot gas rushing out) ·
  spray (spray bottle) · strike (match) · fwoomp (fuel flash) · fuse (lit fuse) · zap (spark plug) · steam (hot touch) ·
  pings (hot metal ticking) · wind (cooling air) · engine (single cylinder, dur, r0 -> r1 = seconds between firings) ·
  thump (cardboard / soft drop) · cough · pop (UI pop) · click (finger tap) · ding · sparkle · boing · heartbeat
"""
import numpy as np
from scipy import signal

SR = 48000
rng = np.random.default_rng(7)


def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def lp(x, f, o=2): b, a = signal.butter(o, min(f, SR / 2 - 200) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), min(f1, SR / 2 - 200) / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def dec(n, tau, att=0.002):
    t = np.arange(n) / SR; return np.minimum(1, t / max(att, 1e-4)) * np.exp(-t / tau)
def norm(x, p=1.0): return x / (np.abs(x).max() + 1e-9) * p
def st(x, pan=0.0, width=0.0):
    """mono -> stereo with a pan (-1 left .. 1 right) and a little decorrelated width"""
    l, r = x * (1 - max(0, pan)), x * (1 + min(0, pan))
    if width: d = int(0.0007 * SR); r = np.concatenate([np.zeros(d), r[:-d]]) * (1 - width * 0.3) + r * width * 0.3
    return np.stack([l, r], 1)
def pad(a, n): return a if len(a) >= n else np.concatenate([a, np.zeros(n - len(a))])
def add(dst, src, at):
    i = int(at * SR); n = min(len(src), len(dst) - i)
    if n > 0: dst[i:i + n] += src[:n]
def modal(freqs, taus, amps, d, jitter=0.02):
    t = tt(d); x = np.zeros(len(t))
    for f, tau, a in zip(freqs, taus, amps):
        f *= 1 + rng.uniform(-jitter, jitter); x += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t / tau)
    return x


# ── explosions ──
def boom(**_):
    d = 3.0; n = int(d * SR); t = tt(d)
    crack = hp(noise(d), 700) * dec(n, 0.012, 0.0005)                                    # the sharp attack
    sub = np.sin(2 * np.pi * np.cumsum(32 + 75 * np.exp(-t * 9)) / SR) * dec(n, 0.55, 0.003)  # the chest thump
    body = lp(noise(d), 900) * dec(n, 0.38, 0.004)                                       # the blast
    rumble = lp(noise(d), 160, 4) * dec(n, 1.1, 0.03) * 2.2                              # rolling low tail
    deb = np.zeros(n)                                                                    # debris crackle
    for _ in range(140):
        i = int(rng.uniform(0.05, 1.6) ** 1.3 / 1.6 ** 0.3 * SR); g = int(0.004 * SR)
        if i + g < n: deb[i:i + g] += rng.standard_normal(g) * rng.uniform(0.2, 1) * np.exp(-i / SR / 0.6)
    deb = bp(deb, 1200, 7000)
    x = norm(crack) * 0.6 + norm(sub) * 1.0 + norm(body) * 0.8 + norm(rumble) * 0.55 + norm(deb) * 0.22
    x = np.tanh(1.4 * x)
    return st(x, 0, 1)

def smallboom(**_):
    d = 0.9; n = int(d * SR); t = tt(d)
    sub = np.sin(2 * np.pi * np.cumsum(60 + 60 * np.exp(-t * 20)) / SR) * dec(n, 0.12, 0.002)
    body = lp(noise(d), 1400) * dec(n, 0.07, 0.001)
    return st(np.tanh(1.3 * (norm(sub) * 0.9 + norm(body) * 0.7)))

def poof(**_):
    d = 0.5; n = int(d * SR); x = np.zeros(n)
    for k in range(5):
        b = lp(noise(0.12), rng.uniform(700, 1500)) * dec(int(0.12 * SR), 0.03, 0.002); add(x, b * rng.uniform(0.5, 1), k * 0.07)
    return st(norm(x), 0, 1)


# ── metal ──
def clank(**_):
    d = 1.6; n = int(d * SR); t = tt(d)
    ring = modal([212, 487, 731, 1093, 1530, 2210, 3170, 4380], [0.55, 0.42, 0.35, 0.28, 0.2, 0.14, 0.09, 0.06], [1, .8, .6, .55, .45, .35, .25, .18], d)
    thump = np.sin(2 * np.pi * np.cumsum(55 + 70 * np.exp(-t * 30)) / SR) * dec(n, 0.09, 0.001)
    hit = hp(noise(d), 1500) * dec(n, 0.006, 0.0003)
    return st(norm(ring) * 0.55 + norm(thump) * 0.9 + norm(hit) * 0.5, 0, 1)

def clink(**_):
    d = 0.7; n = int(d * SR)
    ring = modal([1180, 1840, 2650, 3720, 5100], [0.25, 0.18, 0.12, 0.08, 0.05], [1, .7, .5, .35, .2], d)
    hit = hp(noise(d), 2500) * dec(n, 0.003, 0.0002)
    return st(norm(ring) * 0.8 + norm(hit) * 0.4, 0, 1)

def clunk(**_):
    d = 0.35; n = int(d * SR); t = tt(d)
    body = np.sin(2 * np.pi * np.cumsum(110 + 60 * np.exp(-t * 40)) / SR) * dec(n, 0.05, 0.001)
    ring = modal([640, 1310, 2020], [0.07, 0.05, 0.03], [1, .5, .3], d)
    return st(norm(body) * 0.9 + norm(ring) * 0.35)

def tick(**_):
    d = 0.12; n = int(d * SR); ring = modal([2900, 4300, 6100], [0.018, 0.012, 0.008], [1, .6, .4], d)
    return st(norm(ring + hp(noise(d), 3000) * dec(n, 0.002, 0.0002) * 0.6) * 0.8)

def ratchet(d=0.6, rate=16, **_):
    n = int(d * SR); x = np.zeros(n); k = 0.0
    while k < d - 0.03:
        c = modal([2300, 3600], [0.01, 0.006], [1, .5], 0.03) + hp(noise(0.03), 2000) * dec(int(0.03 * SR), 0.003) * 0.5
        add(x, c * rng.uniform(0.7, 1), k); k += 1 / rate * rng.uniform(0.85, 1.15)
    return st(norm(x) * np.minimum(1, np.linspace(0, 6, n)) * np.minimum(1, np.linspace(6, 0, n)))

def chain(d=1.2, **_):
    n = int(d * SR); x = np.zeros(n)
    for _ in range(int(d * 40)):
        c = modal([rng.uniform(1800, 4200)], [0.015], [1], 0.04) + hp(noise(0.04), 2500) * dec(int(0.04 * SR), 0.003) * 0.4
        add(x, c * rng.uniform(0.3, 1), rng.uniform(0, d - 0.05))
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 0.5
    return st(norm(x) * e, 0, 1)

def metalslide(d=0.6, **_):
    n = int(d * SR); grit = bp(noise(d), 900, 5200) * (0.6 + 0.4 * np.abs(lp(noise(d), 35)) * 4)
    ring = modal([420, 980, 1720], [d, d * 0.7, d * 0.5], [1, .6, .4], d) * 0.15
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 0.7; end = clunk()[:, 0]
    x = pad(norm(grit) * e * 0.55 + norm(ring) * e * 0.3, n + len(end)); x[n - int(0.02 * SR):n - int(0.02 * SR) + len(end)] += end * 0.7
    return st(x, 0, 1)

def creak(d=0.8, **_):
    n = int(d * SR); t = tt(d); f = 140 + 30 * np.sin(2 * np.pi * 1.3 * t)
    pulses = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR, 0.2) * (0.5 + 0.5 * (lp(noise(d), 12) > 0))
    return st(norm(bp(pulses, 300, 2500)) * np.sin(np.pi * np.linspace(0, 1, n)) * 0.8)


# ── air, gas, fire ──
def whoosh(d=0.5, **_):
    n = int(d * SR); k = np.linspace(0, 1, n); x = noise(d); out = np.zeros(n); seg = 512
    for i in range(0, n, seg):
        c = 300 + 1800 * np.sin(np.pi * k[i]) ** 2; out[i:i + seg] = bp(x[max(0, i - 2048):i + seg], c * 0.6, c * 1.6)[-len(x[i:i + seg]):]
    e = np.sin(np.pi * k) ** 2; m = norm(out) * e
    return np.stack([m * (1 - k * 0.6), m * (0.4 + k * 0.6)], 1)

def gasrush(d=1.2, **_):
    n = int(d * SR); x = lp(noise(d), 900) * 0.7 + bp(noise(d), 900, 3500) * 0.3
    e = np.minimum(1, np.linspace(0, 8, n)) * np.exp(-np.linspace(0, 3, n)); return st(norm(x * e), 0, 1)

def spray(d=1.0, **_):
    n = int(d * SR); x = bp(noise(d), 3500, 9000); e = np.zeros(n); k = 0.0
    while k < d - 0.15:
        i, m = int(k * SR), int(0.22 * SR); w = np.sin(np.pi * np.linspace(0, 1, m)) ** 0.4; e[i:i + m] = np.maximum(e[i:i + m], w[:len(e[i:i + m])]); k += 0.3
    return st(norm(x * e) * 0.8, 0, 1)

def strike(**_):
    d = 0.8; n = int(d * SR); scrape = bp(noise(0.12), 1800, 6500) * np.sin(np.pi * np.linspace(0, 1, int(0.12 * SR)))
    flare = bp(noise(d), 600, 4000) * dec(n, 0.25, 0.02); x = pad(scrape, n) * 0.9 + norm(flare) * 0.6
    return st(norm(x))

def fwoomp(**_):
    d = 1.0; n = int(d * SR); t = tt(d); k = np.linspace(0, 1, n)
    nz = noise(d); rush = (lp(nz, 500) * (1 - k) + lp(nz, 2000) * k) * np.sin(np.pi * np.minimum(1, k * 1.6)) ** 0.8
    sub = np.sin(2 * np.pi * np.cumsum(50 + 40 * k) / SR) * dec(n, 0.3, 0.04)
    return st(np.tanh(1.2 * (norm(rush) * 0.8 + norm(sub) * 0.6)), 0, 1)

def fuse(d=2.0, **_):
    n = int(d * SR); hiss = bp(noise(d), 2500, 9000) * (0.5 + 0.5 * np.abs(lp(noise(d), 25)) * 5)
    cr = np.zeros(n)
    for _ in range(int(d * 35)): i = rng.integers(0, n - 200); cr[i:i + 120] += rng.standard_normal(120) * rng.uniform(0.5, 2)
    x = norm(hiss) * 0.5 + norm(hp(cr, 1500)) * 0.5
    return st(x * np.minimum(1, np.linspace(0, 10, n)))

def zap(**_):
    d = 0.35; n = int(d * SR); x = np.zeros(n)
    for _ in range(18):
        i = int(rng.uniform(0, 0.22) * SR); g = int(rng.uniform(0.002, 0.008) * SR); x[i:i + g] += rng.standard_normal(g) * rng.uniform(0.4, 1)
    buzz = signal.sawtooth(2 * np.pi * 180 * tt(d)) * dec(n, 0.06, 0.001) * 0.3
    return st(norm(hp(x, 1500) + buzz) * 0.9)

def steam(d=1.2, **_):
    n = int(d * SR); x = bp(noise(d), 3000, 10000); e = dec(n, d * 0.45, 0.005)
    return st(norm(x * e) * 0.8, 0, 1)

def pings(d=1.5, **_):
    n = int(d * SR); x = np.zeros(n)
    for _ in range(int(d * 5)): add(x, modal([rng.uniform(2500, 5000)], [0.04], [1], 0.12), rng.uniform(0, d - 0.12))
    return st(norm(x) * 0.7, 0, 1)

def wind(d=2.0, **_):
    n = int(d * SR); x = bp(noise(d), 250, 1800) * (0.6 + 0.4 * lp(noise(d), 3) * 10)
    return st(norm(x) * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.8, 0, 1)


# ── the engine: a single-cylinder thumper ──
def engine(d=2.0, r0=0.2, r1=0.06, **_):
    """one firing every r0 s at the start → r1 s at the end. Each firing: an exhaust pulse through the pipe's
    resonances + a mechanical tick; under it a low intake hum that follows the rpm."""
    n = int(d * SR); x = np.zeros(n); s = 0.0
    while s < d - 0.02:
        per = r0 + (r1 - r0) * (s / d); m = int(min(0.12, per * 1.6) * SR)
        p = lp(rng.standard_normal(m), 700) * dec(m, per * 0.35, 0.001)
        p = p + np.sin(2 * np.pi * 95 * np.arange(m) / SR) * dec(m, per * 0.4, 0.001) * 0.6
        add(x, p * rng.uniform(0.85, 1.0), s); add(x, modal([2600, 3900], [0.008, 0.005], [1, .5], 0.02) * 0.08, s + per * 0.45)
        s += per * rng.uniform(0.96, 1.04)
    # exhaust pipe resonance (comb) gives the "thump-thump" its body
    dl = int(SR / 120); y = x.copy(); y[dl:] += 0.55 * x[:-dl]
    return st(norm(np.tanh(1.5 * norm(lp(y, 2400)))), 0, 1)


# ── soft / cartoon accents and UI ──
def thump(**_):
    d = 0.3; n = int(d * SR); t = tt(d); body = np.sin(2 * np.pi * np.cumsum(90 + 80 * np.exp(-t * 40)) / SR) * dec(n, 0.04, 0.001)
    return st(norm(body + lp(noise(d), 1500) * dec(n, 0.01, 0.0005) * 0.6) * 0.9)
def cough(**_):
    def one():
        m = int(0.17 * SR); v = signal.sawtooth(2 * np.pi * 140 * np.arange(m) / SR) * 0.4 + rng.standard_normal(m)
        return bp(v, 300, 2500) * dec(m, 0.06, 0.004)
    return st(norm(np.concatenate([one(), np.zeros(int(0.07 * SR)), one() * 0.8, np.zeros(int(0.09 * SR)), one() * 0.6])))
def pop(**_):
    d = 0.12; t = tt(d); f = 900 * np.exp(-t * 14) + 300
    return st(norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * dec(int(d * SR), 0.03, 0.001)) * 0.8)
def click(**_):
    d = 0.06; return st(norm(modal([1800, 3300], [0.01, 0.006], [1, .5], d) + hp(noise(d), 2000) * dec(int(d * SR), 0.002) * 0.4))
def ding(**_):
    d = 1.5; return st(norm(modal([1318.5, 1975.5, 2637, 3951], [0.6, 0.4, 0.25, 0.15], [1, .45, .25, .12], d, 0)) * 0.8)
def sparkle(d=1.2, **_):
    n = int((d + 0.6) * SR); x = np.zeros(n)
    for k, f in enumerate([1568, 1760, 2093, 2349, 2637, 3136]): add(x, modal([f, f * 2.01], [0.25, 0.12], [1, .3], 0.5, 0), k * d / 6)
    return st(norm(x) * 0.7, 0, 1)
def boing(**_):
    d = 0.45; t = tt(d); f = 180 * (1 + 0.7 * t / d) * (1 + 0.1 * np.sin(2 * np.pi * 16 * t))
    return st(norm(lp(np.sin(2 * np.pi * np.cumsum(f) / SR), 2500) * dec(int(d * SR), 0.15, 0.004)) * 0.8)
def heartbeat(**_):
    one = lambda d, f: np.sin(2 * np.pi * f * tt(d)) * dec(int(d * SR), 0.05, 0.004)
    return st(norm(lp(np.concatenate([one(0.16, 58), np.zeros(int(0.09 * SR)), one(0.2, 52) * 0.75]), 300)))
def pour(d=1.0, rise=0.0, **_):
    """running / pouring water: a steady bubbly stream, no pulsing; smooth fade in and out (rise > 0: pitch climbs as a glass fills)"""
    n = int(d * SR); t = np.arange(n) / SR
    body = bp(noise(d), 350, 2600) * 0.55 + lp(noise(d), 500) * 0.35
    mod = lp(rng.standard_normal(n), 5, 1); mod = 1 + 0.22 * mod / (np.abs(mod).max() + 1e-9); body *= mod
    bub = np.zeros(n); k = int(35 * d)
    for at in np.sort(rng.uniform(0, max(d - 0.05, 0.01), k)):
        i = int(at * SR); m = int(rng.uniform(0.015, 0.04) * SR); tt_ = np.arange(m) / SR
        f0 = rng.uniform(500, 1400) * (1 + rise * at / max(d, 1e-3)); ph = 2 * np.pi * np.cumsum(f0 * (1 + 6 * tt_)) / SR
        b = np.sin(ph) * np.exp(-tt_ / (m / SR / 3)) * rng.uniform(0.3, 1.0); bub[i:i + m] += b[:len(bub[i:i + m])]
    x = body + bub * 0.35
    e = np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.18).clip(0); return st(norm(x * e) * 0.9, 0, 1)


def _fade(x, a=0.08, r=0.25):
    n = len(x); t = np.arange(n) / SR; d = n / SR
    return x * np.minimum(1, t / a) * np.minimum(1, (d - t) / r).clip(0)

def hum(d=2.0, f=100, whine=0.0, **_):
    """an electric coil / transformer hum (mains buzz at f + harmonics); whine > 0 adds the faint high whistle of an
    induction stove's switching circuit"""
    t = tt(d); x = np.zeros(len(t))
    for k, a in [(1, 1), (2, .55), (3, .35), (4, .2), (6, .1)]: x += a * np.sin(2 * np.pi * f * k * t + k)
    x = np.tanh(1.3 * x) + 0.08 * bp(noise(d), 200, 1200)
    if whine: x += whine * 0.25 * np.sin(2 * np.pi * (7800 + 60 * np.sin(2 * np.pi * 0.7 * t)) * t)
    return st(norm(_fade(x, 0.12, 0.3)) * 0.8, 0, 1)

def motor(d=2.0, rattle=0.0, **_):
    """a small electric motor spinning up (pitch rises in the first 0.6 s); rattle > 0 adds a loose, clattering shake"""
    t = tt(d); f = 140 + 260 * (1 - np.exp(-t / 0.35))
    ph = 2 * np.pi * np.cumsum(f) / SR; x = 0.6 * signal.sawtooth(ph) + 0.4 * np.sin(2 * ph)
    x = lp(x, 2500) + 0.25 * bp(noise(d), 1500, 6000)
    if rattle:
        r = np.zeros(len(t)); s = 0.05
        while s < d - 0.05:
            add(r, modal([rng.uniform(900, 2400), rng.uniform(2500, 4200)], [0.012, 0.008], [1, .5], 0.04), s); s += rng.uniform(0.035, 0.07)
        x = x + rattle * 1.6 * norm(r) * np.abs(np.sin(2 * np.pi * 9 * t)) + rattle * 0.5 * np.sin(2 * np.pi * 38 * t) * lp(noise(d), 80) * 6
    return st(norm(_fade(x, 0.05, 0.3)) * 0.9, 0, 1)

def boil(d=3.0, **_):
    """water at a rolling boil: a dense bed of bubbles over a soft roar, steady (no pulsing)"""
    n = int(d * SR); bed = bp(noise(d), 200, 1800) * 0.35 + lp(noise(d), 300) * 0.25
    bub = np.zeros(n)
    for at in np.sort(rng.uniform(0, max(d - 0.05, 0.01), int(90 * d))):
        i = int(at * SR); m = int(rng.uniform(0.01, 0.035) * SR); q = np.arange(m) / SR
        f0 = rng.uniform(300, 1100); b = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 9 * q)) / SR) * np.exp(-q / (m / SR / 3)) * rng.uniform(0.3, 1)
        bub[i:i + m] += b[:len(bub[i:i + m])]
    return st(norm(_fade(bed + bub * 0.5, 0.4, 0.5)) * 0.85, 0, 1)

def fry(d=2.0, **_):
    """batter hitting a hot tawa: a loud hiss that settles into a crackling sizzle"""
    n = int(d * SR); t = np.arange(n) / SR
    hiss = hp(noise(d), 2500) * (0.35 + 0.65 * np.exp(-t / 0.5))
    cr = np.zeros(n)
    for at in np.sort(rng.uniform(0, max(d - 0.02, 0.01), int(160 * d))):
        i = int(at * SR); m = int(0.004 * SR); cr[i:i + m] += rng.standard_normal(m) * rng.uniform(0.2, 1)
    return st(norm(_fade(hiss + hp(cr, 1500) * 0.6, 0.01, 0.4)) * 0.85, 0, 1)

def whistle(d=1.5, **_):
    """a kettle whistle: a breathy tone that swells in, wavers (vibrato) and stays shrill"""
    t = tt(d); f = 2050 + 120 * np.minimum(1, t / 0.25) + 25 * np.sin(2 * np.pi * 6.5 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR; tone = np.sin(ph) + 0.25 * np.sin(2 * ph)
    air = bp(noise(d), 1500, 6000) * 0.35; amp = np.minimum(1, t / 0.18) * (0.85 + 0.15 * np.sin(2 * np.pi * 3.1 * t))
    return st(norm(_fade((tone * amp + air * (0.5 + 0.5 * amp)), 0.02, 0.3)) * 0.85, 0, 0.6)

def turbine(d=3.0, rise=0.0, **_):
    """a steam turbine: a deep roar plus a blade whine; rise > 0 spins it up over that many seconds (pitch climbs)"""
    t = tt(d); k = np.minimum(1, t / rise) if rise else np.ones(len(t)); k = 1 - (1 - k) ** 2
    f = 180 + 1250 * k; ph = 2 * np.pi * np.cumsum(f) / SR
    whine = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3.01 * ph)) * (0.25 + 0.5 * k)
    roar = lp(noise(d), 350) * 1.4 + bp(noise(d), 500, 3000) * (0.2 + 0.5 * k)
    x = roar * (0.4 + 0.6 * k) + whine * 0.35
    return st(norm(_fade(x, 0.1, 0.4)) * 0.9, 0, 1)


# ── animals, forest, people (tiger video) ──
def _env(n, a=0.02, r=0.2):
    e = np.ones(n); na = max(1, int(a * SR)); nr = max(1, int(r * SR)); e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e

def _reverb(x, rt=1.4, mix=0.35, pre=0.03):
    n = int(rt * SR); t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-6.9 * t / rt); ir = lp(ir, 3500) ; ir[: int(pre * SR)] = 0
    w = pad(signal.fftconvolve(x, ir), len(x) + n)[: len(x) + n]; w = norm(w, np.abs(x).max())
    return np.concatenate([x, np.zeros(n)]) * (1 - mix) + w * mix

def roar(d=2.9, **_):
    # a big-cat roar: a short rumbling growl inhale, then a rough, low, falling roar with vocal fry, chest sub and breath
    n = int(d * SR); t = tt(d); u = np.clip(t / d, 0, 1)
    pre = 0.35; main = t > pre
    f0 = np.where(main, 72 + 70 * np.sin(np.pi * np.clip((t - pre) / (d - pre), 0, 1) ** 0.5) * (1 - 0.55 * u), 48 + 10 * np.sin(2 * np.pi * 4 * t))
    f0 = f0 * (1 + 0.06 * lp(noise(d), 25) * 5)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    fry = 0.55 + 0.45 * np.abs(np.sin(ph * 0.5 + 1.5 * lp(noise(d), 40) * 4))          # subharmonic roughness
    src = (signal.sawtooth(ph, 0.1) + 0.7 * np.tanh(4 * np.sin(ph)) + 0.5 * np.sin(ph * 0.5)) * fry
    br = lp(noise(d), 2500) * (0.5 + 0.5 * np.abs(np.sin(ph)))                              # breath through the throat
    src = src + 0.9 * br
    fs = 1 + 0.35 * np.sin(np.pi * u)                                                       # mouth opens: formants sweep up then down
    x = lp(src, 140, 4) * 1.3
    for lo, hi, g in [(220, 520, 1.0), (520, 950, 0.8), (1000, 1700, 0.45), (2200, 3600, 0.18)]:
        x = x + bp(src, lo, hi) * g * (0.7 + 0.3 * fs)
    sub = np.sin(2 * np.pi * np.cumsum(f0 * 0.5) / SR) * 0.9                                # chest rumble an octave down
    x = x + sub
    e = np.where(main, np.minimum(1, (t - pre) / 0.09) * np.exp(-np.maximum(0, t - d * 0.6) / 0.42), 0.35 * np.minimum(1, t / 0.15))
    x = np.tanh(2.8 * norm(x) * e)
    x = _reverb(x, 1.6, 0.32)
    return st(norm(x, 0.98), 0, 1)

def growl(d=1.6, **_):
    n = int(d * SR); t = tt(d)
    am = 0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 22 * t + 2 * lp(noise(d), 8)))
    x = lp(noise(d), 380, 4) * am * 1.4 + 0.5 * np.sin(2 * np.pi * np.cumsum(70 + 8 * np.sin(2 * np.pi * 3 * t)) / SR) * am
    return st(norm(x) * _env(n, 0.15, 0.4), 0, 1)

def trumpet(d=1.6, **_):
    n = int(d * SR); t = tt(d); f = 420 + 160 * np.sin(np.pi * np.clip(t / d, 0, 1)) + 25 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR; src = signal.sawtooth(ph) + 0.5 * signal.square(ph * 0.5) + 0.3 * bp(noise(d), 800, 4000)
    x = bp(src, 300, 3500) + 0.3 * hp(src, 2000)
    return st(np.tanh(1.6 * norm(x) * _env(n, 0.05, 0.4)), 0, 1)

def glass(**_):
    d = 1.0; n = int(d * SR); x = np.zeros(n)
    for _ in range(26):
        c = modal([rng.uniform(2500, 7500), rng.uniform(6000, 11000)], [0.06, 0.03], [1, .5], 0.15) + hp(noise(0.15), 4000) * dec(int(0.15 * SR), 0.01) * 0.5
        add(x, c * rng.uniform(0.2, 1), rng.uniform(0, 0.35) ** 1.5)
    x += hp(noise(d), 3000) * dec(n, 0.02) * 1.5
    return st(norm(x), 0, 1)

def paw(**_):
    d = 0.18; n = int(d * SR); t = tt(d)
    x = lp(noise(d), 500) * dec(n, 0.03, 0.004) + np.sin(2 * np.pi * 70 * t) * dec(n, 0.04, 0.003) * 0.6 + bp(noise(d), 1500, 5000) * dec(n, 0.05, 0.01) * 0.25
    return st(norm(x) * 0.9)

def stomp(**_):
    d = 0.6; n = int(d * SR); t = tt(d)
    x = np.sin(2 * np.pi * np.cumsum(38 + 40 * np.exp(-t * 18)) / SR) * dec(n, 0.18, 0.004) + lp(noise(d), 300) * dec(n, 0.08, 0.004) * 0.6
    return st(norm(x), 0, 1)

def rustle(**_):
    d = 0.35; n = int(d * SR); x = bp(noise(d), 1500, 7000) * (0.5 + 0.5 * np.abs(lp(noise(d), 40)) * 5)
    return st(norm(x) * np.sin(np.pi * np.linspace(0, 1, n)), rng.uniform(-0.4, 0.4), 1)

def sniff(**_):
    d = 1.0; n = int(d * SR); x = np.zeros(n)
    for k in range(3):
        b = bp(noise(0.16), 1200, 5000) * np.sin(np.pi * np.linspace(0, 1, int(0.16 * SR))) ** 2; add(x, b, k * 0.22)
    return st(norm(x))

def snore(d=4.0, **_):
    n = int(d * SR); t = tt(d); cyc = 2.4; ph = (t % cyc) / cyc
    inh = (ph < 0.45) * np.sin(np.pi * np.clip(ph / 0.45, 0, 1))
    exh = (ph >= 0.55) * np.sin(np.pi * np.clip((ph - 0.55) / 0.45, 0, 1)) * 0.5
    rasp = 0.5 + 0.5 * np.sin(2 * np.pi * 38 * t)
    x = lp(noise(d), 600) * inh * rasp * 1.4 + bp(noise(d), 300, 1500) * exh
    return st(norm(x) * _env(n, 0.1, 0.3))

def shutter(**_):
    d = 0.5; n = int(d * SR); x = np.zeros(n)
    for at in (0.0, 0.07):
        c = modal([1800, 3200, 5200], [0.012, 0.008, 0.005], [1, .6, .4], 0.06) + hp(noise(0.06), 3000) * dec(int(0.06 * SR), 0.004); add(x, c, at)
    t = tt(d); wh = np.sin(2 * np.pi * np.cumsum(2500 + 4000 * t) / SR) * np.exp(-t / 0.15) * (t > 0.1) * 0.15
    return st(norm(x + wh))

def drone(d=4.0, **_):
    n = int(d * SR); t = tt(d); x = np.zeros(n)
    for f in (168, 176, 183, 191):
        ph = 2 * np.pi * np.cumsum(f * (1 + 0.01 * np.sin(2 * np.pi * 0.4 * t + f))) / SR
        x += signal.sawtooth(ph, 0.5) * 0.4 + np.sin(2 * ph) * 0.3
    x = bp(x, 150, 3000) + bp(noise(d), 400, 3000) * 0.25
    return st(norm(x) * _env(n, 0.5, 0.6), 0, 1)

def slamcage(**_):
    d = 1.6; n = int(d * SR); a = clank(); b = np.zeros((n, 2)); b[:len(a)] += a[:n] * 1.0
    r = modal([380, 820, 1460, 2390, 3600], [0.6, 0.45, 0.3, 0.2, 0.12], [1, .8, .6, .4, .3], d)
    b += st(norm(r) * 0.5, 0, 1)[:n]
    return b

def splash(**_):
    d = 1.2; n = int(d * SR); x = bp(noise(d), 600, 8000) * dec(n, 0.35, 0.01)
    for _ in range(30):
        c = modal([rng.uniform(800, 2500)], [0.02], [1], 0.05); add(x, c * rng.uniform(0.2, 0.8), rng.uniform(0.05, 0.9))
    return st(norm(x), 0, 1)

def crickets(d=5.0, **_):
    n = int(d * SR); t = tt(d); x = np.zeros(n)
    for k, f in enumerate((4300, 4700, 5100)):
        gate = (np.sin(2 * np.pi * (2.2 + k * 0.4) * t + k) > 0.4) * (np.sin(2 * np.pi * 30 * t) > 0)
        x += np.sin(2 * np.pi * f * t) * gate * (0.6 + 0.4 * np.sin(2 * np.pi * 0.2 * t + k))
    return st(norm(lp(x, 7000)) * _env(n, 0.6, 0.6), 0, 1)

def birds(d=3.0, **_):
    n = int(d * SR); x = np.zeros(n)
    for _ in range(int(d * 3)):
        cd = rng.uniform(0.08, 0.2); tc = tt(cd); f0 = rng.uniform(2500, 4200)
        c = np.sin(2 * np.pi * np.cumsum(f0 + rng.uniform(-1500, 1500) * tc / cd + 300 * np.sin(2 * np.pi * 30 * tc)) / SR) * np.sin(np.pi * tc / cd)
        add(x, c * rng.uniform(0.3, 1), rng.uniform(0, d - 0.25))
    return st(norm(x) * _env(n, 0.3, 0.4), 0, 1)

def cheer(d=1.8, **_):
    n = int(d * SR); x = bp(noise(d), 400, 3000) * (0.6 + 0.4 * np.abs(lp(noise(d), 6)) * 5)
    return st(norm(x) * _env(n, 0.1, 0.8), 0, 1)

def crowd(d=4.0, **_):
    n = int(d * SR); x = bp(noise(d), 250, 2200) * (0.7 + 0.3 * np.abs(lp(noise(d), 4)) * 6)
    return st(norm(x) * _env(n, 0.6, 1.0), 0, 1)

def projector(d=4.0, **_):
    n = int(d * SR); t = tt(d); x = np.zeros(n); k = 0.0
    while k < d - 0.05:
        add(x, modal([900, 2100], [0.01, 0.006], [1, .5], 0.03) * 0.5, k); k += 1 / 24
    x += lp(noise(d), 2000) * 0.15
    return st(norm(x) * _env(n, 0.3, 0.3))


# ── hill railway (rack train video) ──
def chuff(d=2.0, r0=0.5, r1=0.5, **_):
    """a steam locomotive: one exhaust chuff every r0 s at the start -> r1 s at the end (breathy noise burst + low body)"""
    n = int(d * SR); x = np.zeros(n); s = 0.0; k = 0
    while s < d - 0.05:
        per = r0 + (r1 - r0) * (s / d); m = int(min(0.45, per * 0.9) * SR)
        e = np.minimum(1, np.linspace(0, 14, m)) * np.exp(-np.linspace(0, 5, m))
        b = (bp(rng.standard_normal(m), 250, 2600) * 0.8 + lp(rng.standard_normal(m), 220) * 0.9) * e
        add(x, b * (1.0 if k % 2 == 0 else 0.75) * rng.uniform(0.9, 1.0), s); s += per; k += 1
    x = x + bp(noise(d), 2000, 7000) * 0.04          # a faint steady hiss of steam
    return st(norm(_fade(x, 0.01, 0.15)), 0, 0.8)

def trainwhistle(d=1.6, **_):
    """a steam whistle: a breathy chord (three pipes) that swells in and stays"""
    t = tt(d); amp = np.minimum(1, t / 0.12) * (0.9 + 0.1 * np.sin(2 * np.pi * 4 * t))
    tone = sum(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.004 * np.sin(2 * np.pi * 5 * t))) / SR) * a for f, a in [(523, 1), (659, 0.8), (784, 0.6)])
    tone = tone + 0.25 * sum(np.sin(2 * np.pi * 2 * f * t) for f in (523, 659))
    air = bp(noise(d), 600, 5000) * 0.5
    return st(norm(_reverb(_fade(norm(tone) * amp + air * amp, 0.02, 0.35), rt=1.6, mix=0.3))[: int(d * SR)] * 0.9, 0, 0.5)

def rackclack(d=2.0, r0=0.25, r1=None, **_):
    """the pinion clicking tooth by tooth along the rack: a small metallic clack every r0 (-> r1) s"""
    r1 = r0 if r1 is None else r1; n = int(d * SR); x = np.zeros(n); s = 0.0; k = 0
    while s < d - 0.05:
        per = r0 + (r1 - r0) * (s / d)
        add(x, modal([1800 + 200 * (k % 3), 3100], [0.02, 0.012], [1, 0.5], 0.06) * 0.6 + pad(lp(rng.standard_normal(int(0.03 * SR)), 900) * dec(int(0.03 * SR), 0.008), int(0.06 * SR)) * 0.6, s)
        s += per * rng.uniform(0.97, 1.03); k += 1
    return st(norm(x) * 0.9, 0, 0.4)

def screech(d=1.2, f=2400, **_):
    """steel wheel slipping / a brake squeal: a wavering shrill tone over grinding noise"""
    t = tt(d); fr = f + 180 * np.sin(2 * np.pi * 7 * t) + 90 * np.sin(2 * np.pi * 13.3 * t)
    tone = np.sin(2 * np.pi * np.cumsum(fr) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(fr) / SR)
    grind = bp(noise(d), 1500, 7000) * 0.6
    return st(norm(_fade(tone * 0.7 + grind, 0.04, 0.25)) * 0.85, 0, 0.6)


FX = dict(hum=hum, motor=motor, boil=boil, fry=fry, boom=boom, smallboom=smallboom, poof=poof, clank=clank, clink=clink, clunk=clunk, tick=tick, ratchet=ratchet, chain=chain,
          metalslide=metalslide, creak=creak, whoosh=whoosh, gasrush=gasrush, spray=spray, strike=strike, fwoomp=fwoomp, fuse=fuse,
          zap=zap, steam=steam, pings=pings, wind=wind, engine=engine, thump=thump, cough=cough, pop=pop, click=click, ding=ding,
          sparkle=sparkle, boing=boing, heartbeat=heartbeat, pour=pour, whistle=whistle, turbine=turbine, roar=roar, growl=growl, trumpet=trumpet, glass=glass, paw=paw, stomp=stomp, rustle=rustle, sniff=sniff, snore=snore, shutter=shutter, drone=drone, slamcage=slamcage, splash=splash, crickets=crickets, birds=birds, cheer=cheer, crowd=crowd, projector=projector, chuff=chuff, trainwhistle=trainwhistle, rackclack=rackclack, screech=screech)
# peak level of each effect in dBFS before the gain (the voice peaks around -6 dBFS)
LEVEL = dict(hum=-18, motor=-12, boil=-15, fry=-7, boom=-2, smallboom=-9, poof=-12, clank=-6, clink=-11, clunk=-10, tick=-16, ratchet=-13, chain=-12, metalslide=-11,
             creak=-14, whoosh=-12, gasrush=-10, spray=-14, strike=-11, fwoomp=-8, fuse=-10, zap=-10, steam=-12, pings=-17, wind=-16,
             engine=-9, thump=-10, cough=-12, pop=-15, click=-12, ding=-13, sparkle=-15, boing=-15, heartbeat=-8, pour=-13, whistle=-14, turbine=-11, roar=-1, growl=-6, trumpet=-5, glass=-9, paw=-17, stomp=-9, rustle=-17, sniff=-15, snore=-16, shutter=-12, drone=-17, slamcage=-4, splash=-11, crickets=-24, birds=-22, cheer=-15, crowd=-18, projector=-22, chuff=-9, trainwhistle=-8, rackclack=-15, screech=-15)
# the older cue names still work
ALIAS = dict(sizzle='fuse', slam='clank', thud='thump', tock='clunk', plop='thump', slide='metalslide', zip='whoosh', putt='engine',
             inhale='gasrush', bubbles='poof', gulp='thump', alarm='heartbeat')


def room_ir(d=0.9):
    """a small workshop: early reflections + a darkening exponential tail, slightly different per ear"""
    n = int(d * SR); ir = np.zeros((n, 2))
    for ch in range(2):
        tail = rng.standard_normal(n) * np.exp(-np.arange(n) / SR / 0.22); tail = lp(tail, 4500)
        for ms, g in [(11, .5), (17, .4), (23, .35), (31, .3), (43, .22)]: tail[int((ms + ch * 1.3) * SR / 1000)] += g * 3
        ir[:, ch] = tail / np.abs(tail).sum() * 25
    ir[0] = 0; return ir


def render(cues, N, load=None):
    """all cues → a stereo effects bus with room reverb. A cue { type: 'file', src: 'sfx/clank.wav' } plays the user's own
    sound file (load(path) → stereo array at SR, provided by mix.py), at gain / pan like any other."""
    bus = np.zeros((N, 2)); unknown = set()
    for c in cues:
        typ = ALIAS.get(c['type'], c['type'])
        if typ == 'file' and load:
            x = load(c['src']) * c.get('gain', 1.0); i = int(c['t'] * SR); n = min(len(x), N - i)
            if n > 0 and i >= 0: bus[i:i + n] += x[:n]
            continue
        fn = FX.get(typ)
        if not fn: unknown.add(c['type']); continue
        kw = {}
        if c.get('dur'): kw['d'] = c['dur']
        for k in ('r0', 'r1', 'rise', 'f', 'whine', 'rattle'):
            if k in c: kw[k] = c[k]
        x = fn(**kw)
        x = x / (np.abs(x).max() + 1e-9) * 10 ** (LEVEL[typ] / 20) * c.get('gain', 1.0)
        pan = c.get('pan', 0.0)
        if pan: x[:, 0] *= 1 - max(0, pan); x[:, 1] *= 1 + min(0, pan)
        i = int(c['t'] * SR); n = min(len(x), N - i)
        if n > 0 and i >= 0: bus[i:i + n] += x[:n]
    ir = room_ir(); wet = np.stack([signal.oaconvolve(bus[:, k].astype(np.float32), ir[:, k].astype(np.float32))[:N] for k in range(2)], 1)
    return bus + wet * 0.22, unknown
