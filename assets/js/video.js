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
