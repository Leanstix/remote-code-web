import { test, expect, type Page } from '@playwright/test';

const session = { token: 'private-account-token', user: { id: 'user', email: 'person@example.com' } };
async function signIn(page: Page) {
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill(session.user.email);
  await page.getByLabel('Password', { exact: true }).fill('valid-password-123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
async function dashboard(page: Page, devices: () => Parameters<import('@playwright/test').Route['fulfill']>[0] | 'abort') {
  await page.routeWebSocket('**/v1/connect', socket => { socket.onMessage(() => socket.send(JSON.stringify({ type: 'ready', protocolVersion: 1 }))); });
  await page.route('**/v1/auth/login', route => route.fulfill({ json: session }));
  await page.route('**/v1/devices', route => { const reply = devices(); return reply === 'abort' ? route.abort('failed') : route.fulfill(reply); });
  await page.goto('/sign-in');
  await signIn(page);
}

for (const [name, reply, message] of [
  ['a proxy error page', { status: 502, contentType: 'text/html', body: '<html>Bad gateway</html>' }, 'The server is unavailable (502). Try again.'],
  ['an empty error', { status: 503, body: '' }, 'The server is unavailable (503). Try again.'],
  ['a non-API success page', { status: 200, contentType: 'text/html', body: '<html>Wi-Fi sign-in</html>' }, 'The server returned an unexpected response.'],
  ['rate limiting', { status: 429, json: { message: 'Rate limit exceeded, retry in 1 minute' } }, 'Rate limit exceeded, retry in 1 minute'],
] as const) {
  test(`API-FAILURE sign-in explains ${name} and can be retried`, async ({ page }) => {
    await page.route('**/v1/auth/login', route => route.fulfill(reply));
    await page.goto('/sign-in');
    await signIn(page);
    await expect(page.getByRole('alert')).toHaveText(message);
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
  });
}

test('API-OFFLINE an unreachable server gives connection guidance', async ({ page }) => {
  await page.route('**/v1/auth/login', route => route.abort('internetdisconnected'));
  await page.goto('/sign-in');
  await signIn(page);
  await expect(page.getByRole('alert')).toHaveText('Could not reach the server. Check your connection and try again.');
});

test('API-TIMEOUT a server that never answers stops the wait', async ({ page }) => {
  await page.addInitScript(() => { const native = AbortSignal.timeout.bind(AbortSignal); AbortSignal.timeout = () => native(200); });
  await page.route('**/v1/auth/login', () => {});
  await page.goto('/sign-in');
  await signIn(page);
  await expect(page.getByRole('alert')).toHaveText(/Could not reach the server/);
});

const computers = (page: Page) => page.getByRole('button', { name: 'Computers', exact: true }).click();
async function disconnect(page: Page) {
  await computers(page);
  await page.getByRole('button', { name: 'Disconnect Office' }).click();
  await page.getByRole('button', { name: 'Disconnect', exact: true }).click();
}

test('API-REVOKE workstation removal sends no empty JSON body', async ({ page }) => {
  let removed = false;
  const headers: Record<string, string>[] = [];
  await page.route('**/v1/devices/office', route => { headers.push(route.request().headers()); removed = true; return route.fulfill({ status: 204 }); });
  await dashboard(page, () => ({ json: { devices: removed ? [] : [{ id: 'office', name: 'Office' }] } }));
  await disconnect(page);
  await expect(page.getByText('No computer is connected')).toBeVisible();
  expect(headers).toHaveLength(1);
  expect(headers[0]['content-type']).toBeUndefined();
  expect(headers[0].authorization).toBe(`Bearer ${session.token}`);
});

test('API-REVOKE a failed removal keeps the workstation visible with the reason', async ({ page }) => {
  await page.route('**/v1/devices/office', route => route.fulfill({ status: 500, json: { message: 'The server could not complete the request. Try again.' } }));
  await dashboard(page, () => ({ json: { devices: [{ id: 'office', name: 'Office' }] } }));
  await disconnect(page);
  await expect(page.getByText('The server could not complete the request. Try again.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Disconnect', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Office' }).first()).toBeAttached();
});

test('API-DEVICES a failed workstation list does not break the live workspace', async ({ page }) => {
  await dashboard(page, () => 'abort');
  await expect(page.getByText('Could not reach the server. Check your connection and try again.')).toBeVisible();
  await expect(page.getByText('Connected', { exact: true })).toBeVisible();
});
