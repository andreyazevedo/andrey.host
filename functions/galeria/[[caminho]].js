// A galeria no servidor (Cloudflare Pages Functions).
//
// A página da galeria quase sempre fica vazia. A cada visita ela pergunta a /galeria/sorte
// se há um avião; raramente a resposta é sim, e aí vem uma única foto sorteada.
// A lista das fotos nunca sai daqui, e cada foto só é entregue à própria página.

// Chance de aparecer um avião numa visita (0.03 = 3%, mais ou menos 1 em cada 33).
const CHANCE = 0.03;

const naoEncontrado = () =>
  new Response('Não encontrado', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });

// O pedido veio de uma página deste site?
function daCasa(request, url) {
  const origem = request.headers.get('Sec-Fetch-Site');
  if (origem) return origem === 'same-origin';
  try {
    return new URL(request.headers.get('Referer')).host === url.host; // navegadores antigos
  } catch {
    return false;
  }
}

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const caminho = url.pathname;

  // A lista completa das fotos é só para uso interno.
  if (caminho === '/galeria/fotos.json') return naoEncontrado();

  // O sorteio: quase sempre nada (204); raramente, uma foto.
  if (caminho === '/galeria/sorte') {
    if (!daCasa(request, url)) return naoEncontrado();
    const nada = new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    if (Math.random() >= CHANCE) return nada;

    const lista = await env.ASSETS.fetch(new URL('/galeria/fotos.json', url));
    if (!lista.ok) return nada;
    const fotos = await lista.json();
    if (!fotos.length) return nada;
    const foto = fotos[Math.floor(Math.random() * fotos.length)];
    return new Response(JSON.stringify(foto), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  // As fotos: só quando a própria página carrega numa <img>. Abrir o endereço direto,
  // baixar por script ou usar em outro site dá 404.
  if (/\.(webp|jpe?g|png|avif|gif)$/i.test(caminho)) {
    const destino = request.headers.get('Sec-Fetch-Dest');
    if ((destino && destino !== 'image') || !daCasa(request, url)) return naoEncontrado();
    const original = await next();
    const resposta = new Response(original.body, original);
    resposta.headers.set('Cache-Control', 'private, max-age=3600');
    resposta.headers.set('X-Robots-Tag', 'noindex, noimageindex');
    return resposta;
  }

  return next();
}
