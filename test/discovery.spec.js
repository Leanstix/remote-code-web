import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import config from '../vite.config';

test('the first response explains Remote Code without JavaScript', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('<h1>Remote Code</h1>');
  expect(html).toContain('Claude Code and Codex');
  expect(html).toContain('https://www.npmjs.com/package/@remote-code/agent');
  expect(html).toContain('AleshinloyeOlamilekan.remote-code-vscode');
});

test('search metadata and crawl files agree on one public URL', () => {
  const original = process.env.VITE_SITE_URL;
  try {
    const home = 'https://code.example.com/';
    process.env.VITE_SITE_URL = home;
    const plugin = config({ command: 'build', mode: 'production' }).plugins[0];
    const tags = plugin.transformIndexHtml();
    expect(tags.find(tag => tag.attrs.rel === 'canonical').attrs.href).toBe(home);
    const graph = JSON.parse(tags.find(tag => tag.tag === 'script').children)['@graph'];
    expect(graph.map(item => item.url)).toEqual([home, home]);
    const files = {};
    plugin.generateBundle.call({ emitFile: file => { files[file.fileName] = file.source; } });
    expect(files['robots.txt']).toContain('Sitemap: ' + home + 'sitemap.xml');
    expect(files['sitemap.xml'].match(/<loc>.*?<\/loc>/g)).toEqual(['<loc>' + home + '</loc>']);
    const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8'));
    expect(headers.map(rule => rule.source).sort()).toEqual(['/app/:path*', '/create-account', '/sign-in']);
    for (const rule of headers) expect(rule.headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex' });
  } finally {
    if (original === undefined) delete process.env.VITE_SITE_URL;
    else process.env.VITE_SITE_URL = original;
  }
});
