// Vercel serverless entry point: runs the Express API for every /api/* request.
// The backend is compiled to backend/dist during the Vercel build (see vercel.json).
import app, { initDatabase } from '../backend/dist/app.js';

export default async function handler(req, res) {
  try {
    await initDatabase(); // runs once per cold start (schema + demo seed, idempotent)
  } catch (err) {
    console.error('Database initialization failed:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, message: 'Database unavailable' }));
    return;
  }
  return app(req, res);
}
