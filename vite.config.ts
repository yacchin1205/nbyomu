import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // mathjax-full relies on the Node globals webpack 5 provides to web builds
  // such as JupyterLab's: `global`, and `__dirname` mocked as "/".
  define: { global: 'globalThis', __dirname: JSON.stringify('/') },
  resolve: {
    // JupyterLab stylesheets import packages with webpack's `~` prefix.
    alias: [{ find: /^~(.*)$/, replacement: '$1' }]
  }
});
