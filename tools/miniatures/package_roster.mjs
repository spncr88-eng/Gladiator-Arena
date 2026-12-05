import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../', import.meta.url))
for (const name of ['felix', 'talon', 'cassius', 'titus', 'livia', 'brutus', 'decimus']) {
  const result = spawnSync(process.execPath, ['tools/miniatures/package_glb.mjs', `source-models/${name}.glb`, `public/models/gladiators/${name}/hero.glb`, name], { cwd: root, stdio: 'inherit' })
  if (result.status !== 0) process.exit(result.status || 1)
}
const result = spawnSync(process.execPath, ['tools/miniatures/validate_roster.mjs'], { cwd: root, stdio: 'inherit' })
process.exit(result.status || 0)
