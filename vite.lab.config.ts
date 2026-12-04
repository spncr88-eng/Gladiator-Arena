import { defineConfig, mergeConfig } from 'vite'
import base from './vite.config.ts'

// Separate build entry. The playable game and its normal build stay unchanged.
export default mergeConfig(base, defineConfig({
  build: { outDir: 'dist/player-board-lab', rolldownOptions: { input: { game: 'index.html', lab: 'player-board-lab.html' } } },
}))
