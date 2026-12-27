"""Gera uma imagem no Gemini (API paga). Uso: gem.py <saida_sem_ext> "<prompt>" [ref.jpg ...]
Chave GEMINI_API_KEY no ambiente ou no .env da pasta atual / $ENV_FILE."""
import base64, os, sys, requests
def chave():
    if os.getenv("GEMINI_API_KEY"): return os.getenv("GEMINI_API_KEY")
    for arq in (os.getenv("ENV_FILE", ""), ".env"):
        if arq and os.path.exists(arq):
            for l in open(arq, encoding="utf-8"):
                if l.startswith("GEMINI_API_KEY="): return l.split("=", 1)[1].strip().strip('"')
    sys.exit("GEMINI_API_KEY não encontrada")
def gerar(saida, prompt, refs=(), ratio="4:5", model="gemini-3.1-flash-image"):
    parts = [{"text": prompt}] + [{"inline_data": {"mime_type": "image/png" if r.endswith("png") else "image/jpeg",
             "data": base64.b64encode(open(r, "rb").read()).decode()}} for r in refs]
    r = requests.post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", headers={"x-goog-api-key": chave()},
        json={"contents": [{"parts": parts}], "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": ratio, "imageSize": "2K"}}}, timeout=300)
    if r.status_code != 200: sys.exit(f"HTTP {r.status_code} {r.text[:600]}")
    for p in r.json()["candidates"][0]["content"]["parts"]:
        d = p.get("inlineData") or p.get("inline_data")
        if d:
            arq = saida + (".png" if "png" in d.get("mimeType", d.get("mime_type", "")) else ".jpg")
            open(arq, "wb").write(base64.b64decode(d["data"])); print("ok", arq); return arq
    sys.exit("sem imagem: " + r.text[:600])
if __name__ == "__main__":
    gerar(sys.argv[1], sys.argv[2], sys.argv[3:])
