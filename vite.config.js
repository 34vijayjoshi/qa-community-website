import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' makes the built site work from any sub-path, e.g.
// https://username.github.io/qa-community-website/ on GitHub Pages,
// as well as Netlify and plain static file hosting.
export default defineConfig({
  plugins: [react()],
  base: './',
});
