---
name: sfx-kit
description: "SFX Kit (wyzowl): 320 efeitos sonoros CC0 prontos para vídeo (whooshes, pops, cliques, impactos, risers, notificações, logo stings, teclado etc.) com guia de onde cada um encaixa, ponto de sincronia e nível. Use ao colocar efeitos sonoros em qualquer edição de vídeo, antes de buscar em outro lugar."
---

# SFX Kit: efeito certo no momento certo

320 WAVs (48 kHz, 24-bit), CC0, sem crédito. Local: `~/acervo-sons/sfx-kit` (clone de github.com/wyzowl/sfx-kit; se faltar: `git clone https://github.com/wyzowl/sfx-kit ~/acervo-sons/sfx-kit`).

Guia completo: `references/GUIDE.md` (momento na tela → som). Uma linha por som: `references/catalogue.md`. Dados: `~/acervo-sons/sfx-kit/sounds.json`.

## Fluxo em 3 passos
1. **Achar:** `python scripts/sfx_buscar.py "pop card aparece"` (ou consultar a tabela do GUIDE). Cada som tem `use_for` e `avoid_for`.
2. **Posicionar:** `python scripts/sfx_buscar.py --id pop-small-in --momento 4.20` → devolve o início = momento − `sync.at` (e o `adelay` do ffmpeg). Regra única para todos os sons.
3. **Nível:** os sons já vêm igualados. Sob locução, baixar `under_voiceover_db` (−1 a −8 dB) só onde o corpo do som sobrepõe a fala. Sons com `avoid_for` "On top of speech" (graves, stings, alarmes) nunca sobre a voz.

## Atalhos (momento → som)
| Na tela | Som |
|---|---|
| Texto/ícone/card entra | `pop-small-in`, `pop-medium-in`, `appear-materialise` |
| Algo sai | `pop-small-out`, `appear-poof` |
| Itens de lista um a um | `tone-step-1` … `tone-step-5` |
| Movimento/transição | `whoosh-fast-soft` (0,12–0,44s), `whoosh-medium-soft`, `whoosh-slow-soft` |
| Corte seco / flick | `swish-medium`, `zip-in-medium` |
| Título/logo bate | `cinematic-drum-big`, `impact-deep-hard`, `boom-hit-medium` |
| Revelação após tensão | `riser-2s-soft` terminando em `shimmer-medium-bright` (sync do riser = o fim dele) |
| Clique/toque | `click-button-medium`, `click-tap-medium`, `click-toggle-on-medium` |
| Digitando | `keyboard-typing-steady-medium` |
| Sucesso / erro | `notification-success-soft` / `notification-error-soft` |
| Número subindo | `data-countup-medium` → `data-number-land` |
| Dinheiro | `money-register`, `money-coin-drop`, `money-card-tap` |
| Logo final | `sting-warm-short`; abertura `sting-bright-long` |
| Celebração | `celebration-popper`, `celebration-applause-small` |

## Mixar com ffmpeg (exemplo)
```bash
ffmpeg -i video.mp4 -i ~/acervo-sons/sfx-kit/sounds/pops/pop-small-in.wav \
 -filter_complex "[1:a]adelay=4190|4190,volume=-2dB[s];[0:a][s]amix=inputs=2:normalize=0[a]" \
 -map 0:v -map "[a]" -c:v copy out.mp4
```
Para muitos efeitos, gerar a lista (momento, id) e montar um único `filter_complex` (ou usar `earshot kit`, skill `earshot`).

## Dicas
- Menos é mais: um efeito por evento de tela, nunca em toda palavra. Intensidade `soft` p/ vídeo falado/institucional, `hard` p/ edição energética.
- Ajustar duração: tocar mais rápido/lento dentro de `adapt.rate` (o sync.at divide pela taxa).
- Variantes de uma categoria: variar entre elas para não repetir o mesmo som seguido.
