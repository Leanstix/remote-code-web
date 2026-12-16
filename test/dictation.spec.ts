import { test, expect, type Page } from '@playwright/test';
import { openSource } from './support';

test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) } });
const chat = { id: 'chat', deviceId: 'device', deviceName: 'Laptop', name: 'Claude Code · Fix the cart', kind: 'chat', interactive: true, provider: 'claude', dictation: 100 as number | undefined };

async function open(page: Page, source: typeof chat, answer: (message: any) => object = () => ({})) {
  const pieces: any[] = [], prepared: any[] = [], inputs: any[] = [];
  let send: (value: object) => void = () => {}, drop = () => {};
  await page.routeWebSocket('**/v1/connect', socket => {
    send = value => socket.send(JSON.stringify(value)); drop = () => void socket.close({ code: 1012 });
    socket.onMessage(raw => {
      const message = JSON.parse(String(raw));
      if (message.type === 'auth') { send({ type: 'ready', protocolVersion: 1 }); send({ type: 'sources', sources: [source] }); }
      if (message.type === 'subscribe') { send({ type: 'subscribed', deviceId: 'device', sourceId: 'chat' }); send({ type: 'screen', sourceId: 'chat', text: 'Ready' }); }
      if (message.type === 'input') { inputs.push(message); send({ type: 'result', requestId: message.requestId, ok: true }); }
      if (message.type === 'prepareDictation') { prepared.push(message); send({ type: 'result', requestId: message.requestId, ok: true, ...answer(message) }); }
      if (message.type === 'dictate') { pieces.push(message); send({ type: 'result', requestId: message.requestId, ok: true, ...(message.last ? { text: 'and the header too' } : {}), ...answer(message) }); }
    });
  });
  await page.goto('/test/controls.html'); await openSource(page, /Fix the cart/);
  return { pieces, prepared, inputs, send: (value: object) => send(value), drop: () => drop() };
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const box = (page: Page) => page.getByRole('textbox', { name: 'Message to AI session' });

test('DICTATION what was said joins what was typed and is sent only by hand', async ({ page }) => {
  const f = await open(page, chat);
  await box(page).fill('Fix the footer'); await button(page, 'Dictate').click();
  await expect(page.getByRole('timer')).toHaveText('0:03', { timeout: 10_000 });
  expect(f.pieces.length, 'it is sent while it is said').toBeGreaterThan(0);
  await button(page, 'Finish dictation').click();
  await expect(box(page)).toHaveValue('Fix the footer and the header too');
  await expect(button(page, 'Dictate')).toBeVisible(); expect(f.inputs).toHaveLength(0);
  expect(f.pieces.map(piece => piece.last)).toEqual([...Array(f.pieces.length - 1).fill(false), true]);
  expect(new Set(f.pieces.map(piece => piece.dictationId)).size).toBe(1); expect(f.pieces[0].language).toBe('en');
  const sound = Buffer.concat(f.pieces.map(piece => Buffer.from(piece.audio, 'base64')));
  expect(sound.length / 16_000).toBeGreaterThan(2.5); expect(sound.length / 16_000).toBeLessThan(6); expect(new Set(sound).size, 'the sound itself arrives').toBeGreaterThan(10);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await button(page, 'Send').click(); await expect.poll(() => f.inputs.length).toBe(1);
});

test('DICTATION cancelling writes nothing and allows another try', async ({ page }) => {
  const f = await open(page, chat); await button(page, 'Dictate').click();
  await expect(page.getByRole('timer')).toHaveText('0:01', { timeout: 10_000 }); await button(page, 'Cancel dictation').click();
  await expect(button(page, 'Dictate')).toBeVisible(); await expect(box(page)).toHaveValue(''); expect(f.pieces.some(piece => piece.last)).toBe(false);
  await button(page, 'Dictate').click(); await expect(button(page, 'Finish dictation')).toBeEnabled(); await button(page, 'Finish dictation').click();
  await expect(box(page)).toHaveValue('and the header too');
});

test('DICTATION says why it failed and when nothing was heard', async ({ page }) => {
  let reply: object = { ok: false, error: 'Your computer stopped turning speech into text. Try again.' };
  await open(page, chat, message => message.last ? reply : {});
  const say = async () => { await button(page, 'Dictate').click(); await expect(button(page, 'Finish dictation')).toBeEnabled(); await button(page, 'Finish dictation').click(); };
  await say(); await expect(page.getByRole('alert')).toContainText('stopped turning speech into text');
  reply = { text: '' }; await say(); await expect(page.getByRole('alert')).toContainText('Nothing was heard');
  await button(page, 'Dismiss').click(); await expect(page.getByRole('alert')).toHaveCount(0); await expect(box(page)).toHaveValue('');
});

test('DICTATION goes on while the connection is gone, and nothing that was said is missing', async ({ page }) => {
  const f = await open(page, chat); await box(page).fill('Fix the footer'); await button(page, 'Dictate').click(); await expect(button(page, 'Finish dictation')).toBeEnabled();
  f.drop(); await expect(page.getByText(/Connection lost, reconnecting/).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText('0:04', { timeout: 10_000 }); await expect(page.getByRole('alert')).toHaveCount(0);
  await button(page, 'Finish dictation').click(); await expect(box(page)).toHaveValue('Fix the footer and the header too', { timeout: 10_000 });
  expect([...new Set(f.pieces.map(piece => piece.part))]).toEqual([...new Set(f.pieces.map(piece => piece.part))].map((_, index) => index)); expect(f.pieces.filter(piece => piece.last)).toHaveLength(1);
  const sound = new Map(f.pieces.map(piece => [piece.part, piece.audio])); expect([...sound.values()].reduce((all, audio) => all + Buffer.from(audio, 'base64').length, 0) / 16_000).toBeGreaterThan(3.5);
});

test('DICTATION a piece the computer could not take is sent again', async ({ page }) => {
  let refused = 0;
  const f = await open(page, chat, message => message.last && refused++ < 1 ? { ok: false, text: undefined, error: 'Laptop has a weak connection and is reconnecting.', retry: true } : {});
  await button(page, 'Dictate').click(); await expect(button(page, 'Finish dictation')).toBeEnabled(); await button(page, 'Finish dictation').click();
  await expect(box(page)).toHaveValue('and the header too', { timeout: 10_000 }); const last = f.pieces.filter(piece => piece.last);
  expect(last).toHaveLength(2); expect(last[0].part).toBe(last[1].part); expect(last[0].audio).toBe(last[1].audio);
});

test('DICTATION keeps the screen on only while it listens', async ({ page }) => {
  await page.addInitScript(() => { const locks: string[] = (window as any).locks = []; Object.defineProperty(navigator, 'wakeLock', { value: { request: async (type: string) => { locks.push(type); return { release: async () => { locks.push('released'); } }; } } }); });
  await open(page, chat); const locks = () => page.evaluate(() => (window as any).locks);
  await button(page, 'Dictate').click(); await expect.poll(locks).toEqual(['screen']); await expect(button(page, 'Finish dictation')).toBeEnabled();
  await button(page, 'Finish dictation').click(); await expect.poll(locks).toEqual(['screen', 'released']);
});

test('DICTATION is set up from the app with its size said first', async ({ page }) => {
  const f = await open(page, { ...chat, dictation: 0 }); await button(page, 'Dictate').click();
  const dialog = page.getByRole('dialog', { name: 'Set up dictation' }); await expect(dialog).toContainText('Laptop turns what you say into text by itself'); await expect(dialog).toContainText('160 MB');
  expect(f.prepared).toHaveLength(0); await dialog.getByRole('button', { name: 'Download' }).click(); await expect.poll(() => f.prepared.length).toBe(1);
  f.send({ type: 'sources', sources: [{ ...chat, dictation: 37 }] }); await expect(dialog.getByRole('status')).toContainText('37%');
  f.send({ type: 'sources', sources: [{ ...chat, dictation: 100 }] }); await expect(dialog).toContainText('Dictation is ready'); await dialog.getByRole('button', { name: 'Done' }).click();
  await button(page, 'Dictate').click(); await expect(button(page, 'Finish dictation')).toBeEnabled();
});

test('DICTATION is not offered by computers that cannot do it', async ({ page }) => {
  await open(page, { ...chat, dictation: undefined }); await expect(box(page)).toBeVisible(); await expect(button(page, 'Dictate')).toHaveCount(0);
});
