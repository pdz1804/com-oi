import { defineConfig } from 'vitest/config';

export default defineConfig({
  // A relative base lets one build run under any sub-path.
  base: './',
  build: {
    outDir: 'web-build',
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    assetsInlineLimit: 0,
    // Fixed names: the same files are replaced on every host the build is copied to.
    rolldownOptions: {
      output: {
        entryFileNames: 'assets/com-oi.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
  test: {
    include: ['tests/*.test.ts'],
    coverage: {
      provider: 'v8',
      // The 3D stage and the screens are covered by the end-to-end tests in a real browser.
      include: ['src/data/**', 'src/engine/**', 'src/ui/format.ts'],
      reporter: ['text', 'lcov'],
      thresholds: { lines: 90, functions: 90, branches: 80, statements: 90 },
    },
  },
});
