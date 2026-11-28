// Protege as fotos da galeria de acesso direto (Cloudflare Pages Functions).
// Uma foto só é entregue quando é a própria página do site que a carrega numa <img>.
// Abrir o endereço da foto no navegador, baixar por script ou usar em outro site dá 404.
export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (!/\.(webp|jpe?g|png|avif|gif)$/i.test(url.pathname)) return next();

  const cabecalhos = request.headers;
  const destino = cabecalhos.get('Sec-Fetch-Dest');
  let permitido = false;
  if (destino) {
    // Navegadores atuais dizem para que serve o pedido e de onde ele vem.
    permitido = destino === 'image' && cabecalhos.get('Sec-Fetch-Site') === 'same-origin';
  } else {
    // Navegadores antigos: vale a página de origem.
    try {
      permitido = new URL(cabecalhos.get('Referer')).host === url.host;
    } catch {
      permitido = false;
    }
  }

  if (!permitido) {
    return new Response('Não encontrado', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const original = await next();
  const resposta = new Response(original.body, original);
  resposta.headers.set('Cache-Control', 'private, max-age=3600');
  resposta.headers.set('X-Robots-Tag', 'noindex, noimageindex');
  return resposta;
}
