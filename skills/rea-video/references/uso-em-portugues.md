# Uso em português (adaptação sobre o rea-video, Apache-2.0, github.com/JuneYaooo/rea-video)

## Quando usar esta skill e quando usar outra
- **rea-video:** descobrir COMO um vídeo de referência foi feito (filmado, IA, 3D, código, tela), cortes, legendas, sons e plano para fazer um parecido.
- **reverse-any-video:** reconstruir o vídeo como projeto HyperFrames editável (recurso pago do HyperFrames).
- **video-use:** editar o nosso material gravado.

## Instalar (uma vez)
Precisa de ffmpeg e Python 3.10 a 3.14. Instalar num ambiente virtual próprio, para não mexer nas dependências de outras ferramentas:

```bash
git clone https://github.com/JuneYaooo/rea-video && cd rea-video
python -m venv .venv
.venv/Scripts/python -m pip install ".[ocr]"     # Linux/Mac: .venv/bin/python
.venv/Scripts/python -m pip uninstall -y opencv-python
.venv/Scripts/python -m pip install --force-reinstall --no-deps "opencv-python-headless>=4.8,<5"
.venv/Scripts/rea-video --help
```

## Vídeo em português
- O relatório só sai em chinês ou inglês: usar `--lang en` e responder ao usuário em português.
- Legenda queimada no vídeo: `--ocr-lang en` (alfabeto latino; conferir os acentos).
- O reconhecimento de fala embutido **não entende português**: usar `--no-asr` e transcrever à parte com faster-whisper local.

```bash
rea-video decompose ref.mp4 -o out/ref --lang en --ocr-lang en --no-asr
rea-video summary out/ref/breakdown.json
```

## Cuidados
- Sem `--vlm` e sem as variáveis `REA_VLM_READER` / `REA_VLM_WHOLE_READER` / `REA_VLM_VIDEO_READER`, o vídeo não sai da máquina (na primeira vez baixa modelos de ~220 MB do GitHub).
- `--vlm` envia trechos e quadros para um modelo externo (Gemini ou outro): em vídeo com pessoas ou material de terceiros, confirmar antes com o dono do pedido.
- Sem olhar os quadros, não afirmar se é filmado ou IA: seguir o passo de revisão visual do SKILL.md (`rea-video review` / `apply-review`).
- Serve para aprender estrutura e técnica. Não reaproveitar imagem, música, personagem ou rosto de outra pessoa.
- Geração de vídeo pela skill (`remake-run`) é paga: só com confirmação.

## Teste em português (28/12/2026)
Vídeo vertical de 76 s gravado com celular, com legendas e cartões, sem `--vlm`:
- A análise automática disse "vídeo de IA" (58%) e inclinou para voz sintética. Era gravação real: **não entregar o veredito sem a revisão visual** (`review` / `apply-review` corrigiu para filmagem).
- A voz ela não confirma: tratar "TTS" como dúvida e conferir de ouvido.
- Legenda palavra por palavra vira muitos rótulos soltos no relatório; usar a nossa transcrição para o texto.
- A primeira execução levou cerca de 9 min em CPU, baixando os modelos.
