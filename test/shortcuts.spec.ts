import { test, expect, type Page } from '@playwright/test';
import { openSource, showKeys } from './support';

const imageData = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9PjsBCgsLDg0OHBAQHDsoIig7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O//AABEIAAEAAQMBEQACEQEDEQH/xAGiAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgsQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+gEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoLEQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/APZqAP8A/9k=';
const source = { id: 'window', deviceId: 'office', deviceName: 'Office', name: 'Editor', kind: 'window', interactive: true };
async function fixture(page: Page) {
  const sent: any[] = [];
  await page.routeWebSocket('**/v1/connect', socket => socket.onMessage(raw => {
    const message = JSON.parse(String(raw)); const reply = (value: object) => socket.send(JSON.stringify(value));
    if (message.type === 'auth') { reply({ type: 'ready', protocolVersion: 1, inputInterval: 0 }); reply({ type: 'sources', sources: [source] }); }
    else if (message.type === 'subscribe') { reply({ type: 'subscribed', deviceId: 'office', sourceId: 'window' }); reply({ type: 'frame', sourceId: 'window', frameId: 3, width: 1000, height: 760, jpeg: imageData }); }
    else { sent.push(message); reply({ type: 'result', requestId: message.requestId, ok: true }); }
  }));
  await page.goto('/test/controls.html');
  await openSource(page, /Editor/);
  await expect(page.getByRole('img', { name: 'Shared application window' })).toBeVisible();
  return sent;
}

test('SHORTCUT-QUICK every quick action sends its documented combination', async ({ page }) => {
  const sent = await fixture(page);
  await showKeys(page);
  for (const [label, key, modifiers] of [['Select all', 'A', ['Primary']], ['Copy', 'C', ['Primary']], ['Paste', 'V', ['Primary']],
    ['Undo', 'Z', ['Primary']], ['Save', 'S', ['Primary']], ['Find', 'F', ['Primary']], ['Command palette', 'P', ['Primary', 'Shift']]] as const) {
    const button = page.getByRole('button', { name: label, exact: true });
    await expect(button).toBeEnabled(); await button.click();
    await expect.poll(() => sent.at(-1)).toMatchObject({ type: 'key', key, modifiers });
  }
});

test('SHORTCUT-KEYS every offered key is one the relay accepts', async ({ page }) => {
  await fixture(page);
  await showKeys(page);
  await page.getByRole('button', { name: 'More keys' }).click();
  const offered = await page.getByRole('group', { name: 'Or another key' }).getByRole('button').evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')!));
  const letter = page.getByRole('textbox', { name: 'Then press a letter or number' });
  await letter.fill('é'); await expect(letter).toHaveValue('P');
  await letter.fill('P7'); await expect(page.getByRole('button', { name: /^Send Ctrl .* 7$/ })).toBeVisible();
  const accepted = ['Enter', 'Escape', 'Up', 'Down', 'Left', 'Right', 'Tab', 'Space', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown',
    ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];
  expect(offered.filter(key => !accepted.includes(key))).toEqual([]);
  expect(new Set(offered).size).toBe(offered.length);
});

test('SHORTCUT-CUSTOM selected modifiers are combined and can be removed', async ({ page }) => {
  const sent = await fixture(page);
  await showKeys(page);
  await page.getByRole('button', { name: 'More keys' }).click();
  await page.getByRole('button', { name: 'F5', exact: true }).click();
  for (const name of ['Ctrl / ⌘', 'Shift', 'Ctrl', 'Alt']) await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Send Ctrl + Alt + F5' }).click();
  await expect.poll(() => sent.at(-1)).toMatchObject({ key: 'F5', modifiers: ['Control', 'Alt'] });
});

test('WINDOW-ZOOM is bounded and taps keep their position in the application', async ({ page }) => {
  const sent = await fixture(page);
  const image = page.getByRole('img', { name: 'Shared application window' });
  const [zoomIn, zoomOut] = [page.getByRole('button', { name: 'Zoom in' }), page.getByRole('button', { name: 'Zoom out' })];
  await expect(zoomOut).toBeDisabled();
  for (let index = 0; index < 6; index++) await zoomIn.click();
  await expect(zoomIn).toBeDisabled(); await expect(page.getByText('800%')).toBeVisible();
  const size = (await image.boundingBox())!, stage = (await page.locator('.window-surface').boundingBox())!;
  const spot = { x: stage.x + stage.width * 0.4, y: stage.y + stage.height * 0.3 };
  await page.mouse.click(spot.x, spot.y);
  await expect.poll(() => sent.at(-1)?.type).toBe('pointer');
  expect(sent.at(-1).x).toBeCloseTo((spot.x - size.x) / size.width, 2); expect(sent.at(-1).y).toBeCloseTo((spot.y - size.y) / size.height, 2);
  await page.getByRole('button', { name: 'Fit window to screen' }).click();
  await expect(zoomOut).toBeDisabled();
});
