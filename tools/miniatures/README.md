# Miniature optimization tools

Reusable pipeline for the **local asset agent**:

1. Read `source-models/<name>.glb` (untouched original)
2. Weld, then decimate with meshoptimizer to about 40k triangles
3. Resize textures to 2K and encode WebP
4. Put feet on Y=0 and scale standing height to 1
5. Write `public/models/gladiators/<slug>/hero.glb`
6. Commit on branch `assets/miniatures` and push

From this folder, after `npm install`:

```bash
node package_glb.mjs
```

That packs `gladiator_axe.glb` and `gladiator_sword_shield.glb`. Output is plain glTF plus `EXT_texture_webp` (supported by Three.js r152+). No Draco or Meshopt decoder is required.

Blender is not used. The source meshes are several million triangles; meshoptimizer handles that decimation on this machine.

### Cloud agents

Never run heavy Tripo/Blender here. They only:

```bash
git fetch origin assets/miniatures
git checkout <game-branch>
git merge origin/assets/miniatures   # or rebase / cherry-pick public/models only
```
