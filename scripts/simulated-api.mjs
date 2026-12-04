import assert from 'node:assert/strict';
import {id, type} from '../server/sanity.mjs';

// Transport w pamięci, tylko do testów. Nawet przy awarii nic nie wysyła do sieci.
export function simulatedApi() {
  const config = {origin: 'https://test.api.sanity.io', dataset: 'test-demo', readToken: 'test-read', writeToken: 'test-write'};
  const state = {doc: null, acl: 'private', draft: null, others: [], failRead: false, reads: 0, writes: 0};
  let version = 0;
  const transport = async (url, options) => {
    assert.equal(url.origin, config.origin);
    assert.equal(options.cache, 'no-store');
    assert.equal(options.redirect, 'error');
    const param = url.searchParams;
    const json = (body, status = 200) => Response.json(body, {status});
    const reader = options.headers.Authorization === 'Bearer test-read';
    if (!reader) assert.equal(options.headers.Authorization, 'Bearer test-write');
    switch (url.pathname) {
      case '/v2025-02-19/datasets':
        assert.ok(!reader);
        return json([{name: config.dataset, aclMode: state.acl}]);
      case '/v2025-02-19/data/query/test-demo': {
        if (reader) {
          assert.equal(options.method, 'GET');
          assert.equal(param.get('perspective'), 'published');
          assert.equal(JSON.parse(param.get('$type')), type);
          const query = param.get('query');
          const docs = [state.doc, state.draft, ...state.others].filter(doc =>
            doc?._type === type && !doc._id.startsWith('drafts.') && !doc._id.startsWith('versions.'));
          state.reads++;
          if (state.failRead) return json({}, 503);
          if (param.has('$id')) {
            assert.equal(query, '*[_type == $type && _id == $id][0]{title,description,composition,price}');
            const doc = docs.find(doc => doc._id === JSON.parse(param.get('$id')));
            return json({result: doc ?? null});
          }
          assert.equal(query, '*[_type == $type] | order(_createdAt asc, _id asc){_id,title,price}');
          return json({result: docs.map(({_id, title, price}) => ({_id, title, price}))});
        }
        assert.equal(JSON.parse(param.get('$id')), id);
        assert.equal(param.get('perspective'), 'raw');
        assert.equal(JSON.parse(param.get('$draft')), `drafts.${id}`);
        assert.equal(JSON.parse(param.get('$versions')), `versions.*.${id}`);
        return json({result: [state.doc, state.draft].filter(Boolean)});
      }
      case '/v2025-02-19/data/mutate/test-demo': {
        assert.ok(!reader);
        assert.equal(options.method, 'POST');
        assert.equal(param.get('visibility'), 'sync');
        assert.equal(param.get('returnDocuments'), 'true');
        const {mutations} = JSON.parse(options.body);
        assert.equal(mutations.length, 1);
        const op = mutations[0];
        if (op.create) {
          assert.equal(op.create._id, id);
          if (state.doc) return json({}, 409);
          state.doc = op.create;
        } else {
          assert.equal(op.patch.id, id);
          if (!op.patch.ifRevisionID || op.patch.ifRevisionID !== state.doc?._rev) return json({}, 409);
          Object.assign(state.doc, op.patch.set);
          for (const key of op.patch.unset ?? []) delete state.doc[key];
        }
        state.doc._rev = `revision-${++version}`;
        state.writes++;
        return json({results: [{id, document: state.doc}]});
      }
      default: throw new Error('Nieoczekiwana ścieżka w symulacji.');
    }
  };
  return {state, config, transport};
}
