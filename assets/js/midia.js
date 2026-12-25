// Troca os controles do vídeo por um botão de play até o primeiro toque. Sem script, ficam os controles normais.
for (const caixa of document.querySelectorAll(".video")) {
  const video = caixa.querySelector("video");
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "tocar";
  botao.setAttribute("aria-label", "Tocar: " + video.getAttribute("aria-label"));
  botao.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const abrir = () => { botao.remove(); video.controls = true; };
  botao.addEventListener("click", () => { abrir(); video.focus(); video.play(); });
  video.addEventListener("play", abrir, { once: true });
  video.controls = false;
  caixa.append(botao);
}

// Setas da fita de imagens. No toque e no teclado a fita já rola sozinha; sem script, também.
for (const caixa of document.querySelectorAll(".varias")) {
  const fita = caixa.querySelector(".fita");
  const seta = (classe, rotulo, desenho, sentido) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "seta " + classe;
    botao.setAttribute("aria-label", rotulo);
    botao.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + desenho + '"/></svg>';
    botao.addEventListener("click", () => {
      const inicios = [...fita.children].map((img) => img.offsetLeft - fita.offsetLeft);
      const x = fita.scrollLeft;
      const alvo = sentido > 0 ? inicios.find((i) => i > x + 2) : inicios.findLast((i) => i < x - 2);
      fita.scrollTo({ left: alvo ?? 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    caixa.append(botao);
    return botao;
  };
  const antes = seta("antes", "Imagem anterior", "M15 5l-7 7 7 7", -1);
  const depois = seta("depois", "Próxima imagem", "M9 5l7 7-7 7", 1);
  const atualizar = () => {
    antes.hidden = fita.scrollLeft < 2;
    depois.hidden = fita.scrollLeft + fita.clientWidth > fita.scrollWidth - 2;
  };
  fita.addEventListener("scroll", atualizar, { passive: true });
  new ResizeObserver(atualizar).observe(fita);
  atualizar();
}
