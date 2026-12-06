import { createRoomHandler } from './tools/multiplayer/rooms.ts'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {name:'arena-rooms', configureServer(server) {server.middlewares.use(createRoomHandler())}}],
  // Cloudflare quick tunnels present a *.trycloudflare.com Host header.
  server: { allowedHosts: ['.trycloudflare.com'] },
  build: { rolldownOptions: { input: { game: 'index.html', lab: 'player-board-lab.html', miniatures: 'miniatures.html' } } },
  test: {
    environment: 'node',
    // `.test.tsx` opts into jsdom via `@vitest-environment jsdom` per file.
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
})
