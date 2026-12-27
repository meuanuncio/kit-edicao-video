---
name: after-movie-evento
description: Edita o after movie vertical de um evento (inauguração, festa, lançamento) a partir das pastas de câmera, celular, drone e FPV, com cortes e transições no tempo da música, letterings de abertura e fechamento e som natural da festa. Use quando pedirem after movie, aftermovie, vídeo da inauguração ou resumo do evento.
---

# After movie de evento

A festa inteira em 1 a 2 minutos, vertical, montada no tempo da música: cada corte e cada transição caem na batida.

## 1. O que precisa
- Claude com acesso ao computador (app do Claude com a pasta conectada, ou Claude Code).
- No computador: ffmpeg, Python 3 com numpy, scipy e librosa (para achar as batidas da música). Se faltar, instale você mesmo.
- Espaço em disco: vídeo 4K pesa perto de 1 GB por minuto. Gere cópias leves para trabalhar e use o original só no render final.

## 2. Primeira resposta: perguntar tudo de uma vez
Uma mensagem curta, numerada:
1. Pasta ou pastas do evento (câmera, celular, drone, FPV).
2. Nome do lugar e cidade (viram o letreiro de abertura).
3. Letterings: abertura, um no meio e o agradecimento no fim. Quer outro?
4. Fonte e logo em PNG transparente.
5. Música (arquivo).
6. Vídeo de referência, se tiver.
Sem pasta e música não dá para começar. O resto tem padrão: siga e diga qual usou.

## 3. O formato
- 1080x1920, 30 qps. Duração pela música: 1:30 a 2:00 (cerca de 200 a 240 batidas a 120 a 130 BPM).
- **Abertura:** começa já no momento forte (contagem, corte da fita, primeiro brinde). Nada de fachada parada no começo.
- **O momento principal** (fita, contagem, brinde) cai exatamente na virada da música, com clarão rápido e o som real por cima.
- **Seções casadas com a música:** abertura, título no drone, festa, break com som natural (gritos, aplausos), segunda virada, câmera lenta, final com agradecimento e escurecimento.
- **Transições:** muitas e no tempo. As maiores (mergulho com zoom, chicote, giro, clarão) nas viradas e nos começos de frase musical; cortes secos no meio.
- **Letterings:** abertura com logo e nome do lugar, um no meio da festa e o agradecimento pulsando na última pancada.
- **Som:** música emendada em começo de compasso, som natural da festa por cima nos momentos fortes (a música abaixa), whoosh e impacto nas transições grandes. Final perto de -11 LUFS, pico até -1 dBFS.

## 4. Passo a passo
1. **Lista de tarefas** e uma frase dizendo o que vai fazer.
2. **Inventário:** todos os arquivos com duração, resolução, qps e rotação. Gere cópias leves (720 px de largura) para trabalhar.
3. **Folhas de quadros** de cada arquivo (um quadro por segundo, com nome e tempo). Olhe todas e anote os melhores momentos: corte da fita, dança, brinde, multidão, drone da fachada, FPV por dentro.
4. **Momento principal:** ache o instante exato pelo conteúdo (a fita partindo, o grito da contagem), não pelo relógio dos aparelhos, que não batem entre si.
5. **Música:** BPM, grade de batidas e energia por compasso. Monte o mapa: o momento principal na virada, as seções em blocos de 4 ou 8 batidas, a pancada final no agradecimento.
6. **Plano de montagem:** escreva a lista (arquivo, início, duração em batidas, transição de entrada) seção por seção. Varie a fonte: câmera, celular, drone e FPV se alternando. Não repita o mesmo momento de um take.
7. **Render dos planos** a partir dos originais, já cortados no tempo das batidas, enquadrados no vertical (horizontal vira recorte central ou com movimento).
8. **Transições e câmera lenta:** câmera lenta só em take gravado a 50 qps ou mais, no mínimo 0,5x.
9. **Letterings:** texto na fonte da marca, com entrada animada no tempo da música. Em superfície plana (chão, parede), pode ser preso na cena com rastreio de movimento.
10. **Som:** mix da música com o som natural e os efeitos, normalização.
11. **Prévia leve** e conferência: folha de quadros do vídeo pronto procurando quadro preto, corte fora do tempo, letreiro cortado ou ilegível, gente parada prestes a falar e plano repetido.
12. **Entrega:** prévia no chat com um resumo curto e, depois do ok, o arquivo cheio na pasta do evento como "AFTER MOVIE <LUGAR> - vN.mp4".

## 5. Regras que valem ouro
- Ritmo: mais cortes, rampas de velocidade pontuais e variedade de câmera. Vídeo de evento lento perde no segundo 3.
- Gente parada olhando para a câmera ou prestes a falar: fora.
- Influenciador ou convidado famoso: no máximo 2 aparições, nos melhores momentos (dançando, comemorando).
- Textos dos letreiros: traga sempre uma avaliação curta e 1 ou 2 alternativas.
- Faça você tudo o que as ferramentas permitem. Não peça para a pessoa rodar comando.
- Cada ajuste vira vN+1. Nunca sobrescreva uma versão entregue.

## 6. Depois da aprovação
Proponha atualizar esta skill com cada correção que foi pedida, escrita como regra na seção 5. A segunda festa já sai no padrão da primeira.
