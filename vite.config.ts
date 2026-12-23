import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function relativePublicAssetsPlugin(): Plugin {
  return {
    name: 'relative-public-assets',
    apply: 'build',
    transform(code, id) {
      if (id.includes('node_modules') || !code.includes('/assets/aistudio/')) {
        return null;
      }
      return {
        code: code.replace(/(['"`])\/assets\/aistudio\//g, '$1./assets/aistudio/'),
        map: null,
      };
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react(), tailwindcss(), relativePublicAssetsPlugin()],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
