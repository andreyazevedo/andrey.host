// Galeria: a página quase sempre fica vazia. Raramente, um avião de papel aparece voando,
// e quem clicar nele vê uma foto. Quem decide se há avião, e qual foto ele leva, é o servidor
// (functions/galeria/[[caminho]].js): a página só pergunta.
(async () => {
  const ceu = document.getElementById('ceu');
  const dialogo = document.getElementById('foto');
  if (!ceu || !dialogo || !dialogo.showModal) return;

  let foto = null;
  try {
    const sorte = await fetch('/galeria/sorte', { cache: 'no-store' });
    if (sorte.status === 200) {
      foto = await sorte.json();
    } else if (ceu.dataset.local && !new URLSearchParams(location.search).has('vazio')) {
      // No servidor local (hugo server) não existe sorteio: sempre há um avião, para dar para testar.
      // Para ver a página vazia, abra /galeria/?vazio.
      const todas = await (await fetch('/galeria/fotos.json')).json();
      foto = todas[Math.floor(Math.random() * todas.length)];
    }
  } catch {
    foto = null;
  }
  if (!foto) {
    ventania(ceu); // sem sorte desta vez: só o vento passa pela página
    return;
  }
  const fotos = [foto];

  // Os estilos de avião. O padrão vem de `aviao:` em content/galeria/_index.md;
  // para comparar sem mudar nada, abra /galeria/?aviao=linha, ?aviao=dobrado ou ?aviao=traco.
  const ESTILOS = {
    // Desenho de linha, voo simples.
    linha: {
      tamanho: [34, 54],
      rastro: false,
      acrobacia: false,
      svg:
        '<svg viewBox="0 0 48 48" aria-hidden="true">' +
        '<path class="asa-cima" d="M46 24 4 6l10 18z"/>' +
        '<path class="asa-baixo" d="M46 24 4 42l10-18z"/>' +
        '</svg>',
    },
    // Papel dobrado visto em perspectiva, com rastro de vento e loopings.
    dobrado: {
      tamanho: [48, 72],
      rastro: true,
      acrobacia: true,
      svg:
        '<svg viewBox="0 0 64 44" aria-hidden="true">' +
        '<path class="asa-longe" d="M62 22 6 4l16 16z"/>' +
        '<path class="quilha" d="M62 22 22 20l2 18z"/>' +
        '<path class="asa-perto" d="M62 22 22 20 4 31z"/>' +
        '</svg>',
    },
    // Desenho a lápis: cada avião é riscado de novo, com pequenas diferenças (ver desenhoLapis).
    traco: {
      tamanho: [58, 82],
      rastro: true,
      acrobacia: true,
      svg: desenhoLapis,
    },
  };
  const pedido = new URLSearchParams(location.search).get('aviao') || ceu.dataset.aviao;
  const nomeEstilo = ESTILOS[pedido] ? pedido : 'linha';
  const estilo = ESTILOS[nomeEstilo];

  const MARGEM = 80; // quanto o avião sai da tela antes de voltar pelo outro lado
  const PASSO_RASTRO = 6; // distância entre os pontos do caminho guardado, em px
  const PONTOS_RASTRO = 44; // quanto do caminho fica guardado, em pontos
  // O vento são riscos finos atrás do avião: um sai de cada ponta de asa e um fica solto no meio.
  // desvio: distância lateral, em fração do tamanho do avião; pula: pontos entre o avião e o começo
  // do risco; tam: comprimento em pontos; solto: apaga nas duas pontas, não só na cauda.
  const VENTO = [
    { desvio: -0.24, pula: 2, tam: 26, solto: false },
    { desvio: 0.22, pula: 3, tam: 19, solto: false },
    { desvio: 0.03, pula: 15, tam: 20, solto: true },
  ];
  const FATIAS = 8; // cada risco é desenhado em fatias, cada vez mais finas e apagadas
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sorteio = (min, max) => min + Math.random() * (max - min);
  const limite = (v, min, max) => Math.max(min, Math.min(max, v));

  // Os rastros ficam num SVG do tamanho da janela, atrás dos aviões.
  let rastros = null;
  if (estilo.rastro && !semMovimento) {
    rastros = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    rastros.setAttribute('class', `rastros rastros-${nomeEstilo}`);
    rastros.setAttribute('aria-hidden', 'true');
    ceu.appendChild(rastros);
  }

  const quantos = fotos.length; // um avião, uma foto
  const avioes = [];

  for (let i = 0; i < quantos; i++) {
    const foto = fotos[i % fotos.length];
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = `aviao aviao-${nomeEstilo}`;
    botao.setAttribute('aria-label', `Abrir foto: ${foto.titulo}`);
    const tamanho = Math.round(sorteio(...estilo.tamanho));
    botao.style.setProperty('--t', `${tamanho}px`);
    botao.innerHTML = typeof estilo.svg === 'function' ? estilo.svg(i) : estilo.svg;

    const aviao = {
      botao,
      foto,
      tamanho,
      // Cada um começa num ponto sorteado da janela.
      x: sorteio(0, innerWidth),
      y: sorteio(innerHeight * 0.15, innerHeight * 0.85),
      alvoY: sorteio(innerHeight * 0.15, innerHeight * 0.85),
      lado: Math.random() < 0.5 ? 1 : -1, // 1 voa para a direita, -1 para a esquerda
      cruzeiro: sorteio(35, 70), // px por segundo
      velocidade: 0,
      fase: sorteio(0, Math.PI * 2),
      ritmo: sorteio(0.25, 0.6),
      angulo: 0,
      anguloAntes: 0,
      rolagem: 0, // inclinação das asas, em graus
      svg: botao.firstElementChild,
      parado: false,
      // Looping: `volta` vai de 0 a 1 enquanto o avião dá a volta completa.
      volta: null,
      duracaoVolta: 0,
      proximaVolta: sorteio(3, 12),
      // Caminho recente e os riscos de vento desenhados sobre ele.
      pontos: [],
      serie: 0,
      vento: null,
      dissipa: 0,
    };

    if (rastros) {
      aviao.vento = VENTO.map((v) =>
        Array.from({ length: FATIAS }, (_, f) => {
          // Fatia 0 é a mais antiga (longe do avião); a última é a mais nova.
          const pos = (f + 0.5) / FATIAS;
          const forca = v.solto ? Math.sin(Math.PI * pos) : Math.pow(pos, 1.4);
          const linha = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
          linha.style.opacity = (forca * 0.6).toFixed(3);
          linha.style.strokeWidth = (0.5 + pos * 0.9).toFixed(2);
          rastros.appendChild(linha);
          return linha;
        })
      );
    }

    const parar = () => { aviao.parado = true; };
    const soltar = () => { aviao.parado = false; };
    botao.addEventListener('pointerenter', parar);
    botao.addEventListener('pointerleave', soltar);
    botao.addEventListener('focus', parar);
    botao.addEventListener('blur', soltar);
    botao.addEventListener('click', () => abrir(aviao));

    ceu.appendChild(botao);
    avioes.push(aviao);
  }

  function desenhar(a) {
    a.botao.style.transform =
      `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px) translate(-50%, -50%) ` +
      `scaleX(${a.lado}) rotate(${a.angulo.toFixed(3)}rad)`;
  }

  let aberto = null; // o avião cuja foto está aberta
  let animando = false;

  function abrir(a) {
    if (aberto || animando) return;
    const foto = a.foto;
    const img = dialogo.querySelector('img');

    // Define o tamanho da foto antes de ela carregar, para a folha já abrir no formato certo.
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const maxLargura = Math.min(innerWidth * 0.92, 46 * rem) - 2 * rem - 2;
    const maxAltura = innerHeight * 0.7;
    const escala = Math.min(1, maxLargura / foto.w, maxAltura / foto.h);
    img.style.width = `${Math.round(foto.w * escala)}px`;
    img.style.aspectRatio = `${foto.w} / ${foto.h}`;
    img.src = foto.src;
    img.alt = foto.alt || foto.titulo;
    img.draggable = false;

    dialogo.querySelector('figcaption span').textContent = foto.titulo;
    const data = dialogo.querySelector('time');
    data.textContent = foto.data || '';
    if (foto.iso) data.dateTime = foto.iso;

    aberto = a;
    a.botao.style.visibility = 'hidden'; // o avião vira a folha
    dialogo.showModal();
    // Numa janela sem tamanho (aba ainda escondida, por exemplo) não há o que animar.
    if (!semMovimento && dialogo.getBoundingClientRect().width > 20) desdobrar(a, false);
  }

  function fechar() {
    if (!aberto || animando) return;
    if (semMovimento) dialogo.close();
    else desdobrar(aberto, true).then(() => dialogo.close());
  }

  // O avião desdobra até virar a foto. Ao contrário (`voltando`), a foto dobra de novo em avião.
  // 1) a folha dobrada ao meio sai do lugar do avião e vai para o centro, tomando forma;
  // 2) a metade direita abre; 3) a foto aparece sobre o papel.
  function desdobrar(a, voltando) {
    animando = true;
    const folha = dialogo.getBoundingClientRect();
    const aviao = a.botao.getBoundingClientRect();
    const larguraAviao = a.botao.offsetWidth - 20; // sem a área extra de clique
    const alturaAviao = larguraAviao * (44 / 64);

    // No começo, a metade esquerda da folha ocupa exatamente o lugar do avião.
    const dx = aviao.left + aviao.width / 2 - (folha.left + folha.width * 0.25);
    const dy = aviao.top + aviao.height / 2 - (folha.top + folha.height / 2);
    const giro = Math.atan2(Math.sin(a.angulo), a.lado * Math.cos(a.angulo));
    const sx = larguraAviao / (folha.width / 2);
    const sy = alturaAviao / folha.height;
    const noAviao = `translate(${dx}px, ${dy}px) rotate(${giro}rad) scale(${sx}, ${sy})`;

    const opcoes = {
      duration: 1100,
      fill: 'both',
      direction: voltando ? 'reverse' : 'normal',
    };
    const suave = 'cubic-bezier(0.3, 0.7, 0.2, 1)';
    const esq = dialogo.querySelector('.papel-esq');
    const dir = dialogo.querySelector('.papel-dir');
    const dentro = dialogo.querySelector('.foto-dentro');

    dialogo.classList.add('abrindo');
    const animacoes = [
      // A folha voa do avião até o centro.
      dialogo.animate([
        { transform: noAviao, easing: suave },
        { transform: 'none', offset: 0.5 },
        { transform: 'none' },
      ], opcoes),
      // A silhueta do avião vira a folha dobrada ao meio.
      esq.animate([
        { clipPath: 'polygon(8% 0%, 100% 50%, 100% 50%, 4% 80%, 30% 45%)', easing: suave },
        { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 50%)', offset: 0.5 },
        { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 50%)' },
      ], opcoes),
      // A metade direita, dobrada sobre a esquerda, abre.
      dir.animate([
        { opacity: 0, transform: 'rotateY(-180deg)' },
        { opacity: 0, transform: 'rotateY(-180deg)', offset: 0.49 },
        { opacity: 1, transform: 'rotateY(-180deg)', offset: 0.5, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
        { opacity: 1, transform: 'rotateY(0deg)', offset: 0.82 },
        { opacity: 1, transform: 'rotateY(0deg)' },
      ], opcoes),
      // A foto aparece sobre o papel aberto.
      dentro.animate([
        { opacity: 0 },
        { opacity: 0, offset: 0.8 },
        { opacity: 1 },
      ], opcoes),
    ];

    return Promise.all(animacoes.map((x) => x.finished)).then(() => {
      if (voltando) return; // o estado final fica até o diálogo fechar (ver 'close')
      for (const x of animacoes) x.cancel();
      dialogo.classList.remove('abrindo');
      animando = false;
    });
  }

  // Fechar: pelo botão, com Esc ou clicando fora. A folha dobra de volta antes de sumir.
  dialogo.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    fechar();
  });
  dialogo.addEventListener('cancel', (e) => {
    e.preventDefault();
    fechar();
  });
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo) fechar();
  });
  dialogo.addEventListener('close', () => {
    for (const x of dialogo.getAnimations({ subtree: true })) x.cancel();
    dialogo.classList.remove('abrindo');
    animando = false;
    if (aberto) {
      aberto.botao.style.visibility = '';
      aberto.parado = false;
      aberto = null;
    }
  });

  if (semMovimento) {
    // Sem animação: os aviões ficam pousados onde foram sorteados.
    for (const a of avioes) {
      a.angulo = sorteio(-0.3, 0.3);
      desenhar(a);
    }
    return;
  }

  function marcarRastro(a) {
    const ultimo = a.pontos[a.pontos.length - 1];
    if (ultimo && Math.hypot(a.x - ultimo[0], a.y - ultimo[1]) < PASSO_RASTRO) return;
    a.pontos.push([a.x, a.y, a.serie++]);
    if (a.pontos.length > PONTOS_RASTRO) a.pontos.shift();
    soprar(a);
  }

  // Redesenha os riscos de vento sobre o caminho recente do avião.
  function soprar(a) {
    const n = a.pontos.length;
    VENTO.forEach((v, k) => {
      const fim = n - 1 - v.pula;
      const ini = Math.max(0, fim - v.tam);
      const fatias = a.vento[k];
      if (fim - ini < FATIAS) {
        for (const linha of fatias) linha.setAttribute('points', '');
        return;
      }
      const risco = [];
      for (let i = ini; i <= fim; i++) {
        const p = a.pontos[i];
        const antes = a.pontos[Math.max(0, i - 1)];
        const depois = a.pontos[Math.min(n - 1, i + 1)];
        const dx = depois[0] - antes[0];
        const dy = depois[1] - antes[1];
        const d = Math.hypot(dx, dy) || 1;
        // Quanto mais velho o trecho, mais o risco se afasta do caminho e mais ele ondula:
        // o ar se abre e fica turbulento atrás do avião.
        const idade = (fim - i) / v.tam;
        const desvio =
          v.desvio * a.tamanho * (0.75 + 0.9 * idade) +
          Math.sin(p[2] * 0.4 + k * 2) * (0.5 + 2.5 * idade);
        risco.push(`${(p[0] - (dy / d) * desvio).toFixed(1)},${(p[1] + (dx / d) * desvio).toFixed(1)}`);
      }
      const total = risco.length - 1;
      for (let f = 0; f < FATIAS; f++) {
        const de = Math.floor((total * f) / FATIAS);
        const ate = Math.floor((total * (f + 1)) / FATIAS);
        fatias[f].setAttribute('points', risco.slice(de, ate + 1).join(' '));
      }
    });
  }

  // Com o avião parado, o vento se desfaz aos poucos, da cauda para o avião.
  function dissipar(a, dt) {
    if (!a.pontos.length) return;
    a.dissipa += dt;
    if (a.dissipa < 0.045) return;
    a.dissipa = 0;
    a.pontos.shift();
    soprar(a);
  }

  let antes = performance.now();
  function quadro(agora) {
    const dt = Math.max(0.001, Math.min(0.05, (agora - antes) / 1000));
    antes = agora;
    const t = agora / 1000;
    const largura = innerWidth;
    const altura = innerHeight;

    for (const a of avioes) {
      // Para devagar quando o cursor chega, e enquanto uma foto está aberta.
      const cruzeiro = a.volta === null ? a.cruzeiro : a.cruzeiro * 1.4;
      const alvo = a.parado || dialogo.open ? 0 : cruzeiro;
      a.velocidade += (alvo - a.velocidade) * Math.min(1, dt * 6);

      // Ondula e puxa de leve para a altitude sorteada.
      const puxao = limite((a.alvoY - a.y) / 200, -1, 1) * 0.3;
      a.angulo = Math.sin(t * a.ritmo + a.fase) * 0.35 + puxao;

      if (estilo.acrobacia) {
        // De vez em quando, com espaço em volta, o avião dá um looping.
        const comEspaco = a.x > largura * 0.15 && a.x < largura * 0.85 && a.y > 160 && a.y < altura - 60;
        if (a.volta === null && t > a.proximaVolta && comEspaco && a.velocidade > a.cruzeiro * 0.8) {
          a.volta = 0;
          a.duracaoVolta = sorteio(3.5, 5.5);
        }
        if (a.volta !== null) {
          // Avança conforme o avião anda, para a volta não girar com ele parado.
          a.volta += (dt * a.velocidade) / (cruzeiro * a.duracaoVolta);
          if (a.volta >= 1) {
            a.volta = null;
            a.proximaVolta = t + sorteio(8, 20);
          } else {
            a.angulo -= a.volta * Math.PI * 2; // sobe, passa de cabeça para baixo e desce
          }
        }
      }

      // As asas inclinam conforme o avião sobe, desce ou faz a volta, e nivelam quando ele para.
      let giro = a.angulo - a.anguloAntes;
      giro = Math.atan2(Math.sin(giro), Math.cos(giro));
      a.anguloAntes = a.angulo;
      const alvoRolagem = limite((giro / dt) * 40, -45, 45) * Math.min(1, a.velocidade / cruzeiro);
      a.rolagem += (alvoRolagem - a.rolagem) * Math.min(1, dt * 4);
      a.svg.style.transform = `perspective(300px) rotateX(${a.rolagem.toFixed(1)}deg)`;

      a.x += a.lado * Math.cos(a.angulo) * a.velocidade * dt;
      a.y += Math.sin(a.angulo) * a.velocidade * dt;

      // Saiu por um lado, volta pelo outro em outra altitude.
      if (a.x > largura + MARGEM || a.x < -MARGEM) {
        a.x = a.x > largura ? -MARGEM : largura + MARGEM;
        a.alvoY = sorteio(altura * 0.15, altura * 0.85);
        a.pontos.length = 0;
        if (a.vento) soprar(a);
      }
      a.alvoY = limite(a.alvoY, altura * 0.1, altura * 0.9);

      if (a.vento) {
        if (a.velocidade < 6) dissipar(a, dt);
        else marcarRastro(a);
      }
      desenhar(a);
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  // O avião a lápis, riscado de novo a cada chamada: as pontas das linhas, as sobras nos cantos,
  // a hachura e o tremido do grafite mudam um pouco, como desenhos feitos um a um.
  // Desenho num quadro de 80 x 40, apontando para a direita: um dardo comprido e fino.
  //   nariz (77,19) · ponta da asa de trás (8,4) · dobra na cauda (20,18)
  //   ponta da asa da frente (5,27) · fundo da quilha (22,33)
  function desenhoLapis(i) {
    const n = (v, folga) => (v + sorteio(-folga, folga)).toFixed(1);
    // Uma linha com as pontas um pouco fora do lugar.
    const linha = (x1, y1, x2, y2, folga = 0.5) =>
      `M${n(x1, folga)} ${n(y1, folga)}L${n(x2, folga)} ${n(y2, folga)}`;
    // Uma linha de contorno, que passa um pouco dos cantos nas duas pontas.
    const contorno = (x1, y1, x2, y2) => {
      const d = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / d;
      const uy = (y2 - y1) / d;
      const antes = sorteio(0.2, 1.5);
      const depois = sorteio(0.2, 1.5);
      return linha(x1 - ux * antes, y1 - uy * antes, x2 + ux * depois, y2 + uy * depois, 0.4);
    };

    // Hachura na parte visível da quilha, entre a borda da asa da frente e o fundo da quilha.
    const bordaAsa = (x) => 27 - ((x - 5) * 8) / 72;
    const fundoQuilha = (x) => 33 - ((x - 22) * 14) / 55;
    let hachura = '';
    const riscos = Math.round(sorteio(6, 9));
    for (let k = 0; k < riscos; k++) {
      const x = 24 + (k / (riscos - 1)) * 29 + sorteio(-0.9, 0.9);
      const tombo = sorteio(0.8, 1.9); // inclinação do risco
      const cima = bordaAsa(x) + sorteio(0.7, 1.6);
      const baixo = fundoQuilha(x + tombo) - sorteio(0.5, 2.6);
      if (baixo - cima > 1) hachura += `M${x.toFixed(1)} ${cima.toFixed(1)}L${(x + tombo).toFixed(1)} ${baixo.toFixed(1)}`;
    }

    return (
      '<svg viewBox="0 0 80 40" aria-hidden="true">' +
      // O filtro entorta as linhas e tira grãos delas, como grafite no papel.
      `<defs><filter id="lapis-${i}" x="-20%" y="-40%" width="140%" height="180%">` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${Math.round(sorteio(1, 99))}" result="onda"/>` +
      '<feDisplacementMap in="SourceGraphic" in2="onda" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="torto"/>' +
      `<feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="${Math.round(sorteio(1, 99))}" result="grao"/>` +
      '<feColorMatrix in="grao" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.45" result="falhas"/>' +
      '<feComposite in="torto" in2="falhas" operator="in"/>' +
      '</filter></defs>' +
      // O papel por baixo do desenho: asa de trás (mais escura), quilha e asa da frente.
      '<path class="folha folha-longe" d="M77 19 8 4l12 14z"/>' +
      '<path class="folha" d="M77 19 20 18l2 15z"/>' +
      '<path class="folha" d="M77 19 20 18 5 27z"/>' +
      `<g filter="url(#lapis-${i})">` +
      // Asa de trás: traço leve, para ficar ao fundo.
      `<path class="risco risco-leve" d="${contorno(77, 19, 8, 4)}${contorno(8, 4, 20, 18)}"/>` +
      // Vincos das dobras: um em cada asa, saindo do nariz.
      `<path class="risco risco-vinco" d="${linha(73, 18.4, 14, 11)}${linha(72, 19.6, 12.5, 22.5)}"/>` +
      // Dobra central e borda de trás da asa da frente.
      `<path class="risco" d="${contorno(77, 19, 20, 18)}${contorno(20, 18, 5, 27)}${linha(21, 25.4, 22, 33, 0.3)}"/>` +
      // Bordas de baixo, mais carregadas: a luz vem de cima.
      `<path class="risco risco-forte" d="${contorno(5, 27, 77, 19)}${contorno(22, 33, 77, 19)}"/>` +
      // Segunda passada, leve e um pouco fora do lugar.
      `<path class="risco risco-leve" d="${linha(7, 26.2, 74, 19.5, 0.8)}${linha(74, 18.2, 10, 5.2, 0.8)}"/>` +
      `<path class="risco risco-hachura" d="${hachura}"/>` +
      '</g>' +
      '</svg>'
    );
  }

  // A página vazia: de tempos em tempos, uma rajada de vento passa em algum ponto da janela.
  // Cada rajada são dois ou três riscos finos e ondulados, como o rastro dos aviões.
  function ventania(ceu) {
    const sorteio = (min, max) => min + Math.random() * (max - min);
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SVG = 'http://www.w3.org/2000/svg';
    const tela = document.createElementNS(SVG, 'svg');
    tela.setAttribute('class', 'rastros brisa');
    tela.setAttribute('aria-hidden', 'true');
    ceu.appendChild(tela);

    function rajada() {
      const lado = Math.random() < 0.5 ? 1 : -1; // para onde o vento sopra
      const x = sorteio(innerWidth * 0.05, innerWidth * 0.75);
      const y = sorteio(Math.min(140, innerHeight * 0.3), innerHeight * 0.9);
      const riscos = Math.round(sorteio(2, 3));
      const grupo = document.createElementNS(SVG, 'g');

      for (let k = 0; k < riscos; k++) {
        const largura = sorteio(140, 300) * lado;
        const inicio = lado === 1 ? x : x + 300;
        const x0 = inicio + sorteio(-30, 30) * lado;
        const y0 = y + k * sorteio(9, 15);
        const onda = sorteio(6, 16) * (Math.random() < 0.5 ? 1 : -1);
        const risco = document.createElementNS(SVG, 'path');
        // Uma curva em S, bem suave.
        risco.setAttribute(
          'd',
          `M${x0.toFixed(1)} ${y0.toFixed(1)}c${(largura * 0.3).toFixed(1)} ${(-onda).toFixed(1)} ` +
            `${(largura * 0.6).toFixed(1)} ${onda.toFixed(1)} ${largura.toFixed(1)} ${sorteio(-8, 8).toFixed(1)}`
        );
        risco.setAttribute('pathLength', '1');
        risco.style.setProperty('--d', `${sorteio(2.4, 3.8).toFixed(2)}s`);
        risco.style.setProperty('--a', `${(k * sorteio(0.1, 0.35)).toFixed(2)}s`);
        grupo.appendChild(risco);
      }

      tela.appendChild(grupo);
      if (!parado) setTimeout(() => grupo.remove(), 5000);
    }

    if (parado) {
      // Sem animação: três rajadas paradas, bem leves.
      for (let i = 0; i < 3; i++) rajada();
      return;
    }
    (function proxima() {
      if (!document.hidden) rajada();
      setTimeout(proxima, sorteio(900, 2600));
    })();
  }
})();
