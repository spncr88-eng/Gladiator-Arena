import { createRoomHandler } from './tools/multiplayer/rooms.ts'
import { createVersionHandler } from './tools/playtest/version.ts'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'arena-rooms',
      configureServer(server) {
        // Prefer fresh sources through Cloudflare quick tunnels (refresh without stale HTML/JS).
        server.middlewares.use((req, res, next) => {
          const path = req.url?.split('?', 1)[0] ?? ''
          if (path === '/' || path.endsWith('.html') || path.startsWith('/src/') || path.startsWith('/@') || path.endsWith('.tsx') || path.endsWith('.ts') || path.endsWith('.css')) {
            res.setHeader('Cache-Control', 'no-store')
          }
          next()
        })
        server.middlewares.use(createVersionHandler())
        server.middlewares.use(createRoomHandler())
      },
    },
  ],
  // Quick tunnels use *.trycloudflare.com; named tunnels may use a custom host Spencer configures.
  // HMR must use wss:443 so the browser talks to the tunnel, not localhost:5173.
  server: {
    allowedHosts: true,
    hmr: { protocol: 'wss', clientPort: 443 },
  },
  build: {
    rolldownOptions: {
      input: {
        game: 'index.html',
        lab: 'player-board-lab.html',
        miniatures: 'miniatures.html',
        assetStudio: 'asset-studio.html',
      },
    },
  },
  test: {
    environment: 'node',
    // `.test.tsx` opts into jsdom via `@vitest-environment jsdom` per file.
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
})
