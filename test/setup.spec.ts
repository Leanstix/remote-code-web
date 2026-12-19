import { test, expect } from '@playwright/test';

test('SETUP instructions install the npm package and cover terminals and windows', async ({ page }) => {
  let paired = false;
  await page.routeWebSocket('**/v1/connect', () => {});
  await page.route('**/v1/**', route => route.fulfill({ json: route.request().url().endsWith('/devices')
    ? { devices: paired ? [{ id: 'office', name: 'Office' }] : [] } : { token: 'token', user: { id: 'user', email: 'person@example.com' } } }));
  const signIn = async () => {
    await page.goto('/sign-in');
    await page.getByRole('textbox', { name: 'Email', exact: true }).fill('person@example.com');
    await page.getByLabel('Password', { exact: true }).fill('valid-password-123');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  };
  await signIn();
  await expect(page.getByRole('heading', { name: 'Connect your computer' })).toBeVisible();
  await expect(page.getByText(`remote-code pair --server ${new URL(page.url()).origin}`)).toBeVisible();
  await expect(page.getByText('npm install -g @remote-code/agent', { exact: true })).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/git clone|npm link|needs Git/);
  await expect(page.locator('main')).toContainText('If the agent is already installed, skip to the next step.');
  paired = true; await signIn();
  await page.getByRole('button', { name: 'Share something' }).filter({ visible: true }).first().click();
  await expect(page.getByText('remote-code share --all-ai-workspaces')).toBeVisible();
  await page.getByRole('button', { name: /^Terminal/ }).click();
  await expect(page.getByText('remote-code share --pane %0 --interactive')).toBeVisible();
  await page.getByRole('button', { name: 'Watch only' }).click();
  await expect(page.getByText('remote-code share --pane %0', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Allow control' }).click();
  await page.getByRole('button', { name: /^App window/ }).click();
  await expect(page.getByText('remote-code share --window WINDOW_ID --interactive')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('feat/');
});
