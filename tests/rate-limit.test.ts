import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFixedWindowLimiter } from '../src/lib/rate-limit.ts';

test('allows requests up to the configured limit', () => {
  const limiter = createFixedWindowLimiter({ maxRequests: 2, windowMs: 1_000 });
  assert.equal(limiter.check('guest-1', 100).allowed, true);
  assert.equal(limiter.check('guest-1', 200).allowed, true);
  assert.equal(limiter.check('guest-1', 300).allowed, false);
});

test('resets a key after its fixed window expires', () => {
  const limiter = createFixedWindowLimiter({ maxRequests: 1, windowMs: 100 });
  assert.equal(limiter.check('guest-1', 100).allowed, true);
  assert.equal(limiter.check('guest-1', 150).allowed, false);
  assert.equal(limiter.check('guest-1', 200).allowed, true);
});

test('keeps expired keys from permanently exhausting the key limit', () => {
  const limiter = createFixedWindowLimiter({ maxRequests: 1, windowMs: 100, maxKeys: 2 });
  limiter.check('guest-1', 100);
  limiter.check('guest-2', 100);
  assert.equal(limiter.size, 2);
  assert.equal(limiter.check('guest-3', 150).allowed, false);
  assert.equal(limiter.check('guest-3', 200).allowed, true);
  assert.equal(limiter.size, 1);
});

test('rejects invalid limiter configuration', () => {
  assert.throws(() => createFixedWindowLimiter({ maxRequests: 0, windowMs: 100 }));
  assert.throws(() => createFixedWindowLimiter({ maxRequests: 1, windowMs: 0 }));
});

test('requires a non-empty rate-limit key', () => {
  const limiter = createFixedWindowLimiter({ maxRequests: 1, windowMs: 100 });
  assert.throws(() => limiter.check(''));
});
