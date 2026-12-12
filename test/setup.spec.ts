import { test, expect } from '@playwright/test';

test('SETUP instructions install the released branch and cover terminals and windows', async ({ page }) => {
  await page.routeWebSocket('**/v1/connect', () => {});
  await page.route('**/v1/**', route => route.fulfill({ json: route.request().url().endsWith('/devices')
    ? { devices: [] } : { token: 'token', user: { id: 'user', email: 'person@example.com' } } }));
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('person@example.com');
  await page.getByLabel('Password', { exact: true }).fill('valid-password-123');
  await page.getByRole('button', { name: 'Sign in →', exact: true }).click();
  await page.getByText('Install the workstation agent').click();
  await expect(page.getByText('git clone https://github.com/Leanstix/remote-code-agent.git')).toBeVisible();
  await page.getByText('Share a terminal session').click();
  await expect(page.getByText('remote-code share --pane %0 --interactive')).toBeVisible();
  await page.getByText('Share an application window').click();
  await expect(page.getByText('remote-code share --window WINDOW_ID').last()).toBeVisible();
  await expect(page.locator('body')).not.toContainText('feat/');
});
