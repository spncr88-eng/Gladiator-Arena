# Miniature optimization tools

Reusable pipeline for the **local asset agent**:

1. Read `source-models/<name>.glb` (untouched original)
2. Blender headless: Decimate → 30–50k faces, normalize scale/facing
3. gltf-transform: 2K textures, WebP, Draco/Meshopt
4. Write `public/models/gladiators/<slug>/hero.glb`
5. Commit on branch `assets/miniatures` and push

Scripts will land here (`optimize_glb.py`, `package_glb.mjs`) once Blender is available on the local machine.

### Cloud agents

Never run heavy Tripo/Blender here. They only:

```bash
git fetch origin assets/miniatures
git checkout <game-branch>
git merge origin/assets/miniatures   # or rebase / cherry-pick public/models only
```
