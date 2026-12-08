import type { Request, Response } from 'express';
import app from '../server.ts';
import { restoreVercelSplatPath } from '../src/server/vercel-path.ts';

/**
 * Vercel's splat rewrite exposes the matched path as the path query value.
 * Restore the original /api/... URL before handing the request to Express.
 */
export default function handler(req: Request, res: Response) {
  const rawPath = req.query.path;
  const splatPath = typeof rawPath === 'string'
    ? rawPath
    : Array.isArray(rawPath) && rawPath.every((part) => typeof part === 'string')
      ? rawPath as string[]
      : undefined;
  req.url = restoreVercelSplatPath(req.url || req.originalUrl, splatPath);
  app(req, res);
}
