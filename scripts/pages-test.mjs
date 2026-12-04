import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, readdir} from 'node:fs/promises';
import {join, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium, devices, expect} from 'playwright/test';
import project from '../sanity-project.json' with {type: 'json'};

// Serwer plików jak na Pages: bez API, rewrite i fallbacku do index.html.
const prefix = '/Crochet-Portfolio/';
const preview = process.argv.includes('--preview');
const root = new URL(preview ? '../dist/pages-preview/' : '../dist/pages/', import.meta.url);
const mime = {js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml'};
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (!path.startsWith(prefix)) return res.writeHead(404).end();
  const file = path.slice(prefix.length) || 'index.html';
  if (!/^[\w./-]+$/.test(file) || file.includes('..')) return res.writeHead(404).end();
  try {
    const body = await readFile(new URL(file, root));
    res.writeHead(200, {'Content-Type': mime[file.split('.').at(-1)] ?? 'text/plain'}).end(body);
  } catch { res.writeHead(404).end(); }
});

const live = process.argv.includes('--live');
const publishedUrl = process.argv.find(arg => arg.startsWith('--url='))?.slice(6);
if (publishedUrl && (!preview || new URL(publishedUrl).protocol !== 'https:')) throw new Error('--url wymaga --preview i adresu HTTPS.');
if (preview && !publishedUrl) await checkPreviewFiles();
if (!publishedUrl) await new Promise((resolve, reject) => server.once('error', reject).listen(live ? 3333 : 0, '127.0.0.1', resolve));
const home = publishedUrl ? publishedUrl.replace(/\/?$/, '/') : `http://localhost:${server.address().port}${prefix}`;
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({...devices['iPhone 13'], serviceWorkers: 'block'});
  const problems = [];
  page.on('pageerror', err => problems.push(err.message));
  page.on('response', res => {
    if (res.url().startsWith(home) && res.status() >= 400) problems.push(`HTTP ${res.status()}: ${res.url()}`);
  });
  const endpoint = `https://${project.projectId}.api.sanity.io/v2025-02-19/data/query/${project.dataset}`;
  if (preview) {
    await checkPreview(page);
  } else if (live) {
    const response = page.waitForResponse(res => res.url().startsWith(endpoint + '?'));
    await page.goto(home);
    const res = await response;
    assert.equal(res.status(), 200);
    assert.equal(res.request().headers().authorization, undefined);
    const docs = (await res.json()).result;
    await expect(page.locator('.project-link')).toHaveCount(docs.length);
    if (!docs.length) await expect(page.getByRole('status')).toContainText('Nie ma jeszcze');
    console.log(`Sanity: publiczny odczyt published, HTTP 200, liczba prac: ${docs.length}.`);
  } else {
    const scarf = {_id: 'abc-123', title: 'Lniany szalik', price: 119, description: 'Lekki szalik.', composition: 'Len'};
    const bag = {_id: 'def-456', title: 'Torba', price: null, image: {asset: {_ref: 'image-abc123-900x600-jpg'}, alt: 'Torba z rączką'}};
    const docs = [scarf, bag];
    let failure = false;
    let reads = 0;
    await page.route('https://cdn.sanity.io/images/**', async route => {
      assert.equal(new URL(route.request().url()).searchParams.get('auto'), 'format');
      await route.fulfill({contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"/>'});
    });
    await page.route(endpoint + '?**', async route => {
      const req = route.request();
      const params = new URL(req.url()).searchParams;
      assert.equal(req.method(), 'GET');
      assert.equal(req.headers().authorization, undefined);
      assert.equal(params.get('perspective'), 'published');
      assert.match(params.get('query'), /_type == "crochetProject"/);
      reads++;
      const id = params.get('$id');
      if (id !== null) assert.match(params.get('query'), /_id == \$id/);
      const result = id === null ? docs : docs.find(doc => doc._id === JSON.parse(id)) ?? null;
      await route.fulfill({status: failure ? 503 : 200, json: failure ? {} : {result}});
    });
    await page.goto(home);
    await expect(page.locator('.project-link')).toHaveCount(2);
    await expect(page.getByRole('link', {name: 'Lniany szalik 119 zł'})).toBeVisible();
    await page.getByRole('link', {name: 'Torba', exact: true}).click();
    await expect(page.getByRole('heading', {name: 'Torba'})).toBeVisible();
    await expect(page.getByRole('img', {name: 'Torba z rączką'})).toBeVisible();
    await expect(page.locator('[data-price]')).toHaveCount(0);
    await expect(page).toHaveURL(home + '#/projekty/def-456');
    bag.price = 0;
    await page.reload();
    await expect(page.locator('[data-price]')).toHaveText('0 zł');
    await page.getByRole('link', {name: 'Wróć do listy prac'}).click();
    await page.getByRole('link', {name: /Lniany szalik/}).click();
    await expect(page.locator('dd')).toHaveText('Len');
    await expect(page.locator('figure img')).toHaveAttribute('src', 'assets/wloczka.svg');
    await page.goto(home + '#/projekty/brak');
    await expect(page.getByRole('heading', {name: 'Nie znaleziono pracy'})).toBeVisible();
    failure = true;
    await page.getByRole('link', {name: 'Wróć do listy prac'}).click();
    await expect(page.getByRole('alert')).toContainText('Nie udało się');
    failure = false;
    docs.length = 0;
    await page.getByRole('button', {name: 'Spróbuj ponownie'}).click();
    await expect(page.getByRole('status')).toContainText('Nie ma jeszcze opublikowanych prac');
    assert.ok(reads >= 7);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    console.log('Pages OK: lista, zdjęcie, szczegóły, odświeżenie linku, brak pracy, awaria, ponowienie i pusty katalog.');
  }
  assert.deepEqual(problems, []);
} finally {
  await browser?.close();
  if (server.listening) await new Promise(resolve => {server.close(resolve); server.closeAllConnections();});
}

async function checkPreviewFiles() {
  const allowed = /^(?:index\.html|3rdpartylicenses\.txt|(?:main|chunk)-[A-Z0-9]+\.js|styles-[A-Z0-9]+\.css|assets\/(?:szalik|wloczka)\.svg)$/;
  const entries = await readdir(root, {recursive: true, withFileTypes: true});
  for (const entry of entries) {
    const path = relative(fileURLToPath(root), join(entry.parentPath, entry.name)).split(sep).join('/');
    if (path === 'assets' && entry.isDirectory()) continue;
    assert.ok(entry.isFile() && allowed.test(path), `Plik spoza listy podglądu: ${path}`);
    const text = await readFile(new URL(path, root), 'utf8');
    for (const marker of [project.projectId, 'crochet-demo', 'sanity.io', 'SANITY_READ_TOKEN', 'SANITY_WRITE_TOKEN']) {
      assert.ok(!text.includes(marker), `Konfiguracja CMS w pliku ${path}`);
    }
  }
}

async function checkPreview(page) {
  const unexpected = [];
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.href.startsWith(home)) return route.continue();
    unexpected.push(url.origin + url.pathname);
    return route.abort();
  });
  const response = await page.goto(home);
  assert.equal(response.status(), 200);
  await expect(page.getByText('Podgląd · fikcyjne prace')).toBeVisible();
  await expect(page.locator('.project-link')).toHaveCount(2);
  for (const [title, price, id, image, composition] of [
    ['Szalik w kolorze owsa', '119 zł', 'szalik-w-kolorze-owsa', 'szalik.svg', '80% wełna, 20% bawełna'],
    ['Czapka w kolorze wrzosu', '89 zł', 'czapka-w-kolorze-wrzosu', 'wloczka.svg', '70% wełna, 30% bawełna'],
  ]) {
    await page.getByRole('link', {name: `${title} ${price}`}).click();
    await expect(page).toHaveURL(home + '#/projekty/' + id);
    assert.equal((await page.reload()).status(), 200);
    await expect(page.getByRole('heading', {name: title})).toBeVisible();
    await expect(page.locator('[data-price]')).toHaveText(price);
    await expect(page.locator('dd')).toHaveText(composition);
    const illustration = page.locator('figure img');
    await expect(illustration).toHaveAttribute('src', `assets/${image}`);
    await expect.poll(() => illustration.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await page.getByRole('link', {name: 'Wróć do listy prac'}).click();
  }
  await page.goto(home + '#/projekty/brak');
  await expect(page.getByRole('heading', {name: 'Nie znaleziono pracy'})).toBeVisible();
  assert.deepEqual(unexpected, []);
  console.log(`Podgląd OK (${home}): 2 karty, 119/89 zł, oba linki po odświeżeniu, skład i ilustracje, brakująca karta; bez żądań poza witrynę.`);
}
