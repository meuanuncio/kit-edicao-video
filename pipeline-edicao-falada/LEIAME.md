# Edição de vídeo falado
Corte dos silêncios, legenda palavra por palavra, cards, trilha com ducking, overlays e transições.

1. ffmpeg no PATH, Python 3.11+ e `pip install numpy pillow faster-whisper`
2. Fontes `segoeuib.ttf`, `ariblk.ttf` e `seguiemj.ttf` (Windows; em outro sistema, indicar a pasta)
3. Criar `edicao_local.json` (ver o topo de `config.py`) e rodar `python config.py`
4. Copiar `exemplo.py`, ajustar pasta, textos e tempos, e rodar `python exemplo.py`
