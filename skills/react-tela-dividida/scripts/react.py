"""React em tela dividida: original em cima, reação embaixo, degradê na emenda e
legenda palavra por palavra sobre o degradê. Sincroniza sozinho pelo áudio.

  python react.py original.mp4 reacao.mp4 saida.mp4 --credito @autor
"""
import argparse, os, subprocess, tempfile

import numpy as np
from PIL import Image
from scipy.signal import fftconvolve

W, H, SR = 1080, 1920, 8000


def audio(f):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vn", "-ac", "1", "-ar", str(SR),
                        "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(float)


def sincronizar(original, reacao):
    """Segundo da reação em que o original começou a tocar (o som vazou no microfone)."""
    x, y = np.diff(audio(original)), np.diff(audio(reacao))
    if len(y) < len(x):
        x = x[: len(y) // 2]
    c = fftconvolve(y, x[::-1], mode="valid")
    e = np.sqrt(fftconvolve(y * y, np.ones(len(x)), mode="valid").clip(1e-9))
    n = c / e / np.linalg.norm(x)
    i = int(np.argmax(n))
    return i / SR, float(n[i])


def tempo(s):
    cs = int(round(s * 100))
    return f"{cs//360000}:{cs//6000%60:02}:{cs//100%60:02}.{cs%100:02}"


def legendas(original, dur, topo, credito, correcoes, modelo, destino):
    from faster_whisper import WhisperModel
    m = WhisperModel(modelo, device="cpu", compute_type="int8")
    words = [w for s in m.transcribe(original, language="pt", word_timestamps=True)[0] for w in s.words]
    txt = []
    for w in words:
        p = w.word.strip()
        limpa = p.rstrip(",.?!")
        txt.append((correcoes.get(limpa, limpa) + p[len(limpa):]).upper().rstrip(",."))
    grupos, cur = [], []
    for i, w in enumerate(words):
        if cur and (len(cur) >= 4 or len(" ".join(txt[j] for j in cur + [i])) > 22
                    or w.start - words[i - 1].end > .35 or words[i - 1].word.rstrip()[-1] in ",.?!"):
            grupos.append(cur)
            cur = []
        cur.append(i)
    if cur:
        grupos.append(cur)
    ev = []
    for g, grupo in enumerate(grupos):
        fim = words[grupo[-1]].end + .25
        fim = min(fim, words[grupos[g + 1][0]].start if g + 1 < len(grupos) else dur)
        for k, i in enumerate(grupo):
            a = words[i].start
            b = words[grupo[k + 1]].start if k + 1 < len(grupo) else fim
            linha = " ".join((r"{\c&H00E6FF&}" + txt[j] + r"{\c&HFFFFFF&}") if j == i else txt[j] for j in grupo)
            ev.append(f"Dialogue: 1,{tempo(a)},{tempo(b)},C,,0,0,0,,{{\\pos(540,{topo})}}{linha}")
    if credito:
        ev.append(f"Dialogue: 0,{tempo(0)},{tempo(dur)},K,,0,0,0,,{{\\pos(540,{topo+92})}}vídeo: {credito}")
    with open(destino, "w", encoding="utf-8") as f:
        f.write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: C,Arial Black,62,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,5,2,5,40,40,0,1
Style: K,Arial,32,&H40FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,2,0,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n")
    print("LEGENDA (conferir):", " | ".join(" ".join(txt[j] for j in g) for g in grupos))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("original")
    p.add_argument("reacao")
    p.add_argument("saida")
    p.add_argument("--credito", default="", help="@ do autor do original")
    p.add_argument("--offset", type=float, help="segundo da reação em que o original começa (padrão: pelo áudio)")
    p.add_argument("--altura-topo", type=int, default=1060)
    p.add_argument("--y-original", type=int, default=280, help="topo do recorte do original (quadro 1080x1920)")
    p.add_argument("--y-reacao", type=int, default=740, help="topo do recorte da reação (quadro 1080x1920)")
    p.add_argument("--corrigir", action="append", default=[], metavar="errada=certa")
    p.add_argument("--modelo", default="medium")
    a = p.parse_args()

    offset = a.offset
    if offset is None:
        offset, nota = sincronizar(a.original, a.reacao)
        print(f"sincronia: original começa em {offset:.2f}s da reação (nota {nota:.3f})")
        if nota < 0.08:
            raise SystemExit("Sincronia pouco confiável (o original não vazou no áudio?). Informe --offset.")
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                                "csv=p=0", a.original], capture_output=True, text=True, check=True).stdout)

    orig, reac, saida = (os.path.abspath(x) for x in (a.original, a.reacao, a.saida))
    topo = a.altura_topo
    with tempfile.TemporaryDirectory() as tmp:  # caminhos curtos: o filtro ass não aceita "C:\"
        alfa = (np.clip(1 - np.abs(np.arange(H) - topo) / 190, 0, 1) ** 0.8 * 242).astype(np.uint8)
        g = np.zeros((H, W, 4), np.uint8)
        g[..., 3] = alfa[:, None]
        Image.fromarray(g, "RGBA").save(os.path.join(tmp, "degrade.png"))
        legendas(orig, dur, topo, a.credito, dict(c.split("=", 1) for c in a.corrigir), a.modelo,
                 os.path.join(tmp, "legenda.ass"))
        cobre = f"fps=30,scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
        fc = (f"[0:v]{cobre},crop={W}:{topo}:0:{a.y_original}[a];"
              f"[1:v]{cobre},crop={W}:{H-topo}:0:{a.y_reacao}[b];"
              f"[a][b]vstack[s];[s][2:v]overlay=0:0[g];[g]ass=legenda.ass,format=yuv420p[v];"
              f"[0:a]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[au]")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", orig, "-ss", str(offset), "-i", reac,
                        "-i", "degrade.png", "-filter_complex", fc, "-map", "[v]", "-map", "[au]",
                        "-t", str(dur), "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", saida],
                       check=True, cwd=tmp)
    print("pronto:", saida)


if __name__ == "__main__":
    main()
