import { test, expect, type Page } from '@playwright/test';
import { changes, mark } from '../src/changes';
import { openSource, status } from './support';

const chat = { id: 'chat', deviceId: 'device', deviceName: 'Laptop', name: 'Claude Code · Fix the cart', kind: 'chat', interactive: true, provider: 'claude' };
const shown = (...said: string[]) => JSON.stringify({ type: 'screen', sourceId: 'chat', text: said.join('\n'), messages: said.map(text => ({ who: 'assistant', text })) });
const long = 'The cart now keeps its items when the page is loaded again, which the tests prove.';

async function open(page: Page) {
  const state = { subscribed: [] as any[], inputs: [] as any[], connections: 0, online: true, kept: false, raw: (_: string) => {}, drop: () => {} };
  await page.routeWebSocket('**/v1/connect', socket => {
    state.connections++;
    const send = (value: object) => socket.send(JSON.stringify(value));
    state.raw = text => socket.send(text); state.drop = () => void socket.close({ code: 1012 });
    socket.onMessage(raw => {
      const message = JSON.parse(String(raw));
      if (message.type === 'auth') { if (!state.online) { void socket.close({ code: 1012 }); return; } send({ type: 'ready', protocolVersion: 1 }); send({ type: 'sources', sources: [chat] }); if (state.kept) send({ type: 'sources', sources: [{ ...chat, status: 'working' }] }); }
      if (message.type === 'subscribe') { state.subscribed.push(message); send({ type: 'subscribed', deviceId: 'device', sourceId: 'chat', ...(state.kept ? { kept: true } : {}) }); }
      if (message.type === 'input') state.inputs.push(message);
    });
  });
  await page.goto('/test/controls.html'); await openSource(page, /Fix the cart/); await expect.poll(() => state.subscribed.length).toBe(1);
  return { state, change: (before: string, after: string) => state.raw(JSON.stringify({ type: 'screen.changes', sourceId: 'chat', steps: changes(before, after) })),
    box: page.getByRole('textbox', { name: 'Message to AI session' }), send: page.getByRole('button', { name: 'Send', exact: true }) };
}

test('WEB-WEAK what is new is added to what is already there', async ({ page }) => {
  const f = await open(page), first = shown(long), second = shown(long, 'The tests pass 🎉'), third = shown(long, 'The tests pass 🎉', 'Pushed.');
  expect(f.state.subscribed[0]).toEqual({ type: 'subscribe', deviceId: 'device', sourceId: 'chat', changes: true });
  f.state.raw(first); f.change(first, second); f.change(second, third);
  await expect(page.getByText(long)).toBeVisible(); await expect(page.getByText('The tests pass 🎉')).toBeVisible(); await expect(page.getByText('Pushed.')).toBeVisible();
});

test('WEB-WEAK after a lost connection everything stays readable and only what is new is asked for', async ({ page }) => {
  const f = await open(page), first = shown(long); f.state.raw(first); await expect(page.getByText(long)).toBeVisible(); await f.box.fill('Now the footer');
  f.state.online = false; f.state.drop(); await expect(status(page, /Connection lost, reconnecting/)).toBeVisible();
  await expect(page.getByText(long)).toBeVisible(); await expect(f.box).toBeEditable(); await f.box.fill('Now the footer too'); await expect(f.send).toBeDisabled();
  f.state.online = f.state.kept = true; await expect.poll(() => f.state.subscribed.length, { timeout: 10_000 }).toBe(2); expect(f.state.subscribed[1].holds).toBe(mark(first));
  await page.waitForTimeout(300); expect(f.state.subscribed, 'the list changed before the answer, and one answer is enough').toHaveLength(2);
  f.change(first, shown(long, 'Written while you were gone')); await expect(page.getByText('Written while you were gone')).toBeVisible();
  await expect(f.box).toHaveValue('Now the footer too'); await expect(f.send).toBeEnabled(); expect(f.state.inputs).toHaveLength(0);
});

test('WEB-WEAK changes that belong to another screen are never shown', async ({ page }) => {
  const f = await open(page); f.state.raw(shown(long)); await expect(page.getByText(long)).toBeVisible();
  f.state.raw(JSON.stringify({ type: 'screen.changes', sourceId: 'chat', steps: ['Wrong', [0, 100_000]] }));
  await expect.poll(() => f.state.subscribed.length, 'all of it is asked for').toBe(2); expect(f.state.subscribed[1].holds).toBeUndefined();
  f.state.raw(shown(long, 'Right again')); await expect(page.getByText('Right again')).toBeVisible(); await expect(page.getByText('Wrong')).toHaveCount(0); expect(f.state.connections).toBe(1);
});

test('WEB-WEAK a computer that lost its connection is said to be coming back, and nothing is sent to it', async ({ page }) => {
  const f = await open(page); f.state.raw(shown(long)); await f.box.fill('Go on');
  f.state.raw(JSON.stringify({ type: 'sources', sources: [{ ...chat, away: true }] }));
  await expect(page.getByText('Laptop is reconnecting').filter({ visible: true }).first()).toBeVisible(); await expect(page.getByText(long)).toBeVisible(); await expect(f.send).toBeDisabled(); await expect(f.box).toBeEditable();
  f.state.raw(JSON.stringify({ type: 'sources', sources: [chat] })); await expect(page.getByText('Laptop is reconnecting')).toHaveCount(0); await expect(f.send).toBeEnabled();
});

test('WEB-WEAK the newest stays in view while the rest of a long conversation arrives, until the reader moves up', async ({ page }) => {
  const f = await open(page), all = Array.from({ length: 80 }, (_, at) => `Message ${at + 1} of a long conversation, with a few more words in it.`), log = page.getByRole('log');
  const off = () => log.evaluate(element => Math.round(element.scrollHeight - element.scrollTop - element.clientHeight));
  let before = shown(...all.slice(-2)); f.state.raw(before);
  // Faster than a screen is drawn, as on a connection that got better.
  for (const from of [60, 40, 79, 20, 0]) { const after = shown(...all.slice(from)); f.change(before, after); before = after; await page.waitForTimeout(from === 79 ? 0 : 12); }
  await expect(log.getByText('Message 1 of')).toBeAttached(); await expect.poll(off).toBeLessThan(5);
  // The view has just moved to the end, and more arrives before the page hears of it.
  await log.evaluate(element => { element.scrollTop -= 1; const more = document.createElement('div'); more.style.height = '2000px'; more.id = 'more'; element.firstElementChild!.append(more); });
  await page.waitForTimeout(200); expect(await off()).toBeLessThan(5); await log.evaluate(() => document.getElementById('more')!.remove()); await page.waitForTimeout(200);
  await log.evaluate(element => { element.scrollTop = 300; }); await page.waitForTimeout(100);
  f.change(before, shown(...all, 'One more')); await expect(log.getByText('One more')).toBeAttached(); await page.waitForTimeout(200); expect(await log.evaluate(element => element.scrollTop), 'whoever reads further up is left alone').toBe(300);
  await log.evaluate(element => { element.scrollTop = element.scrollHeight; }); await page.waitForTimeout(100); f.state.raw(shown(...all, 'One more', 'And another')); await expect(log.getByText('And another')).toBeInViewport();
});
