import {randomUUID} from 'node:crypto';
import {api, id, type, owner} from '../server/sanity.mjs';
import {readSample, productFields} from '../server/product.mjs';

export const inspectQuery = '*[_id in [$id, $draft] || _id in path($versions)]{_id,_type,_rev,demoOwner,demoPriceTest,title,description,composition,price}';

// Jedyny zapisujący klient. Nie jest importowany przez aplikację ani przez serwer pokazu.
export async function demoDocument(config, transport) {
  const client = api(config, config.writeToken, transport);
  const datasets = await client.request('/datasets');
  if (!Array.isArray(datasets) || !datasets.some(d => d.name === config.dataset && d.aclMode === 'private')) {
    throw new Error('Nie potwierdzono prywatnego zbioru. Przerwano przed zapisem.');
  }
  const sample = await readSample();
  if (sample.price !== 119) throw new Error('Wzorzec musi mieć cenę początkową 119.');
  const run = randomUUID();
  const matches = await client.query('raw', inspectQuery, {id, draft: `drafts.${id}`, versions: `versions.*.${id}`});
  if (!Array.isArray(matches) || matches.length > 1 || (matches.length && matches[0]._id !== id)) {
    throw new Error('Znaleziono szkic, wersję lub niejednoznaczny dokument. Przerwano przed zapisem.');
  }
  async function mutate(operation) {
    const result = await client.request(`/data/mutate/${config.dataset}`, {visibility: 'sync', returnDocuments: 'true'}, {mutations: [operation]});
    const doc = result.results?.[0]?.document;
    if (doc?._id !== id || !doc._rev) throw new Error('Brak potwierdzenia rewizji po zapisie.');
    return doc;
  }

  let doc = matches[0];
  if (doc) {
    if (doc._type !== type || doc.demoOwner !== owner || doc.demoPriceTest || !doc._rev || JSON.stringify(productFields(doc)) !== JSON.stringify(sample)) {
      throw new Error('Dokument nie jest niezmienionym wzorcem tego demo. Przerwano przed zapisem.');
    }
  } else {
    doc = await mutate({create: {_id: id, _type: type, demoOwner: owner, ...sample}});
  }
  let revisionToRestore;
  return {
    async change() {
      try {
        const changed = await mutate({patch: {id, ifRevisionID: doc._rev, set: {price: 129, demoPriceTest: run}}});
        revisionToRestore = changed._rev;
      } catch (error) {
        throw new Error(`Zmiana na 129 zł niepotwierdzona. Sprawdź stan dokumentu przed ponowieniem. ${error.message}`);
      }
    },
    async restore() {
      if (!revisionToRestore) return;
      try {
        await mutate({patch: {id, ifRevisionID: revisionToRestore, set: {price: 119}, unset: ['demoPriceTest']}});
      } catch (error) {
        throw new Error(`Powrót do 119 zł niepotwierdzony. Nie ponawiaj zapisu w ciemno. ${error.message}`);
      }
      revisionToRestore = undefined;
    },
  };
}
