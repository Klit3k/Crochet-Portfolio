import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {devices, expect} from 'playwright/test';
import {serve} from '../server/app.mjs';
import {projectSlug, readSample, scarfId} from '../server/product.mjs';
import {sanityCatalog, type} from '../server/sanity.mjs';
import {simulatedApi} from './simulated-api.mjs';
import {bundleHash, launchBrowser} from './test-browser.mjs';

const directory = fileURLToPath(new URL('../dowody/katalog-local/', import.meta.url));
const {state, config, transport} = simulatedApi();
const scarf = {_id: scarfId, _type: type, ...await readSample()};
const second = {_id: 'abc-234', _type: type, title: 'Etui na szydełka', description: 'Etui do próbnego katalogu.'};
const report = {źródło: 'Symulacja odpowiedzi Content Lake w pamięci, prawdziwy serwer i aplikacja Angular', kroki: [], http: [], sha256Przed: await bundleHash()};
const problems = [];
await mkdir(directory, {recursive: true});
const app = await serve({source: 'simulation', ...sanityCatalog(config, transport)});
let browser;
try {
  browser = await launchBrowser();
  const context = await browser.newContext({...devices['iPhone 13'], serviceWorkers: 'block'});
  const page = await context.newPage();
  report.przeglądarka = `Chromium ${browser.version()}`;
  report.viewport = page.viewportSize();
  context.on('page', tab => tab.on('pageerror', err => problems.push(err.message)));
  page.on('pageerror', err => problems.push(err.message));
  context.on('request', req => {
    if (new URL(req.url()).origin !== app.url || req.headers().authorization) problems.push('Żądanie poza lokalną aplikację lub token w kliencie');
  });
  context.on('response', res => {
    const url = new URL(res.url());
    if (!url.pathname.startsWith('/api/')) return;
    report.http.push({url: url.pathname, status: res.status(), cache: res.headers()['cache-control']});
  });
  async function capture(name, label) {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'Poziome przewijanie na telefonie');
    for (const img of await page.locator('img').all()) await img.evaluate(image => image.decode());
    await page.screenshot({path: path.join(directory, name + '.png'), fullPage: true});
    report.kroki.push({test: label, zrzut: name + '.png'});
  }
  const cards = page.locator('.project-link');
  const home = app.url + '/';
  state.draft = {...second, _id: 'drafts.' + second._id};
  state.others = [
    {...scarf, _id: 'wersja-techniczna', _type: 'sanity.imageAsset'},
    {...scarf, _id: 'versions.wkrótce.' + scarfId},
  ];
  await page.goto(home);
  await expect(page.getByRole('status')).toContainText('Nie ma jeszcze opublikowanych prac');
  await expect(cards).toHaveCount(0);
  await capture('01-pusto', '0 publikacji: tylko szkic, wersja przyszła i inny typ');

  const draftURL = `${home}projekty/${projectSlug(second)}`;
  await page.goto(draftURL);
  await expect(page.getByRole('heading', {name: 'Nie znaleziono pracy'})).toBeVisible();
  assert.equal(report.http.at(-1).status, 404);
  state.doc = scarf;
  state.others.push({...scarf, _id: 'drafts.' + scarfId, title: 'Tytuł przed publikacją', price: 799});
  await page.getByRole('link', {name: 'Wróć do listy prac'}).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveAccessibleName('Szalik w kolorze owsa 119 zł');
  await capture('02-jedna', '1 publikacja: nie widać drugiej pracy w szkicu ani nieopublikowanej zmiany pierwszej');

  const scarfLink = await cards.first().getAttribute('href');
  await cards.first().click();
  await expect(page).toHaveURL(app.url + scarfLink);
  await expect(page.getByRole('heading', {name: scarf.title})).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-price]')).toHaveText('119 zł');
  await expect(page.locator('dd')).toHaveText(scarf.composition);
  await capture('03-szczegoly', 'Kliknięcie karty i odświeżenie jej bezpośredniego URL');
  await page.getByRole('link', {name: 'Wróć do listy prac'}).click();
  await expect(page).toHaveURL(home);
  await expect(cards).toHaveCount(1);

  state.draft = null;
  state.others.push(second);
  await page.reload();
  await expect(cards).toHaveCount(2);
  const etui = page.getByRole('link', {name: second.title, exact: true});
  await expect(etui.locator('.list-price')).toHaveCount(0);
  await expect(etui.locator('img')).toHaveAttribute('src', '/wloczka.svg');
  await capture('04-dwie', 'Zwykły reload po publikacji: 2 karty, druga bez ceny i demoOwner, obie z ilustracją');
  const secondLink = await etui.getAttribute('href');
  const direct = await context.newPage();
  await direct.goto(app.url + secondLink);
  await expect(direct.getByRole('heading', {name: second.title})).toBeVisible();
  await expect(direct.locator('.price-row')).toHaveCount(0);
  await direct.close();

  second.title = scarf.title;
  second.price = 0;
  await page.reload();
  const free = page.getByRole('link', {name: scarf.title + ' 0 zł', exact: true});
  await expect(free).toBeVisible();
  assert.notEqual(await free.getAttribute('href'), scarfLink);
  await page.goto(app.url + secondLink);
  await expect(page.getByRole('heading', {name: scarf.title})).toBeVisible();
  await expect(page.locator('[data-price]')).toHaveText('0 zł');
  report.kroki.push({test: 'Nowa karta przeglądarki; dwa identyczne tytuły; dawny URL po zmianie nazwy prowadzi do właściwej pracy; cena 0 zł odróżniona od braku ceny'});

  state.failRead = true;
  await page.getByRole('link', {name: 'Wróć do listy prac'}).click();
  await expect(page.getByRole('alert')).toContainText('Lista prac jest niedostępna');
  assert.equal(report.http.at(-1).status, 503);
  await expect(cards).toHaveCount(0);
  await capture('05-blad', 'Awaria API: komunikat błędu i możliwość ponowienia zamiast pustej listy');
  state.failRead = false;
  await page.getByRole('button', {name: 'Spróbuj ponownie'}).click();
  await expect(cards).toHaveCount(2);
  await page.setViewportSize({width: 320, height: 640});
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  const legacy = await fetch(home + 'api/product');
  assert.equal(legacy.status, 200);
  assert.deepEqual((await legacy.json()).product, await readSample());
  assert.deepEqual(problems, []);
  assert.ok(report.http.every(req => req.cache === 'no-store'));
  assert.equal(state.writes, 0);
  report.kroki.push({test: 'Ponowienie po awarii; brak poziomego przewijania przy 320 px; zgodność GET /api/product; wyłącznie żądania lokalne, bez Authorization w przeglądarce'});
  report.sha256Po = await bundleHash();
  assert.equal(report.sha256Po, report.sha256Przed);
  report.wynik = 'OK';
} finally {
  if (browser) await browser.close();
  await app.close();
  report.zamknięto = true;
  report.dataUTC = new Date().toISOString();
  report.wynik ??= 'BŁĄD';
  await writeFile(path.join(directory, 'wynik.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`${report.wynik} · ${path.join(directory, 'wynik.json')}`);
}
