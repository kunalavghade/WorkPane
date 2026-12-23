import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

const resolvePath = (p) => fileURLToPath(new URL(p, import.meta.url));

// The service worker is emitted as a stable, unhashed file so manifest.json can
// reference it. Everything else gets content hashes.
const isServiceWorker = (name) => name === 'service-worker';

export default defineConfig(({ mode }) => {
  // `dev` and `--mode preview` get the plain-browser chrome.* shim; the real
  // extension build swaps it for an empty module so it ships zero preview code.
  const withPreviewShim = mode === 'development' || mode === 'preview';
  const outDir = mode === 'preview' ? 'dist-preview' : 'dist';

  return {
    base: './',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: [
        { find: '@', replacement: resolvePath('./src') },
        ...(withPreviewShim
          ? []
          : [{ find: '../dev/previewChrome.js', replacement: resolvePath('./src/dev/previewNoop.js') }]),
      ],
    },
    build: {
      outDir,
      emptyOutDir: true,
      target: 'chrome116',
      sourcemap: false,
      // Extension pages never need preload polyfills (and they cost a network hop).
      modulePreload: { polyfill: false },
      cssCodeSplit: true,
      rollupOptions: {
        input: {
          dashboard: resolvePath('./index.html'),
          sidepanel: resolvePath('./sidepanel.html'),
          'service-worker': resolvePath('./src/background/service-worker.js'),
        },
        output: {
          entryFileNames: (chunk) =>
            isServiceWorker(chunk.name) ? 'service-worker.js' : 'assets/[name]-[hash].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
    server: { port: 5199, strictPort: false },
  };
});
