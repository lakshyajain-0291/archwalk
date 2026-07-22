import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { fileURLToPath } from 'node:url';

const src = (p: string) => fileURLToPath(new URL(`../../packages/${p}`, import.meta.url));

// The packages build from source here, like in the site.
export default defineConfig({
  // Relative asset paths and hash routes: the build works from any static host or subpath (GitHub Pages).
  base: './',
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^archwalk$/, replacement: src('core/src/index.ts') },
      { find: /^@archwalk\/react$/, replacement: src('react/src/index.ts') },
      { find: /^@archwalk\/react\/three$/, replacement: src('react/src/three/index.ts') },
      { find: /^@archwalk\/react\/three\/kit$/, replacement: src('react/src/three/kit.tsx') },
    ],
    dedupe: ['react', 'react-dom'],
  },
});
