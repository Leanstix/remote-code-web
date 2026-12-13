import type { Page } from '@playwright/test';

// The key row starts open on touch screens and closed where a real keyboard is likely.
export async function showKeys(page: Page) {
  const toggle = page.getByRole('button', { name: 'Keys', exact: true });
  if (await toggle.getAttribute('aria-pressed') !== 'true') await toggle.click();
}

// Phones show the status in the open session, larger screens in the sidebar as well.
export const status = (page: Page, text: string | RegExp) => page.getByText(text).filter({ visible: true }).first();

// Larger screens list what is shared both beside the page and on it; either opens it.
export async function openSource(page: Page, name: RegExp) {
  const back = page.getByRole('button', { name: 'Back to shared list' });
  if (await back.isVisible()) await back.click();
  await page.getByRole('button', { name }).first().click();
}

export async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
}
