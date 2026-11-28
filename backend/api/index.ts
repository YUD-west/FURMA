import app from '../src/server.js';
import type { IncomingMessage, ServerResponse } from 'http';

/**
 * Vercel Serverless Function entrypoint.
 *
 * When Vercel rewrites requests matching `/(.*)` to `/api`, Vercel edge populates
 * `x-matched-path` with the original client request path (e.g. `/health`, `/api/v1/incidents`).
 * This handler ensures `req.url` accurately reflects the client's intended route and query parameters
 * before delegating to the Express router.
 */
export default function handler(req: IncomingMessage, res: ServerResponse) {
  const matchedPath = req.headers['x-matched-path'] as string | undefined;

  if (matchedPath && matchedPath !== '/api' && matchedPath !== '/api/index') {
    const rawUrl = req.url || '';
    const queryIdx = rawUrl.indexOf('?');
    const queryString = queryIdx !== -1 ? rawUrl.substring(queryIdx) : '';
    req.url = matchedPath.includes('?') ? matchedPath : `${matchedPath}${queryString}`;
  } else if (req.url?.startsWith('/api/index')) {
    req.url = req.url.replace('/api/index', '') || '/';
  }

  return app(req, res);
}
