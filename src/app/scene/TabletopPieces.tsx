import {connectPiece,connectEquipment} from '../multiplayer/pieces'
import { createHeldCardPreview, type CardPeekArt } from './heldCardPreview'
import { formationDelta, insideSelection, startDieToss, advanceDieToss, type DieToss } from './tabletopSelection'
import { CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { EquipmentTable, compatibleSlots, type Player } from './tabletopEquipment'
import { boardSlot } from './tabletopSlots'
import { createContext, useContext, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { TABLE } from './TableSurface'
import { pieceOutline } from './pieceOutline'
import { dropSurfaceY } from './dropSurface'
import { groundedPieceY, rememberDieSeats, restoreDieSeats } from './diePlacement'
import { prepareCardSound, playCardActionSound } from '../dice/cardSound'
import { prepareTabletopAudio, playMiniatureSetDownSound } from '../dice/diceSound'

type CardInfo = {key:string;component:string;player:Player;slot:string}
type Piece = { preview?:CardPeekArt; marquee?:boolean; onRoll?:()=>void; onDrop?:(world:THREE.Vector3,group:boolean,player:Player)=>THREE.Vector3|null; card?:CardInfo; dieTrack?:string; root: THREE.Group; face: THREE.Group; flippable: boolean; flipWidth?: number }
type Drag = { clearOnClick?:boolean; members:{piece:Piece;start:THREE.Vector3;world:THREE.Vector3}[]; piece: Piece; pointer: number; x: number; y: number; start: THREE.Vector3; world: THREE.Vector3; anchor: THREE.Vector3; plane: THREE.Plane; moved: boolean; controls: { enabled: boolean } | null; enabled: boolean }
const Context = createContext<null | { enabled: boolean; localPlayer:Player; equipment:EquipmentTable; hover:(piece:Piece|null)=>void; equip:(piece:Piece)=>void; register:(piece:Piece)=>()=>void; start: (event: ThreeEvent<PointerEvent>, piece: Piece) => void; forget: (root: THREE.Group) => void }>(null)
export function useTabletopPieces() { return useContext(Context) }

const emptyCards:ReturnType<EquipmentTable['snapshot']>=[]
const emptySnapshot=()=>emptyCards
const emptySubscribe=()=>()=>{}
export function useEquipmentCards(){const api=useTabletopPieces();return useSyncExternalStore(api?.equipment.subscribe??emptySubscribe,api?.equipment.snapshot??emptySnapshot)}

/** One pointer/keyboard controller for all loose pieces. Dragging updates Three directly. */
export function TabletopPieces({ enabled, localPlayer = 'D', children, resolveSlot=boardSlot, tableHalf=TABLE.width / 2 - .5 }: { enabled: boolean; localPlayer?:Player; children: ReactNode; resolveSlot?:typeof boardSlot; tableHalf?:number }) {
  const { camera, gl, controls, scene } = useThree()
  const equipment=useMemo(()=>new EquipmentTable(),[])
  useEffect(()=>connectEquipment(equipment),[equipment])
  const registered=useRef(new Map<string,Piece>())
  const groupSelection=useRef(new Map<THREE.Group,Piece>())
  const outlines=useRef(new Map<THREE.Group,()=>void>())
  const tosses=useRef(new Map<THREE.Mesh,DieToss>())
  const marquee=useRef<{pointer:number;x:number;y:number;lastX:number;lastY:number;moved:boolean;enabled:boolean}|null>(null)
  const boxElement=useRef<HTMLDivElement|null>(null)
  const altHeld=useRef(false),peek=useRef<ReturnType<typeof createHeldCardPreview>|null>(null)
  useEffect(()=>{peek.current=createHeldCardPreview();return()=>{peek.current?.dispose();peek.current=null}},[])
  const hovered=useRef<Piece|null>(null)
  const selected = useRef<Piece | null>(null), drag = useRef<Drag | null>(null)
  const flips = useRef(new Map<THREE.Group, {piece: Piece; from: number; direction: number; elapsed: number}>())
  useFrame((_, delta) => {
    const previewPiece=hovered.current
    if(altHeld.current&&previewPiece?.preview)peek.current?.show(previewPiece.preview,Math.cos(previewPiece.face.rotation.z)<0)
    else peek.current?.hide()
    for(const [mesh,toss] of tosses.current){if(advanceDieToss(toss,delta)){tosses.current.delete(mesh);sound.current()}}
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
        if (drag.current?.piece.root !== flip.piece.root) playCardActionSound('flip')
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
    const align=(piece:Piece,target:NonNullable<ReturnType<typeof boardSlot>>)=>{
      place(piece,new THREE.Vector3(target.x,target.y,target.z))
      const parentYaw=new THREE.Euler().setFromQuaternion(piece.root.parent!.getWorldQuaternion(new THREE.Quaternion()),'YXZ').y
      piece.root.rotation.y=target.yaw-parentYaw
    }
    const equipTo=(piece:Piece,slot:string)=>{
      if(!piece.card)return
      const target=resolveSlot(localPlayer,slot)
      if(!target)return
      const displaced=equipment.equip(piece.card.key,localPlayer,slot)
      displaced.forEach((key)=>{const other=registered.current.get(key);if(other){
        // Leave replaced cards face-up in a visible staging area beside green's board.
        const mat=CHARACTER_MAT_PLACEMENTS[localPlayer],c=Math.cos(mat.yaw),s=Math.sin(mat.yaw)
        const positions=Array.from({length:16},(_,i)=>{const x=-3.7-(i%4)*.95,z=.9-Math.floor(i/4)*1.15;return new THREE.Vector3(mat.x+c*x+s*z,TABLE.topY+.008,mat.z-s*x+c*z)}).filter(p=>Math.abs(p.x)<tableHalf&&Math.abs(p.z)<tableHalf)
        const spot=positions.find(p=>![...registered.current.values()].some(c=>c.card&&c.root!==other.root&&c.root.getWorldPosition(new THREE.Vector3()).distanceTo(p)<.85))??positions[0]
        place(other,spot)
      }})
      align(piece,target)
    }
    const snap=(piece:Piece,world:THREE.Vector3)=>{
      if(piece.card){
        const candidates=compatibleSlots(piece.card.component).map(id=>resolveSlot(localPlayer,id)!).filter(Boolean)
          .sort((a,b)=>Math.hypot(world.x-a.x,world.z-a.z)-Math.hypot(world.x-b.x,world.z-b.z))
        const target=candidates[0]
        if(target&&Math.hypot(world.x-target.x,world.z-target.z)<=target.radius){equipTo(piece,target.id);return true}
        equipment.equip(piece.card.key,null,null)
      }else if(piece.dieTrack){
        const targets=Array.from({length:10},(_,i)=>resolveSlot(localPlayer,`die:${piece.dieTrack}:${i}`)!).filter(Boolean)
        const target=targets.filter(t=>Math.hypot(world.x-t.x,world.z-t.z)<=t.radius).find(t=>![...registered.current.values()].some(other=>other.root!==piece.root&&other.dieTrack&&other.root.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(t.x,t.y,t.z))<.06))
        if(target){restoreDieSeats(piece.root);align(piece,target);return true}
      }
      return false
    }
    const choose=(pieces:Piece[])=>{
      for(const dispose of outlines.current.values())dispose()
      outlines.current.clear();groupSelection.current.clear()
      for(const p of pieces){groupSelection.current.set(p.root,p);if(pieces.length>1&&!p.card&&!p.flippable)outlines.current.set(p.root,pieceOutline(p.root))}
    }
    const release = (cancel: boolean) => {
      const d = drag.current
      if (!d) return
      drag.current = null
      for(const member of d.members){
        const piece=member.piece
        if(cancel||!d.moved){piece.root.position.copy(member.start);continue}
        const world=piece.root.getWorldPosition(new THREE.Vector3())
        if(piece.onDrop){const result=piece.onDrop(world,d.members.length>1,localPlayer);if(result)place(piece,result);else piece.root.position.copy(member.start)}
        else if(d.members.length>1||!snap(piece,world)){
          world.y=groundedPieceY(piece.root,dropSurfaceY(scene,world.x,world.z))
          place(piece,world)
          if(d.members.length>1&&piece.card)equipment.equip(piece.card.key,null,null)
        }
      }
      if(!cancel&&d.moved){
        if(d.members.some(m=>m.piece.card||m.piece.flippable))playCardActionSound('drop')
        if(d.members.some(m=>!m.piece.card&&!m.piece.flippable))sound.current()
      }
      if(!cancel&&!d.moved&&d.clearOnClick)choose([])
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
      const shift=formationDelta(d.members.map(m=>m.world),p.x-d.anchor.x,p.z-d.anchor.z,tableHalf)
      for(const m of d.members)place(m.piece,m.world.clone().add(shift).add(new THREE.Vector3(0,.5,0)))
    }
    return {
      enabled, localPlayer, move, release, equipment, choose,
      hover(piece:Piece|null){hovered.current=piece},
      register(piece:Piece){const id=piece.card?.key??piece.root.uuid;registered.current.set(id,piece);if(piece.card)equipment.register({...piece.card});return()=>{registered.current.delete(id);if(piece.card)equipment.remove(id)}},
      equip(piece:Piece){if(!enabled||!piece.card)return;const slots=compatibleSlots(piece.card.component);const current=equipment.snapshot().find(c=>c.key===piece.card!.key);const preferred=current?.player===localPlayer&&current.slot&&slots.includes(current.slot)?current.slot:slots.includes(piece.card.slot)?piece.card.slot:slots.find(slot=>!equipment.snapshot().some(c=>c.player===localPlayer&&c.slot===slot))??slots[0];if(preferred){prepareTabletopAudio();equipTo(piece,preferred);playCardActionSound('equip')}},
      start(e: ThreeEvent<PointerEvent>, piece: Piece) {
        if (!enabled || e.button!==0 || drag.current) return
        const orbit = controls as unknown as {enabled:boolean} | null
        if (orbit && !orbit.enabled) return
        e.stopPropagation(); piece.root.userData.networkRemote=false; selected.current=piece; prepareTabletopAudio()
        if(piece.card||piece.flippable)prepareCardSound()
        if(!groupSelection.current.has(piece.root))choose([piece])
        for(const p of groupSelection.current.values())if(p.dieTrack)rememberDieSeats(p.root)
        for(const p of groupSelection.current.values())if(!p.onRoll)p.root.traverse(o=>{if(o instanceof THREE.Mesh){const toss=tosses.current.get(o);if(toss)advanceDieToss(toss,toss.duration);tosses.current.delete(o)}})
        const members=[...groupSelection.current.values()].map(p=>({piece:p,start:p.root.position.clone(),world:p.root.getWorldPosition(new THREE.Vector3())}))

        const world=piece.root.getWorldPosition(new THREE.Vector3())
        const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-world.y-0.5)
        const anchor=project(e.clientX,e.clientY,plane)
        if (!anchor) return
        drag.current={members,piece,pointer:e.pointerId,x:e.clientX,y:e.clientY,start:piece.root.position.clone(),world,anchor,plane,moved:false,controls:orbit,enabled:orbit?.enabled??true}
        if(orbit) orbit.enabled=false
        gl.domElement.setPointerCapture(e.pointerId); gl.domElement.style.cursor='grabbing'
      },
      forget(root: THREE.Group) { groupSelection.current.delete(root);outlines.current.get(root)?.();outlines.current.delete(root);root.traverse(o=>{if(o instanceof THREE.Mesh)tosses.current.delete(o)}); for (const [face, flip] of flips.current) if(flip.piece.root===root){face.rotation.z=flip.from+flip.direction*Math.PI;face.position.set(0,0,0);flips.current.delete(face)}; if(drag.current?.piece.root===root) release(true); if(selected.current?.root===root)selected.current=null; if(hovered.current?.root===root)hovered.current=null },
    }
  }, [enabled,localPlayer,camera,gl,controls,scene,equipment,resolveSlot,tableHalf])
  useEffect(() => {
    const canvas=gl.domElement
    const overlay=document.createElement('div');Object.assign(overlay.style,{position:'fixed',pointerEvents:'none',border:'1px solid #80d8ff',background:'#80d8ff22',zIndex:'9999',display:'none'});document.body.append(overlay);boxElement.current=overlay
    const down=(e:PointerEvent)=>{
      if(e.target!==canvas||e.defaultPrevented||!enabled||e.button!==0||drag.current||(controls as unknown as {enabled:boolean}|null)?.enabled===false)return
      if(groupSelection.current.size>1){const first=[...groupSelection.current.values()][0];api.start(e as unknown as ThreeEvent<PointerEvent>,first);const started=drag.current as Drag|null;if(started)started.clearOnClick=true;return}
      selected.current=null
      const orbit=controls as unknown as {enabled:boolean}|null
      marquee.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false,enabled:orbit?.enabled??true}
      if(orbit)orbit.enabled=false
      canvas.setPointerCapture(e.pointerId)
    }
    const boxMove=(e:PointerEvent)=>{
      const m=marquee.current;if(!m||m.pointer!==e.pointerId)return
      m.lastX=e.clientX;m.lastY=e.clientY;m.moved ||= Math.hypot(e.clientX-m.x,e.clientY-m.y)>4
      if(m.moved)Object.assign(overlay.style,{display:'block',left:Math.min(m.x,e.clientX)+'px',top:Math.min(m.y,e.clientY)+'px',width:Math.abs(e.clientX-m.x)+'px',height:Math.abs(e.clientY-m.y)+'px'})
    }
    const endBox=(cancel=false)=>{
      const m=marquee.current;if(!m)return
      marquee.current=null;overlay.style.display='none'
      if(!cancel){camera.updateMatrixWorld();api.choose(m.moved?[...registered.current.values()].filter(p=>p.marquee!==false&&insideSelection(new THREE.Box3().setFromObject(p.root).getCenter(new THREE.Vector3()),camera,canvas.getBoundingClientRect(),{x:m.x,y:m.y},{x:m.lastX,y:m.lastY})):[])}
      if(controls)(controls as unknown as {enabled:boolean}).enabled=m.enabled
      if(canvas.hasPointerCapture(m.pointer))canvas.releasePointerCapture(m.pointer)
    }
    const up=(e:PointerEvent)=>{if(marquee.current?.pointer===e.pointerId){boxMove(e);endBox()}else if(drag.current?.pointer===e.pointerId){api.move(e);api.release(false)}}
    const cancel=()=>{altHeld.current=false;peek.current?.hide();api.release(true);endBox(true)}
    const lost=(e:PointerEvent)=>{if(drag.current?.pointer===e.pointerId||marquee.current?.pointer===e.pointerId)cancel()}
    const deselect=()=>{selected.current=null;api.choose([])}
    const keyUp=(e:KeyboardEvent)=>{if(e.key==='Alt'||!e.altKey){altHeld.current=false;peek.current?.hide()}}
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Alt'&&!e.ctrlKey&&!e.metaKey&&!(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable="true"],[role="dialog"]'))){e.preventDefault();altHeld.current=true;return}
      if(e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable="true"],[role="dialog"]')))return
      if(e.key==='Escape'){cancel();deselect()}
      if(enabled&&e.key.toLowerCase()==='r'&&!e.repeat){
        e.preventDefault();if(drag.current)api.release(false);prepareTabletopAudio()
        for(const p of groupSelection.current.values())if(p.dieTrack)rememberDieSeats(p.root)
        for(const p of groupSelection.current.values())if(p.onRoll)p.onRoll();else p.root.traverse(o=>{if(o instanceof THREE.Mesh&&!tosses.current.has(o)){const toss=startDieToss(o,Math.random,p.root,(x,z)=>dropSurfaceY(scene,x,z));if(toss)tosses.current.set(o,toss)}})
      }
      const target=drag.current?.piece??hovered.current??selected.current
      if(enabled && e.key.toLowerCase()==='f' && !e.repeat && target?.flippable){
        e.preventDefault()
        prepareCardSound()
        const piece=target
        if(!flips.current.has(piece.face)) flips.current.set(piece.face,{piece,from:piece.face.rotation.z,direction:Math.cos(piece.face.rotation.z)<0?-1:1,elapsed:0})
      }
    }
    // Bubble after the canvas's R3F handlers, so pieces claim the press first.
    window.addEventListener('pointerdown',down)
    window.addEventListener('pointermove',boxMove)
    window.addEventListener('pointermove',api.move);window.addEventListener('pointerup',up)
    window.addEventListener('pointercancel',lost);window.addEventListener('blur',cancel);window.addEventListener('keydown',key);window.addEventListener('keyup',keyUp)
    gl.domElement.addEventListener('lostpointercapture',lost)
    return()=>{cancel();api.choose([]);overlay.remove();window.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',boxMove);window.removeEventListener('pointermove',api.move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',lost);window.removeEventListener('blur',cancel);window.removeEventListener('keydown',key);window.removeEventListener('keyup',keyUp);gl.domElement.removeEventListener('lostpointercapture',lost)}
  },[api,enabled,gl,camera,controls])
  return <Context.Provider value={api}>{children}</Context.Provider>
}

export function TabletopPiece({ preview, position, flippable=false, flipWidth, card, dieTrack, onDrop, onRoll, dragHandleOnly=false, children, onInspect }: { preview?:CardPeekArt; position: [number,number,number]; flippable?: boolean; flipWidth?: number; card?:CardInfo; dieTrack?:string; onDrop?:Piece['onDrop']; onRoll?:()=>void; dragHandleOnly?:boolean; children: ReactNode; onInspect?:()=>void }) {
  const api=useTabletopPieces(),root=useRef<THREE.Group>(null),face=useRef<THREE.Group>(null)
  const rollRef=useRef(onRoll);rollRef.current=onRoll
  const piece=()=>root.current&&face.current?{preview,root:root.current,face:face.current,flippable,flipWidth,card,dieTrack,onDrop,marquee:!dragHandleOnly,onRoll:onRoll?()=>rollRef.current?.():undefined}:null
  const latest=useRef(api);latest.current=api
  useEffect(()=>{const p=piece();return p?connectPiece(p):undefined},[api?.equipment,card?.key])
  useEffect(()=>{const p=piece();return p?latest.current?.register(p):undefined},[api?.equipment,card?.key,card?.component,dieTrack,onDrop,onRoll])
  useEffect(()=>{const object=root.current;return()=>{if(object)api?.forget(object)}},[api])
  return <group ref={root} position={position} userData={{tabletopPiece:true}}
    onPointerDown={e=>{if(dragHandleOnly){let o:THREE.Object3D|null=e.object;while(o&&o!==root.current&&!o.userData.dragHandle)o=o.parent;if(!o?.userData.dragHandle)return}const p=piece();if(!p)return;if(e.button===2&&card&&api?.enabled){e.stopPropagation();return}api?.start(e,p)}}
    onContextMenu={e=>{if(card&&api?.enabled){e.stopPropagation();e.nativeEvent.preventDefault();const p=piece();if(p)api.equip(p)}}}
    onClick={e=>{e.stopPropagation();if(!api?.enabled&&e.delta<4)onInspect?.()}}
    onDoubleClick={e=>{e.stopPropagation();onInspect?.()}}
    onPointerOver={e=>{e.stopPropagation();api?.hover(piece())}} onPointerOut={()=>api?.hover(null)}>
    <group ref={face}>{children}</group>
  </group>
}
