import { defineConfig, loadEnv, type Plugin } from 'vite';

function discovery(address?: string): Plugin {
  const url = address ? new URL(address) : undefined;
  if (url && (!['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/')) {
    throw new Error('VITE_SITE_URL must be an HTTP(S) origin without a path, credentials or query');
  }
  const home = url?.href;
  return {
    name: 'remote-code-discovery',
    transformIndexHtml() {
      if (!home) return [];
      const schema = {
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', name: 'Remote Code', url: home },
          {
            '@type': 'SoftwareApplication', name: 'Remote Code', url: home,
            applicationCategory: 'DeveloperApplication', operatingSystem: 'Cross-platform',
            description: 'Use Claude Code, Codex, terminals and shared app windows from a phone or browser.',
            image: home + 'share.jpg', isAccessibleForFree: true,
            author: { '@type': 'Person', name: 'Aleshinloye Olamilekan Oluwatosin' },
            sameAs: ['https://github.com/Leanstix/remote-code-web'],
            installUrl: home + '#set-up',
          },
        ],
      };
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: home } },
        { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(schema) },
        ...Object.entries({
          'og:url': home, 'og:image': home + 'share.jpg', 'og:image:width': '1200',
          'og:image:height': '630', 'og:image:alt': 'Remote Code. Your workstation, within reach.',
        }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
      ];
    },
    generateBundle() {
      if (!home) return;
      this.emitFile({
        type: 'asset', fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${home}sitemap.xml\n`,
      });
      this.emitFile({
        type: 'asset', fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${home}</loc></url></urlset>\n`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_SITE_URL', 'API_URL']);
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const site = env.VITE_SITE_URL || (production && 'https://' + production);
  return {
    define: { 'import.meta.env.API_URL': JSON.stringify(env.API_URL ?? '') },
    plugins: [discovery(site)],
    server: { port: 5173, proxy: { '/v1': { target: 'http://127.0.0.1:3001', ws: true } } },
  };
});
