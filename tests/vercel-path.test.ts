import assert from 'node:assert/strict';
import test from 'node:test';
import { restoreVercelSplatPath } from '../src/server/vercel-path.ts';

test('restores a nested Express API path from a Vercel splat rewrite', () => {
  assert.equal(
    restoreVercelSplatPath('/api/[...path]?path=data/bootstrap&preview=1', 'data/bootstrap'),
    '/api/data/bootstrap?preview=1',
  );
});

test('preserves a normal API URL when no splat rewrite was applied', () => {
  assert.equal(
    restoreVercelSplatPath('/api/profile?include=preferences', undefined),
    '/api/profile?include=preferences',
  );
});
