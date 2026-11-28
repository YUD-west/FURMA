let app;
try {
  app = require('../dist/server.js').default || require('../dist/server.js');
} catch (e) {
  try {
    app = require('../src/server.js').default || require('../src/server.js');
  } catch (e2) {
    console.error('Failed to load server app:', e2);
  }
}

module.exports = function handler(req, res) {
  const matchedPath = req.headers['x-matched-path'];
  if (matchedPath && matchedPath !== '/api' && matchedPath !== '/api/index') {
    const rawUrl = req.url || '';
    const queryIdx = rawUrl.indexOf('?');
    const queryString = queryIdx !== -1 ? rawUrl.substring(queryIdx) : '';
    req.url = matchedPath.includes('?') ? matchedPath : `${matchedPath}${queryString}`;
  } else if (req.url && req.url.startsWith('/api/index')) {
    req.url = req.url.replace('/api/index', '') || '/';
  }
  return app(req, res);
};

module.exports.default = module.exports;
