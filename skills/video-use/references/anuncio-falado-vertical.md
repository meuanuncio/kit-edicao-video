# Anúncio vertical de pessoa falando (padrão Nextgo, incorporado em 2026-11-06)

Fonte: skill `video-falado-lettering` do Eduardo Fialho / Nextgo (aula Subido PRO). Aplicar quando o pedido for editar takes brutas de celular de alguém falando (anúncio, chamada, oferta, depoimento).

## Formato
- 1080x1920, 30 qps, H.264/AAC. Duração = roteiro falado, sem sobra (anúncio 20 a 45 s).
- Gancho nos 2 primeiros segundos: começa já falando, nunca no silêncio.
- Legenda palavra por palavra, fonte grossa, branca, palavra do momento na cor da marca. Terço de baixo, fora da UI do Reels (topo 14% e base 20% livres), longe do rosto. Blocos de 2 a 4 palavras.
- Card animado para cada número/oferta: entra na palavra exata falada (tempo da transcrição), sai antes do próximo. Entrada/saída em 6 a 8 quadros (escala 85 a 100% ou deslize de baixo).
- Música baixa sob a voz (voz sempre ganha, ~-18 dB abaixo), whoosh/pop em cada card, final em card com o convite (link na bio, direct, endereço).
- Volume final ~-14 LUFS, pico até -1 dBFS.

## Fluxo extra além do process do video-use
1. Inventário com ffprobe incluindo rotação (celular gira por metadado).
2. Folha de quadros por take (1 quadro a cada 0,5 s com tempo): roupa, lugar, luz, olho fechado.
3. Por frase do roteiro, escolher a take mais limpa e com mais energia comparando transcrição x roteiro. Nunca emendar takes com roupa/lugar/luz diferentes.
4. Cortar silêncio > 0,25 s, respiro, gaguejo, repetição, "tá gravando?", improviso no fim. Corte 2 a 3 quadros após a última palavra, nunca no meio de sílaba. Escrever a lista de cortes (take, início, fim) antes de renderizar.
5. Zoom de emenda: alternar 100% e 112% centrado no rosto a cada frase.
6. Legenda gerada com tempos recalculados para a linha do tempo final.
7. Conferência final: folha de quadros 4/s (corte no meio de palavra, legenda sobre rosto, card cobrindo texto, card fora do tempo, emenda pulando) e transcrever o vídeo final para bater com o roteiro.
8. Entrega: prévia 720x1280 com resumo (takes usadas, o que cortou e por quê, nº de cards); arquivo cheio só após ok. Cada versão vN+1, nunca sobrescrever.

## Regras
- Tudo que a pessoa falou de importante fica; só sai pausa, erro e sobra.
- Fala contradiz o roteiro (número/nome): avisar e seguir a fala na legenda.
- Dado de cliente na tela (nome, valor, telefone, painel): desfocar e avisar.
- Texto ao cliente final: sem travessão, frases curtas.
- Depois da aprovação, propor registrar cada correção como regra aqui.
