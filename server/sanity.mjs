import {productFields, projectSummary, scarfId} from './product.mjs';

export const id = scarfId;
export const type = 'crochetPortfolioDemo';
export const owner = 'crochet-portfolio/oat-scarf/demo-v1';
const publishedQuery = '*[_type == $type && _id == $id][0]{title,description,composition,price}';
const listQuery = '*[_type == $type] | order(_createdAt asc, _id asc){_id,title,price}';

export function configuration(env, writing = false) {
  const {SANITY_PROJECT_ID: projectId, SANITY_DATASET: dataset, SANITY_READ_TOKEN: readToken, SANITY_WRITE_TOKEN: writeToken} = env;
  const validToken = value => typeof value === 'string' && /^[\x21-\x7e]+$/.test(value);
  if (typeof projectId !== 'string' || !/^[a-z0-9]{1,63}$/.test(projectId) || typeof dataset !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(dataset) || !validToken(readToken) || (writing && !validToken(writeToken))) {
    throw new Error(`Brak poprawnej konfiguracji: SANITY_PROJECT_ID, SANITY_DATASET, SANITY_READ_TOKEN${writing ? ', SANITY_WRITE_TOKEN' : ''}.`);
  }
  return {origin: `https://${projectId}.api.sanity.io`, dataset, readToken, ...(writing ? {writeToken} : {})};
}

export function api(config, token, transport = fetch) {
  const base = `${config.origin}/v2025-02-19`;
  async function request(path, query, body) {
    const url = new URL(base + path);
    url.search = new URLSearchParams(query);
    const options = {
      method: body ? 'POST' : 'GET',
      headers: {Authorization: `Bearer ${token}`, ...(body && {'Content-Type': 'application/json'})},
      body: body && JSON.stringify(body),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000),
    };
    let response;
    try { response = await transport(url, options); }
    catch { throw new Error('Nie udało się potwierdzić odpowiedzi Sanity.'); }
    if (!response.ok) throw new Error(`Sanity: HTTP ${response.status}.`);
    try { return await response.json(); }
    catch { throw new Error('Sanity zwróciło niepoprawną odpowiedź JSON.'); }
  }
  async function query(perspective, groq, params) {
    const bindings = Object.fromEntries(Object.entries(params).map(([key, value]) => [`$${key}`, JSON.stringify(value)]));
    const data = await request(`/data/query/${config.dataset}`, {perspective, query: groq, ...bindings});
    return data.result;
  }
  return {request, query};
}

export function sanityCatalog(config, transport) {
  const reader = api(config, config.readToken, transport);
  return {
    async readProjects() {
      const docs = await reader.query('published', listQuery, {type});
      return docs.map(projectSummary);
    },
    async readProduct(id) {
      const doc = await reader.query('published', publishedQuery, {id, type});
      return doc === null ? null : productFields(doc);
    },
  };
}
