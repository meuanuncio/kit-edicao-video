#!/usr/bin/env python3
"""Busca e baixa sons livres pela API do Openverse (api.openverse.org). Sem chave, so stdlib.

  python openverse_sons.py buscar "whoosh" [--n 10] [--tipo sfx|musica|todos] [--so-cc0] [--dur-max 3]
  python openverse_sons.py baixar <id> [--pasta DIR]      # baixa o audio + grava .json com a atribuicao

Padrao: licencas que permitem uso comercial (cc0, pdm, by, by-sa). CC BY/BY-SA exigem credito:
o .json gravado ao lado do arquivo guarda o texto pronto. --so-cc0 evita qualquer credito.
Sem login a API limita requisicoes (poucas por minuto); em 429 espera e tenta de novo.
"""
import argparse, json, os, re, sys, time, urllib.parse, urllib.request, urllib.error

API = "https://api.openverse.org/v1/audio/"
UA = {"User-Agent": "acervo-edicao/1.0"}

def get(url, binario=False):
    for t in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                d = r.read()
                return d if binario else json.loads(d)
        except urllib.error.HTTPError as e:
            if e.code == 429 and t < 3:
                time.sleep(15 * (t + 1)); continue
            raise

def buscar(a):
    p = {"q": a.termo, "page_size": a.n, "license_type": "commercial", "mature": "false"}
    if a.so_cc0: p["license"] = "cc0,pdm"
    # sfx: sem filtro de categoria (itens do Freesound vem com category nula, o filtro zera os resultados)
    if a.tipo == "musica": p["category"] = "music"
    if a.dur_max: p["duration"] = "short" if a.dur_max <= 10 else "medium"
    r = get(API + "?" + urllib.parse.urlencode(p))
    print(f"{r.get('result_count')} resultados (mostrando {len(r['results'])})")
    for x in r["results"]:
        dur = (x.get("duration") or 0) / 1000
        if a.dur_max and dur > a.dur_max: continue
        print(f"{x['id']} | {dur:5.1f}s | {x['license'].upper():5} | {x['title'][:50]} | {x.get('creator')} | {x.get('category')}")

def baixar(a):
    x = get(API + a.id + "/")
    alt = [f for f in (x.get("alt_files") or []) if f.get("filetype") == "wav" and "freesound.org/apiv2" not in f["url"]]
    url = alt[0]["url"] if alt else x["url"]  # wav direto se existir; senao o mp3 de preview
    ext = os.path.splitext(urllib.parse.urlparse(url).path)[1] or "." + (x.get("filetype") or "mp3")
    nome = re.sub(r"[^\w\-]+", "_", x["title"]).strip("_")[:60] or a.id
    os.makedirs(a.pasta, exist_ok=True)
    dest = os.path.join(a.pasta, f"{nome}{ext}")
    open(dest, "wb").write(get(url, binario=True))
    info = {"id": x["id"], "titulo": x["title"], "autor": x.get("creator"), "licenca": x["license"],
            "licenca_url": x.get("license_url"), "origem": x.get("foreign_landing_url"),
            "credito": x.get("attribution"), "precisa_credito": x["license"] not in ("cc0", "pdm")}
    json.dump(info, open(dest + ".json", "w"), ensure_ascii=False, indent=1)
    print("baixado:", dest)
    print("CREDITO OBRIGATORIO:" if info["precisa_credito"] else "sem credito necessario.", info["credito"] if info["precisa_credito"] else "")

ap = argparse.ArgumentParser(); s = ap.add_subparsers(dest="cmd", required=True)
b = s.add_parser("buscar"); b.add_argument("termo"); b.add_argument("--n", type=int, default=10)
b.add_argument("--tipo", default="sfx", choices=["sfx", "musica", "todos"]); b.add_argument("--so-cc0", action="store_true")
b.add_argument("--dur-max", type=float); b.set_defaults(f=buscar)
d = s.add_parser("baixar"); d.add_argument("id"); d.add_argument("--pasta", default="sons_baixados"); d.set_defaults(f=baixar)
a = ap.parse_args(); a.f(a)
