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

## Galeria

A página `/galeria/` não lista as fotos: alguns aviões de papel voam pela janela e cada um abre uma foto sorteada.

Para publicar uma foto, crie uma pasta em `content/galeria/`, por exemplo `content/galeria/2026-11-27-caminho/`, com a foto (`foto.jpg`, `.png` ou `.webp`) e um `index.md`:

```markdown
---
title: "Caminho de volta"
date: 2026-11-27
alt: "Rua arborizada no fim da tarde"
---
```

- O estilo dos aviões fica em `aviao:` no `content/galeria/_index.md` (dá para testar com `/galeria/?aviao=dobrado`).
- O arquivo original não é publicado, só uma versão reduzida em WebP.
- `functions/galeria/[[caminho]].js` roda no Cloudflare e só entrega a foto quando é a própria página que a carrega. Abrir o endereço da foto direto dá 404.

## Publicar o site

O site fica no Cloudflare Pages (projeto `andrey-host`). O push no GitHub não publica sozinho:

```bash
hugo --gc --minify -d dist && npx wrangler pages deploy dist --project-name andrey-host --branch main
```

Rode da raiz do repositório, para o Wrangler incluir a pasta `functions/`. Use `dist` e não `public`, que o `hugo server` reescreve com o endereço local.
