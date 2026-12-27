# -*- coding: utf-8 -*-
"""faster-whisper local -> JSON no formato do load_words (words: text/start/end/type). Uso: transcrever_json.py video out.json [modelo]"""
import sys, json, os
from faster_whisper import WhisperModel
v, out = sys.argv[1], sys.argv[2]
m = WhisperModel(sys.argv[3] if len(sys.argv) > 3 else "medium", device="cpu", compute_type="int8")
segs, info = m.transcribe(v, language="pt", word_timestamps=True, vad_filter=bool(os.environ.get("VAD")), condition_on_previous_text=False,
                          initial_prompt=os.environ.get("PROMPT") or None)
words = []
for s in segs:
    for w in s.words:
        words.append(dict(text=w.word.strip(), start=round(w.start, 3), end=round(w.end, 3), type="word"))
json.dump(dict(words=words, duration=info.duration), open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(words), "palavras;", " ".join(w["text"] for w in words))
