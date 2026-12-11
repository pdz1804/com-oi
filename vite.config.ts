import { defineConfig } from 'vite';
// base tương đối để cùng một bản build chạy được ở mọi đường dẫn con.
export default defineConfig({
  base: './',
  build: {
    outDir: 'web-build',
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        entryFileNames: 'assets/com-oi.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});
