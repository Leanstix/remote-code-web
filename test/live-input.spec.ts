import { test, expect, type Page } from '@playwright/test';
import { readKey } from '../src/keyboard';
import { FIT, MAX_SCALE, pictureSize, settle, toPicture, zoomAt } from '../src/viewport';

// A 16 by 9 grey JPEG, so the picture has the proportions of a real screen.
const picture = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAFA3PEY8MlBGQUZaVVBfeMiCeG5uePWvuZHI////////////////////////////////////////////////////2wBDAVVaWnhpeOuCguv/////////////////////////////////////////////////////////////////////////wAARCAAJABADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCrRRRQB//Z';
const sources = [{ id: 'window', deviceId: 'office', deviceName: 'Office', name: 'Editor', kind: 'window', interactive: true, keepUnlocked: false },
  { id: 'pane', deviceId: 'office', deviceName: 'Office', name: 'Claude', kind: 'terminal', interactive: true }];
async function fixture(page: Page, name: 'Editor' | 'Claude' = 'Editor', output = 'Proceed?', inputInterval: number | null = 0) {
  let socket: any;
  const sent: any[] = [], state = { answer: true };
  const send = (value: object) => socket.send(JSON.stringify(value));
  await page.routeWebSocket('**/v1/connect', ws => { socket = ws; ws.onMessage(raw => {
    const message = JSON.parse(String(raw));
    if (message.type === 'auth') { send({ type: 'ready', protocolVersion: 1, ...(inputInterval === null ? {} : { inputInterval }) }); send({ type: 'sources', sources }); }
    else if (message.type === 'subscribe') {
      send({ type: 'subscribed', deviceId: 'office', sourceId: message.sourceId });
      send(message.sourceId === 'window' ? { type: 'frame', sourceId: 'window', frameId: 3, width: 1440, height: 810, jpeg: picture } : { type: 'screen', sourceId: 'pane', text: output });
    } else { sent.push(message); if (state.answer) send({ type: 'result', requestId: message.requestId, ok: true }); }
  }); });
  await page.goto('/test/controls.html');
  await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
  if (name === 'Editor') await expect(image(page)).toBeVisible(); else await expect(page.getByLabel('Terminal output')).toContainText(output.slice(-8));
  return { sent, send, state, settle: (ok = true, error?: string) => send({ type: 'result', requestId: sent.at(-1).requestId, ok, error }) };
}
const image = (page: Page) => page.getByRole('img', { name: 'Shared application window' });
const brief = ({ requestId, ...message }: any) => message;

test('LIVE-WINDOW clicking the window then typing sends the click, text and keys in order', async ({ page }) => {
  const f = await fixture(page);
  await image(page).click();
  await page.keyboard.type('Hi @you');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Control+s');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('Enter');
  await expect.poll(() => f.sent.at(-1)?.key).toBe('Enter');
  expect(f.sent[0]).toMatchObject({ type: 'pointer', button: 'left' });
  const inputs = f.sent.filter(message => message.type === 'input');
  expect(inputs.map(message => message.text).join('')).toBe('Hi @you');
  expect(inputs.every(message => message.enter === false)).toBe(true);
  expect(f.sent.slice(-4).map(brief)).toEqual([{ type: 'key', key: 'Backspace', modifiers: [] }, { type: 'key', key: 'S', modifiers: ['Primary'] },
    { type: 'key', key: 'Left', modifiers: ['Shift'] }, { type: 'key', key: 'Enter', modifiers: [] }]);
});

test('LIVE-ORDER typing while an action is in flight is joined and waits its turn', async ({ page }) => {
  const f = await fixture(page); f.state.answer = false;
  await image(page).click();
  await page.keyboard.type('hello');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  expect(f.sent).toHaveLength(1);
  f.settle(); await expect.poll(() => f.sent.length).toBe(2);
  expect(f.sent[1]).toMatchObject({ type: 'input', text: 'hello', enter: false });
  f.settle(); await expect.poll(() => f.sent.length).toBe(3);
  expect(f.sent[2]).toMatchObject({ type: 'key', key: 'Enter' });
});

for (const [name, interval] of [['the interval the relay asks for', 400], ['a safe interval with older relays', null]] as const) {
  test(`LIVE-PACE fast typing is joined, using ${name}`, async ({ page }) => {
    const f = await fixture(page, 'Editor', '', interval);
    const at: number[] = [], push = f.sent.push.bind(f.sent);
    f.sent.push = (...items) => { at.push(Date.now()); return push(...items); };
    await image(page).click();
    await page.keyboard.type('the quick brown fox jumps over the lazy dog', { delay: 20 });
    await expect.poll(() => f.sent.map(message => message.text ?? '').join('')).toBe('the quick brown fox jumps over the lazy dog');
    expect(f.sent.length).toBeLessThan(15);
    // Allow for delivery jitter between the page and this process.
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThan((interval ?? 200) * 0.7);
  });
}

test('LIVE-FAILURE a refused click drops the typing meant for it and says why', async ({ page }) => {
  const f = await fixture(page); f.state.answer = false;
  await image(page).click(); await page.keyboard.type('rm -rf'); await page.keyboard.press('Enter');
  f.settle(false, 'The window is behind another window');
  await expect(page.getByText('The window is behind another window')).toBeVisible();
  await page.waitForTimeout(100);
  expect(f.sent).toHaveLength(1);
});

test('LIVE-REPEAT a held key stops soon after release on a slow link', async ({ page }) => {
  const f = await fixture(page); f.state.answer = false;
  await image(page).click();
  for (let index = 0; index < 40; index++) await page.keyboard.down('Backspace');
  await page.keyboard.up('Backspace');
  f.state.answer = true; f.settle();
  await page.waitForTimeout(200);
  expect(f.sent.filter(message => message.type === 'key').length).toBeLessThanOrEqual(3);
});

test('LIVE-LEAVE Shift+Escape stops typing into the window, and its own buttons never type', async ({ page }) => {
  const f = await fixture(page);
  await image(page).click(); await expect.poll(() => f.sent.length).toBe(1);
  await page.keyboard.press('Shift+Escape'); await page.keyboard.type('private');
  await page.getByRole('button', { name: 'Zoom in' }).focus(); await page.keyboard.press('Enter'); await page.keyboard.press('x');
  await page.waitForTimeout(100);
  expect(f.sent).toHaveLength(1);
  await expect(page.getByText('150%')).toBeVisible();
});

test('LIVE-TERMINAL keys go straight to a terminal, and copying selected output does not interrupt it', async ({ page }) => {
  const f = await fixture(page, 'Claude');
  const output = page.getByLabel('Terminal output');
  await output.focus(); await page.keyboard.type('y'); await page.keyboard.press('Enter');
  await expect.poll(() => f.sent.map(brief)).toEqual([{ type: 'input', text: 'y', enter: false }, { type: 'key', key: 'Enter', modifiers: [] }]);
  await output.evaluate(element => getSelection()!.selectAllChildren(element)); await page.keyboard.press('Control+c');
  await page.waitForTimeout(100); expect(f.sent).toHaveLength(2);
  await page.evaluate(() => getSelection()!.removeAllRanges()); await page.keyboard.press('Control+c');
  await expect.poll(() => f.sent.at(-1)).toMatchObject({ key: 'C', modifiers: ['Primary'] });
});

test('LIVE-FOCUS the message box keeps focus after sending so the next message can follow', async ({ page }) => {
  const f = await fixture(page);
  await image(page).click();
  await expect(page.getByRole('img', { name: 'Selected typing spot' })).toBeVisible();
  f.state.answer = false;
  const box = page.getByRole('textbox', { name: 'Text for application' });
  await box.fill('first'); await box.press('Control+Enter');
  await expect(box).toHaveValue(''); await expect(box).toBeFocused();
  await page.keyboard.type('second'); await expect(box).toHaveValue('second');
  await box.press('Control+Enter'); await expect(box).toHaveValue('second'); // Still waiting, so nothing is lost.
  f.settle(); await expect(page.getByText('Sent.', { exact: true })).toBeVisible();
  await box.press('Control+Enter'); await expect.poll(() => f.sent.filter(message => message.type === 'input').map(message => message.text)).toEqual(['first', 'second']);
});

test('WINDOW-SEND waits for the latest selection and keeps the draft if the click fails', async ({ page, isMobile }) => {
  const f = await fixture(page); f.state.answer = false;
  const box = page.getByRole('textbox', { name: 'Text for application' });
  const send = page.getByRole('button', { name: 'Send', exact: true });
  const location = page.getByRole('img', { name: 'Selected typing spot' });
  const choose = (x: number) => isMobile ? image(page).tap({ position: { x, y: 60 } }) : image(page).click({ position: { x, y: 60 } });

  await box.fill('For the selected field');
  await box.press('Control+Enter');
  await expect(send).toBeDisabled();
  expect(f.sent).toHaveLength(0);
  await choose(45);
  await expect.poll(() => f.sent.length).toBe(1);
  await choose(150);
  f.settle();
  await expect.poll(() => f.sent.length).toBe(2);
  expect(f.sent[1].x).toBeGreaterThan(f.sent[0].x);
  await expect(location).toHaveCount(0);
  await expect(send).toBeDisabled();

  f.settle(false, 'Window focus changed');
  await expect(page.getByText('Window focus changed')).toBeVisible();
  await expect(box).toHaveValue('For the selected field');
  await expect(send).toBeDisabled();
  await choose(150);
  await expect.poll(() => f.sent.length).toBe(3);
  f.settle();
  await expect(location).toBeVisible();
  await send.click();
  await expect.poll(() => f.sent.at(-1)).toMatchObject({ type: 'input', text: 'For the selected field', enter: false });
});

test('LIVE-ENTER Enter sends with a keyboard and starts a new line on a phone', async ({ page, isMobile }) => {
  const f = await fixture(page, 'Claude');
  const box = page.getByRole('textbox', { name: 'Message to terminal' });
  await box.fill('one'); await box.press('Shift+Enter'); await box.pressSequentially('two'); await box.press('Enter');
  if (isMobile) { await expect(box).toHaveValue('one\ntwo\n'); expect(f.sent).toHaveLength(0); }
  else await expect.poll(() => f.sent.at(-1)?.text).toBe('one\ntwo');
});

test('TERMINAL-FOLLOW newest output stays in view until the reader scrolls up', async ({ page }) => {
  const lines = (count: number) => Array.from({ length: count }, (_, index) => `line ${index + 1}`).join('\n');
  const f = await fixture(page, 'Claude', lines(200));
  const output = page.getByLabel('Terminal output');
  const gap = () => output.evaluate(element => element.scrollHeight - element.scrollTop - element.clientHeight);
  await expect.poll(gap).toBeLessThan(2);
  f.send({ type: 'screen', sourceId: 'pane', text: lines(260) }); await expect(output).toContainText('line 260'); await expect.poll(gap).toBeLessThan(2);
  await output.evaluate(element => { element.scrollTop = 0; }); await page.waitForTimeout(50);
  f.send({ type: 'screen', sourceId: 'pane', text: lines(300) }); await expect(output).toContainText('line 300');
  expect(await output.evaluate(element => element.scrollTop)).toBe(0);
});

test('UNLOCKED the switch asks the computer, shows its answer and can be undone', async ({ page }) => {
  const f = await fixture(page); f.state.answer = false;
  const toggle = page.getByRole('button', { name: 'Keep computer unlocked' });
  const answer = async (on: boolean) => {
    await expect.poll(() => f.sent.at(-1)).toMatchObject({ type: 'keepUnlocked', on });
    await expect(toggle, 'shown only once the computer agreed').toHaveAttribute('aria-pressed', String(!on));
    f.send({ type: 'sources', sources: [{ ...sources[0], keepUnlocked: on }, sources[1]] }); f.settle();
    await expect(toggle).toHaveAttribute('aria-pressed', String(on));
  };
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click(); await answer(true);
  await expect(page.getByText(/Anyone at it can use it/)).toBeVisible(); await expect(page.getByText('Live · Stays unlocked')).toBeVisible();
  await toggle.click(); await answer(false);
  await expect(page.getByText('Your computer can lock itself again.')).toBeVisible();
  await toggle.click(); await expect.poll(() => f.sent.length).toBe(3);
  f.settle(false, 'Your computer is already locked. Unlock it there first.');
  await expect(page.getByText(/already locked/)).toBeVisible(); await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('UNLOCKED is offered only where the computer supports it', async ({ page }) => {
  const f = await fixture(page);
  const toggle = page.getByRole('button', { name: 'Keep computer unlocked' });
  await expect(toggle).toBeVisible();
  f.send({ type: 'sources', sources: [{ ...sources[0], keepUnlocked: undefined }, sources[1]] }); await expect(toggle).toHaveCount(0);
  f.send({ type: 'sources', sources: [{ ...sources[0], interactive: false, keepUnlocked: true }, sources[1]] }); await expect(toggle).toHaveCount(0);
});

for (const [name, viewport] of [['desktop', { width: 1280, height: 720 }], ['portrait', { width: 390, height: 780 }], ['landscape', { width: 780, height: 360 }]] as const) {
  test(`LAYOUT ${name} shows the whole window and every control without page scrolling`, async ({ page, isMobile }) => {
    await page.setViewportSize(viewport);
    await fixture(page);
    const stage = (await page.locator('.window-surface').boundingBox())!, shown = (await image(page).boundingBox())!;
    expect(shown.width / shown.height).toBeCloseTo(1440 / 810, 1);
    expect(shown.x).toBeGreaterThanOrEqual(stage.x - 1); expect(shown.x + shown.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
    expect(shown.y).toBeGreaterThanOrEqual(stage.y - 1); expect(shown.y + shown.height).toBeLessThanOrEqual(stage.y + stage.height + 1);
    expect(Math.max(shown.width / stage.width, shown.height / stage.height)).toBeCloseTo(1, 1);
    const tools = (await page.getByRole('group', { name: 'View' }).boundingBox())!;
    const overlap = tools.x < shown.x + shown.width && tools.x + tools.width > shown.x && tools.y < shown.y + shown.height && tools.y + tools.height > shown.y;
    if (!isMobile || name !== 'desktop') expect(overlap, 'view buttons must not cover the window').toBe(false);
    for (const control of [page.getByRole('textbox'), page.getByRole('button', { name: 'Send', exact: true }), page.getByRole('button', { name: 'Keys', exact: true }), page.getByRole('button', { name: 'Keep computer unlocked' })]) await expect(control).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight].every(value => value <= 0))).toBe(true);
  });
}

test('WHEEL scrolls the app, and with Ctrl zooms the picture instead', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no wheel');
  const f = await fixture(page); f.state.answer = false;
  await image(page).hover(); for (let index = 0; index < 4; index++) await page.mouse.wheel(0, 120);
  await expect.poll(() => f.sent.length).toBe(1); f.settle();
  await expect.poll(() => f.sent.length).toBe(2); expect(f.sent[1].deltaY).toBeGreaterThan(f.sent[0].deltaY);
  f.settle(); await page.keyboard.down('Control'); await page.mouse.wheel(0, -120); await page.keyboard.up('Control');
  await expect(page.getByRole('button', { name: 'Fit window to screen' })).toBeEnabled(); expect(f.sent).toHaveLength(2);
  await page.getByRole('button', { name: 'Move view' }).click();
  const before = (await image(page).boundingBox())!;
  await page.mouse.move(600, 400); await page.mouse.down(); await page.mouse.move(560, 380, { steps: 4 }); await page.mouse.up();
  expect((await image(page).boundingBox())!.x).toBeCloseTo(before.x - 40, 0); expect(f.sent).toHaveLength(2);
});

test('TOUCH swipes scroll the app, pinches zoom, a zoomed swipe looks around, and a long press right-clicks', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Needs a touch screen');
  const f = await fixture(page); const client = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  const box = (await image(page).boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
  await touch('touchStart', [x, y]); for (let step = 1; step <= 10; step++) await touch('touchMove', [x, y - step * 10]); await touch('touchEnd');
  await expect.poll(() => f.sent.length).toBeGreaterThan(0);
  expect(f.sent.every(message => message.type === 'scroll' && message.deltaY > 0)).toBe(true);
  expect(f.sent.reduce((total, message) => total + message.deltaY, 0)).toBe(4);
  f.sent.length = 0;
  await touch('touchStart', [x - 30, y]); await touch('touchStart', [x - 30, y], [x + 30, y]);
  for (let step = 1; step <= 6; step++) await touch('touchMove', [x - 30 - step * 10, y], [x + 30 + step * 10, y]);
  await touch('touchEnd');
  const zoomed = (await image(page).boundingBox())!;
  expect(zoomed.width / box.width).toBeGreaterThan(2); expect(zoomed.x + zoomed.width / 2).toBeCloseTo(x, -1);
  await touch('touchStart', [x, y]); for (let step = 1; step <= 5; step++) await touch('touchMove', [x + step * 10, y]); await touch('touchEnd');
  expect((await image(page).boundingBox())!.x).toBeGreaterThan(zoomed.x + 30);
  expect(f.sent).toHaveLength(0);
  await touch('touchStart', [x, y]); await page.waitForTimeout(650); await touch('touchEnd');
  await expect.poll(() => f.sent.length).toBe(1); expect(f.sent[0]).toMatchObject({ type: 'pointer', button: 'right' });
  f.sent.length = 0; await page.getByRole('button', { name: 'Drag', exact: true }).click();
  await touch('touchStart', [x, y]); for (let step = 1; step <= 5; step++) await touch('touchMove', [x + step * 10, y]); await touch('touchEnd');
  await expect.poll(() => f.sent.at(-1)?.type).toBe('drag'); expect(f.sent).toHaveLength(1);
});

test('KEYBOARD translation covers layouts, shortcuts and unsupported keys', () => {
  const press = (key: string, held: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey', boolean>> = {}, graph = false) =>
    ({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...held, getModifierState: (name: string) => graph && name === 'AltGraph' });
  for (const [event, expected] of [
    [press('a'), { text: 'a' }], [press('A', { shiftKey: true }), { text: 'A' }], [press(' '), { text: ' ' }], [press('é'), { text: 'é' }], [press('😀'), { text: '😀' }],
    [press('@', { ctrlKey: true, altKey: true }, true), { text: '@' }], [press('c', { ctrlKey: true }), { key: 'C', modifiers: ['Primary'] }],
    [press('P', { ctrlKey: true, shiftKey: true }), { key: 'P', modifiers: ['Primary', 'Shift'] }], [press(' ', { ctrlKey: true }), { key: 'Space', modifiers: ['Primary'] }],
    [press('Tab', { shiftKey: true }), { key: 'Tab', modifiers: ['Shift'] }], [press('F5'), { key: 'F5', modifiers: [] }], [press('ArrowUp', { altKey: true }), { key: 'Up', modifiers: ['Alt'] }],
    [press('Shift', { shiftKey: true }), null], [press('Dead'), null], [press('/', { ctrlKey: true }), null], [press('AudioVolumeUp'), null], [press('F13'), null],
  ] as const) expect(readKey(event, false), event.key).toEqual(expected);
  expect(readKey(press('s', { metaKey: true }), true)).toEqual({ key: 'S', modifiers: ['Primary'] });
  expect(readKey(press('a', { ctrlKey: true }), true)).toEqual({ key: 'A', modifiers: ['Control'] });
});

test('VIEWPORT keeps the touched spot still, stays in bounds and round-trips positions', () => {
  const room = { width: 390, height: 600 }, size = { width: 1440, height: 810 };
  expect(settle(FIT, room, size)).toEqual({ scale: 1, x: 0, y: (600 - 390 * 810 / 1440) / 2 });
  for (const at of [{ x: 100, y: 250 }, { x: 300, y: 340 }]) {
    const before = toPicture(at, FIT, room, size), view = zoomAt(FIT, 4, at, room, size), after = toPicture(at, view, room, size);
    expect(after.x).toBeCloseTo(before.x, 6); expect(Math.abs(after.y - before.y)).toBeLessThan(0.2);
  }
  for (const view of [{ scale: 3, x: 9999, y: 9999 }, { scale: 3, x: -9999, y: -9999 }, { scale: 99, x: 5, y: 5 }, { scale: 0, x: 5, y: 5 }]) {
    const held = settle(view, room, size), shown = pictureSize(held.scale, room, size);
    expect(held.scale).toBeGreaterThanOrEqual(1); expect(held.scale).toBeLessThanOrEqual(MAX_SCALE);
    expect(held.x).toBeLessThanOrEqual(0); expect(held.x + shown.width).toBeGreaterThanOrEqual(room.width - 1e-6);
  }
  const low = settle({ scale: 4, x: 0, y: -9999 }, room, size, 64);
  expect(low.y + pictureSize(4, room, size).height).toBeCloseTo(room.height - 64, 6);
});
