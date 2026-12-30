# Exemplo de projeto. Copie para <projeto>/edit/projeto.py. Videos brutos em <projeto>/raw/.
# Caminhos relativos partem da pasta <projeto>.

# Uma lista por versao: (video sem .mp4, inicio, fim, texto certo da legenda).
# O texto vem do roteiro, corrigido pelo que foi falado de fato.
ABERTURA_2 = [("take_tarde", 1.0, 7.3, "Frase de abertura alternativa, gravada a parte?")]
CORPO = [
    ("take_manha", 5.9, 16.9, "Tinha uma cidade no interior do Pará onde os agricultores viviam de uma especiaria."),
    ("take_manha", 18.8, 20.4, "A pimenta-do-reino."),
]
VERSOES = {"A": CORPO, "B": ABERTURA_2 + CORPO}

# enquadramento por video: (a partir de s no bruto, zoom, altura da cabeca em px, centro x[, alterna zoom])
ENQUADRO = {"take_manha": [(0, 1.0, 420, 540)], "take_tarde": [(0, 1.0, 450, 540, False), (13, 1.5, 590, 540)]}

TRILHA = None  # caminho de uma musica instrumental que voce tenha licenca para usar


def broll(m, versao):
    """m.q("frase") devolve (inicio, fim) no video final. Amarre tudo as palavras faladas."""
    t = m.q("interior do Pará")[0]
    m.com_mapa(t, t + 3.5, "Mapa: IBGE", geojson="edit/broll/br_uf.geojson", destaque=15,
               ponto=(-48.15, -2.42), titulo="PARÁ", nome="TOMÉ-AÇU")
    ini, fim = m.q("A pimenta-do-reino.")
    m.com_foto(ini - .1, fim + .5, "edit/broll/00.jpg", "Foto: autor / licença")   # tela cheia
    # video de apoio em cima e a pessoa embaixo:
    # m.com_clipe(ini, fim, "edit/broll/institucional.mp4", 40.0, "Imagens: fonte", util=0.75, cinza=True)
    m.ch(0, t, m.chip("TÍTULO DE ABERTURA\nEM DUAS LINHAS", 66, (180, 28, 28)), 190)
