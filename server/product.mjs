import {readFile} from 'node:fs/promises';

export const sampleFile = new URL('../data/szalik.json', import.meta.url);
export const scarfId = 'crochet-portfolio.demo.oat-scarf.v1';

const titleOf = doc => typeof doc.title === 'string' && doc.title.trim() ? doc.title : 'Projekt bez nazwy';
const priceOf = doc => Number.isFinite(doc.price) && doc.price >= 0 ? doc.price : null;

export const illustration = id => id === scarfId ? '/szalik.svg' : '/wloczka.svg';

// Schemat nie ma pola slug. ID zachowuje działanie linku po zmianie nazwy
// i rozróżnia prace o jednakowych tytułach.
export function projectSlug(doc) {
  const name = titleOf(doc).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, '');
  return `${name || 'projekt'}~${doc._id}`;
}

export function idFromSlug(slug) {
  return /^[a-z0-9-]+~([a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127})$/.exec(slug)?.[1];
}

export function projectSummary(doc) {
  return {slug: projectSlug(doc), title: titleOf(doc), price: priceOf(doc), image: illustration(doc._id)};
}

export function productFields(doc) {
  return {
    title: titleOf(doc),
    description: typeof doc.description === 'string' ? doc.description : '',
    composition: typeof doc.composition === 'string' ? doc.composition : '',
    price: priceOf(doc),
  };
}

export async function readSample(file = sampleFile) {
  return productFields(JSON.parse(await readFile(file, 'utf8')));
}

export function sampleCatalog(file = sampleFile) {
  return {
    readProjects: async () => [projectSummary({_id: scarfId, ...await readSample(file)})],
    readProduct: async id => id === scarfId ? readSample(file) : null,
  };
}
