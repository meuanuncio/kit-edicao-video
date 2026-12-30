"""Busca imagens e videos de licenca livre no Wikimedia Commons, guardando autor e licenca.
Uso: python buscar_broll.py <pasta_saida> "termo 1" "termo 2" ...
Gera candidatos.json, miniaturas numeradas e folha.jpg. Os termos em ingles rendem mais."""
import json, os, re, sys, time, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageOps

UA = {"User-Agent": "video-broll-fetcher/1.0"}
pasta = sys.argv[1]; os.makedirs(pasta, exist_ok=True)

def abrir(url):
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
        except Exception as e:
            print("aguardando:", str(e)[:80]); time.sleep(20 * (i + 1))

lista = []
for termo in sys.argv[2:]:
    q = {"action": "query", "format": "json", "generator": "search", "gsrsearch": termo, "gsrnamespace": 6,
         "gsrlimit": 8, "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 1600}
    r = json.loads(abrir("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(q)) or "{}")
    if "query" not in r:
        print(termo, "sem resposta:", r.get("error", {}).get("code", "vazio")); time.sleep(20); continue
    paginas = sorted(r["query"]["pages"].values(), key=lambda x: x.get("index", 0))
    n_termo = 0
    for p in paginas:
        ii = p["imageinfo"][0]; m = ii.get("extmetadata", {})
        if n_termo == 4 or not ii["mime"].startswith(("image/jpeg", "image/png")) or ii.get("width", 0) < 700:
            continue
        dados = abrir(ii["thumburl"])
        if not dados:
            continue
        i = len(lista); arq = f"{pasta}/{i:02d}.jpg"; open(arq, "wb").write(dados)
        autor = re.sub(r"\s+", " ", re.sub("<[^>]+>", "", m.get("Artist", {}).get("value", ""))).strip()[:40]
        lic = m.get("LicenseShortName", {}).get("value", "")
        lista.append(dict(n=i, arquivo=arq, termo=termo, titulo=p["title"], pagina=ii.get("descriptionurl"),
                          credito=f"Foto: {autor or 'Wikimedia Commons'} / {lic}"))
        n_termo += 1; time.sleep(2)
    print(termo, n_termo); time.sleep(8)
json.dump(lista, open(f"{pasta}/candidatos.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
if lista:
    folha = Image.new("RGB", (6 * 300, (len(lista) + 5) // 6 * 240))
    d = ImageDraw.Draw(folha)
    for k, x in enumerate(lista):
        im = ImageOps.contain(Image.open(x["arquivo"]).convert("RGB"), (300, 218))
        X, Y = k % 6 * 300, k // 6 * 240
        folha.paste(im, (X, Y + 22)); d.text((X + 4, Y + 6), f"{x['n']} {x['titulo'][5:40]}", fill="yellow")
    folha.save(f"{pasta}/folha.jpg", quality=85)
