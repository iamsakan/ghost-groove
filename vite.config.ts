import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { SPLASH_SCREENS, splashFile } from './scripts/splashScreens.ts';

/** Adds one <link> per iPhone screen size to index.html. */
function splashScreenLinks(): Plugin {
  return {
    name: 'splash-screen-links',
    transformIndexHtml: () =>
      SPLASH_SCREENS.map((screen) => ({
        tag: 'link',
        injectTo: 'head',
        attrs: {
          rel: 'apple-touch-startup-image',
          href: `/${splashFile(screen)}`,
          media:
            `(device-width: ${screen.width}px) and (device-height: ${screen.height}px) and ` +
            `(-webkit-device-pixel-ratio: ${screen.pixelRatio}) and (orientation: portrait)`,
        },
      })),
  };
}

export default defineConfig({
  plugins: [
    splashScreenLinks(),
    VitePWA({
      // A new version is downloaded in the background and used at the next start, so an update can
      // never reload the page in the middle of a run.
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff2,svg}', 'icons/*.png'],
        cleanupOutdatedCaches: true,
      },
      // Everything that is needed offline is already matched by globPatterns.
      includeManifestIcons: false,
      manifest: {
        name: 'GHOST GROOVE',
        short_name: 'GHOST GROOVE',
        description: 'Dodge the ghosts of your own past. A one-thumb game for short breaks.',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#170d1e',
        theme_color: '#170d1e',
        categories: ['games'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
