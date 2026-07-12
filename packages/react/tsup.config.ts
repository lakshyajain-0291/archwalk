import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.ts', 'three/index': 'src/three/index.ts', 'three/kit': 'src/three/kit.tsx' },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: true,
  target: 'es2020',
  external: ['react', 'react-dom', 'archwalk', 'three', /^@react-three\//],
});
