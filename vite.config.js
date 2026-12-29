import { readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const lostPage = {
  name: 'lost-page',
  apply: 'build',
  closeBundle() {
    const html = readFileSync('dist/offline.html', 'utf8')
    writeFileSync('dist/404.html', html.replace('data-kind="offline"', 'data-kind="lost"'))
  },
}

export default defineConfig({
  base: '/',
  plugins: [react(), lostPage],
})
