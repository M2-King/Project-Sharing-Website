// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * Reload the dev server page when anything in apps/, blocks/ or content/ changes.
 * @type {import('vite').Plugin}
 */
const watchContent = {
  name: 'watch-app-content',
  configureServer(server) {
    server.watcher.add(['apps/**', 'blocks/**', 'content/**']);
    /** @param {string} file */
    const reload = (file) => {
      if (/[\\/](apps|blocks|content)[\\/]/.test(file)) server.ws.send({ type: 'full-reload' });
    };
    server.watcher.on('change', reload);
    server.watcher.on('add', reload);
    server.watcher.on('unlink', reload);
  },
};

export default defineConfig({
  site: 'https://timking.org',
  trailingSlash: 'never',
  build: { format: 'file' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'en', locales: { en: 'en', zh: 'zh-CN' } },
      filter: (page) => !page.includes('/404') && !page.includes('/themes'),
    }),
  ],
  vite: {
    plugins: [watchContent],
    // Lightning CSS understands scroll-driven animations; the default minifier folds
    // animation-timeline into the animation shorthand, which browsers then reject.
    build: { cssMinify: 'lightningcss' },
  },
});
