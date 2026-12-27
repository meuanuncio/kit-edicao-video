# Kit de edição de vídeo

Skills para Claude Code e um motor de animação 3D feita em código.

## Conteúdo
| Pasta | O que faz |
|---|---|
| `skills/sfx-kit` | Acha o efeito sonoro certo e calcula o ponto de entrada |
| `skills/openverse-sons` | Busca sons e músicas livres pela API do Openverse |
| `skills/tirinha-carrossel` | Monta história em quadrinhos em carrossel |
| `skills/prompts-video-codigo` | Prompts de vídeos em código, de yihui-dev/awesome-opus5-5-videos (MIT), com crédito aos autores |
| `motor-3d` | Render 3D quadro a quadro (Three.js), com um exemplo |

## Efeitos, transições, overlays e trilhas
Pasta no Google Drive: https://drive.google.com/drive/folders/1HfXhfv3HOXy1RC973yoVpmm5DS-Qr4aF

O SFX Kit (CC0, de github.com/wyzowl/sfx-kit) deve ficar em `~/acervo-sons/sfx-kit`.
Os demais arquivos vêm de fontes diversas: confira a licença de cada um antes de usar em trabalho comercial.

## Instalar
Copie as pastas de `skills/` para `~/.claude/skills/`.

## Testar o motor 3D
```bash
cd motor-3d && npm install && npx playwright install chromium
node motor/render.mjs exemplo/cena.html quadros --tempos 2
```
