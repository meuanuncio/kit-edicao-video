"""Compõe o carrossel (balões, narrador, capa, faixa contínua, "arraste") sobre as artes.
Uso: compor.py roteiro.json   (caminhos relativos à pasta do roteiro; ver exemplos/roteiro.json)"""
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFont
W, H, S = 1080, 1350, 2
TINTA = (24, 36, 58); AMARELO = (247, 215, 110); PAPEL = (255, 252, 240); BRANCO = (255, 255, 255)
FONTES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fontes")
def fonte(tam, peso="Medium", nome="Figtree"):
    f = ImageFont.truetype(f"{FONTES}/{nome}.ttf", tam * S)
    try: f.set_variation_by_name(peso)
    except Exception: pass
    return f
def linhas(d, t, f, larg):
    out = []
    for par in t.split("\n"):
        l = ""
        for p in par.split():
            n = (l + " " + p).strip()
            if d.textlength(n, font=f) > larg * S and l: out.append(l); l = p
            else: l = n
        out.append(l)
    return out
def caixa(d, k):
    """k: {tipo: narr|fala|pensa|titulo, t, x, y, larg, tam, forte, cauda:[x,y]} em pixels de 1080x1350."""
    tipo = k.get("tipo", "narr"); x, y, larg = k["x"], k["y"], k.get("larg", 880)
    tam = k.get("tam", 76 if tipo == "titulo" else 36)
    f = fonte(tam, "Bold", "Fraunces") if tipo == "titulo" else fonte(tam, "Bold" if k.get("forte") else "Medium")
    ls = linhas(d, k["t"], f, larg); lh = int(tam * 1.28)
    w = max(d.textlength(l, font=f) for l in ls) / S; h = lh * len(ls)
    balao = tipo in ("fala", "pensa")
    px, py = (42, 30) if balao else (30, 22)
    bx = [x * S, y * S, (x + w + 2 * px) * S, (y + h + 2 * py) * S]
    cor = BRANCO if balao else PAPEL
    r = (min(60, (h + 2 * py) // 2) if balao else 10) * S
    cauda = k.get("cauda") if balao else None
    if cauda:
        tx, ty = cauda[0] * S, cauda[1] * S
        base = min(max(tx, bx[0] + r), bx[2] - r); yb = bx[3] if ty > bx[3] else bx[1]
    if tipo == "pensa" and cauda:
        for q, rad in ((.3, 17), (.6, 12), (.88, 7)):
            a, b = base + (tx - base) * q, yb + (ty - yb) * q
            d.ellipse([a - rad * S, b - rad * S, a + rad * S, b + rad * S], fill=cor, outline=TINTA, width=4 * S)
    d.rounded_rectangle(bx, r, fill=cor, outline=TINTA, width=4 * S)
    if tipo == "fala" and cauda:
        if tx > bx[2]:  # quem fala está ao lado
            m = (bx[1] + bx[3]) / 2; a, b = (bx[2] - 4 * S, m - 22 * S), (bx[2] - 4 * S, m + 22 * S)
        else:
            dy = -1 if ty > yb else 1; a, b = (base - 24 * S, yb + dy * 4 * S), (base + 24 * S, yb + dy * 4 * S)
        d.polygon([a, b, (tx, ty)], fill=cor); d.line([a, (tx, ty), b], fill=TINTA, width=4 * S, joint="curve")
    for i, l in enumerate(ls):
        d.text(((bx[0] + bx[2]) / 2, (y + py + i * lh) * S + lh * S / 2), l, font=f, fill=TINTA, anchor="mm")
def pata(d, x, y, r):
    d.ellipse([(x - r) * S, (y - r * .8) * S, (x + r) * S, (y + r) * S], fill=PAPEL)
    for dx, dy in ((-1.25, -1.1), (-.45, -1.8), (.45, -1.8), (1.25, -1.1)):
        d.ellipse([(x + dx * r - r * .38) * S, (y + dy * r - r * .45) * S, (x + dx * r + r * .38) * S, (y + dy * r + r * .45) * S], fill=PAPEL)
def faixa(d, estilo):
    """Rodapé que continua de um slide para o outro: pista, patas ou fita."""
    fundo = {"pista": (62, 66, 82), "patas": (63, 110, 120), "fita": (58, 44, 74)}[estilo]
    d.rectangle([0, 1268 * S, W * S, H * S], fill=fundo)
    if estilo == "pista":
        for x in range(0, W, 90): d.line([(x + 22) * S, 1309 * S, (x + 68) * S, 1309 * S], fill=AMARELO, width=8 * S)
    elif estilo == "patas":
        for n, x in enumerate(range(45, W, 120)): pata(d, x, 1315 + (-12 if n % 2 else 12), 17)
    else:
        d.line([(x * S, (1309 + 22 * math.sin(x / W * 4 * math.pi)) * S) for x in range(-20, W + 40, 12)], fill=AMARELO, width=14 * S, joint="curve")
    d.line([0, 1268 * S, W * S, 1268 * S], fill=TINTA, width=4 * S)
def seta(d, texto):
    d.ellipse([(W - 85) * S, 1224 * S, (W + 85) * S, 1394 * S], fill=AMARELO, outline=TINTA, width=5 * S)
    d.line([((W - 50) * S, 1280 * S), ((W - 21) * S, 1309 * S), ((W - 50) * S, 1338 * S)], fill=TINTA, width=11 * S, joint="curve")
    d.text(((W - 105) * S, 1243 * S), texto, font=fonte(32, "Bold"), fill=BRANCO, anchor="rm", stroke_width=5 * S, stroke_fill=TINTA)
def manchete(d, capa):
    y = 55
    for i, t in enumerate(capa["linhas"]):
        destaque = i == len(capa["linhas"]) - 1
        tam = 86 if destaque else 70
        f = fonte(tam, "Black", "Fraunces")
        while d.textlength(t, font=f) > 960 * S: tam -= 2; f = fonte(tam, "Black", "Fraunces")
        lw = d.textlength(t, font=f) / S; alt = int(tam * 1.3)
        d.rounded_rectangle([50 * S, y * S, (100 + lw) * S, (y + alt) * S], 12 * S, fill=AMARELO if destaque else PAPEL, outline=TINTA, width=5 * S)
        d.text((75 * S, (y + alt / 2) * S), t, font=f, fill=TINTA, anchor="lm"); y += alt + 10
    f = fonte(30, "SemiBold"); lw = d.textlength(capa["sub"], font=f) / S
    d.rounded_rectangle([50 * S, (y + 6) * S, (94 + lw) * S, (y + 62) * S], 28 * S, fill=TINTA)
    d.text((72 * S, (y + 34) * S), capa["sub"], font=f, fill=BRANCO, anchor="lm")
def main(arq):
    r = json.load(open(arq, encoding="utf-8")); os.chdir(os.path.dirname(os.path.abspath(arq)))
    saida = r.get("saida", "pub"); os.makedirs(saida, exist_ok=True); n = len(r["slides"]); feitos = []
    assert 2 <= n <= 10, "carrossel do Instagram: 2 a 10 slides"
    for i, s in enumerate(r["slides"], 1):
        im = Image.open(s["arte"]).convert("RGB"); w, h = im.size; m = int(w * s.get("corte", .035 if "capa" in s else .025))
        im = im.crop((m, m, w - m, h - m)); e = max(W * S / im.width, H * S / im.height)
        im = im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS)
        x0, y0 = (im.width - W * S) // 2, (im.height - H * S) // 2; im = im.crop((x0, y0, x0 + W * S, y0 + H * S))
        d = ImageDraw.Draw(im); faixa(d, r.get("faixa", "fita"))
        if "capa" in s: manchete(d, s["capa"])
        for k in s.get("caixas", []): caixa(d, k)
        if i < n: seta(d, s.get("capa", {}).get("chamada", "arraste"))
        out = f"{saida}/{r['nome']}-{i}.jpg"; im.resize((W, H), Image.LANCZOS).save(out, quality=93); feitos.append(out)
    F = Image.new("RGB", (2160, 675 * ((n + 3) // 4)), "white")
    for k, a in enumerate(feitos): F.paste(Image.open(a).resize((540, 675)), ((k % 4) * 540, (k // 4) * 675))
    F.save(f"{saida}/folha.jpg", quality=90); print("ok", n, "slides em", saida, "| conferir folha.jpg")
if __name__ == "__main__":
    main(sys.argv[1])
