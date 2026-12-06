import * as THREE from 'three'

/** Back-facing shells leave only a golden silhouette outside the original mesh. */
export function pieceOutline(root: THREE.Object3D) {
  const material = new THREE.MeshBasicMaterial({
    color: 0xffdf70, side: THREE.BackSide, depthWrite: false, toneMapped: false,
  })
  const meshes: THREE.Mesh[] = []
  root.traverse(object => { if (object instanceof THREE.Mesh) meshes.push(object) })
  const shells = meshes.map(mesh => {
    const shell = new THREE.Mesh(mesh.geometry, material)
    mesh.geometry.computeBoundingBox()
    const center = mesh.geometry.boundingBox!.getCenter(new THREE.Vector3())
    shell.scale.setScalar(1.09)
    shell.position.copy(center).multiplyScalar(-.09)
    shell.renderOrder = 1
    shell.userData.tabletopPiece = true
    shell.raycast = () => {}
    mesh.add(shell)
    return shell
  })
  return () => {
    shells.forEach(shell => shell.removeFromParent())
    material.dispose()
  }
}
