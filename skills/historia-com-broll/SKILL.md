---
name: historia-com-broll
description: "Edita vídeo vertical de história contada para a câmera (empresa, pessoa, cidade) a partir de vários takes brutos e um roteiro: escolhe o melhor trecho de cada frase, corta erros e repetições, insere B-rolls livres com crédito, mapa animado, números em destaque e legenda palavra por palavra, e gera versões com aberturas diferentes. Use quando pedirem editar vídeos gravados seguindo um roteiro, com cenas ilustrativas."
---

# História contada com B-roll

Formato 1080x1920: pessoa falando, cenas de apoio em tela cheia ou na metade de cima (pessoa embaixo),
título de abertura, números e nomes em destaque, legenda com a palavra falada em cor, trilha baixa.

## Requisitos
Python com `faster-whisper`, `numpy`, `Pillow`; `ffmpeg` e `ffprobe` no PATH. Fontes: padrão Windows
(`C:/Windows/Fonts`); em outro sistema defina `PASTA_FONTES`, `FONTE_TITULO` e `FONTE_TEXTO` no projeto ou no ambiente.
`EDICAO_THREADS` limita a CPU. O render grava um arquivo por trecho e, se for interrompido, continua de onde parou.

**Em VPS (Zé, Julia, sessão remota):** só renderizar na janela de horário (ver `edicao_vps/README.md` do ads-manager).

## Pastas
```
<projeto>/raw/            cópias dos vídeos brutos (não mexer nos originais)
<projeto>/edit/projeto.py cortes, enquadramento, B-rolls (ver exemplo/projeto.py)
<projeto>/edit/broll/     imagens, vídeos de apoio, mapa
<projeto>/edit/<versao>/  final.mp4, folha.jpg, programacao.json
```

## Regra de ritmo: sem sobra de pausa + J-cut (sempre)
- **Nenhum silêncio acima de 0,22 s**, nem entre frases nem no meio delas. O `montar.py` mede o áudio e corta
  (`PAUSA_MAX`, com 0,05 s antes e 0,09 s depois da fala). Não basta cortar pelas marcas da transcrição: elas
  engolem a pausa dentro da palavra.
- **J-cut em todas as emendas:** o áudio do trecho seguinte entra 6 quadros (0,2 s) antes da imagem (`J`), e a imagem
  troca já sincronizada. A imagem anterior segue por esses quadros enquanto a nova fala começa.
- O zoom só alterna depois de 1,5 s no mesmo enquadramento, para os subcortes não piscarem.
- Depois do render, transcrever o `final.mp4`: se alguma palavra sumiu ou saiu comida, antecipar o início daquele
  corte no EDL e incluir `(arquivo, inicio)` em `PRESERVAR_INICIO` no projeto.py (ou aumentar `ANTES`/`DEPOIS`).

## Passo a passo
1. **Roteiro e brutos.** Ler o roteiro (e a direção de edição dele, se houver). `ffprobe` em todos os vídeos.
2. **Transcrever local:** `python scripts/transcrever.py <projeto> small "nomes do roteiro"`. Localizar os takes de cada
   roteiro em `edit/takes.md` e repetir com `medium` nos escolhidos.
3. **Se o pedido for grande (vários roteiros), fazer só o primeiro e validar o padrão antes dos demais.**
4. **Escolher takes.** Por frase, o trecho mais limpo. Não misturar takes com cenário, roupa ou objeto na mão diferentes.
   Cortar repetição, erro e conversa de bastidor. Trecho duvidoso: transcrever só o recorte de novo.
5. **B-roll.** Pedir autorização antes de baixar. Fontes: `scripts/buscar_broll.py` (Wikimedia Commons), site e vídeo
   institucional do assunto, mapa (IBGE:
   `https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?intrarregiao=UF&formato=application/vnd.geo+json&qualidade=minima`).
   Guardar o crédito de cada arquivo e mostrar na tela. Uso de material de terceiros depende da licença: avisar o que
   não for livre. Nunca apresentar foto ilustrativa como sendo o acontecimento.
6. **Escrever `projeto.py`** com o texto certo da legenda e os B-rolls amarrados às palavras (`m.q("frase")`).
7. **Prévia:** `python scripts/montar.py <projeto>/edit/projeto.py A --frames eventos` e olhar `edit/A/folha.jpg`.
8. **Render:** sem `--frames`. Sai `edit/A/final.mp4` a -14 LUFS e `programacao.json` com cortes e B-rolls.
9. **Conferir:** transcrever o `final.mp4` e comparar com o texto dos cortes (palavra comida na borda aparece aqui);
   olhar quadros do arquivo pronto. Informar a duração e se passou do previsto no roteiro.

## Armadilhas já vistas
- O Whisper marca o início da palavra atrasado depois de pausa: se a primeira palavra sumir, recuar o início em 0,2 a 0,3 s.
- Ao buscar o fim de um trecho com `m.q`, passar o início como segundo argumento (a palavra pode aparecer antes).
- Vídeo institucional com legenda queimada: `util=0.75`. Assunto fora do centro: `cx`. Título em cima: `y0`.
- Clipe curto para uma fala longa: `vel` menor que 1 (câmera lenta).
- A câmera pode mudar o zoom no meio do take: mapear e registrar em `ENQUADRO`.
- Wikimedia limita pedidos seguidos (429): o script espera e repete.
