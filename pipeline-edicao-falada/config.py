# -*- coding: utf-8 -*-
"""Caminhos da edição de vídeo gravado, por máquina (28/11/2026).

Cada pessoa ajusta sem mexer nos scripts, por variável de ambiente ou criando `edicao_local.json`
ao lado deste arquivo (não vai para o git), por exemplo:
  {"trabalho": "D:/edicao", "drive": "G:/Meu Drive/", "bau": "G:/Meu Drive/Baú da Edição - Free Version/",
   "sfx_kit": "C:/Users/voce/acervo-sons/sfx-kit/"}

  trabalho  pasta onde ficam os vídeos de cada edição (vertical.mp4, work/, saída)   EDICAO_TRABALHO
  fontes    pasta com segoeuib.ttf, ariblk.ttf, seguiemj.ttf (fontes do Windows)    EDICAO_FONTES
  sfx_kit   clone de https://github.com/wyzowl/sfx-kit (320 efeitos CC0)           EDICAO_SFX_KIT
  bau       pasta "Baú da Edição - Free Version" (trilhas, transições, overlays)    EDICAO_BAU
  drive     raiz do Google Drive para computador (vídeos brutos, outras trilhas)    EDICAO_DRIVE
  assets    pasta assets (logos)                     EDICAO_ASSETS
"""
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
_arq = os.path.join(AQUI, "edicao_local.json")
_cfg = json.load(open(_arq, encoding="utf-8")) if os.path.exists(_arq) else {}


def _p(chave, env, padrao):
    v = os.environ.get(env) or _cfg.get(chave) or padrao
    v = v.replace("\\", "/")
    return v if v.endswith("/") or chave == "trabalho" else v + "/"


TRABALHO = _p("trabalho", "EDICAO_TRABALHO", AQUI).rstrip("/")
FONTES = _p("fontes", "EDICAO_FONTES", "C:/Windows/Fonts/" if sys.platform == "win32" else "/usr/share/fonts/truetype/msttcorefonts/")
SFX_KIT = _p("sfx_kit", "EDICAO_SFX_KIT", os.path.join(os.path.expanduser("~"), "acervo-sons", "sfx-kit"))
DRIVE = _p("drive", "EDICAO_DRIVE", "G:/Meu Drive/")
BAU = _p("bau", "EDICAO_BAU", DRIVE + "Baú da Edição - Free Version/")
# logos usados nos vídeos
ASSETS = _p("assets", "EDICAO_ASSETS", os.path.join(os.path.dirname(AQUI), "assets"))


def conferir():
    """python config.py -> mostra os caminhos e o que falta nesta máquina."""
    import shutil
    itens = [("trabalho", TRABALHO, True), ("fontes", FONTES + "segoeuib.ttf", False), ("sfx_kit", SFX_KIT + "sounds.json", False),
             ("bau", BAU + "Trilha Sonora", True), ("drive", DRIVE, True), ("assets", ASSETS + "logo.png", False)]
    for nome, p, pasta in itens:
        ok = os.path.isdir(p) if pasta else os.path.isfile(p)
        print(f"{'OK  ' if ok else 'FALTA'} {nome:9} {p}")
    for prog in ("ffmpeg", "ffprobe", "node", "npx"):
        print(f"{'OK  ' if shutil.which(prog) else 'FALTA'} {prog}")
    for mod in ("numpy", "PIL", "faster_whisper"):
        try:
            __import__(mod)
            print(f"OK   python {mod}")
        except ImportError:
            print(f"FALTA python {mod}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    conferir()
