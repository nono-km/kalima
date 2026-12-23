import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative asset paths: the site works at any sub-path, such as
  // https://<user>.github.io/<repo>/ on GitHub Pages.
  base: './',
})
