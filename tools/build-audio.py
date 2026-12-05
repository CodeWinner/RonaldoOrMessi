"""GOAT Derby LIVE audio builder.

Builds every clip in dist/audio/ :
  * commentator lines in Vietnamese and English (Microsoft neural voices via edge-tts, cached in tools/tts-cache/)
  * original procedural stadium music loop, crowd loop and sound effects (whistle, kick, net, roar, fanfare...)

Run:  python tools/build-audio.py      (needs: pip install edge-tts numpy scipy soundfile, ffmpeg on PATH)
Only the fixed commentator texts from dist/i18n.mjs are sent to the TTS service; never viewer data.
"""
import asyncio, json, os, subprocess, sys, hashlib
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'dist' / 'audio'
CACHE = ROOT / 'tools' / 'tts-cache'
SR = 44100
RNG = np.random.default_rng(710)
VOICES = {'vi': ('vi-VN-NamMinhNeural', '+8%', '+0Hz'), 'en': ('en-GB-RyanNeural', '+6%', '+0Hz')}


# ----------------------------------------------------------------------------- utilities

def t_axis(dur):
    return np.arange(int(dur * SR)) / SR

def env_adsr(n, a=0.005, d=0.1, s=0.0, r=0.05, hold=None):
    a_n, d_n, r_n = int(a * SR), int(d * SR), int(r * SR)
    e = np.zeros(n)
    a_n = min(a_n, n)
    e[:a_n] = np.linspace(0, 1, a_n, endpoint=False) if a_n else 0
    rest = n - a_n
    if rest > 0:
        k = np.arange(rest)
        e[a_n:] = s + (1 - s) * np.exp(-k / max(1, d_n))
    if r_n and n > r_n:
        e[-r_n:] *= np.linspace(1, 0, r_n)
    return e

def sos(kind, f, order=2):
    nyq = SR / 2
    if isinstance(f, (list, tuple)):
        f = [min(x / nyq, 0.99) for x in f]
    else:
        f = min(f / nyq, 0.99)
    return signal.butter(order, f, btype=kind, output='sos')

def filt(x, kind, f, order=2):
    return signal.sosfilt(sos(kind, f, order), x, axis=0)

def pink(n):
    w = RNG.standard_normal(n)
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
    a = [1, -2.494956002, 2.017265875, -0.522189400]
    return signal.lfilter(b, a, w)

def brown(n):
    x = np.cumsum(RNG.standard_normal(n))
    x = filt(x, 'highpass', 20)
    return x / (np.abs(x).max() + 1e-9)

def reverb_ir(rt60=2.0, pre=0.02, bright=6000, dark=1500, length=None, early=8):
    length = length or rt60 * 1.2
    n = int(length * SR)
    t = np.arange(n) / SR
    decay = np.exp(-6.9 * t / rt60)
    ir = np.zeros((n, 2))
    for ch in range(2):
        nz = RNG.standard_normal(n)
        b = filt(nz, 'lowpass', bright)
        d = filt(nz, 'lowpass', dark)
        mix = np.clip(t / rt60, 0, 1)
        ir[:, ch] = (b * (1 - mix) + d * mix) * decay
    # early reflections
    for i in range(early):
        k = int((0.008 + RNG.random() * 0.05) * SR)
        ir[k, i % 2] += (0.6 - i * 0.05)
    p = int(pre * SR)
    ir = np.vstack([np.zeros((p, 2)), ir])
    return ir / np.sqrt((ir ** 2).sum() / 2)

def convolve(x, ir):
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    return np.stack([signal.fftconvolve(x[:, c], ir[:, c]) for c in range(2)], 1)

def add_reverb(x, ir, wet=0.25, dry=1.0):
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    w = convolve(x, ir)
    y = np.zeros((len(w), 2))
    y[:len(x)] += x * dry
    y += w * wet
    return y

def stereo(x, pan=0.0):
    if x.ndim == 2:
        return x
    l = np.cos((pan + 1) * np.pi / 4)
    r = np.sin((pan + 1) * np.pi / 4)
    return np.stack([x * l, x * r], 1) * np.sqrt(2)

def place(buf, x, at, gain=1.0, wrap=False):
    k = int(at * SR)
    if x.ndim == 1 and buf.ndim == 2:
        x = stereo(x)
    n = len(x)
    if wrap:
        idx = (np.arange(n) + k) % len(buf)
        np.add.at(buf, idx, x * gain)
    else:
        end = min(len(buf), k + n)
        if end > k:
            buf[k:end] += x[:end - k] * gain
    return buf

def rms(x):
    return np.sqrt(np.mean(x ** 2) + 1e-12)

def norm_peak(x, db=-1.0):
    return x * (10 ** (db / 20) / (np.abs(x).max() + 1e-9))

def norm_rms(x, db=-18.0, peak=-1.0):
    y = x * (10 ** (db / 20) / rms(x))
    p = np.abs(y).max()
    lim = 10 ** (peak / 20)
    if p > lim:  # soft limiter
        y = np.tanh(y / lim) * lim
    return y

def trim(x, thresh=0.003):
    a = np.abs(x if x.ndim == 1 else x.mean(1))
    idx = np.where(a > thresh)[0]
    if not len(idx):
        return x
    s, e = max(0, idx[0] - int(0.01 * SR)), min(len(x), idx[-1] + int(0.05 * SR))
    return x[s:e]

def fade(x, fi=0.005, fo=0.03):
    x = x.copy()
    a, b = int(fi * SR), int(fo * SR)
    if a:
        x[:a] *= np.linspace(0, 1, a)[:, None] if x.ndim == 2 else np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b)[:, None] if x.ndim == 2 else np.linspace(1, 0, b)
    return x

def compress(x, thresh_db=-20, ratio=3.0, attack=0.005, release=0.08):
    mono = np.abs(x if x.ndim == 1 else x.mean(1))
    env = np.zeros_like(mono)
    ca, cr = np.exp(-1 / (attack * SR)), np.exp(-1 / (release * SR))
    level = 0.0
    for i, v in enumerate(mono):
        c = ca if v > level else cr
        level = c * level + (1 - c) * v
        env[i] = level
    db = 20 * np.log10(env + 1e-9)
    over = np.maximum(0, db - thresh_db)
    gain = 10 ** (-over * (1 - 1 / ratio) / 20)
    return x * (gain[:, None] if x.ndim == 2 else gain)

def write(name, x, meta, manifest):
    """Speech is stored as MP3 (small; 30 destinations x 3 PA clips). Effects and loops stay WAV (sample-exact)."""
    x = np.clip(np.asarray(x, dtype=np.float64), -1, 1)
    speech = meta.get('role') == 'voice'
    wav = OUT / f'{name}.wav'
    sf.write(wav, x.astype(np.float32), SR, subtype='PCM_16')
    file = f'{name}.wav'
    if speech:
        file = f'{name}.mp3'
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(wav), '-codec:a', 'libmp3lame', '-b:a', '160k', str(OUT / file)], check=True)
        wav.unlink()
    manifest[name] = {**meta, 'file': file, 'duration': round(len(x) / SR, 6)}
    print(f'  {name:22s} {len(x)/SR:6.2f}s  {file}')

# ----------------------------------------------------------------------------- TTS

async def _tts(text, voice, rate, pitch, path):
    import edge_tts
    com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    await com.save(str(path))

def tts(text, voice):
    name, rate, pitch = voice
    key = hashlib.sha1(f'{name}|{rate}|{pitch}|{text}'.encode()).hexdigest()[:16]
    path = CACHE / f'{key}.mp3'
    if not path.exists() or path.stat().st_size < 500:
        import time
        tmp = path.with_suffix('.part')
        for attempt in range(8):
            try:
                asyncio.run(_tts(text, name, rate, pitch, tmp))
                if tmp.exists() and tmp.stat().st_size > 500:
                    os.replace(tmp, path)
                    break
            except Exception as e:  # network hiccup
                print('    retry', name, type(e).__name__)
            time.sleep(1.5 * (attempt + 1))
        if tmp.exists():
            tmp.unlink()
        if not path.exists():
            raise RuntimeError(f'TTS failed: {name}: {text}')
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return trim(np.frombuffer(raw, dtype=np.float32).astype(np.float64))

# ----------------------------------------------------------------------------- instruments


# ----------------------------------------------------------------------------- shared data (single source: dist/i18n.mjs)

def load_voice_lines():
    uri = (ROOT / 'dist' / 'i18n.mjs').as_uri()
    js = f"import('{uri}').then(m=>console.log(JSON.stringify(m.VOICE)))"
    out = subprocess.run(['node', '-e', js], capture_output=True, check=True, text=True, encoding='utf-8').stdout
    return json.loads(out)

STADIUM = None

def commentator_chain(x):
    """Excited TV commentator: tight low cut, presence lift, gentle compression, a touch of stadium air."""
    x = filt(x, 'highpass', 120)
    pres = filt(x, 'bandpass', [2200, 5200])
    x = x + 0.35 * pres
    x = compress(x, -22, 3.0, 0.004, 0.09)
    x = norm_rms(x, -17, -2)
    y = add_reverb(x, STADIUM, wet=0.16)
    return fade(norm_rms(trim(y, 0.002), -15, -1), 0.003, 0.08)

# ----------------------------------------------------------------------------- instruments

def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)

def kick(vel=0.9, dur=0.35):
    t = t_axis(dur)
    f = 45 + 110 * np.exp(-t * 35)
    ph = 2 * np.pi * np.cumsum(f) / SR
    click = filt(RNG.standard_normal(len(t)), 'bandpass', [1500, 5000]) * np.exp(-t * 300) * 0.3
    return (np.sin(ph) * np.exp(-t * 9) + click) * vel

def clap(vel=0.5):
    n = int(0.25 * SR); t = np.arange(n) / SR
    nz = filt(RNG.standard_normal(n), 'bandpass', [900, 6000])
    env = np.zeros(n)
    for d in (0, 0.011, 0.022):
        k = int(d * SR); env[k:] += np.exp(-(t[:n - k]) * 70)
    env += 0.4 * np.exp(-t * 14)
    return nz * env * vel * 0.6

def hat(vel=0.25, open_=False):
    n = int((0.22 if open_ else 0.05) * SR); t = np.arange(n) / SR
    return filt(RNG.standard_normal(n), 'highpass', 7000) * np.exp(-t * (14 if open_ else 90)) * vel

def saw(f, dur, detune=0.0):
    t = t_axis(dur)
    y = np.zeros_like(t)
    for d in (-detune, 0, detune):
        ph = (t * f * (1 + d)) % 1.0
        y += 2 * ph - 1
    return y / 3

def stab(notes, dur, vel=0.25, cutoff=2600):
    y = sum(saw(midi(n), dur, 0.004) for n in notes)
    t = t_axis(dur)
    env = np.clip(t / 0.006, 0, 1) * np.exp(-t * 5.5) * np.clip((dur - t) / 0.02, 0, 1)
    return filt(y * env, 'lowpass', cutoff) * vel

def sub_bass(f, dur, vel=0.5):
    t = t_axis(dur)
    y = np.sin(2 * np.pi * f * t) + 0.3 * np.sign(np.sin(2 * np.pi * f * t)) * 0.4
    env = np.clip(t / 0.005, 0, 1) * np.clip((dur - t) / 0.03, 0, 1) * (0.6 + 0.4 * np.exp(-t * 6))
    return filt(y * env, 'lowpass', 600) * vel

def brass(f, dur, vel=0.3):
    t = t_axis(dur)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.15) / 0.2, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    y = sum(np.sin(ph * k) / k ** 1.1 for k in range(1, 9))
    env = np.clip(t / 0.04, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)
    bright = filt(y, 'lowpass', 1800 + 2500 * min(1, vel * 2))
    return bright * env * vel

def bell(f, dur=1.2, vel=0.4):
    t = t_axis(dur)
    y = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 4) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 8)
    return y * np.exp(-t * 3.2) * np.clip(t / 0.002, 0, 1) * vel

# ----------------------------------------------------------------------------- beds

def build_music():
    """Original stadium anthem loop: 128 BPM, A minor, 8 bars, four-on-the-floor, saw stabs, bass, claps."""
    bpm = 128; beat = 60 / bpm; bars = 8; L = bars * 4 * beat
    tail = 2.0
    buf = np.zeros((int((L + tail) * SR), 2))
    prog = [(57, [69, 72, 76]), (53, [65, 69, 72]), (48, [67, 72, 76]), (55, [67, 71, 74])]   # Am F C G (voicings)
    for bar in range(bars):
        root, chord = prog[bar % 4]
        t0 = bar * 4 * beat
        for b in range(4):
            place(buf, kick(0.85), t0 + b * beat, 0.9)
            place(buf, hat(0.22), t0 + b * beat + beat / 2, 1.0)
            place(buf, hat(0.08), t0 + b * beat + beat / 4, 1.0)
            place(buf, hat(0.08), t0 + b * beat + 3 * beat / 4, 1.0)
            if b in (1, 3):
                place(buf, stereo(clap(0.55), 0.1), t0 + b * beat, 1.0)
            # off-beat bass (octave bounce)
            place(buf, sub_bass(midi(root - 12), beat * 0.45, 0.55), t0 + b * beat + beat / 2, 1.0)
            place(buf, sub_bass(midi(root - 24), beat * 0.4, 0.45), t0 + b * beat, 1.0)
        # stabs: syncopated pattern 1, 1&, 2&, 3&, 4
        for pos in (0, 0.75, 1.5, 2.5, 3.25):
            place(buf, stereo(stab(chord, beat * 0.5, 0.2), -0.25 if pos % 1 else 0.25), t0 + pos * beat, 1.0)
        # call-and-response lead on bars 5-8 (pentatonic, original)
        if bar >= 4:
            motif = [(0, 81, .5), (.75, 79, .25), (1, 76, .5), (2, 79, .5), (2.75, 76, .25), (3, 74 if bar % 2 else 72, .75)]
            for pos, n, d in motif:
                place(buf, stereo(brass(midi(n), d * beat * 1.1, 0.16), 0.0), t0 + pos * beat, 1.0)
        if bar % 4 == 3:  # snare-ish build
            for k in range(8):
                place(buf, stereo(clap(0.15 + k * 0.03), 0.0), t0 + 2 * beat + k * beat / 4, 1.0)
    room = reverb_ir(1.4, 0.015, 7000, 2500, length=2.0)
    wet = convolve(buf, room) * 0.12
    out = buf.copy(); out[:len(out)] += wet[:len(out)]
    # fold the tail onto the start so the loop is seamless
    n = int(L * SR)
    loop = out[:n].copy(); loop[:len(out) - n] += out[n:]
    loop = filt(loop, 'highpass', 30)
    return norm_rms(loop, -18, -1.5)

def voice_blob(dur, f0, vowel=(600, 1000, 2500), vel=1.0):
    """A shouting voice-like formant blob (no words), used to build a crowd."""
    t = t_axis(dur)
    glide = f0 * (1 + 0.08 * np.sin(2 * np.pi * RNG.uniform(.3, 1.2) * t + RNG.uniform(0, 6)))
    ph = 2 * np.pi * np.cumsum(glide) / SR
    src = sum(np.sin(ph * k) / k for k in range(1, 18)) + 0.3 * RNG.standard_normal(len(t))
    y = sum(filt(src, 'bandpass', [f * 0.85, f * 1.15]) * g for f, g in zip(vowel, (1, .6, .25)))
    env = np.clip(t / 0.08, 0, 1) * np.clip((dur - t) / 0.2, 0, 1)
    return y * env * vel

def build_crowd():
    """40 s stadium bed: murmur, distant chants, claps, a far drum. Seamless loop."""
    L = 40.0; tail = 3.0
    buf = np.zeros((int((L + tail) * SR), 2))
    n = len(buf)
    mur = filt(pink(n), 'bandpass', [250, 2800]) * (0.75 + 0.25 * np.sin(2 * np.pi * np.arange(n) / SR / 7.3))
    buf += stereo(mur / np.abs(mur).max() * 0.35)
    vowels = [(700, 1100, 2600), (500, 900, 2400), (400, 2000, 2700), (600, 1200, 2500)]
    for _ in range(140):
        d = RNG.uniform(0.4, 1.6)
        blob = voice_blob(d, RNG.uniform(140, 320), vowels[RNG.integers(4)], RNG.uniform(.1, .35))
        place(buf, stereo(blob, RNG.uniform(-.9, .9)), RNG.uniform(0, L), 1.0, wrap=True)
    # chant: crowd "oh-oh-oh" every ~10 s, with claps
    for start in np.arange(3, L, 10.0):
        for k, f in enumerate((220, 247, 220, 196)):
            for v in range(10):
                place(buf, stereo(voice_blob(0.42, f * RNG.uniform(.97, 1.03) * (2 if v % 3 == 0 else 1), (550, 900, 2400), .12), RNG.uniform(-1, 1)), start + k * 0.47 + RNG.uniform(0, .04), 1.0, wrap=True)
        for k in range(6):
            for v in range(12):
                place(buf, stereo(clap(.1), RNG.uniform(-1, 1)), start + 2.2 + k * 0.47 + RNG.uniform(0, .03), 1.0, wrap=True)
    for t0 in np.arange(0, L, 0.94):
        place(buf, stereo(filt(kick(0.35, 0.5), 'lowpass', 300), -0.4), t0, 1.0, wrap=True)
    hall = reverb_ir(2.6, 0.03, 4000, 1200, length=3.0)
    wet = convolve(buf, hall)
    out = buf * 0.55 + wet[:len(buf)] * 0.6
    m = int(L * SR)
    loop = out[:m].copy(); loop[:len(out) - m] += out[m:len(out)]
    loop = filt(loop, 'lowpass', 6000)
    return norm_rms(loop, -24, -3)

# ----------------------------------------------------------------------------- effects

def whistle(dur=0.45, vel=0.6):
    t = t_axis(dur)
    trill = 1 + 0.035 * np.sign(np.sin(2 * np.pi * 28 * t))
    ph = 2 * np.pi * np.cumsum(3100 * trill) / SR
    tone = np.sin(ph) + 0.25 * np.sin(2 * ph)
    breath = filt(RNG.standard_normal(len(t)), 'bandpass', [2000, 6000]) * 0.25
    env = np.clip(t / 0.015, 0, 1) * np.clip((dur - t) / 0.04, 0, 1)
    am = 0.75 + 0.25 * np.sin(2 * np.pi * 28 * t)
    return (tone * am + breath) * env * vel

def whistle_long():
    buf = np.zeros((int(2.6 * SR), 2))
    place(buf, stereo(whistle(0.28)), 0.0); place(buf, stereo(whistle(0.28)), 0.42); place(buf, stereo(whistle(1.3)), 0.85)
    return norm_peak(add_reverb(buf, STADIUM, wet=0.2)[:len(buf)], -3)

def ball_kick():
    t = t_axis(0.25)
    thump = np.sin(2 * np.pi * np.cumsum(90 + 200 * np.exp(-t * 60)) / SR) * np.exp(-t * 28)
    slap = filt(RNG.standard_normal(len(t)), 'bandpass', [800, 4000]) * np.exp(-t * 90)
    return norm_peak(thump * 0.9 + slap * 0.6, -3)

def net():
    t = t_axis(0.9)
    sw = filt(RNG.standard_normal(len(t)), 'bandpass', [1500, 7000]) * np.exp(-t * 6) * np.clip(t / 0.01, 0, 1)
    rattle = filt(RNG.standard_normal(len(t)), 'bandpass', [300, 1200]) * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * t)) * np.exp(-t * 7)
    return norm_peak(sw * 0.7 + rattle * 0.5, -4)

def roar():
    L = 4.5; buf = np.zeros((int(L * SR), 2)); t = t_axis(L)
    swell = np.clip(t / 0.18, 0, 1) * np.exp(-np.maximum(0, t - 1.2) * 0.9)
    nz = filt(pink(len(t)), 'bandpass', [250, 4000]) * swell
    buf += stereo(nz / np.abs(nz).max() * 0.5)
    for _ in range(90):
        f = RNG.uniform(150, 380)
        b = voice_blob(RNG.uniform(1.8, 3.4), f, (650, 1050, 2600), RNG.uniform(.08, .2))
        b *= np.linspace(1.15, 0.85, len(b))
        place(buf, stereo(b, RNG.uniform(-1, 1)), RNG.uniform(0, 0.25))
    for k in range(20):
        place(buf, stereo(clap(.12), RNG.uniform(-1, 1)), 0.6 + RNG.uniform(0, 2.5))
    y = add_reverb(buf, STADIUM, wet=0.45)[:len(buf)]
    return fade(norm_rms(y, -16, -1), 0.005, 0.6)

def sparkle():
    buf = np.zeros((int(1.4 * SR), 2))
    for i, n in enumerate((84, 88, 91, 96, 100)):
        place(buf, stereo(bell(midi(n), 1.0, 0.25), -0.6 + i * 0.3), i * 0.06)
    return norm_peak(add_reverb(buf, STADIUM, wet=0.25)[:len(buf)], -5)

def golden():
    L = 2.4; t = t_axis(L); buf = np.zeros((len(t), 2))
    wh = filt(RNG.standard_normal(len(t)), 'bandpass', [600, 5000]) * np.clip(t / 1.0, 0, 1) ** 2 * np.exp(-np.maximum(0, t - 1.0) * 5)
    buf += stereo(wh * 0.3)
    for n in (72, 76, 79, 84):
        place(buf, stereo(brass(midi(n), 1.3, 0.12)), 0.95)
    for i, n in enumerate((88, 91, 96, 100, 103)):
        place(buf, stereo(bell(midi(n), 1.1, 0.18), -0.5 + i * .25), 1.0 + i * 0.05)
    return norm_peak(add_reverb(buf, STADIUM, wet=0.3)[:len(buf)], -3)

def drum():
    buf = np.zeros((int(2.4 * SR), 2)); beat = 0.36
    for k, pos in enumerate((0, 1, 2, 2.5, 3, 4)):
        place(buf, stereo(filt(kick(0.9, 0.5), 'lowpass', 400)), pos * beat)
        place(buf, stereo(clap(0.4)), pos * beat + 0.01)
    return norm_peak(add_reverb(buf, STADIUM, wet=0.35)[:len(buf)], -3)

def fanfare():
    L = 4.2; buf = np.zeros((int(L * SR), 2)); b = 0.24
    line = [(0, 60, 1), (1, 64, 1), (2, 67, 1), (3, 72, 3), (6.2, 67, .8), (7, 72, 5)]
    for pos, n, d in line:
        for h, g in ((0, .3), (-12, .18), (4, .1)):
            place(buf, stereo(brass(midi(n + h), d * b * 1.05, g), 0.0), pos * b)
    for pos in (3, 7):
        cym = filt(RNG.standard_normal(int(2.2 * SR)), 'highpass', 5000) * np.exp(-t_axis(2.2) * 2.2) * 0.25
        place(buf, stereo(cym, .3), pos * b)
        place(buf, stereo(kick(0.9, 0.6)), pos * b)
    return fade(norm_peak(add_reverb(buf, STADIUM, wet=0.35)[:len(buf)], -2), 0.002, 0.5)

def pop():
    t = t_axis(0.12)
    return norm_peak(np.sin(2 * np.pi * np.cumsum(500 + 900 * np.exp(-t * 40)) / SR) * np.exp(-t * 35), -8)

# ----------------------------------------------------------------------------- main

def main():
    global STADIUM
    OUT.mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    STADIUM = reverb_ir(2.2, 0.03, 5000, 1500, length=2.8)
    manifest = {}
    lines = load_voice_lines()
    for lang, table in lines.items():
        voice = VOICES[lang]
        src = f'{voice[0]} neural voice (edge-tts), processed locally'
        print('Commentator', lang)
        for key, text in table.items():
            write(f'{lang}-{key}', commentator_chain(tts(text, voice)), {'text': text, 'lang': lang, 'role': 'voice', 'source': src}, manifest)
    print('Effects')
    orig = 'Original procedural sound design'
    for name, fn in [('whistle', lambda: norm_peak(add_reverb(whistle(), STADIUM, wet=0.18), -3)), ('whistle-long', whistle_long), ('kick', ball_kick), ('net', net),
                     ('roar', roar), ('sparkle', sparkle), ('golden', golden), ('drum', drum), ('fanfare', fanfare), ('pop', pop)]:
        write(name, fn(), {'role': 'effect', 'source': orig}, manifest)
    print('Beds')
    write('music', build_music(), {'role': 'bed', 'source': 'Original procedural stadium anthem loop (128 BPM, A minor)'}, manifest)
    write('crowd', build_crowd(), {'role': 'bed', 'source': 'Procedural stadium crowd: formant murmur, chants, claps, far drum'}, manifest)
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding='utf-8')
    keep = {m['file'] for m in manifest.values()} | {'manifest.json'}
    for f in OUT.iterdir():
        if f.name not in keep:
            f.unlink()
            print('  removed stale', f.name)
    print('done', len(manifest), 'clips')

if __name__ == '__main__':
    main()
