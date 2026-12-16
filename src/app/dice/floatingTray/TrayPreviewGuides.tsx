import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { chamferedRectPerimeter } from './createFloatingTrayGeometry'
import { floatingTrayInterior, type FloatingTrayParams } from './floatingTrayTypes'

export type TrayPreviewView = 'perspective' | 'top' | 'front'
export function TrayPreviewCamera({ view }: { view: TrayPreviewView }) {
  const { camera, size } = useThree()
  useEffect(() => {
    const halfFov = THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)
    const angle = Math.atan(Math.tan(halfFov) * Math.min(1, size.width / size.height))
    const distance = Math.max(10, 3 / Math.sin(angle)) * 1.1
    camera.position.set(...(view === 'top' ? [0, 1, .001] : view === 'front' ? [0, .06, 1] : [5.5, 6.5, 9]) as [number, number, number])
    camera.position.normalize().multiplyScalar(distance)
    camera.lookAt(0, .3, 0)
    camera.updateProjectionMatrix()
  }, [camera, view, size.width, size.height])
  return null
}

export function TrayPreviewGuides({ params }: { params: FloatingTrayParams }) {
  const geometry = useMemo(() => {
    const i = floatingTrayInterior(params)
    const bottom = chamferedRectPerimeter(i.halfW, i.halfD, i.cornerChamfer, params.floatHeight + i.floorY + .002)
    const top = bottom.map(p => p.clone().add(new THREE.Vector3(0, i.wallInnerH, 0)))
    const points: THREE.Vector3[] = []
    for(let n=0;n<bottom.length-1;n++) points.push(bottom[n]!,bottom[n+1]!,top[n]!,top[n+1]!,bottom[n]!,top[n]!)
    return new THREE.BufferGeometry().setFromPoints(points)
  }, [params])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <lineSegments geometry={geometry} renderOrder={10} raycast={() => {}}>
    <lineBasicMaterial color="#ffdf85" depthTest={false} transparent opacity={.8} />
  </lineSegments>
}
