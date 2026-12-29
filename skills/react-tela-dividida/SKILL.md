---
name: react-tela-dividida
description: "Monta um react de vídeo em tela dividida para Reels/TikTok: vídeo original em cima, a gravação da reação embaixo, degradê escuro na emenda com legenda palavra por palavra em cima dele e crédito ao autor, sincronizado sozinho pelo áudio. Use quando pedirem react, reagir a um vídeo, remix lado a lado ou em cima e embaixo, ou quando o Remix do Instagram não estiver disponível."
---

# React em tela dividida

Formato: 1080x1920, 30 fps, original em cima (1060 px), reação embaixo (860 px).

## Fluxo

1. **Baixar o original** em pasta própria: `python -m yt_dlp -o "original.%(ext)s" --write-info-json "<link>"`. Anotar o @ do autor.
2. **Gravação da reação:** na vertical, assistindo ao original **em viva-voz** (sem fone). O som vazando no microfone é o que sincroniza. Com fone, informar `--offset` à mão. Comentário falado vale mais que só expressão.
3. **Renderizar:**
   ```bash
   python scripts/react.py original.mp4 reacao.mp4 react.mp4 --credito @autor
   ```
4. **Conferir:** ler a linha `LEGENDA` e corrigir com `--corrigir errada=certa`; ver a folha de quadros
   (`ffmpeg -i react.mp4 -vf "fps=1/4,scale=360:-1,tile=4x2" -frames:v 1 conferencia.jpg`). Cabeça cortada ou
   título do original sumindo se resolve com `--y-original`, `--y-reacao` e `--altura-topo`.
5. **Publicar só com o vídeo e a legenda do post aprovados**, marcando o autor.

## Regras

- O áudio final é só o do original (normalizado em -14 LUFS). O microfone da reação traz o original com eco.
  Comentário falado fora do trecho sincronizado (antes ou depois) entra como clipe separado, concatenado.
- Começar o corte no play: a conversa de antes não entra. Conferir essa conversa antes de reaproveitar como gancho.
- Reutilizar o vídeo de outra pessoa sem autorização pode reduzir alcance ou derrubar o post: avisar, e preferir o
  Remix nativo do Instagram quando o autor permitir. Marcar o autor não substitui a autorização.

## Requisitos

ffmpeg com libass, Python com `faster-whisper`, `numpy`, `scipy`, `pillow`; fontes Arial e Arial Black.
