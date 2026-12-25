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
| Projetos | `content/projetos/<nome>/index.md` (`resumo`, `ano`, `status`, `link`, `weight` para a ordem; `capa.jpg` na pasta e `capaAlt` para a imagem) |
| Carreira | `data/carreira.yaml` |
| Posts | `content/blog/<slug>/index.md` (o endereço fica `/<slug>/`) |
| Notas (posts sem título) | `content/blog/notas/<número>.md` (o endereço fica `/notas/<número>/`) |
| Contatos | `hugo.toml`, em `[params]` |
| Estilos | `assets/css/site.css` |

## Notas

Um post sem `title` vira uma nota, tipo um tweet: aparece inteira na página Notas, junto com os posts, num balão com data e hora embaixo, e a data é o link para a página dela. Para criar uma:

```bash
hugo new content -k nota "blog/notas/$(( $(ls content/blog/notas | wc -l) + 1 )).md"
```

O comando usa o próximo número da sequência e preenche a data, a hora e o endereço no cabeçalho.

Depois é só escrever o texto abaixo do cabeçalho, em Markdown.

Para uma nota com vídeo, use uma pasta (`content/blog/notas/<número>/index.md`) com o vídeo e uma imagem de capa do mesmo tamanho, e ponha esta linha antes do texto, para o vídeo ficar no topo do balão:

```
{{< video src="video.mp4" capa="video.jpg" alt="O que o vídeo mostra" >}}
```

O Cloudflare Pages aceita até 25 MB por arquivo. Para comprimir:

```bash
ffmpeg -i original.mp4 -c:v libx264 -preset slow -crf 22 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart video.mp4
```

Para uma nota com imagens, também numa pasta, liste uma por linha, com a descrição depois da barra:

```
{{< imagens >}}
praia.jpg | O mar no fim da tarde
barco.jpg | Um barco na areia
{{< /imagens >}}
```

Uma imagem aparece inteira. Várias viram um carrossel que rola para o lado, sem cortar nenhuma. A foto original não é publicada, só versões reduzidas sem os dados da câmera.

## Publicar o site

O site fica no Cloudflare Pages (projeto `andrey-host`). O push no GitHub não publica sozinho:

```bash
hugo --gc --minify -d dist && npx wrangler pages deploy dist --project-name andrey-host --branch main
```

Use `dist` e não `public`, que o `hugo server` reescreve com o endereço local.
