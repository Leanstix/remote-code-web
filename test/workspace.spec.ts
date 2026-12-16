import { test, expect, type Page } from '@playwright/test';
import { openSource } from './support';

const session = { token: 'private-account-token', user: { id: 'user', email: 'person@example.com' } };
const base = { deviceId: 'office', deviceName: 'Office', interactive: true };
const approval = { id: 'a1', kind: 'approval', title: 'Run this command?', detail: 'npm run migrate' };
const question = { id: 'q1', kind: 'question', title: 'Which first?', questions: [{ id: 'order', question: 'Which first?', options: ['Newest', 'In stock'] }] };
const workspace = { ...base, id: 'ws', name: 'AI workspace · shop', kind: 'chat', aiWorkspace: true };
const chat = { ...base, id: 'chat', name: 'Claude Code · Fix checkout', kind: 'chat', workspaceId: 'ws', provider: 'claude', sessionId: 's1', status: 'working', waiting: [approval] };
const pane = { ...base, id: 'pane', name: 'api server', kind: 'terminal' };

type Options = { features?: string[] | null; sources?: object[]; devices?: object[]; signIn?: boolean };
async function fixture(page: Page, options: Options = {}) {
  const state = { sent: [] as any[], requests: [] as { path: string; method: string; body: any }[], answer: true, text: 'plain text', messages: undefined as object[] | undefined };
  const features = options.features === undefined ? ['devices', 'preview', 'respond'] : options.features;
  let devices = (options.devices ?? [{ id: 'office', name: 'Office', online: true, lastSeen: Date.now() }]) as { id: string; name: string }[];
  let socket: any;
  const send = (value: object) => socket.send(JSON.stringify(value));
  await page.route('**/v1/**', async route => {
    const request = route.request(), path = new URL(request.url()).pathname;
    state.requests.push({ path, method: request.method(), body: request.postDataJSON() });
    if (path === '/v1/auth/login') return route.fulfill({ json: session });
    if (path === '/v1/devices') return route.fulfill({ json: { devices } });
    if (path === '/v1/pairings/approve') { devices = [...devices, { id: 'new', name: request.postDataJSON().name ?? 'host-1', online: false, lastSeen: null } as any]; return route.fulfill({ json: { device: devices.at(-1) } }); }
    if (request.method() === 'PATCH') { devices = devices.map(device => path.endsWith(device.id) ? { ...device, name: request.postDataJSON().name } : device); return route.fulfill({ json: { device: devices[0] } }); }
    return route.fulfill({ status: 204 });
  });
  await page.routeWebSocket('**/v1/connect', ws => { socket = ws; ws.onMessage(raw => {
    const message = JSON.parse(String(raw)); state.sent.push(message);
    if (message.type === 'auth') { send({ type: 'ready', protocolVersion: 1, inputInterval: 0, ...(features ? { features } : {}) }); send({ type: 'sources', sources: options.sources ?? [workspace, chat, pane] }); }
    if (message.type === 'watch') send({ type: 'devices', devices });
    if (message.type === 'preview') send({ type: 'preview', deviceId: message.deviceId, sourceId: message.sourceId, text: 'GET /products 200' });
    if (message.type === 'subscribe') { send({ type: 'subscribed', deviceId: message.deviceId, sourceId: message.sourceId });
      send({ type: 'screen', sourceId: message.sourceId, text: state.text, ...(message.sourceId === 'ws' ? { sessions: [{ provider: 'claude', id: 's1', name: 'Duplicate of the open one' }, { provider: 'codex', id: 's2', name: 'Older task' }] } : {}), ...(state.messages ? { messages: state.messages } : {}) }); }
    if (message.requestId && state.answer) send({ type: 'result', requestId: message.requestId, ok: true });
  }); });
  if (options.signIn === false) await page.goto('/test/controls.html');
  else {
    await page.goto('/sign-in');
    await page.getByRole('textbox', { name: 'Email', exact: true }).fill(session.user.email);
    await page.getByLabel('Password', { exact: true }).fill('valid-password-123');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
  }
  return Object.assign(state, { send });
}
const computers = (page: Page) => page.getByRole('button', { name: 'Computers', exact: true }).click();

test('HOME approvals are answered without opening the conversation', async ({ page }) => {
  const f = await fixture(page); f.answer = false;
  await expect(page.getByRole('heading', { name: 'One thing is waiting for you' })).toBeVisible();
  await expect(page.getByText('npm run migrate')).toBeVisible();
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect.poll(() => f.sent.at(-1)).toMatchObject({ type: 'respond', deviceId: 'office', sourceId: 'chat', waitingId: 'a1', reply: 'approve' });
  await expect(page.getByRole('button', { name: 'Approve', exact: true }), 'a second press cannot answer twice').toBeDisabled();
  f.send({ type: 'result', requestId: f.sent.at(-1).requestId, ok: false, error: 'That was already answered, or the conversation closed.' });
  await expect(page.getByText(/already answered/)).toBeVisible();
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  await expect.poll(() => f.sent.at(-1)).toMatchObject({ type: 'respond', reply: 'decline' });
  f.send({ type: 'sources', sources: [workspace, { ...chat, waiting: [] }, pane] });
  await expect(page.getByRole('heading', { name: 'Nothing is waiting for you' })).toBeVisible();
  expect(f.sent.some(message => message.type === 'subscribe')).toBe(false);
});

test('HOME questions are answered with one press, several choices or own words', async ({ page }) => {
  const many = { id: 'q2', kind: 'question', title: 'Which pages?', questions: [{ id: 'pages', question: 'Which pages?', options: ['Cart', 'Search'], many: true }, { id: 'when', question: 'When?', options: [] }] };
  const f = await fixture(page, { sources: [workspace, { ...chat, waiting: [question, many] }] });
  const [first, second] = [page.getByRole('region').filter({ hasText: 'Which first?' }), page.getByRole('region').filter({ hasText: 'Which pages?' })];
  await first.getByRole('button', { name: 'In stock' }).click();
  await expect.poll(() => f.sent.at(-1)).toMatchObject({ type: 'respond', waitingId: 'q1', reply: { order: ['In stock'] } });
  await expect(second.getByRole('button', { name: 'Send answer' })).toBeDisabled();
  await second.getByRole('button', { name: 'Cart' }).click(); await second.getByRole('button', { name: 'Search' }).click();
  await second.getByRole('textbox', { name: 'Your answer to: When?' }).fill('Friday');
  await second.getByRole('button', { name: 'Send answer' }).click();
  await expect.poll(() => f.sent.at(-1)).toMatchObject({ waitingId: 'q2', reply: { pages: ['Cart', 'Search'], when: ['Friday'] } });
});

test('HOME questions show what each choice means, its code as text, and their full length', async ({ page }) => {
  const code = 'const wait = Math.min(30_000, 500 * 2 ** tries);\n<script>window.hacked = 1</script>';
  const asked = { id: 'q3', kind: 'question', title: 'Which version?', questions: [
    { id: 'Which version is right?', question: 'Which version… (shortened)', full: 'Which version is right, and stays under 30 seconds?', options: ['Version A', '<b>Version B</b>'], about: [{ text: 'Uses max' }, { text: 'Uses min', preview: code }] },
    { id: 'when', question: 'When?', options: ['Now', 'Later'] }] };
  const f = await fixture(page, { sources: [workspace, { ...chat, waiting: [asked] }] }), card = page.getByRole('region', { name: /needs your answer/ });
  await expect(card.getByText('stays under 30 seconds?')).toBeVisible();
  await expect(card.getByLabel('Preview of <b>Version B</b>')).toHaveText(code); expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
  await expect(card.getByRole('button', { name: '<b>Version B</b>' })).toHaveAccessibleDescription('Uses min');
  await card.getByRole('button', { name: '<b>Version B</b>' }).click();
  // Each question has its own place to write, and writing in one leaves the others alone.
  await card.getByRole('group', { name: 'When?' }).getByRole('button', { name: 'Write my own answer' }).click();
  await expect(card.getByRole('textbox')).toHaveCount(1); await expect(card.getByRole('textbox')).toBeFocused();
  await page.keyboard.type('"It\'s 50% done" & <ready> — é ✓'); await card.getByRole('button', { name: 'Send answer' }).click();
  await expect.poll(() => f.sent.at(-1)).toMatchObject({ waitingId: 'q3', reply: { 'Which version is right?': ['<b>Version B</b>'], when: ['"It\'s 50% done" & <ready> — é ✓'] } });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('CHAT a message can be sent while the assistant works', async ({ page }) => {
  const f = await fixture(page, { sources: [workspace, { ...chat, waiting: [] }] });
  await openSource(page, /^shop/); await page.getByRole('button', { name: /^Fix checkout/ }).filter({ visible: true }).first().click();
  await page.getByPlaceholder('Add something while it works').fill('Also check the cart'); await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect.poll(() => f.sent.at(-1)).toMatchObject({ type: 'input', text: 'Also check the cart', enter: true });
});

test('HOME something shared to watch only cannot be answered', async ({ page }) => {
  await fixture(page, { sources: [{ ...chat, workspaceId: undefined, interactive: false }] });
  await expect(page.getByRole('button', { name: 'Approve', exact: true })).toBeDisabled();
  await expect(page.getByText('answer it on the computer')).toBeVisible();
});

test('HOME previews show what is on each shared terminal', async ({ page }) => {
  const f = await fixture(page);
  await expect(page.getByText('GET /products 200').first()).toBeVisible();
  expect(f.sent.filter(message => message.type === 'preview').every(message => message.sourceId !== 'ws')).toBe(true);
});

test('OLD-SERVER is only sent messages it knows', async ({ page }) => {
  const f = await fixture(page, { features: null, devices: [{ id: 'office', name: 'Office' }], sources: [pane] });
  await expect(page.getByRole('button', { name: /^api server/ }).first()).toBeVisible();
  await computers(page);
  await expect(page.getByText('Online. Sharing 1 thing')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Rename/ })).toHaveCount(0);
  expect([...new Set(f.sent.map(message => message.type))]).toEqual(['auth']);
});

test('COMPUTERS are named while pairing, renamed later and show when they were last online', async ({ page }) => {
  const f = await fixture(page, { devices: [{ id: 'office', name: 'Office', online: true, lastSeen: Date.now() }, { id: 'old', name: 'Attic', online: false, lastSeen: Date.now() - 3 * 3_600_000 }, { id: 'fresh', name: 'Laptop', online: false, lastSeen: null }] });
  await computers(page);
  await expect(page.getByText('Online. Sharing 2 things')).toBeVisible();
  await expect(page.getByText('Last online 3 hours ago')).toBeVisible();
  await expect(page.getByText('Has not connected yet')).toBeVisible();
  await page.getByRole('button', { name: 'Rename Attic' }).click();
  await page.getByRole('textbox', { name: 'Computer name' }).fill('Home server'); await page.keyboard.press('Enter');
  await expect(page.getByText('Renamed to Home server.')).toBeVisible();
  expect(f.requests.find(request => request.method === 'PATCH')).toMatchObject({ path: '/v1/devices/old', body: { name: 'Home server' } });
  f.send({ type: 'devices', devices: [{ id: 'office', name: 'Office', online: false, lastSeen: Date.now() }, { id: 'old', name: 'Home server', online: true, lastSeen: Date.now() }] });
  await expect(page.getByText('Last online just now')).toBeVisible();
  await expect(page.getByText('Online. Not sharing anything')).toBeVisible();
  await page.getByRole('button', { name: 'Connect a computer' }).click();
  await page.getByRole('textbox', { name: 'Code from your computer' }).fill('7f3a9c04e2');
  await page.getByRole('textbox', { name: /^Name this computer/ }).fill('Kitchen laptop');
  await page.getByRole('button', { name: 'Connect computer' }).click();
  await expect(page.getByText('Connected Kitchen laptop.')).toBeVisible();
  expect(f.requests.find(request => request.path === '/v1/pairings/approve')?.body).toEqual({ code: '7F3A9C04E2', name: 'Kitchen laptop' });
});

test('CHAT shows who said what, opens steps on demand and never treats replies as markup', async ({ page }) => {
  const f = await fixture(page);
  f.messages = [{ who: 'you', text: 'Fix it' }, { who: 'step', text: 'Edited total.ts', detail: '- old\n+ new' }, { who: 'assistant', text: '**Done** in `total.ts` <img src=x onerror="window.compromised=true">\n```js\nconst a = 1;\n```' }];
  await page.getByRole('button', { name: 'Read the conversation' }).click();
  const log = page.getByRole('log');
  await expect(log.getByText('+ new')).toBeHidden();
  await log.getByText('Edited total.ts').click();
  await expect(log.getByText('+ new')).toBeVisible();
  await expect(log.locator('strong')).toHaveText('Done'); await expect(log.locator('pre').last()).toHaveText('const a = 1;');
  await expect(log.getByText('<img src=x')).toBeVisible();
  expect(await page.evaluate(() => (window as any).compromised)).toBeUndefined();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect.poll(() => f.sent.at(-1)).toMatchObject({ type: 'input', text: '/stop', enter: true });
});

test('CHAT tables in a reply have straight columns and scroll by themselves when they are too wide', async ({ page }) => {
  const f = await fixture(page);
  f.messages = [{ who: 'assistant', text: 'Result:\n\n| Part | Passed |\n|:--|--:|\n| **Web** | `256` |\n| <img src=x onerror="window.compromised=true"> | 1 \\| 2 |\n\nAll good.' },
    { who: 'assistant', text: `| ${'A B C D E F G H'.split(' ').join(' | ')} |\n|${'---|'.repeat(8)}\n| ${Array(8).fill('a sentence that would like some room').join(' | ')} |` }];
  await page.getByRole('button', { name: 'Read the conversation' }).click();
  const log = page.getByRole('log'), table = log.getByRole('table').first();
  await expect(table.getByRole('columnheader')).toHaveText(['Part', 'Passed']); await expect(table.getByRole('row')).toHaveCount(3);
  await expect(table.getByRole('cell', { name: '1 | 2' })).toBeVisible(); await expect(table.locator('strong')).toHaveText('Web'); await expect(table.locator('code')).toHaveText('256');
  await expect(table.getByRole('cell', { name: '256' })).toHaveCSS('text-align', 'right'); await expect(log).not.toContainText(':--'); await expect(log.getByText('All good.')).toBeVisible();
  expect(await page.evaluate(() => (window as any).compromised)).toBeUndefined();
  const wide = log.locator('.table').last(); expect(await wide.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
  expect(await wide.locator('td').first().evaluate(element => element.clientHeight)).toBeLessThan(120);
  expect(await log.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test('CHAT another conversation is opened through the workspace without leaving the open one first', async ({ page }) => {
  const f = await fixture(page);
  await openSource(page, /^shop/);
  await expect(page.getByText('Older task').filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText('Duplicate of the open one')).toHaveCount(0);
  await page.getByRole('button', { name: /^Fix checkout/ }).filter({ visible: true }).first().click();
  await expect(page.getByRole('textbox', { name: 'Message to AI session' })).toBeEnabled();
  const list = page.getByRole('button', { name: 'Conversations', exact: true });
  if (await list.isVisible()) await list.click();
  f.sent.length = 0;
  await page.getByRole('button', { name: /^Older task/ }).filter({ visible: true }).last().click();
  await expect.poll(() => f.sent.map(message => message.sourceId ?? message.text)).toEqual(['ws', '/open codex s2']);
});

test('BACK returns from an open session to the list, then forward again', async ({ page }) => {
  await fixture(page);
  await openSource(page, /^api server/);
  await expect(page).toHaveURL(/\/app\/open\/office\/pane$/);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Shared now' }).last()).toBeVisible(); await expect(page).toHaveURL(/\/app$/);
  await page.goForward();
  await expect(page.getByLabel('Terminal output')).toHaveText('plain text');
});

test('TYPE-LIVE sends letters as they are typed and corrections as Backspace', async ({ page }) => {
  const f = await fixture(page, { signIn: false });
  await openSource(page, /^api server/);
  await page.getByRole('button', { name: 'Type live' }).click();
  const field = page.getByRole('textbox', { name: 'Type live' });
  await expect(field).toBeFocused();
  f.sent.length = 0;
  const typed = () => f.sent.map(message => message.type === 'input' ? message.text : message.key).join('|');
  await field.pressSequentially('ls'); await expect.poll(typed).toMatch(/^l\|?s$/);
  f.sent.length = 0;
  // A phone keyboard replaces the whole word when it corrects it.
  await field.evaluate((element: HTMLInputElement) => { element.select(); document.execCommand('insertText', false, 'lt'); });
  await expect.poll(typed).toBe('Backspace|t');
  await field.press('Enter'); await expect.poll(typed).toBe('Backspace|t|Enter'); await expect(field).toHaveValue('');
  await field.press('Backspace'); await expect.poll(typed).toBe('Backspace|t|Enter|Backspace');
  await page.getByRole('button', { name: 'Write, then send' }).click();
  await expect(page.getByRole('textbox', { name: 'Message to terminal' })).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) test(`THEME follows a ${scheme} device without storing anything`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme });
  await fixture(page);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(scheme === 'dark' ? 'rgb(14, 16, 32)' : 'rgb(255, 255, 255)');
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});

for (const [width, height] of [[320, 640], [390, 844], [844, 390], [700, 1000], [820, 1180], [1024, 768], [1280, 800], [1920, 1080]]) {
  test(`RESPONSIVE nothing is cut off at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await fixture(page);
    const fits = async (where: string) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), where).toBeLessThanOrEqual(0);
    await expect(page.getByRole('button', { name: 'Home', exact: false }).first()).toBeInViewport(); await fits('home');
    for (const name of [/^api server/, /^shop/]) {
      await openSource(page, name); await fits(String(name));
      if (name.source.includes('api')) await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeInViewport({ ratio: 1 });
      if (width < 1100 && width >= 700 && height > 480) await page.getByRole('button', { name: /^Home/ }).click();
    }
    const back = page.getByRole('button', { name: 'Back to shared list' }); if (await back.isVisible()) await back.click();
    await computers(page); await expect(page.getByRole('button', { name: 'Rename Office' })).toBeVisible(); await fits('computers');
    await page.getByRole('button', { name: 'Connect a computer' }).click(); await fits('connect');
  });
}
