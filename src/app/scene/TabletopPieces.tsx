import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { TABLE } from './TableSurface'
import { prepareTabletopAudio, playMiniatureSetDownSound } from '../dice/diceSound'

type Piece = { root: THREE.Group; face: THREE.Group; flippable: boolean; flipWidth?: number }
type Drag = { piece: Piece; pointer: number; x: number; y: number; start: THREE.Vector3; world: THREE.Vector3; anchor: THREE.Vector3; plane: THREE.Plane; moved: boolean; controls: { enabled: boolean } | null; enabled: boolean }
const Context = createContext<null | { enabled: boolean; start: (event: ThreeEvent<PointerEvent>, piece: Piece) => void; forget: (root: THREE.Group) => void }>(null)
export function useTabletopPieces() { return useContext(Context) }

/** One pointer/keyboard controller for all loose pieces. Dragging updates Three directly. */
export function TabletopPieces({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const { camera, gl, controls, scene } = useThree()
  const selected = useRef<Piece | null>(null), drag = useRef<Drag | null>(null)
  const flips = useRef(new Map<THREE.Group, {piece: Piece; from: number; direction: number; elapsed: number}>())
  useFrame((_, delta) => {
    for (const [face, flip] of flips.current) {
      flip.elapsed = Math.min(0.46, flip.elapsed + delta)
      const t = flip.elapsed / 0.46, eased = t*t*(3-2*t)
      const arc = Math.sin(Math.PI * eased), width = flip.piece.flipWidth ?? 1.2
      // Front turns left; the back retraces the turn to the right.
      face.rotation.z = flip.from + flip.direction * Math.PI * eased
      face.position.set(-flip.direction * width * 0.12 * arc, (width / 2 + 0.12) * arc, 0)
      if (t === 1) {
        face.rotation.z = flip.from + flip.direction * Math.PI
        face.position.set(0,0,0)
        flips.current.delete(face)
        if (drag.current?.piece.root !== flip.piece.root) sound.current()
      }
    }
  })
  const sound = useRef(playMiniatureSetDownSound); sound.current = playMiniatureSetDownSound
  const api = useMemo(() => {
    const ray = new THREE.Raycaster(), point = new THREE.Vector3()
    const project = (x: number, y: number, plane: THREE.Plane) => {
      const r = gl.domElement.getBoundingClientRect()
      ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1, -(y-r.top)/r.height*2+1), camera)
      return ray.ray.intersectPlane(plane, point)?.clone()
    }
    const place = (piece: Piece, world: THREE.Vector3) => {
      piece.root.position.copy(piece.root.parent!.worldToLocal(world.clone()))
      piece.root.updateMatrixWorld(true)
    }
    const release = (cancel: boolean) => {
      const d = drag.current
      if (!d) return
      drag.current = null
      if (cancel || !d.moved) d.piece.root.position.copy(d.start)
      else {
        const world = d.piece.root.getWorldPosition(new THREE.Vector3())
        // Raycast only at release; exclude loose pieces and invisible physics walls.
        const ground = new THREE.Raycaster(new THREE.Vector3(world.x, 15, world.z), new THREE.Vector3(0,-1,0))
        const hit = ground.intersectObjects(scene.children, true).find(h => {
          if (!(h.object instanceof THREE.Mesh)) return false
          for (let o: THREE.Object3D | null = h.object; o; o=o.parent) if (!o.visible || o.userData.tabletopPiece) return false
          return h.point.y >= TABLE.topY - 0.01 && h.point.y < 4
        })
        world.y = (hit?.point.y ?? TABLE.topY) + 0.008
        place(d.piece, world)
        sound.current()
      }
      if (d.controls) d.controls.enabled = d.enabled
      gl.domElement.style.cursor = ''
      if (gl.domElement.hasPointerCapture(d.pointer)) gl.domElement.releasePointerCapture(d.pointer)
    }
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d || e.pointerId !== d.pointer) return
      if (!d.moved && Math.hypot(e.clientX-d.x,e.clientY-d.y)<3) return
      const p = project(e.clientX,e.clientY,d.plane)
      if (!p) return
      d.moved = true
      place(d.piece, new THREE.Vector3(
        THREE.MathUtils.clamp(d.world.x+p.x-d.anchor.x,-TABLE.width/2+0.5,TABLE.width/2-0.5),
        d.world.y+0.5,
        THREE.MathUtils.clamp(d.world.z+p.z-d.anchor.z,-TABLE.depth/2+0.5,TABLE.depth/2-0.5)))
    }
    return {
      enabled, move, release,
      start(e: ThreeEvent<PointerEvent>, piece: Piece) {
        if (!enabled || e.button!==0 || drag.current) return
        const orbit = controls as {enabled:boolean} | null
        if (orbit && !orbit.enabled) return
        e.stopPropagation(); selected.current=piece; prepareTabletopAudio()
        const world=piece.root.getWorldPosition(new THREE.Vector3())
        const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-world.y-0.5)
        const anchor=project(e.clientX,e.clientY,plane)
        if (!anchor) return
        drag.current={piece,pointer:e.pointerId,x:e.clientX,y:e.clientY,start:piece.root.position.clone(),world,anchor,plane,moved:false,controls:orbit,enabled:orbit?.enabled??true}
        if(orbit) orbit.enabled=false
        gl.domElement.setPointerCapture(e.pointerId); gl.domElement.style.cursor='grabbing'
      },
      forget(root: THREE.Group) { for (const [face, flip] of flips.current) if(flip.piece.root===root){face.rotation.z=flip.from+flip.direction*Math.PI;face.position.set(0,0,0);flips.current.delete(face)}; if(drag.current?.piece.root===root) release(true); if(selected.current?.root===root)selected.current=null },
    }
  }, [enabled,camera,gl,controls,scene])
  useEffect(() => {
    const up=(e:PointerEvent)=>{if(drag.current?.pointer===e.pointerId){api.move(e);api.release(false)}}
    const cancel=()=>api.release(true)
    const lost=(e:PointerEvent)=>{if(drag.current?.pointer===e.pointerId)cancel()}
    const deselect=()=>{selected.current=null}
    const key=(e:KeyboardEvent)=>{
      if(e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable="true"],[role="dialog"]')))return
      if(e.key==='Escape'){cancel();deselect()}
      if(enabled && e.key.toLowerCase()==='f' && !e.repeat && selected.current?.flippable){
        e.preventDefault()
        const piece=selected.current
        if(!flips.current.has(piece.face)) flips.current.set(piece.face,{piece,from:piece.face.rotation.z,direction:Math.cos(piece.face.rotation.z)<0?-1:1,elapsed:0})
      }
    }
    gl.domElement.addEventListener('pointerdown',deselect,true)
    window.addEventListener('pointermove',api.move);window.addEventListener('pointerup',up)
    window.addEventListener('pointercancel',lost);window.addEventListener('blur',cancel);window.addEventListener('keydown',key)
    gl.domElement.addEventListener('lostpointercapture',lost)
    return()=>{cancel();gl.domElement.removeEventListener('pointerdown',deselect,true);window.removeEventListener('pointermove',api.move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',lost);window.removeEventListener('blur',cancel);window.removeEventListener('keydown',key);gl.domElement.removeEventListener('lostpointercapture',lost)}
  },[api,enabled,gl])
  return <Context.Provider value={api}>{children}</Context.Provider>
}

export function TabletopPiece({ position, flippable=false, flipWidth, children, onInspect }: { position: [number,number,number]; flippable?: boolean; flipWidth?: number; children: ReactNode; onInspect?:()=>void }) {
  const api=useTabletopPieces(),root=useRef<THREE.Group>(null),face=useRef<THREE.Group>(null)
  useEffect(()=>{const object=root.current;return()=>{if(object)api?.forget(object)}},[api])
  return <group ref={root} position={position} userData={{tabletopPiece:true}}
    onPointerDown={e=>{if(root.current&&face.current)api?.start(e,{root:root.current,face:face.current,flippable,flipWidth})}}
    onClick={e=>{e.stopPropagation();if(!api?.enabled&&e.delta<4)onInspect?.()}}
    onDoubleClick={e=>{e.stopPropagation();onInspect?.()}}
    onPointerOver={e=>{e.stopPropagation()}}>
    <group ref={face}>{children}</group>
  </group>
}
