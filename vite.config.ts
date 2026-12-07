import { existsSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { postsPlugin } from './posts-plugin.ts'

export default defineConfig({
  plugins: [postsPlugin(), react(), tailwindcss()],
  define: {
    // The résumé link only appears once public/resume.pdf exists, so the live site never links to a missing file.
    __HAS_RESUME__: JSON.stringify(existsSync('public/resume.pdf')),
  },
})
