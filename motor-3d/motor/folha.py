# Junta PNGs numa folha: python folha.py saida.png colunas arq1 arq2 ...
import sys
from PIL import Image, ImageDraw
out, cols, arqs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(a).convert("RGB") for a in arqs]
w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols
f = Image.new("RGB", (w * cols, h * rows), "black")
for i, (im, a) in enumerate(zip(ims, arqs)):
    x, y = (i % cols) * w, (i // cols) * h
    f.paste(im, (x, y)); ImageDraw.Draw(f).text((x + 6, y + 6), a.split("_")[-1].replace(".png", ""), fill="red")
f.save(out)
