import { test, expect, type Page } from '@playwright/test';
import { openSource, showKeys, status } from './support';

const source = { id: 'pane', deviceId: 'office', deviceName: 'Office', name: 'Assistant', kind: 'terminal', interactive: true };
async function fixture(page: Page, options: { heartbeat?: boolean; ready?: boolean } = {}) {
  await page.clock.install();
  const state = { connections: 0, answer: true, ready: options.ready ?? true, sent: [] as any[] };
  await page.routeWebSocket('**/v1/connect', socket => {
    state.connections++;
    socket.onMessage(raw => {
      const message = JSON.parse(String(raw));
      state.sent.push(message);
      const reply = (value: object) => socket.send(JSON.stringify(value));
      if (message.type === 'auth' && state.ready) {
        reply({ type: 'ready', protocolVersion: 1, ...(options.heartbeat === undefined ? {} : { heartbeat: options.heartbeat }) });
        reply({ type: 'sources', sources: [source] });
      }
      if (!state.answer) return;
      if (message.type === 'subscribe') { reply({ type: 'subscribed', deviceId: 'office', sourceId: 'pane' }); reply({ type: 'screen', sourceId: 'pane', text: `Screen ${state.connections}` }); }
      if (message.type === 'ping') reply({ type: 'pong' });
    });
  });
  await page.goto('/test/controls.html');
  return state;
}
const pings = (state: { sent: any[] }) => state.sent.filter(message => message.type === 'ping').length;

test('WEB-HEARTBEAT answered pings keep one live connection', async ({ page }) => {
  const state = await fixture(page, { heartbeat: true });
  await openSource(page, /Assistant/);
  await expect(page.getByText('Screen 1')).toBeVisible();
  for (let count = 1; count <= 4; count++) { await page.clock.runFor(15_000); await expect.poll(() => pings(state)).toBe(count); }
  expect(state.connections).toBe(1);
  await expect(status(page, 'Live')).toBeVisible();
});

test('WEB-DEADLINK a silent connection is replaced, keeps what was last seen, and resubscribes without replaying input', async ({ page }) => {
  const state = await fixture(page, { heartbeat: true });
  await openSource(page, /Assistant/);
  await expect(page.getByText('Screen 1')).toBeVisible();
  await showKeys(page);
  state.answer = false;
  await page.getByRole('button', { name: 'Enter', exact: true }).click();
  await page.clock.runFor(15_000);
  await expect.poll(() => pings(state)).toBe(1);
  // A weak network may be silent for a while, and only a dead one for this long.
  await page.clock.runFor(30_000);
  await expect.poll(() => pings(state)).toBe(3);
  expect(state.connections).toBe(1);
  await page.clock.runFor(15_000);
  await expect(status(page, /Connection lost, reconnecting/)).toBeVisible();
  await expect(page.getByText('Screen 1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enter', exact: true })).toHaveCount(0);
  state.answer = true;
  await page.clock.runFor(3000);
  await expect(page.getByText('Screen 2')).toBeVisible();
  expect(state.connections).toBe(2);
  expect(state.sent.filter(message => message.type === 'key')).toHaveLength(1);
});

for (const heartbeat of [undefined, false]) {
  test(`WEB-HEARTBEAT relay with heartbeat ${heartbeat} is never pinged`, async ({ page }) => {
    const state = await fixture(page, { heartbeat });
    await expect(page.getByText('Connected', { exact: true })).toBeVisible();
    await page.clock.runFor(120_000);
    expect(pings(state)).toBe(0);
    expect(state.connections).toBe(1);
  });
}

test('WEB-HANDSHAKE a relay that never becomes ready is retried', async ({ page }) => {
  const state = await fixture(page, { ready: false });
  await expect.poll(() => state.sent.length).toBe(1);
  await page.clock.runFor(44_000);
  expect(state.connections).toBe(1);
  await page.clock.runFor(1000);
  await expect(status(page, /Connection lost, reconnecting/)).toBeVisible();
  state.ready = true;
  await page.clock.runFor(3000);
  await expect(page.getByText('Connected', { exact: true })).toBeVisible();
  expect(state.connections).toBe(2);
});
