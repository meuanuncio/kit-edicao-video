#!/usr/bin/env python3
"""Busca no SFX Kit (320 efeitos CC0) e calcula onde posicionar.

  python sfx_buscar.py "pop card aparece" [--n 8]     # busca por palavras (id, tags, use_for, descricao)
  python sfx_buscar.py --id pop-small-in --momento 4.20   # inicio = momento - sync.at, ganho sob voz
  python sfx_buscar.py --cats                          # lista categorias

Kit em ~/acervo-sons/sfx-kit (ou var SFX_KIT_DIR).
"""
import argparse, json, os
KIT = os.environ.get("SFX_KIT_DIR", os.path.expanduser("~/acervo-sons/sfx-kit"))
D = json.load(open(os.path.join(KIT, "sounds.json"), encoding="utf-8"))
S = D["sounds"]

ap = argparse.ArgumentParser()
ap.add_argument("termo", nargs="?"); ap.add_argument("--n", type=int, default=8)
ap.add_argument("--id"); ap.add_argument("--momento", type=float); ap.add_argument("--cats", action="store_true")
a = ap.parse_args()

if a.cats:
    for c in D["categories"]: print(f"{c['id']:22} {c['count']:3}  {c['description']}")
elif a.id:
    s = next((x for x in S if x["id"] == a.id), None)
    if not s: raise SystemExit("id nao existe")
    path = os.path.join(KIT, s["file"])
    print(path); print("duracao", s["duration"], "| sync.at", s["sync"]["at"], "|", s["sync"]["meets"])
    print("como:", s["sync"]["how"]); print("fits_seconds:", s.get("fits_seconds"), "| rate:", s.get("adapt", {}).get("rate"))
    print("sob locucao:", s["under_voiceover_db"], "dB | evitar:", "; ".join(s["avoid_for"]))
    if a.momento is not None:
        ini = a.momento - s["sync"]["at"]
        print(f"INICIO = {ini:.3f}s (se < 0: comecar em 0 e cortar {-ini:.3f}s do inicio)")
        print(f"ffmpeg adelay: adelay={max(ini,0)*1000:.0f}|{max(ini,0)*1000:.0f}")
else:
    w = (a.termo or "").lower().split()
    def pont(x):
        txt = " ".join([x["id"], x["name"], x["description"], " ".join(x["tags"]), " ".join(x["use_for"])]).lower()
        return sum(t in txt for t in w) + sum(t in x["tags"] for t in w)
    for x in sorted(S, key=pont, reverse=True)[:a.n]:
        if pont(x) == 0: break
        print(f"{x['id']:30} {x['duration']:5.2f}s sync {x['sync']['at']:.3f} | {', '.join(x['use_for'][:3])}")
