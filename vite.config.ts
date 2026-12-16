import { createModelFrontHandler } from './tools/local/modelFrontHandler.ts'
import { createRoomHandler } from './tools/multiplayer/rooms.ts'
import { createVersionHandler } from './tools/playtest/version.ts'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Local preview launchers set VITE_PREVIEW_LABEL. Cloud/Live Host tunnel HMR stays default unless that label is set.
const localPreview = Boolean(process.env.VITE_PREVIEW_LABEL)
const tunnelHmr = process.env.VITE_TUNNEL_HMR === '1' || (!localPreview && process.env.VITE_TUNNEL_HMR !== '0')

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
        server.middlewares.use(createRoomHandler(async () => {
          // Hot-reload shared combat timing along with the tray animation.
          const combat = await server.ssrLoadModule('/src/app/multiplayer/combatServer.ts')
          return { advance: combat.advance, command: combat.command }
        }))
        server.middlewares.use(createModelFrontHandler())
      },
    },
  ],
  // Quick tunnels use *.trycloudflare.com; named tunnels may use a custom host Spencer configures.
  // Local preview (VITE_PREVIEW_LABEL) keeps default same-origin HMR. Tunnel hosts: set VITE_TUNNEL_HMR=1.
  server: {
    allowedHosts: true,
    ...(tunnelHmr ? { hmr: { protocol: 'wss' as const, clientPort: 443 } } : {}),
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
