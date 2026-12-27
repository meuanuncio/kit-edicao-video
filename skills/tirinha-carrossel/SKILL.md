---
name: tirinha-carrossel
description: "Cria tirinhas em quadrinhos (cartoon) no formato carrossel de Instagram a partir de uma história real (livro, caso de cliente, depoimento): roteiro, fichas de personagem a partir de fotos, artes no Gemini, balões com cauda, narrador, capa com manchete, faixa contínua com 'arraste', publicação agendada e Direct por palavra-chave. Use quando pedirem tirinha, quadrinhos, HQ, história em carrossel ou carrossel ilustrado com personagens."
---

# Tirinha em carrossel

## Regras
- **Só fatos da fonte.** Ler a fonte final (ex.: miolo do livro) e anotar a página de cada fala. Não inventar diálogo, personagem, lugar nem desfecho. Cena simbólica tem que ser reconhecível como representação. Conferir o texto contra a fonte antes de publicar.
- Fotos de pessoas reais, fichas e artes ficam FORA do git, na pasta do projeto. Usar só com autorização de quem aparece.
- Sem travessão nos textos.
- Publicar só com o OK do dono do perfil (folha de contato aprovada). O Gemini de imagem é API paga.

## Passo a passo
1. **Roteiro** (8 a 9 slides, máx. 10): capa, contexto, conflito, virada, lição, chamada com palavra-chave no último slide. Uma ideia por slide.
2. **Fichas de personagem:** uma por pessoa ou animal (e por figurino), geradas a partir das fotos: "character reference sheet, front, 3/4 and side, friendly 2D cartoon, clean ink outlines, soft cel shading, plain background, no text". Mandar a ficha como referência em TODA arte onde o personagem aparece. Conferir semelhança, cores (animal costuma mudar de cor) antes de seguir.
3. **Artes:** `python scripts/gem.py arte2 "<cena>" ficha_a.jpg ficha_b.jpg`. No prompt: "single full-bleed illustration, no frames, no panels, no text, no letters; keep the top 35 percent plain for speech balloons". Placa ou tela com texto: pedir em branco e escrever por cima. Refazer se vier borda, texto em inglês ou emoção que a história não tem (ex.: lágrima).
4. **Composição:** montar `roteiro.json` (ver `exemplos/roteiro.json`) e rodar `python scripts/compor.py roteiro.json`. Coordenadas em 1080x1350. Olhar `folha.jpg` e abrir os slides com balão.
   - `fala`: cauda aponta para a boca de quem fala (se a pessoa está ao lado, a cauda sai da lateral). `pensa`: bolinhas. `narr`: caixa sem cauda. `titulo`: Fraunces.
   - A cauda nunca atravessa outra caixa nem cobre rosto.
   - `faixa`: `pista`, `patas` ou `fita`. Continua de um slide ao outro e dá a ideia de sequência, junto com o "arraste".
5. **Capa:** é o que decide se a pessoa passa. 3 linhas curtas com tensão ou pergunta em aberto, a última destacada ("Eu ia devolver / meu cachorro. / Até ouvir isto."), subtítulo "História real de ..." e chamada específica ("o que ele disse?"). Nunca usar o título do capítulo como manchete. Não prometer nada que os slides não entregam.
6. **Legenda:** gancho, resumo sem entregar o final, fonte (versículo ou capítulo), "Arraste e siga", "Comente PALAVRA que eu envio o link no Direct", hashtags.
7. **Publicar:** publicar o carrossel pela ferramenta de sua preferência, na ordem dos slides.
8. Conferir depois: post no ar e link abrindo.

## Requisitos
Python 3 com Pillow e requests; `GEMINI_API_KEY`. Fontes Figtree e Fraunces (OFL) em `fontes/`.
