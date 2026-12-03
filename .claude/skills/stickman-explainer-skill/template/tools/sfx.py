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


FX = dict(boom=boom, smallboom=smallboom, poof=poof, clank=clank, clink=clink, clunk=clunk, tick=tick, ratchet=ratchet, chain=chain,
          metalslide=metalslide, creak=creak, whoosh=whoosh, gasrush=gasrush, spray=spray, strike=strike, fwoomp=fwoomp, fuse=fuse,
          zap=zap, steam=steam, pings=pings, wind=wind, engine=engine, thump=thump, cough=cough, pop=pop, click=click, ding=ding,
          sparkle=sparkle, boing=boing, heartbeat=heartbeat)
# peak level of each effect in dBFS before the gain (the voice peaks around -6 dBFS)
LEVEL = dict(boom=-2, smallboom=-9, poof=-12, clank=-6, clink=-11, clunk=-10, tick=-16, ratchet=-13, chain=-12, metalslide=-11,
             creak=-14, whoosh=-12, gasrush=-10, spray=-14, strike=-11, fwoomp=-8, fuse=-10, zap=-10, steam=-12, pings=-17, wind=-16,
             engine=-9, thump=-10, cough=-12, pop=-15, click=-12, ding=-13, sparkle=-15, boing=-15, heartbeat=-8)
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
        for k in ('r0', 'r1'):
            if k in c: kw[k] = c[k]
        x = fn(**kw)
        x = x / (np.abs(x).max() + 1e-9) * 10 ** (LEVEL[typ] / 20) * c.get('gain', 1.0)
        pan = c.get('pan', 0.0)
        if pan: x[:, 0] *= 1 - max(0, pan); x[:, 1] *= 1 + min(0, pan)
        i = int(c['t'] * SR); n = min(len(x), N - i)
        if n > 0 and i >= 0: bus[i:i + n] += x[:n]
    ir = room_ir(); wet = np.stack([signal.fftconvolve(bus[:, k], ir[:, k])[:N] for k in range(2)], 1)
    return bus + wet * 0.22, unknown
