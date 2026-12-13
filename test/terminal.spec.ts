import { test, expect, type Page } from '@playwright/test';
import { showKeys } from './support';

const pane = (id: string, name: string, extra = {}) => ({ id, deviceId: 'office', deviceName: 'Office', name, kind: 'terminal', interactive: true, ...extra });
async function fixture(page: Page, sources: object[] = [pane('one', 'Claude: refactor'), pane('two', 'Codex: tests')]) {
  let socket: any;
  const sent: any[] = [];
  const state = { answer: true, connections: 0 };
  const send = (value: object) => socket.send(JSON.stringify(value));
  await page.routeWebSocket('**/v1/connect', ws => {
    socket = ws; state.connections++;
    ws.onMessage(raw => {
      const message = JSON.parse(String(raw));
      sent.push(message);
      if (message.type === 'auth') { send({ type: 'ready', protocolVersion: 1, inputInterval: 0 }); send({ type: 'sources', sources }); }
      else if (message.type === 'subscribe') {
        send({ type: 'subscribed', deviceId: message.deviceId, sourceId: message.sourceId });
        send({ type: 'screen', sourceId: message.sourceId, text: `output of ${message.sourceId}` });
      } else if (state.answer) send({ type: 'result', requestId: message.requestId, ok: true });
    });
  });
  await page.goto('/test/controls.html');
  return { sent, send, state, inputs: () => sent.filter(message => message.type === 'input'), close: (code: number) => socket.close({ code }) };
}
const composer = (page: Page) => page.getByRole('textbox', { name: 'Message to terminal' });
const open = async (page: Page, name: RegExp) => {
  const back = page.getByRole('button', { name: 'Back to shared list' });
  if (await back.isVisible()) await back.click();
  await page.getByRole('button', { name }).click();
};
const sendButton = (page: Page) => page.getByRole('button', { name: 'Send ↵', exact: true });

test('TERMINAL-SESSIONS several sessions from one workstation are separate choices', async ({ page }) => {
  const f = await fixture(page);
  for (const [name, id] of [['Claude: refactor', 'one'], ['Codex: tests', 'two']]) {
    await open(page, new RegExp(name));
    await expect(page.getByLabel('Terminal output')).toHaveText(`output of ${id}`);
  }
  f.send({ type: 'screen', sourceId: 'one', text: 'background session' });
  f.send({ type: 'screen', sourceId: 'two', text: 'selected session' });
  await expect(page.getByLabel('Terminal output')).toHaveText('selected session');
});

test('TERMINAL-SEND a multiline follow-up is sent once with Enter and clears the composer', async ({ page }) => {
  const f = await fixture(page);
  await page.getByRole('button', { name: /Claude/ }).click();
  await composer(page).fill('first\nsecond ✓');
  await composer(page).press('Control+Enter');
  await expect(page.getByText('Sent.', { exact: true })).toBeVisible();
  await expect(composer(page)).toHaveValue('');
  expect(f.inputs()).toHaveLength(1);
  expect(f.inputs()[0]).toMatchObject({ text: 'first\nsecond ✓', enter: true });
});

test('TERMINAL-LIMIT the composer cannot exceed the relay text limit', async ({ page }) => {
  const f = await fixture(page);
  await page.getByRole('button', { name: /Claude/ }).click();
  await composer(page).pressSequentially('x');
  await composer(page).evaluate((element: HTMLTextAreaElement) => { element.select(); document.execCommand('insertText', false, 'y'.repeat(9000)); });
  await sendButton(page).click();
  await expect.poll(() => f.inputs().length).toBe(1);
  expect(f.inputs()[0].text.length).toBeLessThanOrEqual(8000);
});

test('TERMINAL-FAILED a refused message returns to the composer without being resent', async ({ page }) => {
  const f = await fixture(page);
  f.state.answer = false;
  await page.getByRole('button', { name: /Claude/ }).click();
  await composer(page).fill('a long answer typed on a phone');
  await sendButton(page).click();
  await expect.poll(() => f.inputs().length).toBe(1);
  await expect(composer(page)).toHaveValue('');
  f.send({ type: 'result', requestId: f.inputs()[0].requestId, ok: false, error: 'Source is busy or view only' });
  await expect(page.getByText('Source is busy or view only')).toBeVisible();
  await expect(composer(page)).toHaveValue('a long answer typed on a phone');
  expect(f.inputs()).toHaveLength(1);
  f.state.answer = true;
  await sendButton(page).click();
  await expect(composer(page)).toHaveValue('');
  expect(f.inputs()).toHaveLength(2);
});

test('TERMINAL-LOST a message in flight during a disconnect returns with a warning and is not replayed', async ({ page }) => {
  await page.clock.install();
  const f = await fixture(page);
  f.state.answer = false;
  await page.getByRole('button', { name: /Claude/ }).click();
  await composer(page).fill('uncertain answer');
  await sendButton(page).click();
  await expect.poll(() => f.inputs().length).toBe(1);
  f.close(1011);
  await expect(page.getByText(/Check the shared source before resending/)).toBeVisible();
  await expect(composer(page)).toHaveValue('uncertain answer');
  await page.clock.runFor(3000);
  await expect.poll(() => f.state.connections).toBe(2);
  await expect(sendButton(page)).toBeEnabled();
  expect(f.inputs()).toHaveLength(1);
});

test('TERMINAL-SWITCH undelivered text is not carried into another session', async ({ page }) => {
  const f = await fixture(page);
  f.state.answer = false;
  await page.getByRole('button', { name: /Claude/ }).click();
  await composer(page).fill('only for Claude');
  await sendButton(page).click();
  await expect.poll(() => f.inputs().length).toBe(1);
  await open(page, /Codex/);
  f.send({ type: 'result', requestId: f.inputs()[0].requestId, ok: false, error: 'Late failure' });
  await expect(page.getByLabel('Terminal output')).toHaveText('output of two');
  await expect(composer(page)).toHaveValue('');
});

test('TERMINAL-KEYS every navigation key reaches the selected session', async ({ page }) => {
  const f = await fixture(page);
  await page.getByRole('button', { name: /Claude/ }).click();
  await showKeys(page);
  for (const [label, key] of [...['Up', 'Down', 'Left', 'Right', 'Tab', 'Space', 'Enter', 'Escape'].map(name => [name, name]), ['Interrupt', 'C-c']]) {
    await page.getByRole('button', { name: label, exact: true }).click();
    await expect.poll(() => f.sent.at(-1)).toMatchObject({ type: 'key', key });
    await expect(page.getByRole('button', { name: label, exact: true })).toBeEnabled();
  }
});

test('TERMINAL-VIEWONLY a view-only session shows output and offers no controls', async ({ page }) => {
  await fixture(page, [pane('one', 'Read only', { interactive: false })]);
  await page.getByRole('button', { name: /Read only/ }).click();
  await expect(page.getByLabel('Terminal output')).toHaveText('output of one');
  await expect(composer(page)).toHaveCount(0);
  for (const name of ['Enter', 'Interrupt', 'Send ↵']) await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
});

test('TERMINAL-ESCAPE terminal output and titles are shown as text, never as markup', async ({ page }) => {
  const markup = '<img src=x onerror="window.compromised=true">';
  const f = await fixture(page, [pane('one', `Title ${markup}`)]);
  await page.getByRole('button', { name: /Title/ }).click();
  f.send({ type: 'screen', sourceId: 'one', text: markup });
  await expect(page.getByLabel('Terminal output')).toHaveText(markup);
  expect(await page.evaluate(() => (window as any).compromised)).toBeUndefined();
});

test('TERMINAL-CLOSED a withdrawn session returns to the list and can be reopened', async ({ page }) => {
  const f = await fixture(page);
  await page.getByRole('button', { name: /Claude/ }).click();
  f.send({ type: 'sources', sources: [] });
  f.send({ type: 'source.closed' });
  await expect(page.getByText('The shared source closed.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Nothing shared yet' })).toBeVisible();
  f.send({ type: 'sources', sources: [pane('one', 'Claude: refactor')] });
  await page.getByRole('button', { name: /Claude/ }).click();
  await expect(page.getByLabel('Terminal output')).toHaveText('output of one');
});
