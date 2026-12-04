// Tylko ng serve: anonimowy odczyt z localhost bez dodatkowego originu CORS.
const {projectId, dataset} = require('../sanity-project.json');

module.exports = {
  [`/v2025-02-19/data/query/${dataset}`]: {
    target: `https://${projectId}.api.sanity.io`,
    changeOrigin: true,
    configure(proxy) {
      proxy.on('proxyReq', outgoing => {
        for (const header of ['origin', 'authorization', 'cookie']) outgoing.removeHeader(header);
      });
    },
  },
};
