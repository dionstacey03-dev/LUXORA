import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidReservationDateTime } from '../src/server/validation.ts';

test('accepts valid reservation dates and 24-hour times', () => {
  assert.equal(isValidReservationDateTime('2026-12-20', '19:30'), true);
  assert.equal(isValidReservationDateTime('2024-02-29', '00:00'), true);
});

test('rejects malformed and impossible calendar dates', () => {
  assert.equal(isValidReservationDateTime('2026-2-20', '19:30'), false);
  assert.equal(isValidReservationDateTime('2026-02-29', '19:30'), false);
  assert.equal(isValidReservationDateTime('2026-13-01', '19:30'), false);
});

test('rejects malformed and out-of-range reservation times', () => {
  assert.equal(isValidReservationDateTime('2026-12-20', '24:00'), false);
  assert.equal(isValidReservationDateTime('2026-12-20', '19:60'), false);
  assert.equal(isValidReservationDateTime('2026-12-20', '9:30'), false);
});
