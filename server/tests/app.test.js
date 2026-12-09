import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../src/app.js';

function startTestServer() {
  const app = createApp();
  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('GET /api/health returns ok', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
  } finally {
    server.close();
  }
});

test('Protected officer and admin endpoints reject unauthenticated requests', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const officerRes = await fetch(`${baseUrl}/api/officer/plots`);
    assert.equal(officerRes.status, 401);

    const farmersRes = await fetch(`${baseUrl}/api/officer/farmers`);
    assert.equal(farmersRes.status, 401);

    const addPlotRes = await fetch(
      `${baseUrl}/api/officer/farmers/00000000-0000-0000-0000-000000000000/plots`,
      { method: 'POST' }
    );
    assert.equal(addPlotRes.status, 401);

    const adminRes = await fetch(`${baseUrl}/api/admin/officers`);
    assert.equal(adminRes.status, 401);
  } finally {
    server.close();
  }
});
