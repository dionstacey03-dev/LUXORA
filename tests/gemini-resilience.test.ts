import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateWithModelFallback } from '../src/lib/gemini-resilience.ts';

test('retries a transient model outage before succeeding on the same model', async () => {
  const calls: string[] = [];
  let attempt = 0;

  const result = await generateWithModelFallback(
    async (model) => {
      calls.push(model);
      attempt += 1;
      if (attempt === 1) throw { status: 503, message: 'temporarily unavailable' };
      return 'response';
    },
    ['gemini-4-hydrogen', 'gemini-3.8-flash'],
    { delayMs: 0, wait: async () => undefined },
  );

  assert.equal(result, 'response');
  assert.deepEqual(calls, ['gemini-4-hydrogen', 'gemini-4-hydrogen']);
});

test('switches to the fallback model after the primary model remains unavailable', async () => {
  const calls: string[] = [];

  const result = await generateWithModelFallback(
    async (model) => {
      calls.push(model);
      if (model === 'gemini-4-hydrogen') throw { status: 503, message: 'high demand' };
      return 'fallback response';
    },
    ['gemini-4-hydrogen', 'gemini-3.8-flash'],
    { delayMs: 0, wait: async () => undefined },
  );

  assert.equal(result, 'fallback response');
  assert.deepEqual(calls, [
    'gemini-4-hydrogen',
    'gemini-4-hydrogen',
    'gemini-3.8-flash',
  ]);
});

test('does not retry or switch models for non-transient errors', async () => {
  const calls: string[] = [];
  const invalidKey = { status: 400, message: 'invalid API key' };

  await assert.rejects(
    generateWithModelFallback(
      async (model) => {
        calls.push(model);
        throw invalidKey;
      },
      ['gemini-4-hydrogen', 'gemini-3.8-flash'],
      { delayMs: 0, wait: async () => undefined },
    ),
    (error) => error === invalidKey,
  );

  assert.deepEqual(calls, ['gemini-4-hydrogen']);
});
