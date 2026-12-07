import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';

let server: Server;
let baseUrl: string;

before(async () => {
  // Prevent the local Vite/Express listener from starting when imported by tests.
  process.env.VERCEL = '1';
  const { default: app } = await import('../server.ts');

  server = createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Test server did not bind to a TCP port.');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('health endpoint responds from the exported Express app', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: 'ok',
    service: 'luxora-dining',
  });
});

test('order calculator rejects an empty order', async () => {
  const response = await fetch(`${baseUrl}/api/orders/calculate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items: [] }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'Order must contain between 1 and 30 line items.',
  });
});

test('order calculator rejects unknown menu items', async () => {
  const response = await fetch(`${baseUrl}/api/orders/calculate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items: [{ dishId: 'forged-menu-item', quantity: 1 }] }),
  });

  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /unavailable/i);
});

test('order calculator rejects quantities outside the allowed range', async () => {
  const response = await fetch(`${baseUrl}/api/orders/calculate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items: [{ dishId: 'sri-lamprais', quantity: 0 }] }),
  });

  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /quantity/i);
});

test('order calculator derives prices from the canonical menu, not client prices', async () => {
  const response = await fetch(`${baseUrl}/api/orders/calculate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      items: [{ dishId: 'sri-lamprais', quantity: 1, unitPriceLkr: 1, lineTotalLkr: 1 }],
    }),
  });

  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.items[0].unitPriceLkr, 4650);
  assert.equal(result.items[0].lineTotalLkr, 4650);
  assert.equal(result.subtotalLkr, 4650);
  assert.equal(result.serviceChargeLkr, 465);
  assert.equal(result.taxLkr, 512);
  assert.equal(result.totalLkr, 5627);
});
