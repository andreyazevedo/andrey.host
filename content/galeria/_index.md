---
title: "Galeria"
descricao: "Um feed pessoal de fotos."
# Estilo dos aviões:
#   "traco"   desenho a lápis
#   "dobrado" papel dobrado em perspectiva, com sombra
#   "linha"   desenho de contorno fino, sem vento nem loopings
aviao: "traco"
# A galeria não tem feed RSS nem lista: as fotos só aparecem pelos aviões.
outputs: ["html"]
# Cada foto não vira página própria nem entra no sitemap, e o arquivo original não é publicado:
# só sai a versão reduzida, sem os dados da câmera.
cascade:
  - build:
      render: never
      list: local
      publishResources: false
    target:
      kind: page
---
