// Opens the picture page in Chromium and saves each picture into public/. Names given on the command line limit it to those.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const only = process.argv.slice(2), server = await createServer({ server: { port: 4191, host: '127.0.0.1' } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
page.on('pageerror', error => console.error(error.message));
await page.goto('http://127.0.0.1:4191/tools/pictures/index.html'); await page.waitForFunction(() => 'pictures' in window);
// The picture that chat apps and social sites show beside a link. They want a JPEG, so the words are part of it.
async function card(picture) {
  const view = await browser.newPage({ viewport: { width: 1200, height: 630 } }), mark = await readFile('public/favicon.svg', 'base64'), font = await readFile('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', 'base64');
  await view.setContent(`<style>@font-face { font-family: G; src: url(data:font/woff2;base64,${font}); font-weight: 100 900; } body { margin: 0; height: 630px; box-sizing: border-box; padding: 62px 66px; background: linear-gradient(90deg, #2B3FE0 24%, #2B3FE0d9 42%, #2B3FE000 70%), url(data:image/webp;base64,${picture.toString('base64')}) center / cover; color: #fff; font: 600 34px/1.35 G; display: flex; flex-direction: column; } div { display: flex; align-items: center; gap: 16px; } img { height: 56px; } h1 { margin: auto 0 22px; max-width: 7em; font-size: 92px; line-height: .98; letter-spacing: -.045em; font-weight: 600; } p { margin: 0; max-width: 17em; font-weight: 450; font-size: 30px; }</style><div><img src="data:image/svg+xml;base64,${mark}">Remote Code</div><h1>Your workstation, within reach</h1><p>Answer your coding assistant from your phone.</p>`);
  await view.evaluate(() => document.fonts.ready); await view.screenshot({ path: 'public/share.jpg', type: 'jpeg', quality: 86 }); await view.close(); console.log('public/share.jpg');
}
for (const name of await page.evaluate(() => window.pictures.names)) {
  if (only.length && !only.includes(name)) continue;
  const data = Buffer.from((await page.evaluate(name => window.pictures.draw(name), name)).split(',')[1], 'base64'), file = `public/${name}.webp`;
  if (name === 'share') { await card(data); continue; }
  await mkdir(dirname(file), { recursive: true }); await writeFile(file, data); console.log(file, `${Math.round(data.length / 1024)} KB`);
}
await browser.close(); await server.close();
