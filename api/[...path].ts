/**
 * Vercel catch-all function for the LUXORA Express API.
 *
 * The exported Express app owns /api/* routes. The Vite frontend remains
 * served as static output by Vercel's Vite build integration.
 */
export { default } from '../server.ts';
