# -*- coding: utf-8 -*-
"""Exemplo de edição de um vídeo falado. Uso: python exemplo.py [base|ov|audio|ass|final|all]
Antes: <trabalho>/meu-video/vertical.mp4 (1080x1920) e
python transcrever_json.py <trabalho>/meu-video/vertical.mp4 <trabalho>/meu-video/work/fala.json"""
from pipeline import *

HERE = TRABALHO + "/meu-video"
WD = f"{HERE}/work"
os.makedirs(WD + "/fonts", exist_ok=True)
os.environ["TMPDIR"] = WD
shutil.copy(FONTS + "ariblk.ttf", WD + "/fonts/")
SRC = f"{HERE}/vertical.mp4"
DUR = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", SRC]).stdout)
MUSICA = os.environ.get("MUSICA", "")  # caminho de uma trilha (opcional)

ws = load_words(f"{WD}/fala.json", FIXES)
segs = make_segments(ws, DUR)
tm = TMap(segs, load_durs(WD + "/seg", len(segs)) if os.path.exists(WD + "/seg/base.mp4") else None)

# cards: tempos do vídeo original, em segundos
CARDS = [dict(t0=ws[0]["start"], t1=ws[0]["start"] + 2.5, y=1190, kw=dict(title="Seu título", sub="troque este texto"))]

if __name__ == "__main__":
    step = sys.argv[1] if len(sys.argv) > 1 else "all"
    if step in ("all", "base"):
        extract_segments(SRC, segs, WD + "/seg")
        measure_durs(WD + "/seg", len(segs))
        tm = TMap(segs, load_durs(WD + "/seg", len(segs)))
    if step in ("all", "ov"):
        json.dump(make_cards(WD, CARDS, tm, mind=1.1), open(WD + "/ovs.json", "w"))
    if step in ("all", "audio"):
        tracks = [dict(arr=load_audio(MUSICA), points=[(0, -30), (1.2, -23), (tm.total, -30)])] if MUSICA else []
        build_audio(WD, WD + "/seg/base.mp4", tm.total, tracks, [(0.0, pop(), -20)])
    if step in ("all", "ass"):
        build_ass(ws, tm, WD + "/subs.ass")
    if step in ("all", "final"):
        render_final(WD, "seg/base.mp4", json.load(open(WD + "/ovs.json")), "mix.wav", "subs.ass", f"{WD}/final.mp4")
        print("ok", f"{WD}/final.mp4")
