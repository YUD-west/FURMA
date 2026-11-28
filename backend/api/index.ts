import app from '../src/server.js';

/**
 * Vercel Serverless Function entrypoint.
 *
 * Exports the Express application directly as recommended by Vercel for Express.js.
 * The Express app includes built-in middleware to handle x-matched-path edge rewrites.
 */
export default app;
