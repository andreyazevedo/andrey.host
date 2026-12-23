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
| Notas (posts sem título) | `content/blog/notas/<número>.md` (o endereço fica `/notas/<número>/`) |
| Galeria | `content/galeria/<data-nome>/` com `foto.jpg` e `index.md` |
| Contatos | `hugo.toml`, em `[params]` |
| Estilos | `assets/css/site.css` |

## Notas

Um post sem `title` vira uma nota, tipo um tweet: aparece inteira na página Notas, junto com os posts, num balão com data e hora embaixo, e a data é o link para a página dela. Para criar uma:

```bash
hugo new content -k nota "blog/notas/$(( $(ls content/blog/notas | wc -l) + 1 )).md"
```

O comando usa o próximo número da sequência e preenche a data, a hora e o endereço no cabeçalho.

Depois é só escrever o texto abaixo do cabeçalho, em Markdown.

## Galeria

A página `/galeria/` quase sempre fica vazia. Raramente (3% das visitas), um avião de papel aparece voando, e clicar nele revela uma foto sorteada.

Para publicar uma foto, crie uma pasta em `content/galeria/`, por exemplo `content/galeria/2026-11-27-caminho/`, com a foto (`foto.jpg`, `.png` ou `.webp`) e um `index.md`:

```markdown
---
title: "Caminho de volta"
date: 2026-11-27
alt: "Rua arborizada no fim da tarde"
---
```

- A chance de aparecer um avião é a constante `CHANCE` em `functions/galeria/[[caminho]].js`. Essa função roda no Cloudflare: faz o sorteio, guarda a lista das fotos e só entrega cada foto à própria página. Abrir o endereço de uma foto direto dá 404.
- No `hugo server` não há sorteio: sempre aparece um avião, para dar para testar.
- O estilo do avião fica em `aviao:` no `content/galeria/_index.md` (dá para testar com `/galeria/?aviao=dobrado`).
- O arquivo original da foto não é publicado, só uma versão reduzida em WebP.

## Publicar o site

O site fica no Cloudflare Pages (projeto `andrey-host`). O push no GitHub não publica sozinho:

```bash
hugo --gc --minify -d dist && npx wrangler pages deploy dist --project-name andrey-host --branch main
```

Rode da raiz do repositório, para o Wrangler incluir a pasta `functions/`. Use `dist` e não `public`, que o `hugo server` reescreve com o endereço local.
