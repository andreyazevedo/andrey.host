# andrey.host

Site pessoal e portfolio do Andrey Azevedo, feito em [Hugo](https://gohugo.io). Visual: o padrão da web, ajustado à mão.

## Rodar

```bash
hugo server
```

## Onde fica cada coisa

| O quê | Onde |
|---|---|
| Apresentação da home | `content/_index.md` |
| Projetos | `content/projetos/<nome>/index.md` (`resumo`, `ano`, `status`, `link`, `weight` para a ordem) |
| Carreira | `data/carreira.yaml` |
| Posts | `content/blog/<slug>/index.md` (o endereço fica `/<slug>/`) |
| Galeria | `content/galeria/<data-nome>/` com `foto.jpg` e `index.md` |
| Contatos | `hugo.toml`, em `[params]` |
| Estilos | `assets/css/site.css` |

## Publicar uma foto na galeria

Crie uma pasta em `content/galeria/`, por exemplo `content/galeria/2026-11-27-caminho/`, com a foto (`foto.jpg`, `.png` ou `.webp`) e um `index.md`:

```markdown
---
title: "Caminho de volta"
date: 2026-11-27
alt: "Rua arborizada no fim da tarde"
---
```

O Hugo gera as miniaturas da home e o feed em `/galeria/`.
