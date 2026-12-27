---
name: prompts-video-codigo
description: "Biblioteca de 703 prompts reais de vídeos feitos em código (HTML, Canvas, SVG, Three.js) com o Claude Opus 5.5, em 4 categorias (motion, 3d, explainer, interactive). Use quando pedirem inspiração, referência ou ponto de partida para uma animação, explainer, motion graphic, cena 3D ou peça interativa gerada em código, antes de escrever o prompt do zero."
---

# Prompts de vídeo em código (awesome-opus5-5-videos)

Fonte: https://github.com/yihui-dev/awesome-opus5-5-videos (MIT, copiado em 2026-11-06). Cada prompt é de um criador do X/Twitter; manter o crédito (campo `author` e `post_url`) ao citar.

## O que é
Só prompts e metadados, sem código nem skill. Cada item: `slug`, `author`, `category` (motion 369, 3d 117, explainer 116, interactive 101), `tech_tags`, `prompt`, `post_url`. Padrão dos prompts: pedir um único `index.html` autocontido, Canvas 2D/SVG/Three.js, sem arquivos externos, com linha do tempo única (som e imagem sincronizados) e `?t=` para pular para um momento.

## Como usar
1. Procurar por tema no índice: `grep -i "<palavra>" references/indice.md` (slug | categoria | tags | início do prompt).
2. Ler o prompt completo: `grep '"slug": "<slug>"' references/prompts.jsonl` (uma linha JSON por prompt).
3. Adaptar o prompt (marca, cores, texto em português, 1080x1920 quando for vertical) e executar com a skill certa:
   - animação HTML renderizada em vídeo: `hyperframes` (e família);
   - personagens 3D em Three.js: `video-animado-3d`;
   - motion graphic curto/overlay: `motion-graphics`;
   - explainer sem footage: `faceless-explainer`.
4. Não copiar o prompt cru para entrega de cliente: reescrever com a identidade do cliente.

## Já temos?
Não havia nada equivalente. As skills de execução (hyperframes, video-animado-3d) já existiam; esta só acrescenta o repertório de prompts.
