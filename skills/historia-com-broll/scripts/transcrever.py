"""Transcreve todos os videos de <projeto>/raw com faster-whisper (local, sem custo).
Uso: python transcrever.py <projeto> [modelo] ["nomes e termos do roteiro"]
Grava edit/transcripts/<video>[.medium].json e edit/takes.md (frases com tempo)."""
import glob, json, os, sys
from faster_whisper import WhisperModel

os.chdir(sys.argv[1])
modelo = sys.argv[2] if len(sys.argv) > 2 else "small"
termos = sys.argv[3] if len(sys.argv) > 3 else None
sufixo = ".medium" if modelo == "medium" else ""
os.makedirs("edit/transcripts", exist_ok=True)
M = WhisperModel(modelo, device="cpu", compute_type="int8")
saida = []
for f in sorted(glob.glob("raw/*.mp4")):
    n = os.path.splitext(os.path.basename(f))[0]
    j = f"edit/transcripts/{n}{sufixo}.json"
    if os.path.exists(j):
        w = json.load(open(j, encoding="utf-8"))
    else:
        segs, _ = M.transcribe(f, language="pt", word_timestamps=True, initial_prompt=termos, beam_size=5,
                               condition_on_previous_text=False, vad_filter=True,
                               vad_parameters=dict(min_silence_duration_ms=300))
        w = [{"w": x.word.strip(), "s": round(x.start, 3), "e": round(x.end, 3)} for s in segs for x in s.words]
        json.dump(w, open(j, "w", encoding="utf-8"), ensure_ascii=False)
    saida.append(f"\n## {n}")
    cur = []
    for x in w:
        if cur and (x["s"] - cur[-1]["e"] >= .5 or cur[-1]["w"][-1:] in ".?!"):
            saida.append(f"[{cur[0]['s']:.2f}-{cur[-1]['e']:.2f}] " + " ".join(c["w"] for c in cur)); cur = []
        cur.append(x)
    if cur:
        saida.append(f"[{cur[0]['s']:.2f}-{cur[-1]['e']:.2f}] " + " ".join(c["w"] for c in cur))
    print(n, len(w), "palavras", flush=True)
open("edit/takes.md", "w", encoding="utf-8").write("\n".join(saida))
