---
name: video-animado-3d
description: Cria vídeo vertical de animação 3D feito em código (Three.js renderizado quadro a quadro), com personagens próprios, cenário low-poly, painéis de dados, legenda e efeitos, sem IA de vídeo. Use quando pedirem animação 3D, desenho animado, explicação animada passo a passo (estilo "como se constrói X"), vídeo com mascote ou personagem da marca, ou uma série animada para anúncio.
---

# Vídeo animado 3D feito em código

O vídeo é desenhado em código, quadro a quadro: cada quadro é uma função do tempo. Não usa IA de vídeo. Por isso dá para trocar uma fala, uma data ou o nome da loja e renderizar de novo exatamente igual, e dá para refazer um trecho sem mexer no resto.

## 1. O que precisa
- Claude com acesso a um computador ou ao ambiente na nuvem (Claude Code ou o app do Claude).
- Node.js com three e playwright (o Chromium que abre a cena e tira a foto de cada quadro), Python 3 com pillow e faster-whisper, edge-tts (narração provisória) e ffmpeg. Se faltar, instale você mesmo.
- Da pessoa: a ideia ou o roteiro, a duração, a logo, as cores e as fotos do produto (rótulo/embalagem). Se tiver narração, o MP3 gravado (uma voz por personagem).
- Tempo de máquina medido neste PC, sem placa de vídeo, em 1080x1920: ~55 quadros/min. 23 s de vídeo em ~20 min; 92 s em ~50 min.

## 1b. Base pronta
O motor de render está em `motor-3d/` na raiz deste kit, com um exemplo.

## 2. O formato que funciona
- **Cena contínua** com câmera voando entre os planos, poucos cortes.
- **Painéis de dados** no topo (cartão escuro, rótulo amarelo): contador, barras, gráfico caindo, mapa, calendário. Ficam entre 230 e 860 px; legenda em 1135 px.
- **Legenda palavra por palavra** com a palavra-chave em amarelo, blocos automáticos de até 3 palavras.
- **Cores da marca** nos painéis e chips; embalagem real do produto como textura 3D.

## 3. Passo a passo de cada vídeo
1. Lista de tarefas e uma frase dizendo o que vai fazer.
2. **Roteiro** no molde da seção 2. Mostre antes de produzir. Evite afirmação absoluta de eficácia ("não cria resistência", "100%"): contradiz o próprio vídeo, reprova no Meta/Google e precisa bater com rótulo/registro. Conferir no rótulo COMO o produto é usado (ex.: premix mineral vai no cocho, não é banho).
3. **Narração:** provisória com `edge_tts` (pt-BR-AntonioNeural, `--rate=+10%`) ou o MP3 gravado. Tempo por palavra: **`python motor/palavras_alinhadas.py pilotos/<pasta>`** (faster-whisper local, sem prompt + VAD, e alinha ao roteiro: o `palavras.json` sai com exatamente as palavras do roteiro). O antigo `python palavras.py audio/narracao.mp3 audio/roteiro.txt audio/palavras.json` usa o roteiro como prompt e já alucinou os primeiros 30 s.
4. **Prenda todo evento a uma palavra:** `tw('palavra', n)` devolve o início da n-ésima ocorrência. Câmera, painéis, poses e efeitos sonoros usam `tw`, nunca segundos fixos. Regravar a voz = refazer `palavras.json` e renderizar de novo. Use `corrigir()` para o que o Whisper escreve diferente do roteiro ("5 %" → "cinco por cento", "coxo" → "cocho").
5. **Piloto curto primeiro** (15 a 25 s, a cena mais difícil) para validar visual, motor e voz. Depois o completo.
6. **Fotos rápidas** (360x640, segundos) nos instantes que importam e folha de conferência. Corrija aqui, antes do render.
7. **Render** em segundo plano (retoma se cair). Avise o tempo estimado.
8. **Som** com `montar.py`: efeitos do `sfx-kit` vindos de `sons_eventos.json`, spray/ambiente/trilha CC0 do Openverse, trilha e ambiente em loop, leve abertura estéreo, `loudnorm -14 LUFS`. Conferir com `earshot critique`.
9. **Revisão em movimento:** folha a 1 a 2 qps do mp4 final procurando câmera atravessando objeto, painel cobrindo o personagem, legenda em cima da ação.
10. **Entrega:** mande o mp4 no chat.
11. **Postar** só com vídeo e legenda aprovados pela pessoa.

## 4. O estilo que funciona
1. **Low-poly** com cores chapadas (`flatShading`), luz suave, sombras.
2. **A informação vira objeto:** o que importa está dentro da cena (carrapato no couro, ovos no esterco, sachê no cocho). A legenda só repete a fala.
3. **Movimento:** o evento acontece na palavra. Nada fica parado (respiração, rabo, cabeça pastando). Entradas com `pop` (passa do ponto e assenta).
4. **Personagens com cara:** se pedirem, um personagem fixo (pecuarista, mascote) vira série; quadrúpede andando é caro, prefira animal parado/pastando e o humano gesticulando.

## 5. Regras aprendidas errando
- **Bicho pequeno só se lê com patas:** carrapato sem patas parece pedra; larva = mini carrapato de 6 patas; mosca com asas claras.
- **Importmap Obrigatório no HTML:** `cena.html` deve incluir `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>` antes de `<script type="module" src="./cena.js"></script>`, caso contrário navegadores/Playwright rejeitam a importação de `three`.
- **CanvasTexture no Sachê 3D:** A função `sache(texRotulo, options)` exige uma instância de `THREE.Texture` (gerada via `new THREE.CanvasTexture(canvas)`) no 1º argumento. Passar `options` diretamente quebra o shader do WebGL com erro `uvundefined`.
- **Capim baixo e fino** (8 a 24 cm). Capim alto esconde o animal e, perto da lente, vira parede verde. Use `clareira` (aceita lista `[[x, z, raio], ...]`) onde a câmera desce E onde há coisa no chão (ovos, fêmea caída): sem clareira, o capim esconde tudo. Aproxime pelo alto, nunca atravessando o capim.
- **Câmera no chão:** a uns 0,5 m do objeto e a 0,25 m de altura; mais longe, ovos e larvas somem.
- **Whisper inventa texto no silêncio do fim** ("Legendas pela comunidade Amara.org"): apague do `palavras.json` tudo depois da última palavra do roteiro, senão a duração e a legenda ficam erradas. O `motor/palavras_alinhadas.py` já descarta palavra que não está no roteiro.
- **Carrapato via `B.superficie()` fica no lado +z LOCAL do animal:** animal com `rotation.y = π` mostra os carrapatos no -z do mundo. Ponha a câmera do close do lado certo.
- **Close de um animal no meio do lote:** sorteie a posição dos outros com laço que evita um corredor entre a câmera e o animal do close; senão outra vaca ou boi tapa a tela inteira.
- **Sprite de selo no meio da cena** (⚠ CARÊNCIA etc.) cai atrás do painel ou em cima da legenda: diga isso no painel (chips) e não use selo.
- **Pessoa entre a câmera e a ação** (ajudante que só entra depois): deixe `raiz.visible = false` fora da cena dela.
- **Antes de publicar, assista ao mp4 final em folha de 1 qps** (`ffmpeg -vf "fps=1,scale=200:-1,tile=9x6"`) e meça o volume (`ebur128`, alvo −14 LUFS).
- **Render + outra tarefa pesada ao mesmo tempo** (conversão de vídeo) dobra o tempo dos dois: avise e, se der, faça em sequência.
- **Close no couro:** câmera por baixo (barriga, perna, fundo). De frente para o flanco a tela vira uma parede branca.
- **Painel no topo = mire a câmera acima do personagem** para ele ficar na metade de baixo. Câmera perto demais vira "móvel" gigante (bezerro).
- **Malhado:** manchas em cacho de 3 elipses e nunca na área dos closes (barriga/flanco), senão viram buraco escuro. Em couro escuro o carrapato some.
- **Objeto perto da lente** (lança, sachê): pequeno e a mais de ~0,4 m; sachê de destaque no plano final inteiro, sem corte.
- **Gotas:** muitas, finas e alongadas na direção do movimento (InstancedMesh). Poucas e grandes viram bolhas.
- **Etiqueta presa a um ponto 3D:** projete o ponto com a câmera a cada quadro.
- **Texto em painel:** cartão escuro com contraste; texto solto sobre céu/pasto some.
- **Vertical é estreito:** dois personagens lado a lado pedem câmera mais longe.
- **Texto em placa/rótulo:** plano reto com textura. Superfície curva embaralha.
- **Windows/Bash:** heredoc longo com aspas quebra (escreva o script em arquivo); `rm` de pasta é bloqueado (sobrescreva as saídas).
- **Close em objeto secundário (tanque, cocho):** câmera precisa contornar o personagem principal sem que ele intercepte a linha de visada.
- **Ambiente Windows:** faster-whisper requer `av<14`; para montagem ffmpeg, usar build completo Gyan (`Gyan.FFmpeg`).
- **Render longo:** sempre em segundo plano; confira se o mp4 existe antes de dizer que está pronto.
- **Gaveta só se lê aberta** se sair mais do que a profundidade do tampo (senão o interior fica escondido) e com câmera alta, de lado. De frente parece fechada.
- **Objeto de cena anterior que continua em quadro** (carimbos nas gavetas) briga com a legenda nas tomadas abertas: apague para ~35% depois que a cena dele passa.
- **Guia de marca com cores chapadas:** `renderer.toneMapping = NoToneMapping` e luz mais baixa; ACES lava amarelo e azul. Fontes do guia como TTF local + `document.fonts.load` antes de desenhar canvas.
- **Texto em CanvasTexture que muda com o tempo:** redesenhe só quando a chave de estado mudar (letras, progresso arredondado); redesenhar todo quadro pesa.
- **Produto com mão/gesto na arte** (capa com joinha): use a arte real na face do objeto em vez de modelar mão; mão low-poly fica estranha.
- **Refazer só um trecho:** apague os `q_*.png` do intervalo e rode `render.mjs ... --de N --ate M` (pula os que existem), depois `montar.py`.
- **Gênero dos personagens:** homem nunca reaproveita `pessoa()` (o vestido em cone lê como mulher): use `homem()` (calça, camisa de ombro largo, cabelo curto, barba). Mulher sem vestido (roupa de corrida etc.) precisa de sinais claros: saia, cabelo comprido/rabo de cavalo com laço, brincos. Um toro inteiro na horizontal na cabeça vira **auréola**: tiara é meio-toro de orelha a orelha.
- **`pessoa()` não tem rosto:** a franja cobre o rosto até o meio; de cima parece costas. Para ler a orientação, confira um braço que aponta (o braço que aponta/rega/entrega é o **do lado do objeto**). Rosto no -z local: de frente para a câmera é `rotation.y = π` (menos o ângulo); reflexo/espelho de quem olha num plano z: `π + yaw` para encarar a pessoa.
- **Vertical é estreitíssimo:** a meia-largura visível é ~12° (a ~2 m, uns 0,45 m). O alvo da câmera precisa ficar a menos de ~0,2 m do personagem no eixo horizontal, senão ele sai da tela. Pessoa + espelho: ponha a pessoa **ao lado** do espelho e o reflexo deslocado para dentro da moldura (trapaça visual aceita); na frente do espelho, ela tapa o reflexo.
- **Plateia/grupo na frente do personagem:** figuras de costas, mais baixas, câmera alta olhando por cima; em arco aberto elas saem da tela.
- **Gaveta, tampa, porta abrindo não se leem de frente:** câmera alta e de lado.
- **Móvel do personagem sai de cena** (pop out) quando ele se levanta; senão tampa a câmera da cena seguinte.
- **Caminho entre duas chaves de câmera pode atravessar a cabeça de alguém:** tire foto rápida no MEIO das transições, não só nas chaves.
- **Objeto que entra numa palavra posterior** deixa a câmera olhando o vazio: faça ele aparecer na palavra em que a câmera chega.
- **Luz mágica (anjo, revelação):** feixe aditivo grande + PointLight forte estoura a tela em branco; opacidade ~0,13 e luz ~1.
- **Vários cenários num vídeo:** monte cada um longe do outro (x = 0, 200, 300), câmera com `far` curto (~70) e corte com duas chaves quase no mesmo instante; sol/sombra seguem o alvo da câmera (`sol.target`).
- **Corrida/caminhada longa:** o personagem fica parado na origem e o mundo anda (`mundo.position.x = -dist(t)`); a fase da passada vem da distância (`ph = dist * k`), assim a velocidade pode mudar sem a perna "patinar".
- **Close de uma mão tocando um objeto:** câmera de lado, perpendicular ao eixo pessoa→objeto, a ~1,4 m (a 0,7 m o corpo enche o quadro). O personagem precisa ficar a ~0,4 m do objeto; mais perto, a mão entra dentro dele e some.
- **Multidão perto da câmera tapa tudo:** para achar quem está no caminho, renderize uma foto de cima (parâmetro de depuração na URL, ex. `?top=1` posicionando a câmera alta) e afaste as figuras da linha câmera→alvo.
- **Texto em sprite (balão, chip) sob luz aditiva some:** `renderOrder` alto e `depthTest: false` no material.
- **Calota de cabelo sob véu/chapéu** vira uma faixa escura no rosto (parece viseira): tire o cabelo ou recue a calota.
- **Palavra repetida na narração:** conte as ocorrências antes de usar `tw()`. "Era a mesma data" era o 2º "era" (o 1º estava em "a resposta era sempre") e o cartão apareceu 8 s antes, sem erro nenhum. Confira cada cartão numa foto do instante.
- **Chama ou luz pequena nas mãos:** aditivo com opacidade ~0,55, halo fraco e PointLight ~0,2 com distância < 1 m; com mais que isso o rosto e a roupa estouram em branco. Posicione à frente das mãos (z local ~-0,36), não dentro do corpo.
- **Balões em volta da cabeça:** no máximo ±0,16 m do centro do personagem e abaixo de ~1,25 m de altura; confira em todos os planos onde aparecem (no close eles saem do quadro ou encostam na etiqueta do canto).
- **Livro que abre e fecha:** metade direita num `Group` com pivô na lombada (`rotation.z` 0→π fecha); página em `CanvasTexture` redesenhada com o progresso (`desenha(k)`) faz o texto "se escrever".
- **Republicar um Reel corrigido:** publique o novo, crie a automação nova, peça para a pessoa apagar o Reel antigo pelo app (a API não apaga) e só então desligue a automação antiga (`ativa=0`).
- **Ver o vídeo final antes de publicar:** folha `ffmpeg -vf "fps=1/2,scale=180:-1,tile=8x3"` do mp4 do ARQUIVO que vai subir, não de quadros soltos nem de lembrança. Dizer "conferido" só depois disso.
- Faça você tudo o que as ferramentas permitem. Não peça para a pessoa rodar comando.

## Sons
Não usar os efeitos `whoosh-*` na troca de fala ou de plano: soam como chiado.
