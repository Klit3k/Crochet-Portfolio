import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {idFromSlug, illustration, scarfId} from './product.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/app.js.LEGAL.txt', ['app.js.LEGAL.txt', 'text/plain; charset=utf-8']],
  ['/styl.css', ['styl.css', 'text/css; charset=utf-8']],
  ['/szalik.svg', ['szalik.svg', 'image/svg+xml']],
  ['/wloczka.svg', ['wloczka.svg', 'image/svg+xml']],
]);

export async function serve({source, readProjects, readProduct, port = 0}) {
  const server = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    const localHosts = ['127.0.0.1', 'localhost'].map(host => `${host}:${server.address().port}`);
    if (!localHosts.includes(req.headers.host) || (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`)) {
      res.writeHead(403).end();
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, {Allow: 'GET, HEAD'}).end();
      return;
    }
    try {
      const pathname = req.url.split('?', 1)[0];
      const detail = /^\/api\/projects\/([^/]+)$/.exec(pathname);
      const page = /^\/projekty\/[^/]+\/?$/.test(pathname) ? '/' : pathname;
      const json = (status, data) => res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'}).end(JSON.stringify(data));
      if (pathname === '/api/projects') {
        json(200, {source, projects: await readProjects()});
      } else if (detail || pathname === '/api/product') {
        const id = detail ? idFromSlug(detail[1]) : scarfId;
        const product = id && await readProduct(id);
        if (!product) json(404, {error: 'Nie znaleziono opublikowanej pracy.'});
        else json(200, {source, product: detail ? {...product, image: illustration(id)} : product});
      } else if (assets.has(page)) {
        const [file, type] = assets.get(page);
        const bytes = await readFile(new URL(`../public/${file}`, import.meta.url));
        res.writeHead(200, {'Content-Type': type}).end(bytes);
      } else {
        res.writeHead(404).end();
      }
    } catch {
      res.writeHead(503, {'Content-Type': 'application/json; charset=utf-8'}).end(JSON.stringify({error: 'Źródło danych jest niedostępne.'}));
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise(resolve => {server.close(resolve); server.closeAllConnections();}),
  };
}
