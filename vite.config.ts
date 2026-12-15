import { defineConfig, loadEnv } from 'vite';

// Sites that show a link as a card only accept whole addresses, so the picture is named once the public address is known.
const site = process.env.VITE_SITE_URL?.replace(/\/+$/, '');
const card = () => site ? [
  ...Object.entries({ 'og:url': `${site}/`, 'og:image': `${site}/share.jpg`, 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': 'Remote Code. Your workstation, within reach.' }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
  { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } }] : [];

export default defineConfig(({ mode }) => ({
  // API_URL is public client configuration. Expose this exact key, not all server environment variables.
  define: { 'import.meta.env.API_URL': JSON.stringify(loadEnv(mode, process.cwd(), 'API_URL').API_URL ?? '') },
  plugins: [{ name: 'link-card', transformIndexHtml: card }],
  server: { port: 5173, proxy: { '/v1': { target: 'http://127.0.0.1:3001', ws: true } } },
}));
