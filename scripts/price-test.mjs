import assert from 'node:assert/strict';
import {copyFile, mkdir, rename, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {devices} from 'playwright';
import {serve} from '../server/app.mjs';
import {sampleFile, readSample, sampleCatalog} from '../server/product.mjs';
import {configuration, id, sanityCatalog} from '../server/sanity.mjs';
import {demoDocument} from './demo-document.mjs';
import {simulatedApi} from './simulated-api.mjs';
import {bundleHash, launchBrowser} from './test-browser.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const mode = process.argv[2];
const sourceNames = {sample: 'lokalny plik przykładowy', simulation: 'lokalna symulacja API Sanity', sanity: 'Sanity · dokument opublikowany'};
const scarfSlug = `szalik-w-kolorze-owsa~${id}`;

function realAccess(env = process.env) {
  // Prywatna karta może przekazać komplet w jednym polu. Żadna wartość nie trafia do raportu.
  if (env.SANITY_DEMO_ACCESS) {
    try { env = JSON.parse(env.SANITY_DEMO_ACCESS); } catch { throw new Error('SANITY_DEMO_ACCESS: oczekiwano obiektu JSON.'); }
    if (!env || typeof env !== 'object') throw new Error('SANITY_DEMO_ACCESS: niepoprawny typ.');
  }
  const config = configuration(env, true);
  if (env.SANITY_DEMO_TARGET !== `${env.SANITY_PROJECT_ID}/${config.dataset}`) {
    throw new Error('Brak potwierdzenia dedykowanego celu w SANITY_DEMO_TARGET. Przerwano przed kontaktem z API.');
  }
  return config;
}

// Test jedynie obserwuje rzeczywiste publikacje wykonane poza procesem przez MCP.
// Odczyty kontrolne nie zastępują osobnych żądań Angulara po odświeżeniu.
function externalPublications(reader) {
  async function waitForPrice(price) {
    console.log(`Po zrzucie poprzedniej ceny: oczekiwanie na publikację ${price} zł przez Sanity MCP.`);
    const deadline = Date.now() + 180000;
    while (Date.now() < deadline) {
      if ((await reader()).price === price) return;
      await delay(1500);
    }
    throw new Error(`Nie potwierdzono publikacji ${price} zł w ciągu 3 minut.`);
  }
  return {change: () => waitForPrice(129), restore: () => waitForPrice(119)};
}

async function localGuards() {
  const {config, transport, state} = simulatedApi();
  const fields = {SANITY_PROJECT_ID: 'test', SANITY_DATASET: config.dataset, SANITY_READ_TOKEN: config.readToken, SANITY_WRITE_TOKEN: config.writeToken, SANITY_DEMO_TARGET: `test/${config.dataset}`};
  assert.deepEqual(realAccess({SANITY_DEMO_ACCESS: JSON.stringify(fields)}), config);
  assert.throws(() => realAccess({...fields, SANITY_DEMO_TARGET: ''}), /potwierdzenia/);
  state.acl = 'public';
  await assert.rejects(demoDocument(config, transport), /prywatnego zbioru/);
  state.acl = 'private';
  state.draft = {_id: `drafts.${id}`};
  await assert.rejects(demoDocument(config, transport), /szkic/);
  state.draft = null;
  state.doc = {_id: id, _type: 'innyProdukt'};
  await assert.rejects(demoDocument(config, transport), /wzorcem/);
  assert.equal(state.writes, 0);
  state.doc = null;
  const document = await demoDocument(config, transport);
  await document.change();
  state.doc._rev = 'czyjas-pozniejsza-edycja';
  await assert.rejects(document.restore(), /HTTP 409/);
  assert.equal(state.writes, 2);
  console.log('OK: publiczny zbiór, obcy dokument, szkic i konflikt rewizji zablokowane w symulacji.');
}

async function exercise({browser, source, catalog, edit, directory, capture, report}) {
  const app = await serve({source, ...catalog});
  const endpoint = `${app.url}/api/projects/${scarfSlug}`;
  const record = {źródło: sourceNames[source], kroki: [], zmianyŹródła: [], serwerZamknięty: false};
  report.przebiegi.push(record);
  try {
    const context = await browser.newContext({...devices['iPhone 13'], serviceWorkers: 'block'});
    try {
      const page = await context.newPage();
      record.viewport = page.viewportSize();
      const issues = [];
      let reads = 0;
      page.on('pageerror', () => issues.push('Błąd JavaScript'));
      page.on('console', message => {if (message.type() === 'error') issues.push('Błąd konsoli');});
      page.on('request', request => {
        if (!request.url().startsWith(app.url + '/') && !request.url().startsWith('data:')) issues.push('Żądanie spoza localhost');
        if (request.headers().authorization) issues.push('Nagłówek Authorization w kliencie');
        if (request.url() === endpoint) reads++;
      });
      async function view(price, action, label) {
        const [response] = await Promise.all([
          page.waitForResponse(r => r.url() === endpoint, {timeout: 20000}),
          action(),
        ]);
        assert.equal(response.status(), 200);
        assert.equal(response.headers()['cache-control'], 'no-store');
        const payload = await response.json();
        assert.deepEqual(Object.keys(payload).sort(), ['product', 'source']);
        assert.deepEqual(Object.keys(payload.product).sort(), ['composition', 'description', 'image', 'price', 'title']);
        assert.equal(payload.source, source);
        assert.equal(payload.product.price, price);
        await page.locator('[data-price]').waitFor({timeout: 10000});
        assert.equal((await page.locator('[data-price]').innerText()).replace(/\s+/g, ' '), `${price} zł`);
        assert.equal(await page.locator('[data-source]').innerText(), `Źródło: ${sourceNames[source]}`);
        assert.equal(await page.locator('h1').innerText(), 'Szalik w kolorze owsa');
        assert.match(await page.locator('header').innerText(), /bez sprzedaży/);
        assert.equal(await page.locator('katalog-prac').getAttribute('ng-version'), '22.2.4');
        assert.ok(await page.locator('figure img').evaluate(img => img.complete && img.naturalWidth > 0));
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
        assert.ok(fits, 'Widok mobilny ma przepełnienie w poziomie.');
        const screen = `${label}.png`;
        if (capture) await page.screenshot({path: path.join(directory, screen), fullPage: true});
        record.kroki.push({czynność: label, cena: price, http: response.status(), ...(capture && {zrzut: screen})});
        console.log(`${sourceNames[source]} | ${label} | ${price} zł | GET /api/projects/${scarfSlug} 200 no-store`);
      }

      await view(119, () => page.goto(`${app.url}/projekty/${scarfSlug}`), '01-wejscie-119');
      try {
        await edit.change();
        record.zmianyŹródła.push(129);
        await view(129, () => page.reload(), '02-refresh-129');
      } finally {
        await edit.restore();
        if (record.zmianyŹródła.includes(129)) record.zmianyŹródła.push(119);
      }
      await view(119, () => page.reload(), '03-refresh-119');
      assert.deepEqual(issues, []);
      assert.equal(reads, 3);
      record.odczytyAPI = reads;
    } finally { await context.close(); }
  } finally { await app.close(); record.serwerZamknięty = true; }
}

async function run() {
  if (!['local', 'sanity', 'mcp'].includes(mode)) throw new Error('Wybierz test local, sanity lub mcp.');
  let real;
  if (mode === 'sanity') real = realAccess();
  if (mode === 'mcp') {
    if (!process.env.SANITY_READ_TOKEN) throw new Error('Brak SANITY_READ_TOKEN dla odczytu prywatnego crochet-demo. Zapis wykonuje MCP.');
    real = configuration({SANITY_PROJECT_ID: '4215nmpp', SANITY_DATASET: 'crochet-demo', SANITY_READ_TOKEN: process.env.SANITY_READ_TOKEN});
  }
  const before = await bundleHash();
  const started = new Date().toISOString();
  const directory = path.join(root, 'dowody', mode, started.replace(/[:.]/g, '-'));
  await mkdir(directory, {recursive: true});
  const result = {start: started, tryb: mode, sha256Przed: before, przebiegi: []};
  let browser;
  try {
    browser = await launchBrowser();
    result.przeglądarka = `Chromium ${browser.version()}`;
    if (mode === 'local') {
      await localGuards();
      const file = path.join(directory, 'kopia-robocza.json');
      await copyFile(sampleFile, file);
      const initial = await readSample(file);
      const save = async price => {
        await writeFile(file + '.new', JSON.stringify({...initial, price}));
        await rename(file + '.new', file);
      };
      try {
        await exercise({browser, source: 'sample', catalog: sampleCatalog(file), edit: {change: () => save(129), restore: () => save(119)}, directory, capture: true, report: result});
      } finally { await rm(file, {force: true}); await rm(file + '.new', {force: true}); }
    }
    const {config, transport, state} = real ? {config: real} : simulatedApi();
    const catalog = sanityCatalog(config, transport);
    const edit = mode === 'mcp' ? externalPublications(() => catalog.readProduct(id)) : await demoDocument(config, transport);
    await exercise({browser, source: real ? 'sanity' : 'simulation', catalog, edit, directory, capture: !!real, report: result});
    if (state) {assert.equal(state.doc.price, 119); assert.equal(state.reads, 3); assert.equal(state.writes, 3);}
    result.sha256Po = await bundleHash();
    assert.equal(result.sha256Po, before);
    result.wynik = 'OK';
  } finally {
    if (browser) await browser.close();
    result.koniec = new Date().toISOString();
    result.wynik ??= 'BŁĄD – nie potwierdzono pełnego przebiegu';
    await writeFile(path.join(directory, 'wynik.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(`Dowód: ${path.relative(root, directory)}\\wynik.json`);
  }
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
