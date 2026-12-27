# -*- coding: utf-8 -*-
"""Biblioteca de edicao (video-use + overlays) para os videos falados verticais."""
import json, re, subprocess, os, math, unicodedata, shutil, sys, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding="utf-8")
W, H, FPS = 1080, 1920, 30
from config import FONTES as FONTS, TRABALHO, SFX_KIT, BAU, DRIVE, ASSETS
SR = 48000


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)
    if r.returncode != 0:
        raise RuntimeError("CMD FAIL: " + " ".join(map(str, cmd))[:300] + "\n" + r.stderr[-1500:])
    return r


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9$]", "", s)


# ---------------------------------------------------------------- palavras
def load_words(path, fixes=None):
    d = json.load(open(path, encoding="utf-8"))
    ws = [dict(text=w["text"], start=w["start"], end=w["end"]) for w in d["words"] if w.get("type", "word") == "word"]
    # junta "R" "$" "6" -> "R$ 6"
    out, i = [], 0
    while i < len(ws):
        w = ws[i]
        if w["text"] == "R" and i + 2 < len(ws) and ws[i + 1]["text"] == "$":
            n = ws[i + 2]
            out.append(dict(text="R$ " + n["text"], start=w["start"], end=n["end"]))
            i += 3
            continue
        out.append(w)
        i += 1
    ws = out
    fixes = fixes or {}
    for k, w in enumerate(ws):
        n = norm(w["text"])
        if n in fixes:
            tail = re.search(r"[.,!?;:]+$", w["text"])
            w["text"] = fixes[n] + (tail.group(0) if tail else "")
    return ws


def find(ws, phrase, after=0.0, which=0):
    """tempo (src) de inicio da sequencia de palavras `phrase`."""
    toks = [norm(t) for t in phrase.split()]
    hits = []
    for i in range(len(ws) - len(toks) + 1):
        if ws[i]["start"] < after - 1e-6:
            continue
        if all(norm(ws[i + j]["text"]) == toks[j] for j in range(len(toks))):
            hits.append(i)
    if not hits:
        raise KeyError("frase nao achada: " + phrase)
    i = hits[which]
    return ws[i]["start"], ws[i + len(toks) - 1]["end"]


# ---------------------------------------------------------------- cortes
def make_segments(ws, dur, gap=0.22, pad_in=0.04, pad_out=0.08, pad_sent=0.17, tail=0.30, drop=()):
    groups, cur = [], [ws[0]]
    for a, b in zip(ws, ws[1:]):
        if b["start"] - a["end"] > gap:
            groups.append(cur)
            cur = [b]
        else:
            cur.append(b)
    groups.append(cur)
    segs = []
    for gi, g in enumerate(groups):
        s = max(0.0, g[0]["start"] - pad_in)
        po = pad_sent if re.search(r"[.!?]$", g[-1]["text"]) else pad_out
        e = g[-1]["end"] + (tail if gi == len(groups) - 1 else po)
        e = min(e, dur)
        if segs:
            s = max(s, segs[-1][1])
        if gi + 1 < len(groups):
            e = min(e, groups[gi + 1][0]["start"] - 0.02)
        segs.append([round(s, 3), round(e, 3)])
    return segs


class TMap:
    def __init__(self, segs, durs=None):
        self.segs, self.off, o = segs, [], 0.0
        self.durs = durs or [e - s for s, e in segs]
        for (s, e), d in zip(segs, self.durs):
            self.off.append(o)
            o += d
        self.total = o

    def __call__(self, t):
        for (s, e), o, d in zip(self.segs, self.off, self.durs):
            if s - 1e-6 <= t <= e + 1e-6:
                return o + min(t - s, d)
        # em corte: vai para o proximo inicio
        for (s, e), o in zip(self.segs, self.off):
            if t < s:
                return o
        return self.total


def extract_segments(src, segs, workdir, zoom_alt=1.12, upscale=False, anchor=0.28, workers=4):
    os.makedirs(workdir, exist_ok=True)
    files = []

    def one(i):
        s, e = segs[i]
        z = 1.0 if i % 2 == 0 else zoom_alt
        out = f"{workdir}/seg_{i:03d}.mp4"
        d = e - s
        sw = int(math.ceil(W * z / 2) * 2)
        vf = (f"scale={sw}:-2:flags=lanczos,crop={W}:{H}:(iw-{W})/2:(ih-{H})*{anchor},fps={FPS},"
              f"setsar=1,format=yuv420p")
        if upscale:
            vf += ",unsharp=5:5:0.6:5:5:0.0"
        af = f"afade=t=in:st=0:d=0.03,afade=t=out:st={max(d - 0.03, 0):.3f}:d=0.03,aresample={SR}"
        run(["ffmpeg", "-v", "error", "-y", "-ss", f"{s:.3f}", "-t", f"{d:.3f}", "-i", src, "-vf", vf, "-af", af,
             "-c:v", "libx264", "-crf", "15", "-preset", "fast", "-c:a", "aac", "-b:a", "192k", "-ar", str(SR),
             "-ac", "2", out])
        return out

    with ThreadPoolExecutor(workers) as ex:
        files = list(ex.map(one, range(len(segs))))
    lst = f"{workdir}/list.txt"
    open(lst, "w", encoding="utf-8").write("".join(f"file 'seg_{i:03d}.mp4'\n" for i in range(len(segs))))
    base = f"{workdir}/base.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", base])
    return base


# ---------------------------------------------------------------- legenda ASS
def build_ass(ws, tm, path, accent="00D4FF", maxw=3, marginv=420, fs=84, caps=True, skip_after=None):
    def hexcol(c):  # RRGGBB -> &HBBGGRR&
        return "&H00" + c[4:6] + c[2:4] + c[0:2] + "&"

    chunks, cur = [], []
    for w in ws:
        chars = sum(len(re.sub(r"[.,!?;:]+$", "", x["text"])) + 1 for x in cur)
        if cur and (len(cur) >= maxw or chars + len(w["text"]) > 16):
            chunks.append(cur)
            cur = []
        cur.append(w)
        if re.search(r"[.,!?;:]$", w["text"]):
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial Black,{fs},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,9,3,2,60,60,{marginv},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    def ts(t):
        t = max(t, 0)
        h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
        return f"{h}:{m:02d}:{s:05.2f}"

    def clean(t):
        t = re.sub(r"[.,!?;:]+$", "", t)
        return t.upper() if caps else t

    lines = []
    for ci, ch in enumerate(chunks):
        starts = [tm(w["start"]) for w in ch]
        ends = [tm(w["end"]) for w in ch]
        nxt = tm(chunks[ci + 1][0]["start"]) if ci + 1 < len(chunks) else ends[-1] + 0.3
        for k, w in enumerate(ch):
            st = starts[k]
            en = starts[k + 1] if k + 1 < len(ch) else min(ends[-1] + 0.22, nxt)
            if en - st < 0.06:
                continue
            parts = []
            for j, x in enumerate(ch):
                if j == k:
                    parts.append(r"{\c" + hexcol(accent) + r"\fscx110\fscy110}" + clean(x["text"]) + r"{\r}")
                else:
                    parts.append(clean(x["text"]))
            lines.append(f"Dialogue: 0,{ts(st)},{ts(en)},Cap,,0,0,0,,{' '.join(parts)}")
    open(path, "w", encoding="utf-8-sig").write(hdr + "\n".join(lines) + "\n")


# ---------------------------------------------------------------- cards animados
def ease_out_back(t):
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2


def font(name, size):
    return ImageFont.truetype(FONTS + name, size)


def emoji_img(ch, size):
    f = ImageFont.truetype(FONTS + "seguiemj.ttf", 109)
    im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10, 6), ch, font=f, embedded_color=True)
    bb = im.getbbox() or (0, 0, 160, 160)
    im = im.crop(bb)
    k = size / max(im.size)
    return im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS)


def card_image(title=None, big=None, sub=None, emoji=None, accent=(255, 212, 0), w=900, align="center",
               dark=(10, 16, 34, 232), emoji_size=210, big_size=150, title_size=54, sub_size=48):
    """monta o cartao estatico (RGBA)."""
    fT, fB, fS = font("segoeuib.ttf", title_size), font("ariblk.ttf", big_size), font("segoeuib.ttf", sub_size)
    pad = 48
    blocks = []
    if emoji:
        blocks.append(("img", emoji_img(emoji, emoji_size)))
    if title:
        blocks.append(("txt", title.upper(), fT, (255, 255, 255)))
    if big:
        blocks.append(("txt", big, fB, accent))
    if sub:
        blocks.append(("txt", sub, fS, (225, 230, 245)))
    d0 = ImageDraw.Draw(Image.new("RGBA", (10, 10)))

    def wrap(t, f):
        words, lines, cur = t.split(), [], ""
        for x in words:
            tt = (cur + " " + x).strip()
            if d0.textlength(tt, font=f) <= w - 2 * pad:
                cur = tt
            else:
                lines.append(cur)
                cur = x
        lines.append(cur)
        return lines

    items, hh = [], pad
    for b in blocks:
        if b[0] == "img":
            items.append(b)
            hh += b[1].height + 22
        else:
            ls = wrap(b[1], b[2])
            for l in ls:
                bb = d0.textbbox((0, 0), l, font=b[2])
                items.append(("line", l, b[2], b[3], bb[3] - bb[1], bb[1]))
                hh += int(b[2].size * 1.12)
            hh += 10
    hh += pad - 10
    im = Image.new("RGBA", (w, hh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, hh - 1), 54, fill=dark, outline=accent + (255,), width=5)
    d.rounded_rectangle((26, 20, 26 + 170, 28), 4, fill=accent + (255,))
    y = pad
    for it in items:
        if it[0] == "img":
            im.alpha_composite(it[1], ((w - it[1].width) // 2, y))
            y += it[1].height + 22
        else:
            _, l, f, col, _, _ = it
            tw = d.textlength(l, font=f)
            x = (w - tw) / 2 if align == "center" else pad
            # sombra leve
            d.text((x + 3, y + 4), l, font=f, fill=(0, 0, 0, 160))
            d.text((x, y), l, font=f, fill=col + (255,))
            y += int(f.size * 1.12)
    return im


def animate_card(img, out_mov, hold=2.6, t_in=0.32, t_out=0.22):
    """renderiza .mov (png rgba) com entrada elastica e saida."""
    n_in, n_hold, n_out = int(t_in * FPS), int(hold * FPS), int(t_out * FPS)
    cw, ch = img.size
    pad = int(0.18 * max(cw, ch))
    CW, CH = cw + 2 * pad, ch + 2 * pad
    frames = []
    for i in range(n_in + n_hold + n_out):
        if i < n_in:
            p = (i + 1) / n_in
            sc = 0.55 + 0.45 * ease_out_back(p)
            al = min(1, p * 1.6)
        elif i < n_in + n_hold:
            k = (i - n_in) / max(1, n_hold)
            sc = 1.0 + 0.012 * math.sin(k * math.pi)
            al = 1
        else:
            p = (i - n_in - n_hold + 1) / n_out
            sc = 1 - 0.10 * p
            al = 1 - p
        sw, sh = max(2, int(cw * sc)), max(2, int(ch * sc))
        c = img.resize((sw, sh), Image.LANCZOS)
        if al < 1:
            a = c.getchannel("A").point(lambda v: int(v * al))
            c.putalpha(a)
        fr = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
        fr.alpha_composite(c, ((CW - sw) // 2, (CH - sh) // 2))
        frames.append(fr.tobytes())
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{CW}x{CH}",
                          "-r", str(FPS), "-i", "-", "-c:v", "png", "-pix_fmt", "rgba", out_mov],
                         stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    for f in frames:
        p.stdin.write(f)
    p.stdin.close()
    err = p.stderr.read().decode(errors="replace")
    if p.wait() != 0:
        raise RuntimeError(err)
    return CW, CH, (n_in + n_hold + n_out) / FPS


def logo_plate(logo_path, out_png, width=560, fill=(6, 74, 40, 235)):
    lg = Image.open(logo_path).convert("RGBA")
    bb = lg.getbbox()
    lg = lg.crop(bb)
    k = width / lg.width
    lg = lg.resize((width, int(lg.height * k)), Image.LANCZOS)
    pad = 38
    pl = Image.new("RGBA", (lg.width + 2 * pad, lg.height + 2 * pad), (0, 0, 0, 0))
    d = ImageDraw.Draw(pl)
    d.rounded_rectangle((0, 0, pl.width - 1, pl.height - 1), 40, fill=fill)
    pl.alpha_composite(lg, (pad, pad))
    pl.save(out_png)
    return pl.size


# ---------------------------------------------------------------- b-roll
def prep_broll(src, ss, dur, out, zoom=0.07, flip=False):
    pr = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", src],
                        capture_output=True, text=True).stdout.strip().split(",")
    if int(pr[0]) > int(pr[1]):  # paisagem: escala pela altura e corta o centro
        sc = f"scale=w=-2:h='trunc({H}*(1+{zoom}*t/{dur})/2)*2':eval=frame:flags=bilinear"
    else:
        sc = f"scale=w='trunc({W}*(1+{zoom}*t/{dur})/2)*2':h=-2:eval=frame:flags=bilinear"
    vf = f"{sc},crop={W}:{H},fps={FPS},eq=saturation=1.12:contrast=1.06,setsar=1,format=yuv420p"
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{ss:.2f}", "-i", src, "-t", f"{dur:.2f}", "-an", "-vf", vf,
         "-c:v", "libx264", "-crf", "17", "-preset", "fast", out])
    return out


# ---------------------------------------------------------------- audio sintetico
def _norm(x, peak=0.9):
    m = np.max(np.abs(x)) + 1e-9
    return x / m * peak


def whoosh(dur=0.5, seed=1):
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    noise = rng.standard_normal(n)
    t = np.linspace(0, 1, n)
    out = np.zeros(n)
    y = 0.0
    for i in range(n):
        a = 0.02 + 0.5 * t[i] ** 1.5
        y += a * (noise[i] - y)
        out[i] = y
    env = np.sin(np.pi * t) ** 1.5
    return _norm(out * env, 0.7)


def pop(dur=0.18):
    t = np.arange(int(dur * SR)) / SR
    f = 900 * np.exp(-t * 18) + 220
    ph = 2 * np.pi * np.cumsum(f) / SR
    return _norm(np.sin(ph) * np.exp(-t * 22), 0.7)


def thud(dur=0.5, f0=52):
    t = np.arange(int(dur * SR)) / SR
    f = f0 * (1 + 1.8 * np.exp(-t * 28))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return _norm(np.sin(ph) * np.exp(-t * 9), 0.95)


def impact(dur=2.4, seed=3):
    rng = np.random.default_rng(seed)
    t = np.arange(int(dur * SR)) / SR
    th = np.zeros(len(t)); th[: int(0.6 * SR)] = thud(0.6, 46)
    n = rng.standard_normal(len(t))
    y, lp = 0.0, np.zeros(len(t))
    for i in range(len(t)):
        y += 0.05 * (n[i] - y); lp[i] = y
    tail = lp * np.exp(-t * 2.2)
    return _norm(th * 0.9 + _norm(tail, 0.8) * 0.8, 0.95)


def riser(dur=5.0, seed=5):
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    noise = rng.standard_normal(n)
    y, out = 0.0, np.zeros(n)
    for i in range(n):
        a = 0.01 + 0.45 * t[i] ** 2.2
        y += a * (noise[i] - y)
        out[i] = y
    tone = np.sin(2 * np.pi * np.cumsum(70 + 520 * t ** 2.4) / SR) * 0.35
    return _norm((out * 0.8 + tone) * (t ** 1.7), 0.8)


def drone(dur, seed=7):
    n = int(dur * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    x = np.zeros(n)
    for f, a in [(55.0, 1.0), (55.35, 0.8), (82.41, 0.45), (77.78, 0.30), (110.0, 0.25), (164.8, 0.12)]:
        lfo = 0.65 + 0.35 * np.sin(2 * np.pi * (0.07 + f / 4000) * t + f)
        x += a * lfo * np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.11 * t))
    noise = rng.standard_normal(n)
    y, lp = 0.0, np.zeros(n)
    for i in range(n):
        y += 0.012 * (noise[i] - y); lp[i] = y
    x += _norm(lp, 1.0) * 0.5 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.05 * t))
    return _norm(x, 0.9)


def heartbeat(dur, bpm0=58, bpm1=84):
    n = int(dur * SR)
    out = np.zeros(n)
    t0 = 0.0
    lub, dub = thud(0.4, 50), thud(0.35, 62) * 0.7
    while t0 < dur:
        bpm = bpm0 + (bpm1 - bpm0) * (t0 / dur)
        i = int(t0 * SR)
        out[i:i + len(lub)] += lub[: n - i][: len(lub)] if i < n else 0
        j = i + int(0.17 * SR)
        if j < n:
            out[j:j + len(dub)] += dub[: n - j][: len(dub)]
        t0 += 60.0 / bpm
    return out


def load_audio(path, start=0, dur=None, sr=SR):
    cmd = ["ffmpeg", "-v", "error", "-y"]
    if start:
        cmd += ["-ss", str(start)]
    cmd += ["-i", path]
    if dur:
        cmd += ["-t", str(dur)]
    tmp = path.replace("\\", "/").split("/")[-1] + ".tmp.wav"
    tmp = os.path.join(os.environ.get("TMPDIR", "."), tmp)
    run(cmd + ["-ac", "1", "-ar", str(sr), "-c:a", "pcm_s16le", tmp])
    w = wave.open(tmp)
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    w.close()
    os.remove(tmp)
    return x


def smooth_env(x, win=0.05):
    k = max(1, int(win * SR))
    e = np.sqrt(np.convolve(x ** 2, np.ones(k) / k, mode="same"))
    return e


def env_from_points(pts, n, k=0.4):
    """pts [(t,dB)] -> ganho linear por amostra, interpolando em dB."""
    ts = np.array([p[0] for p in pts]); db = np.array([p[1] for p in pts])
    t = np.arange(n) / SR
    d = np.interp(t, ts, db, left=db[0], right=db[-1])
    return 10 ** (d / 20)


def duck_curve(voice, depth_db=-7, attack=0.05, release=0.35):
    e = smooth_env(voice, 0.06)
    act = (e > 0.02).astype(np.float32)
    # suaviza (ataque/release simples)
    out = np.zeros_like(act)
    a_a, a_r = 1 - math.exp(-1 / (attack * SR)), 1 - math.exp(-1 / (release * SR))
    y = 0.0
    step = 64
    for i in range(0, len(act), step):
        tgt = act[i]
        y += (a_a if tgt > y else a_r) * (tgt - y) * step
        y = min(max(y, 0), 1)
        out[i:i + step] = y
    return 10 ** ((depth_db * out) / 20)


def place(buf, clip, t, gain_db=0):
    i = int(t * SR)
    if i >= len(buf):
        return
    c = clip * 10 ** (gain_db / 20)
    j = min(len(buf), i + len(c))
    buf[i:j] += c[: j - i]


def write_wav(path, x):
    x = np.clip(x, -1, 1)
    s = (np.stack([x, x], 1) * 32767).astype(np.int16)
    w = wave.open(path, "wb")
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(s.tobytes()); w.close()


def measure_durs(workdir, n):
    out = []
    for i in range(n):
        r = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=duration",
                 "-of", "csv=p=0", f"{workdir}/seg_{i:03d}.mp4"])
        out.append(float(r.stdout.strip().split(",")[0]))
    json.dump(out, open(f"{workdir}/durs.json", "w"))
    return out


def load_durs(workdir, n):
    p = f"{workdir}/durs.json"
    if os.path.exists(p):
        d = json.load(open(p))
        if len(d) == n:
            return d
    return measure_durs(workdir, n)
