---
name: openverse-sons
description: "Busca e baixa sons e músicas livres pela API do Openverse (api.openverse.org), sem chave. Use quando a edição precisar de um efeito ou trilha que o SFX Kit não tem (ambiente, objeto real, voz, música livre), ou quando pedirem som livre de direitos."
---

# Openverse: sons livres por API

Catálogo aberto (Freesound, Jamendo, Wikimedia etc.). A API é pública, sem chave; sem login o limite de requisições é baixo (o script espera e tenta de novo no 429).

```bash
S=~/.claude/skills/openverse-sons/scripts/openverse_sons.py
python $S buscar "camera shutter" --so-cc0 --dur-max 3 --n 10   # lista id | duração | licença | título
python $S baixar <id> --pasta ~/pasta_do_projeto/sons           # baixa e grava .json com crédito
python $S buscar "lofi" --tipo musica --n 10                    # músicas (category=music)
```

## Regras de uso
- **Ordem de preferência na edição:** 1º SFX Kit (skill `sfx-kit`, já mixado e com ponto de sincronia) → 2º Openverse → 3º gerar em código (`earshot`).
- **Licença:** por padrão só uso comercial. `--so-cc0` evita crédito. CC BY / BY-SA exigem crédito: o `.json` ao lado do arquivo traz o texto pronto; ao publicar, pôr no rodapé/descrição do vídeo.
- **Qualidade:** o download costuma ser o MP3 de preview (Freesound). Serve para SFX curtos; para música de fundo ou som que ficará exposto, conferir.
- **Filtro de categoria `sound_effect` não funciona** (retorna 0 porque a maioria vem sem categoria): busque por palavra em inglês (`whoosh`, `shutter`, `crowd cheer`).
- Sempre normalizar o volume ao mixar (ver `sfx-kit` seção níveis) e **ouvir com `earshot`** (`rank`/`describe`) antes de aprovar um candidato.
