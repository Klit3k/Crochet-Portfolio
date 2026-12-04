import {serve} from './app.mjs';
import {sampleCatalog} from './product.mjs';
import {configuration, sanityCatalog} from './sanity.mjs';

try {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && !['--sanity', '--offline'].includes(args[0]))) {
    throw new Error('Dostępne tryby: bez opcji (Sanity) lub --offline (plik przykładowy).');
  }
  const offline = args[0] === '--offline';
  const catalog = offline ? sampleCatalog() : sanityCatalog(configuration(process.env));
  const app = await serve({
    source: offline ? 'sample' : 'sanity',
    ...catalog,
    port: 4173,
  });
  console.log(`${app.url} | ${offline ? 'lokalny plik przykładowy' : 'Sanity published'} | Ctrl+C zatrzymuje pokaz.`);
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => app.close());
} catch (error) {
  console.error(`Nie uruchomiono pokazu. ${error.message}`);
  process.exitCode = 1;
}
