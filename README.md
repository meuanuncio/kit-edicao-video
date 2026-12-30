# Kit de edição de vídeo

Skills para Claude Code e um motor de animação 3D feita em código.

## Conteúdo
| Pasta | O que faz |
|---|---|
| `skills/historia-com-broll` | Edita história contada para a câmera: escolhe os takes pelo roteiro, insere B-rolls livres com crédito, mapa, legenda e versões de abertura |
| `skills/react-tela-dividida` | React em tela dividida com degradê e legenda na emenda, sincronizado pelo áudio |
| `skills/sfx-kit` | Acha o efeito sonoro certo e calcula o ponto de entrada |
| `skills/openverse-sons` | Busca sons e músicas livres pela API do Openverse |
| `skills/tirinha-carrossel` | Monta história em quadrinhos em carrossel |
| `skills/prompts-video-codigo` | Prompts de vídeos em código, de yihui-dev/awesome-opus5-5-videos (MIT), com crédito aos autores |
| `skills/video-use` | Edita vídeo por conversa. Base: github.com/browser-use/video-use (MIT) |
| `skills/after-movie-evento` | After movie de evento no tempo da música |
| `skills/video-obra-ia` | Vídeo de obra com IA de vídeo |
| `skills/video-animado-3d` | Instruções para animação 3D em código |
| `skills/rea-video` | Mostra como um vídeo de referência foi feito e como fazer um parecido. Base: github.com/JuneYaooo/rea-video (Apache-2.0), com nota de uso em português |
| `skills/earshot` | Análise de áudio. Instala a ferramenta de github.com/Leonxlnx/earshot |
| `skills/real-sound` | Trilha com gravações licenciadas, do mesmo projeto earshot |
| `pipeline-edicao-falada` | Edição de vídeo gravado: cortes, legenda, cards e trilha |
| `motor-3d` | Render 3D quadro a quadro (Three.js), com um exemplo |

## Créditos
Skills reunidas a partir de fontes públicas. Os direitos são dos respectivos autores; `after-movie-evento`, `video-obra-ia`, `video-animado-3d` e o padrão de anúncio falado são da Nextgo. Quem for autor e quiser a retirada, abra uma issue.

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
