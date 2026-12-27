---
name: video-obra-ia
description: Cria vídeo vertical com IA de vídeo (Seedance, Kling ou Veo) mostrando uma obra acontecendo, do terreno vazio ao imóvel pronto, ou a estrutura de uma academia ou loja sendo montada, e depois edita com corte, música e lettering. Use quando pedirem vídeo de construção, do terreno à casa, demarcação de terreno, obra em timelapse, estrutura de academia ou vídeo para imobiliária e loteamento.
---

# Vídeo de obra com IA: do terreno ao imóvel pronto

O Claude escreve o roteiro e os prompts, a IA de vídeo gera as cenas, e o Claude edita no fim. A IA gera, o Claude dirige e edita.

## 1. O que precisa
- Uma conta numa IA de vídeo que aceite imagem inicial e final (Seedance, Kling ou Veo).
- Uma IA de imagem (ChatGPT, Nano Banana, Midjourney) para fazer as imagens-chave.
- Da pessoa: foto do terreno (ou do lugar) e, se tiver, a planta, a fachada ou o render do projeto. Logo, cores, endereço e a oferta (preço, condição, telefone).
- Para a edição no fim: Claude com acesso ao computador, ffmpeg e Python.

## 2. Primeira resposta
Pergunte tudo numa mensagem só, numerada:
1. Qual IA de vídeo e qual plano (muda a duração e a resolução de cada geração).
2. O que é: casa, prédio, loteamento, academia ou loja.
3. Fotos do terreno e o render ou a planta, se tiver.
4. A oferta e o convite do fim.
5. Música (arquivo) ou "escolha você".

## 3. A estrutura que vende (5 a 7 cenas, 30 a 45 s)
1. **Terreno vazio:** drone alto, golden hour, o lugar como está hoje. Gancho na tela: "Isso aqui era só terra."
2. **Demarcação:** estacas, linha esticada e o desenho da casa no chão, visto de cima.
3. **Fundação e estrutura:** máquinas e equipe trabalhando em timelapse, câmera parada no mesmo ângulo.
4. **Paredes e telhado:** a casa subindo, mesmo ângulo, a luz do dia passando.
5. **Acabamento:** pintura, vidro, paisagismo.
6. **Pronto:** a casa iluminada no fim de tarde, família ou carro chegando, câmera abrindo.
7. **Convite:** card com a oferta e o contato (feito na edição, nunca gerado).
Para academia ou loja: galpão vazio, piso, iluminação, aparelhos chegando, fachada acesa, porta abrindo com gente entrando.

## 4. O jeito de manter a obra coerente
- **Imagens-chave antes de vídeo:** gere primeiro uma imagem para o começo e o fim de cada cena (terreno, demarcado, estrutura, pronto), todas do MESMO ângulo de câmera, a partir da foto real do terreno e do render. São elas que seguram a obra igual de uma cena para outra.
- **Cada cena vai da imagem N para a imagem N+1** (modo de quadro inicial e final). A IA só precisa inventar o meio.
- **Câmera fixa ou drone lento e constante.** Câmera nervosa em timelapse faz a casa mudar de lugar.
- **Declare no topo de cada prompt:** formato vertical 9:16, duração, câmera e estilo ("timelapse de construção, fotorrealista, luz natural, sem texto na tela").
- **Diga o papel de cada imagem anexada** no texto ("imagem 1 como quadro inicial, imagem 2 como quadro final").
- **Encadear o último quadro de uma cena como primeiro da próxima** dá a melhor emenda, mas degrada: no máximo 2 elos seguidos, depois volte para uma imagem-chave limpa.
- **Nunca peça texto, logo ou número dentro da geração:** sai distorcido. Todo texto entra na edição.

## 5. Modelo de prompt por cena
```
Vertical 9:16, [duração] segundos, um único plano.
Timelapse de construção fotorrealista. Imagem 1 é o quadro inicial e imagem 2 o quadro final.
Câmera de drone [parada / avançando devagar] no mesmo ângulo das duas imagens.
[O que acontece no meio: estacas sendo cravadas e linhas esticadas desenhando a planta no chão.]
Luz natural de fim de tarde, sombras andando com o tempo. Equipe e máquinas pequenas no quadro.
Sem texto, sem logo, sem pessoas olhando para a câmera, sem cortes.
```

## 6. Passo a passo
1. Lista de tarefas e uma frase dizendo o que vai fazer.
2. Roteiro das cenas (seção 3) e o texto de cada lettering.
3. Prompts das imagens-chave e, aprovadas as imagens, os prompts de vídeo de cada cena (seção 5).
4. Gere 2 a 3 variações de cada cena e escolha a melhor (obra coerente, sem objeto derretendo, sem gente deformada).
5. **Edição com o Claude:** corte cada cena no melhor trecho, emende no tempo da música (rampa de velocidade nas transições), lettering em cada fase ("Demarcação", "Estrutura", "Pronto para morar"), card final com a oferta e o contato, efeito sonoro de obra e música. 1080x1920, perto de -14 LUFS.
6. Prévia no chat com um resumo curto e, depois do ok, o arquivo cheio.

## 7. Regras
- Sempre deixe claro no anúncio quando a imagem é ilustrativa ou projeção, se o imóvel ainda não existe.
- Imagem de pessoa real ou famosa e marca registrada não entram na geração.
- Cena com defeito: tente corrigir na edição (corte, recorte, velocidade) antes de gerar de novo.
- Faça você tudo o que as ferramentas permitem. Não peça para a pessoa rodar comando.

## 8. Depois da aprovação
Proponha atualizar esta skill com o que funcionou: os prompts que deram certo de primeira, o ângulo de câmera e as correções pedidas viram regra.
