import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import pkg from './package.json' with { type: 'json' };

// The fonts nearly every first screen needs, fetched together with the CSS instead of after it.
const PRELOAD = /kanit-(thai-400|thai-600|latin-600)-.*\.woff2$/;
const preloadFonts = {
  name: 'preload-fonts',
  transformIndexHtml: {
    order: 'post',
    handler: (_html, { bundle }) =>
      Object.keys(bundle ?? {}).filter((file) => PRELOAD.test(file)).map((file) => ({
        tag: 'link',
        attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${file}`, crossorigin: '' },
        injectTo: 'head',
      })),
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFonts],
  // Shown on the profile screen as "เวอร์ชัน x.y.z".
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: {
    port: 5173,
    // Same-origin /api in dev, matching Caddy's routing in production.
    proxy: { '/api': 'http://localhost:4000' },
  },
  test: { environment: 'node', include: ['src/**/*.test.js'] },
});
