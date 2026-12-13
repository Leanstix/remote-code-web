import { test, expect } from '@playwright/test';
test('AI text sessions show history and send complete prompts without needing a remote click', async ({ page }) => {
  const inputs: any[] = [];
  const source = { id: 'chat', deviceId: 'device', deviceName: 'Laptop', name: 'Codex conversation', kind: 'chat', interactive: true };
  await page.routeWebSocket('**/v1/connect', socket => socket.onMessage(raw => {
    const message = JSON.parse(String(raw));
    const send = (value: object) => socket.send(JSON.stringify(value));
    if (message.type === 'auth') { send({ type: 'ready', protocolVersion: 1 }); send({ type: 'sources', sources: [source] }); }
    if (message.type === 'subscribe') { send({ type: 'subscribed', deviceId: source.deviceId, sourceId: source.id }); send({ type: 'screen', sourceId: source.id, text: 'You\nOriginal prompt\n\nCodex\nOriginal response ' + 'long response text '.repeat(100) }); }
    if (message.type === 'input') { inputs.push(message); send({ type: 'result', requestId: message.requestId, ok: true }); send({ type: 'screen', sourceId: source.id, text: 'Codex\nContinued the task' }); }
  }));
  await page.goto('/test/controls.html');
  await page.getByRole('button', { name: /^Codex conversation/ }).click();
  await expect(page.getByLabel('Terminal output')).toContainText('Original response');
  expect(await page.getByLabel('Terminal output').evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
  await page.getByRole('textbox', { name: 'Message to AI session' }).fill('Continue the task');
  expect(inputs).toHaveLength(0);
  await page.getByRole('button', { name: 'Send ↵', exact: true }).click();
  await expect.poll(() => inputs.length).toBe(1);
  expect(inputs[0]).toMatchObject({ text: 'Continue the task', enter: true });
  await expect(page.getByLabel('Terminal output')).toContainText('Continued the task');
  await expect(page.getByRole('img')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Keys', exact: true })).toHaveCount(0);
});
