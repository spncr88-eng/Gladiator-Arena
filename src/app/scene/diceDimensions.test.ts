import { expect, it } from 'vitest'
import * as THREE from 'three'
import { createBeveledOctahedron } from '../dice/geometry/beveledOctahedron'
import { STANDARD_D8_TIP_WORLD, WORLD_UNITS_PER_MM, BOARD_D8_TIP_WORLD, TRAY_D8_TIP_WORLD, tipToFaceMm } from './diceDimensions'
it('constructs a reference 16 mm across opposite faces using the actual octahedron geometry', () => {
 const {geometry,faceNormals}=createBeveledOctahedron(.42,.032)
 const positions=geometry.getAttribute('position'),v=new THREE.Vector3();let lo=Infinity,hi=-Infinity
 for(let i=0;i<positions.count;i++){const d=v.fromBufferAttribute(positions,i).dot(faceNormals[0]);lo=Math.min(lo,d);hi=Math.max(hi,d)}
 expect((hi-lo)*STANDARD_D8_TIP_WORLD/.84/WORLD_UNITS_PER_MM).toBeCloseTo(16,4)
 expect(tipToFaceMm(BOARD_D8_TIP_WORLD)).toBeCloseTo(7.10,2)
 expect(tipToFaceMm(TRAY_D8_TIP_WORLD)).toBeCloseTo(36.30,2)
 expect(TRAY_D8_TIP_WORLD/BOARD_D8_TIP_WORLD).toBeCloseTo(5.1111,4)
 geometry.dispose()
})
