"""Monta um video de historia falada com B-roll.
Uso: python montar.py <projeto>/edit/projeto.py <versao> [--frames eventos|t1,t2]
"""
import importlib.util, json, math, os, re, subprocess, sys, types, unicodedata, wave, difflib
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageEnhance

PROJ = os.path.abspath(sys.argv[1])
os.chdir(os.path.dirname(os.path.dirname(PROJ)))
_spec = importlib.util.spec_from_file_location("projeto", PROJ)
P = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(P)

V = sys.argv[2]
EDL = P.VERSOES[V]
W, H, FPS = 1080, 1920, 30
FONTES = getattr(P, "PASTA_FONTES", "C:/Windows/Fonts")
FONTE_TITULO = getattr(P, "FONTE_TITULO", "ariblk.ttf")
FONTE_TEXTO = getattr(P, "FONTE_TEXTO", "arialbd.ttf")
OUT = f"edit/{V}"
os.makedirs(OUT, exist_ok=True)

def run(cmd):
    subprocess.run(cmd, check=True)

# ---------------- audio: ajuste das bordas de corte ----------------
_wavs = {}
def audio(n):
    if n not in _wavs:
        p = f"edit/audio/{n}.wav"
        if not os.path.exists(p):
            os.makedirs("edit/audio", exist_ok=True)
            run(["ffmpeg", "-v", "error", "-y", "-i", f"raw/{n}.mp4", "-vn", "-ac", "1", "-ar", "16000", p])
        w = wave.open(p)
        _wavs[n] = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return _wavs[n]

def vale(n, t, ini, fim):
    """ponto de menor energia em [t-ini, t+fim]"""
    a = audio(n); sr = 16000
    ts = np.arange(max(0, t - ini), min(len(a) / sr - .03, t + fim), .01)
    e = [np.sqrt(np.mean(a[int(x * sr):int((x + .03) * sr)] ** 2)) for x in ts]
    return float(ts[int(np.argmin(e))]) + .015

def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))

def palavras(n):
    p = f"edit/transcripts/{n}.medium.json"
    return json.load(open(p if os.path.exists(p) else f"edit/transcripts/{n}.json", encoding="utf-8"))

segs, words = [], []
t_out = 0.0
for n, a, b, texto in EDL:
    a2 = max(0, vale(n, a, .14, .02)); b2 = vale(n, b, .02, .16)
    nf = max(2, round((b2 - a2) * FPS)); dur = nf / FPS
    segs.append(dict(n=n, a=a2, dur=dur, nf=nf, t=t_out, texto=texto))
    ref = [w for w in palavras(n) if a - .25 <= (w["s"] + w["e"]) / 2 <= b + .25]
    meu = texto.split()
    sm = difflib.SequenceMatcher(None, [norm(w["w"]) for w in ref], [norm(x) for x in meu], autojunk=False)
    tempos = [None] * len(meu)
    for i, j, k in sm.get_matching_blocks():
        for d in range(k):
            tempos[j + d] = (ref[i + d]["s"], ref[i + d]["e"])
    # interpola o que nao casou, proporcional ao tamanho das palavras
    i = 0
    while i < len(meu):
        if tempos[i] is None:
            j = i
            while j < len(meu) and tempos[j] is None:
                j += 1
            ini = tempos[i - 1][1] if i else a
            fim = tempos[j][0] if j < len(meu) else b
            if fim - ini < .12 * (j - i):
                ini = max(a, fim - .22 * (j - i))
            tot = sum(len(x) + 1 for x in meu[i:j]); c = ini
            for k in range(i, j):
                d = (fim - ini) * (len(meu[k]) + 1) / tot
                tempos[k] = (c, c + d); c += d
            i = j
        else:
            i += 1
    for x, (s, e) in zip(meu, tempos):
        s = min(max(s - a2, 0), dur - .08); e = min(max(e - a2, s + .08), dur)
        words.append(dict(w=x, s=t_out + s, e=t_out + e, seg=len(segs) - 1))
    t_out += dur
TOTAL = t_out
NF = sum(s["nf"] for s in segs)

def quando(frase, apos=0.0):
    """(inicio, fim) da primeira ocorrencia da frase na linha do tempo final"""
    alvo = [norm(x) for x in frase.split()]
    seq = [norm(w["w"]) for w in words]
    for i in range(len(seq) - len(alvo) + 1):
        if seq[i:i + len(alvo)] == alvo and words[i]["s"] >= apos:
            return words[i]["s"], words[i + len(alvo) - 1]["e"]
    raise SystemExit("frase nao encontrada: " + frase)

# ---------------- voz ----------------
lista = []
for i, s in enumerate(segs):
    p = f"{OUT}/a{i:02d}.wav"
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{s['a']:.3f}", "-i", f"raw/{s['n']}.mp4", "-vn", "-t", f"{s['dur']:.4f}",
         "-af", f"aresample=48000,apad,atrim=0:{s['dur']:.4f},afade=t=in:d=0.02,afade=t=out:st={s['dur']-0.03:.4f}:d=0.03",
         "-ac", "2", "-c:a", "pcm_s16le", p])
    lista.append(f"file 'a{i:02d}.wav'")
open(f"{OUT}/voz.txt", "w").write("\n".join(lista))
run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{OUT}/voz.txt", "-c", "copy", f"{OUT}/voz.wav"])

# ---------------- textos ----------------
def F(sz, nome=None):
    return ImageFont.truetype(f"{FONTES}/{nome or FONTE_TITULO}", sz)
AMARELO, AZUL, BRANCO = getattr(P, "DESTAQUE", (255, 208, 0)), getattr(P, "FUNDO", (10, 28, 58)), (255, 255, 255)

def chip(texto, sz=64, fundo=AZUL, cor=BRANCO, sub=None, corsub=AMARELO):
    f, fs = F(sz), F(int(sz * .48), FONTE_TEXTO)
    linhas = texto.split("\n")
    larg = max([f.getlength(l) for l in linhas] + ([fs.getlength(sub)] if sub else []))
    lh = int(sz * 1.18)
    w, h = int(larg) + 80, lh * len(linhas) + (int(sz * .7) if sub else 0) + 48
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 28, fill=fundo + (238,))
    y = 20
    for l in linhas:
        d.text((w / 2, y), l, font=f, fill=cor, anchor="ma"); y += lh
    if sub:
        d.text((w / 2, y + 4), sub, font=fs, fill=corsub, anchor="ma")
    return im

# legenda: blocos curtos, palavra falada em amarelo
blocos, cur = [], []
fl = F(70)
for i, w in enumerate(words):
    cur.append(w)
    prox = words[i + 1] if i + 1 < len(words) else None
    largo = fl.getlength(" ".join(x["w"].upper() for x in cur + ([prox] if prox else []))) > 940
    if (prox is None or len(cur) >= 3 or w["w"][-1] in ".?!,:" or prox["seg"] != w["seg"] or prox["s"] - w["e"] > .35 or largo):
        blocos.append(cur); cur = []
for k, bl in enumerate(blocos):
    ini = bl[0]["s"]; fim = bl[-1]["e"] + .25
    if k + 1 < len(blocos):
        fim = min(fim, blocos[k + 1][0]["s"])
    blocos[k] = (ini, fim, bl)

_cache = {}
def legenda(bl, ativo):
    key = (id(bl), ativo)
    if key not in _cache:
        txt = [x["w"].upper().rstrip(".,:") for x in bl]
        sz = 70
        while F(sz).getlength(" ".join(txt)) > 960:
            sz -= 4
        f = F(sz); total = f.getlength(" ".join(txt))
        im = Image.new("RGBA", (W, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        x = (W - total) / 2
        for i, t in enumerate(txt):
            d.text((x, 80), t, font=f, fill=AMARELO if i == ativo else BRANCO, anchor="lm", stroke_width=8, stroke_fill=(0, 0, 0))
            x += f.getlength(t + " ")
        _cache[key] = im
    return _cache[key]

# ---------------- B-rolls ----------------
def clipe(video, ini, dur, w=W, h=860, cinza=False, cx=None, y0=0, util=1.0, vel=1.0):
    """frames de um video de apoio. util = fracao da altura aproveitada (corta legenda queimada embaixo)"""
    inf = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                          "-of", "csv=p=0", video], capture_output=True, text=True, check=True).stdout.strip().split(",")
    vw, vh = int(inf[0]), int(inf[1])
    ar = w / h; ch = int(vh * util) - y0; cw = int(ch * ar)
    if cw > vw:
        cw, ch = vw, int(vw / ar)
    x = int(min(max((vw / 2 if cx is None else cx) - cw / 2, 0), vw - cw))
    vf = f"crop={cw}:{ch}:{x}:{y0},scale={w}:{h}:flags=lanczos,setpts=PTS/{vel:.4f},fps={FPS}"
    if cinza:
        vf += ",hue=s=0.15,eq=brightness=-0.05:contrast=1.1"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(ini), "-t", f"{dur * vel:.3f}", "-i", video, "-vf", vf,
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return [Image.frombuffer("RGB", (w, h), raw[k:k + w * h * 3]) for k in range(0, len(raw), w * h * 3)]

def ken(im, w, h, p, z0=1.04, z1=1.16):
    z = z0 + (z1 - z0) * p
    s = max(w / im.width, h / im.height) * z
    cw, ch = w / s, h / s
    x = (im.width - cw) / 2; y = (im.height - ch) / 2
    return im.resize((w, h), Image.BICUBIC, box=(x, y, x + cw, y + ch))

def quadro_foto(im, p):
    """foto em tela cheia; paisagem vai inteira sobre fundo desfocado"""
    if im.width / im.height < .9:
        return ken(im, W, H, p)
    fundo = ImageEnhance.Brightness(ken(im, W // 4, H // 4, 0).filter(ImageFilter.GaussianBlur(6))).enhance(.45).resize((W, H))
    alt = min(int(W * im.height / im.width), 1100)
    fundo.paste(ken(im, W, alt, p, 1.0, 1.1), (0, 300 + (1000 - alt) // 2))
    return fundo

# ---------------- mapa animado ----------------
_geo = {}
def mapa(p, geojson, destaque, ponto=None, titulo="", nome="", de=(-54, -14, 22), ate=(-51, -4.2, 44), prop="codarea"):
    """mapa com zoom ate a regiao. de/ate = (lon, lat, pixels por grau)"""
    if geojson not in _geo:
        _geo[geojson] = json.load(open(geojson, encoding="utf-8"))
    e = 3 * p * p - 2 * p * p * p
    cx, cy, esc = (a + (b - a) * e for a, b in zip(de, ate))
    im = Image.new("RGB", (W, H), (8, 20, 40)); d = ImageDraw.Draw(im)
    XY = lambda lo, la: (W / 2 + (lo - cx) * esc, 820 - (la - cy) * esc)
    for f in _geo[geojson]["features"]:
        g = f["geometry"]; sim = str(f["properties"].get(prop)) == str(destaque)
        for poli in (g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]):
            d.polygon([XY(*c[:2]) for c in poli[0]], fill=AMARELO if sim else (32, 62, 104), outline=(150, 180, 220))
    if ponto and p > .35:
        x, y = XY(*ponto); r = 16 + 10 * abs(math.sin(p * 9))
        d.ellipse((x - r, y - r, x + r, y + r), fill=(215, 40, 40), outline=BRANCO, width=5)
        d.text((x, y - 50), nome, font=F(44), fill=BRANCO, anchor="ms", stroke_width=6, stroke_fill=(8, 20, 40))
    if titulo:
        d.text((W / 2, 220), titulo, font=F(120), fill=BRANCO, anchor="mm")
    return im

# eventos: (inicio, fim, modo, fonte, credito)   modo: cheia | topo
EV = []
def ev(ini, fim, modo, fn, cred=""):
    fim = min(fim, TOTAL)
    if fim - ini > .4:
        EV.append((ini, fim, modo, fn, cred))

def com_foto(ini, fim, caminho, credito="", modo="cheia"):
    im = Image.open(caminho).convert("RGB")
    if modo == "cheia":
        ev(ini, fim, "cheia", lambda p, k, im=im: quadro_foto(im, p), credito)
    else:
        ev(ini, fim, "topo", lambda p, k, im=im: ken(im, W, 860, p), credito)

def com_clipe(ini, fim, video, orig, cred="", **kw):
    fr = clipe(video, orig, fim - ini + .2, **kw)
    ev(ini, fim, "topo", lambda p, k, fr=fr: fr[min(k, len(fr) - 1)], cred)

def com_mapa(ini, fim, cred="", **kw):
    ev(ini, fim, "cheia", lambda p, k: mapa(p, **kw), cred)

# chips: (inicio, fim, imagem, y)
CH = []
def ch(a, b, im, y=170):
    CH.append((a, b, im, y))

api = types.SimpleNamespace(q=quando, com_foto=com_foto, com_clipe=com_clipe, com_mapa=com_mapa, evento=ev, ch=ch,
                            chip=chip, total=TOTAL, DESTAQUE=AMARELO, FUNDO=AZUL, BRANCO=BRANCO, F=F)
P.broll(api, V)

# ---------------- pessoa: enquadramento ----------------
def enquadra(i):
    s = segs[i]
    estados = getattr(P, "ENQUADRO", {}).get(s["n"], [(0, 1.0, 450, 540)])
    est = [e for e in estados if e[0] <= s["a"] + .5][-1]
    _, z, topo, cx = est[:4]
    if len(est) < 5 or est[4]:
        z *= 1.0 if i % 2 == 0 else 1.12   # zoom alternado disfarca o corte
    cw, chh = int(W / z) // 2 * 2, int(H / z) // 2 * 2
    x = int(min(max(cx - cw / 2, 0), W - cw))
    y = int(min(max(topo - topo / z, 0), H - chh))
    return cw, chh, x, y, topo

def frames_pessoa(i):
    s = segs[i]
    cw, chh, x, y, _ = enquadra(i)
    vf = f"fps={FPS},tpad=stop_mode=clone:stop_duration=1,crop={cw}:{chh}:{x}:{y},scale={W}:{H}:flags=lanczos,eq=contrast=1.05:saturation=1.06"
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{s['a']:.3f}", "-i", f"raw/{s['n']}.mp4", "-vf", vf,
                          "-frames:v", str(s["nf"]), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    ult = None
    for _ in range(s["nf"]):
        b = p.stdout.read(W * H * 3)
        if len(b) == W * H * 3:
            ult = Image.frombuffer("RGB", (W, H), b)
        yield ult
    p.stdout.close(); p.wait()

fc = F(22, FONTE_TEXTO)
def compor(base, t, i):
    ativos = [e for e in EV if e[0] <= t < e[1]]
    cred = ""
    topo_split = False
    if ativos:
        ini, fim, modo, fn, cred = ativos[-1]
        im = fn((t - ini) / (fim - ini), int((t - ini) * FPS))
        if modo == "cheia":
            base = im.copy()
        else:
            topo_split = True
            _, _, _, _, topo = enquadra(i)
            corte = max(0, topo - 150)
            novo = Image.new("RGB", (W, H))
            novo.paste(base.crop((0, corte, W, corte + 1060)), (0, 860))
            novo.paste(im, (0, 0))
            ImageDraw.Draw(novo).rectangle((0, 854, W, 864), fill=AMARELO)
            base = novo
    else:
        base = base.copy()
    d = ImageDraw.Draw(base)
    if cred:
        y = 835 if topo_split else 1885
        d.text((W - 16, y), cred, font=fc, fill=BRANCO, anchor="rs", stroke_width=2, stroke_fill=(0, 0, 0))
    for a, b, im, y in CH:
        if a <= t < b:
            k = min(1, (t - a) / .2); esc = .85 + .15 * (1 - (1 - k) ** 3)
            c = im if k >= 1 else im.resize((int(im.width * esc), int(im.height * esc)), Image.BICUBIC)
            base.paste(c, ((W - c.width) // 2, y + (im.height - c.height) // 2), c)
    for a, b, bl in blocos:
        if a <= t < b:
            ativo = max([j for j, w in enumerate(bl) if w["s"] <= t] or [0])
            lg = legenda(bl, ativo)
            base.paste(lg, (0, 1290), lg)
    return base

pedidos = None
if "--frames" in sys.argv:
    arg = sys.argv[sys.argv.index("--frames") + 1]
    if arg == "eventos":
        pedidos = sorted([(a + b) / 2 for a, b, *_ in EV] + [1.0, TOTAL - 1])
    else:
        pedidos = [float(x) for x in arg.split(",")]
    im_list = []
    for t in pedidos:
        i = [k for k, s in enumerate(segs) if s["t"] <= t][-1]
        cw, chh, x, y, _ = enquadra(i)
        ts = segs[i]["a"] + t - segs[i]["t"]
        run(["ffmpeg", "-v", "error", "-y", "-ss", f"{ts:.3f}", "-i", f"raw/{segs[i]['n']}.mp4", "-frames:v", "1",
             "-vf", f"crop={cw}:{chh}:{x}:{y},scale={W}:{H}", f"{OUT}/_f.png"])
        im = compor(Image.open(f"{OUT}/_f.png").convert("RGB"), t, i).resize((270, 480))
        ImageDraw.Draw(im).text((5, 5), f"{t:.1f}s", font=F(20), fill=AMARELO, stroke_width=3, stroke_fill=(0, 0, 0))
        im_list.append(im)
    cols = 8
    folha = Image.new("RGB", (cols * 270, ((len(im_list) + cols - 1) // cols) * 480))
    for k, im in enumerate(im_list):
        folha.paste(im, ((k % cols) * 270, (k // cols) * 480))
    folha.save(f"{OUT}/folha.jpg", quality=88)
    print("TOTAL", round(TOTAL, 1), "s;", len(segs), "cortes;", len(EV), "b-rolls")
    sys.exit()

enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                        "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", f"{OUT}/video.mp4"],
                       stdin=subprocess.PIPE)
n = 0
for i, s in enumerate(segs):
    for base in frames_pessoa(i):
        enc.stdin.write(compor(base, n / FPS, i).tobytes()); n += 1
    print("seg", i, "ok", flush=True)
enc.stdin.close(); enc.wait()

# ---------------- mixagem ----------------
TRILHA = getattr(P, "TRILHA", None)
filtro = "[1:a]highpass=f=80,loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000"
if TRILHA:
    filtro += (f",asplit=2[v][sc];[2:a]aresample=48000,atrim=0:{TOTAL:.3f},loudnorm=I=-30:TP=-6,aresample=48000,"
               f"afade=t=in:d=0.5,afade=t=out:st={TOTAL-2:.3f}:d=2[m];"
               f"[m][sc]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=300[md];"
               f"[v][md]amix=inputs=2:normalize=0")
filtro += ",loudnorm=I=-14:TP=-1:LRA=9,aresample=48000[a]"
entrada_trilha = ["-stream_loop", "-1", "-i", TRILHA] if TRILHA else []
run(["ffmpeg", "-v", "error", "-y", "-i", f"{OUT}/video.mp4", "-i", f"{OUT}/voz.wav", *entrada_trilha,
     "-filter_complex", filtro, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
     "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", f"{OUT}/final.mp4"])
json.dump(dict(total=TOTAL, cortes=[{k: s[k] for k in ("n", "a", "dur", "t", "texto")} for s in segs],
               broll=[(a, b, m, c) for a, b, m, _, c in EV], chips=[(a, b) for a, b, *_ in CH]),
          open(f"{OUT}/programacao.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("FIM", round(TOTAL, 1))
