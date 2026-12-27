"""Tempo por palavra da narração, já alinhado ao roteiro (28/11/2026).

Uso:  python motor/palavras_alinhadas.py pilotos/<pasta>            (lê audio/narracao.mp3 e audio/roteiro.txt)
      python motor/palavras_alinhadas.py pilotos/<pasta> --modelo medium

Por que existe (em vez do palavras.py de cada piloto):
- O faster-whisper com initial_prompt (o roteiro) às vezes ALUCINA o trecho inicial inteiro ("se inscrever no canal")
  e perde 30 s de palavras. Aqui transcreve SEM prompt, com vad_filter e sem condicionar no texto anterior.
- Depois alinha ao roteiro com difflib: onde o Whisper escreveu diferente ("coxo", "Macs", "probrete", "15", "para"),
  usa as palavras do roteiro e divide o tempo do trecho entre elas. Palavra faltando no meio do roteiro (raro) é
  inserida com o tempo da vizinha anterior; o script avisa. Grava audio/palavras.json com exatamente as palavras do roteiro.
"""
import difflib
import json
import os
import re
import sys
import unicodedata

sys.stdout.reconfigure(encoding="utf-8")


def norm(w):
    w = "".join(c for c in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


def main():
    pasta = sys.argv[1]
    modelo = sys.argv[sys.argv.index("--modelo") + 1] if "--modelo" in sys.argv else "small"
    audio = os.path.join(pasta, "audio", "narracao.wav")
    if not os.path.exists(audio):
        audio = os.path.join(pasta, "audio", "narracao.mp3")
    roteiro = open(os.path.join(pasta, "audio", "roteiro.txt"), encoding="utf-8").read().split()
    from faster_whisper import WhisperModel
    m = WhisperModel(modelo, device="cpu", compute_type="int8")
    segs, _ = m.transcribe(audio, language="pt", word_timestamps=True, vad_filter=True, condition_on_previous_text=False)
    P = [{"w": x.word.strip(), "s": round(x.start, 3), "e": round(x.end, 3)} for s in segs for x in s.words]
    out, avisos = [], []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, [norm(p["w"]) for p in P], [norm(r) for r in roteiro], autojunk=False).get_opcodes():
        if op == "equal":
            out += [dict(P[i], w=roteiro[j1 + i - i1]) for i in range(i1, i2)]
        elif op == "replace":
            s, e, k = P[i1]["s"], P[i2 - 1]["e"], j2 - j1
            out += [{"w": roteiro[j1 + j], "s": round(s + (e - s) * j / k, 3), "e": round(s + (e - s) * (j + 1) / k, 3)} for j in range(k)]
        elif op == "insert":
            base = out[-1]["e"] if out else 0.0
            out += [{"w": roteiro[j1 + j], "s": round(base + 0.06 * j, 3), "e": round(base + 0.06 * (j + 1), 3)} for j in range(j2 - j1)]
            avisos.append(f"inserido sem tempo próprio: {' '.join(roteiro[j1:j2])} (perto de {base:.2f} s)")
        # delete: palavra que o Whisper inventou (não está no roteiro) -> descarta
    if len(out) != len(roteiro):
        avisos.append(f"contagem diferente: {len(out)} x {len(roteiro)} palavras do roteiro")
    if len(out) < len(roteiro) * 0.8:
        sys.exit("ERRO: a transcrição perdeu mais de 20% do roteiro; rode de novo com --modelo medium.")
    json.dump(out, open(os.path.join(pasta, "audio", "palavras.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"ok {len(out)} palavras, fim {out[-1]['e']:.2f} s")
    for a in avisos:
        print("AVISO:", a)


if __name__ == "__main__":
    main()
