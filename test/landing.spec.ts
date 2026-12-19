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
  await expect(step.getByRole('link', { name: 'Install Remote Code from the Marketplace.' })).toHaveAttribute('href', 'https://marketplace.visualstudio.com/items?itemName=AleshinloyeOlamilekan.remote-code-vscode');
  await expect(step).not.toContainText('code --install-extension');
  await expect(page.locator('.after')).not.toContainText('The extension in the VS Code Marketplace');
  await expect(step.getByText('Remote Code: Share All AI Workspaces')).toBeVisible();
  await press('In a terminal'); await expect(step.getByText('remote-code share --all-ai-workspaces')).toBeVisible();
  await press(/^A terminal/); await expect(step.getByText('remote-code share --pane %0 --interactive')).toBeVisible();
  await press('Watch only'); await expect(step.getByText('remote-code share --pane %0', { exact: true })).toBeVisible();
  await press(/^An app window/); await expect(step.getByText('remote-code share --window window:123:0', { exact: true })).toBeVisible();
  await expect(page.getByText('remote-code pair --server http://127.0.0.1:4176 --name "Office desk"')).toBeVisible();
});

test('LANDING installs the published agent without a source checkout', async ({ page }) => {
  await page.goto('/#step-2');
  const installStep = page.locator('#step-2');
  await expect(installStep.getByText('npm install -g @remote-code/agent', { exact: true })).toBeVisible();
  await expect(installStep).toContainText('Node.js 24 or newer');
  await expect(installStep).not.toContainText(/git clone|npm link|needs Git/);
  await expect(page.locator('.rig')).toContainText('npm install -g @remote-code/agent');
  await expect(page.locator('.after')).not.toContainText('The agent as an npm package');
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
  await expect(page.getByRole('link', { name: 'Get the VS Code extension', exact: true })).toHaveAttribute('href', 'https://marketplace.visualstudio.com/items?itemName=AleshinloyeOlamilekan.remote-code-vscode');
  for (const name of ['agent', 'web', 'android', 'vscode', 'server']) await expect(page.locator(`#open-source a[href="https://github.com/Leanstix/remote-code-${name}"]`)).toBeVisible();
  for (const name of ['LinkedIn', 'Instagram', 'X']) await expect(page.getByRole('link', { name, exact: true }).first()).toBeVisible();
  if (isMobile) { await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Create an account' }).click(); }
  else await page.getByRole('banner').getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible(); await expect(page).toHaveURL(/\/create-account$/);
  await page.goBack(); await expect(page.getByRole('heading', { name: 'Your workstation, within reach' })).toBeVisible();
  await page.goto('/nowhere'); await expect(page).toHaveURL(/:4176\/$/);
});

const moments = ['He hands it over and leaves', 'It asks. He taps.', 'The office calls', 'Dinner goes on', 'He looks for himself', 'Home, and it is all there'];
test('LANDING the story stands still for people who prefer less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const title of moments) await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await page.locator('#a-day-away img').last().scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('#a-day-away img').last().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('#a-day-away canvas')).toHaveCount(0);
});

// Lets the page believe in fast graphics, so the story runs whatever the test machine has.
const graphics = () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind === 'webgl2' ? { getExtension: () => null } : (real as (...all: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; };
test('LANDING the story follows the scroll, jumps to a moment and can be skipped', async ({ page }) => {
  await page.addInitScript(graphics);
  await page.route('**/day/film*', route => route.fulfill({ contentType: 'text/javascript', body: `export const makeFilm = async (canvas, onFrame) => { const heads = { hero: [200, 300], friend: [260, 300] }, go = moment => onFrame(moment, heads); return { aim: go, jump: go, shift() {}, play() {}, resize() {}, dispose() {} }; };` }));
  await page.goto('/');
  const story = page.locator('#a-day-away'), phone = story.locator('.day-phone');
  await expect(story.locator('.day-view')).toHaveClass(/ready/, { timeout: 10000 });
  const jump = async (name: string, title: string) => { await story.getByRole('button', { name }).click(); await expect(story.locator('.day-beat.on')).toContainText(title, { timeout: 8000 }); };
  await story.scrollIntoViewIfNeeded();
  await jump('09:20, On the bus', 'It asks. He taps.'); await expect(phone).toHaveClass(/out/); await expect(phone).toContainText('Which products should come first?');
  await jump('17:50, Dinner', 'Dinner goes on'); await expect(phone).toContainText('npm run deploy');
  await jump('18:45, By the sea', 'He looks for himself'); await expect(phone).toContainText('20% off everything');
  await jump('20:10, Home again', 'Home, and it is all there'); await expect(phone).not.toHaveClass(/out/);
  await story.getByRole('link', { name: 'Skip the story' }).click();
  await expect(page.locator('#what-it-does')).toBeInViewport();
});

test('LANDING the story becomes pictures when the 3D part cannot be loaded', async ({ page }) => {
  await page.addInitScript(graphics);
  await page.route('**/day/film*', route => route.abort());
  await page.goto('/');
  await expect(page.locator('.day-album img')).toHaveCount(8, { timeout: 10000 });
  for (const title of moments) await expect(page.getByRole('heading', { name: title })).toBeVisible();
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

test('LANDING the phone shows only what the visitor shares', async ({ page }) => {
  await page.goto('/#privacy');
  const computer = page.getByRole('group', { name: 'Open on your computer' }), phone = page.locator('.picker-glass');
  await expect(phone).toContainText('storefront'); await expect(phone).not.toContainText('Mail');
  const mail = computer.getByRole('button', { name: /^Mail/ });
  await expect(mail).toHaveAttribute('aria-pressed', 'false');
  await mail.click(); await expect(mail).toHaveAttribute('aria-pressed', 'true'); await expect(phone).toContainText('Mail');
  for (const name of [/^Mail/, /^storefront/, /^api server/]) await computer.getByRole('button', { name }).click();
  await expect(phone).toHaveText('Nothing is shared, so there is nothing to see.');
});

test('LANDING the header makes room while reading down and comes back on the way up', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  const header = page.locator('.head'), go = (by: number) => page.evaluate(by => scrollBy({ top: by, behavior: 'instant' }), by);
  await page.locator('#open-source').evaluate(element => scrollTo({ top: element.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' })); await go(130);
  // A slow page may start to listen only after the first scroll, and a reader scrolls on.
  await expect(async () => { await go(20); await expect(header).not.toBeInViewport({ timeout: 1000 }); }).toPass(); await go(-60); await expect(header).toBeInViewport();
  if (!isMobile) await expect(header.getByRole('link', { name: 'Open source' })).toHaveAttribute('aria-current', 'true');
});

test('LANDING the set-up preview follows the steps, in both directions and after a jump', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  const at = (step: number) => page.locator(`#step-${step}`).evaluate(element => scrollTo({ top: element.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' }));
  for (const step of [5, 2, 4, 1, 3]) { await at(step); await expect(page.locator('.rig')).toHaveAttribute('data-step', String(step - 1)); await expect(page.locator('.setup-nav [aria-current=step]')).toHaveAttribute('href', `#step-${step}`); }
});

test('LANDING fits every width and has its pictures', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  for (const width of [320, 390, 600, 820, 1000, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} wide`).toBeLessThanOrEqual(width);
  }
  for (const picture of ['scene/desk.webp', 'scene/desk-night.webp', 'scene/bus.webp', 'scene/cafe.webp', 'scene/sea.webp', 'scene/evening.webp', 'scene/developer.webp', 'share.jpg'])
    expect((await page.request.get(`/${picture}`)).headers()['content-type'], picture).toMatch(/^image\//);
});


test('LANDING shows the real developer profile and portrait', async ({ page }) => {
  await page.goto('/#developer');
  const maker = page.locator('#developer');
  await expect(maker).toContainText('Aleshinloye Olamilekan Oluwatosin');
  await expect(maker).toContainText('5+ years of experience');
  await expect(maker.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/Leanstix');
  await expect(maker.getByRole('link', { name: 'Portfolio' })).toHaveAttribute('href', 'https://leanstix.github.io/AleshinloyeOlamilekan.github.io/');
  const portrait = maker.getByRole('img', { name: 'Professional portrait of Aleshinloye Olamilekan Oluwatosin' });
  await portrait.scrollIntoViewIfNeeded();
  await expect.poll(() => portrait.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
});
