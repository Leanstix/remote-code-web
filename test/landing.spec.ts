import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.beforeEach(async ({ page }) => { await page.route('https://**', route => route.abort()); });

test('LANDING the demo lets a visitor approve, ask for more and press a button on the computer', async ({ page }) => {
  await page.goto('/');
  const phone = page.getByRole('group', { name: /^Try it/ });
  await phone.getByRole('button', { name: 'Approve' }).click({ timeout: 8000 });
  await phone.getByRole('button', { name: 'Add a test for it' }).click({ timeout: 8000 });
  await expect(phone.getByText('Added. All 15 tests pass.')).toBeVisible({ timeout: 8000 });
  await phone.getByRole('button', { name: 'Show me the shop' }).click();
  await phone.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByText('Order placed').first()).toBeVisible();
  await phone.getByRole('button', { name: 'Start again' }).click();
  await phone.getByRole('button', { name: 'Decline' }).click({ timeout: 8000 });
  await expect(phone.getByText(/staging stays as it is/)).toBeVisible({ timeout: 8000 });
});

test('LANDING sharing instructions match the choice, and watch only never allows input', async ({ page }) => {
  await page.goto('/#set-up');
  const step = page.locator('#step-4'), press = (name: string | RegExp) => step.getByRole('button', { name }).click();
  await expect(step.getByText('Remote Code: Share AI Workspace')).toBeVisible();
  await press('In a terminal'); await expect(step.getByText('remote-code share --ai-workspace')).toBeVisible();
  await press(/^A terminal/); await expect(step.getByText('remote-code share --pane %0 --interactive')).toBeVisible();
  await press('Watch only'); await expect(step.getByText('remote-code share --pane %0', { exact: true })).toBeVisible();
  await press(/^An app window/); await expect(step.getByText('remote-code share --window window:123:0', { exact: true })).toBeVisible();
  await expect(page.getByText('remote-code pair --server http://127.0.0.1:4176 --name "Office desk"')).toBeVisible();
});

test('LANDING names only extension commands that exist', async ({ page }) => {
  let commands: string[];
  try { commands = JSON.parse(readFileSync('../remote-code-vscode/package.json', 'utf8')).contributes.commands.map((command: { title: string }) => command.title); }
  catch { test.skip(true, 'Needs the extension repository beside this one'); return; }
  await page.goto('/');
  const step = page.locator('#step-4');
  for (const thing of [/^AI conversations/, /^A terminal/, /^An app window/]) {
    await step.getByRole('button', { name: thing }).click();
    expect(commands).toContain(await step.locator('strong', { hasText: /^Remote Code: / }).innerText());
  }
});

test('LANDING leads to the accounts, the repositories and back', async ({ page, isMobile }) => {
  await page.goto('/');
  for (const name of ['agent', 'web', 'android', 'vscode', 'server']) await expect(page.locator(`#open-source a[href="https://github.com/Leanstix/remote-code-${name}"]`)).toBeVisible();
  for (const name of ['LinkedIn', 'Instagram', 'Twitter']) await expect(page.getByRole('link', { name }).first()).toBeVisible();
  if (isMobile) { await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Create an account' }).click(); }
  else await page.getByRole('banner').getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible(); await expect(page).toHaveURL(/\/create-account$/);
  await page.goBack(); await expect(page.getByRole('heading', { name: 'Your workstation, within reach' })).toBeVisible();
  await page.goto('/nowhere'); await expect(page).toHaveURL(/:4176\/$/);
});

test('LANDING the story stands still for people who prefer less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const title of ['Start something and go', 'It asks, you answer on the bus', 'It is finished when you are back']) await expect(page.getByRole('heading', { name: title })).toBeVisible();
  expect(await page.locator('#a-day-away').evaluate(element => element.getBoundingClientRect().height < innerHeight * 3)).toBe(true);
});

for (const width of [320, 390, 700, 1000, 1280, 1920]) test(`LANDING nothing is cut off at ${width} wide`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Menu' }); if (width < 1080) await expect(menu).toBeInViewport({ ratio: 1 });
  const cut = await page.evaluate(() => [...document.querySelectorAll('main h1, main h2, main h3, main p, main button, main a, main summary, main .command, header a, header button')].filter(element => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && !element.closest('[aria-hidden=true], .day-view') && (box.right > innerWidth + 1 || box.left < -1);
  }).map(element => element.textContent!.slice(0, 40)));
  expect(cut).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
