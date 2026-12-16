/** @vitest-environment jsdom */
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, fireEvent } from '@testing-library/react'
import * as THREE from 'three'
import { TabletopPieces, useTabletopPieces } from './TabletopPieces'
import { blackCards } from './blackPlayerBoard/layout'
import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import type { ThreeEvent } from '@react-three/fiber'
import { playMiniatureSetDownSound } from '../dice/diceSound'
import { playCardActionSound } from '../dice/cardSound'
import { dieBottomWorld } from './diePlacement'
vi.mock('../dice/cardSound',()=>({prepareCardSound:vi.fn(),playCardActionSound:vi.fn()}))
let frame: (_: unknown, delta: number) => void
vi.mock('@react-three/fiber',()=>({useThree:()=>view,useFrame:(fn:typeof frame)=>{frame=fn}}))
vi.mock('../dice/diceSound',()=>({prepareTabletopAudio:vi.fn(),playMiniatureSetDownSound:vi.fn()}))
const canvas=document.createElement('canvas')
canvas.getBoundingClientRect=()=>({left:0,top:0,width:800,height:600,right:800,bottom:600,x:0,y:0,toJSON(){}})
canvas.setPointerCapture=vi.fn();canvas.hasPointerCapture=()=>false
const camera=new THREE.PerspectiveCamera(40,800/600,.1,100)
camera.position.set(0,10,10);camera.lookAt(0,0,0);camera.updateMatrixWorld()
const view={camera,gl:{domElement:canvas},controls:{enabled:true},scene:new THREE.Scene()}
let api:ReturnType<typeof useTabletopPieces>
function Probe(){api=useTabletopPieces();return null}
function setup(enabled=true){
  document.body.append(canvas)
  render(<TabletopPieces enabled={enabled}><Probe/></TabletopPieces>)
  const parent=new THREE.Group();parent.scale.setScalar(.42);parent.rotation.y=Math.PI/2;parent.position.set(3,0,2)
  const root=new THREE.Group(),face=new THREE.Group();root.add(face);parent.add(root);root.position.set(1,.2,1);parent.updateMatrixWorld(true)
  const start=(x=400,y=300)=>api!.start({button:0,pointerId:1,clientX:x,clientY:y,stopPropagation:vi.fn()} as unknown as ThreeEvent<PointerEvent>,{root,face,flippable:true})
  return {root,face,start}
}
function pointer(type:string,x:number,y:number){const e=new MouseEvent(type,{clientX:x,clientY:y});Object.defineProperty(e,'pointerId',{value:1});window.dispatchEvent(e)}
afterEach(()=>{cleanup();canvas.remove();vi.clearAllMocks();view.controls.enabled=true})
it('flips only the selected card once per press and ignores typing and modifier shortcuts',()=>{
  const {face,start}=setup();start();pointer('pointerup',400,300)
  fireEvent.keyDown(window,{key:'f'});expect(face.rotation.z).toBe(0)
  frame(null,.23);expect(face.rotation.z).toBeCloseTo(Math.PI/2);expect(face.position.y).toBeGreaterThan(.6);expect(face.position.x).toBeLessThan(0)
  frame(null,.23);expect(face.rotation.z).toBe(Math.PI);expect(face.position.y).toBe(0);expect(playCardActionSound).toHaveBeenLastCalledWith('flip')
  fireEvent.keyDown(window,{key:'f',repeat:true});expect(face.rotation.z).toBe(Math.PI)
  fireEvent.keyDown(window,{key:'f',ctrlKey:true});expect(face.rotation.z).toBe(Math.PI)
  const input=document.createElement('input');document.body.append(input);fireEvent.keyDown(input,{key:'f'});input.remove();expect(face.rotation.z).toBe(Math.PI)
  fireEvent.keyDown(window,{key:'f'});frame(null,.23)
  expect(face.rotation.z).toBeCloseTo(Math.PI/2);expect(face.position.x).toBeGreaterThan(0);expect(face.position.y).toBeGreaterThan(.6)
  frame(null,.23);expect(face.rotation.z).toBe(0);expect(face.position.length()).toBe(0)
})
it('keeps a click stationary and cancels a drag under rotated, scaled board parents',()=>{
  const {root,start}=setup(),initial=root.position.clone();start();pointer('pointerup',400,300)
  expect(root.position.equals(initial)).toBe(true);expect(playMiniatureSetDownSound).not.toHaveBeenCalled()
  start();pointer('pointermove',450,325);expect(root.position.equals(initial)).toBe(false);expect(view.controls.enabled).toBe(false)
  fireEvent.keyDown(window,{key:'Escape'});expect(root.position.equals(initial)).toBe(true);expect(view.controls.enabled).toBe(true)
  expect(playMiniatureSetDownSound).not.toHaveBeenCalled()
})
it('drops at the release coordinates on the table and sounds once',()=>{
  const {root,start}=setup();start();pointer('pointerup',460,320)
  expect(root.getWorldPosition(new THREE.Vector3()).y).toBeCloseTo(-.012)
  expect(view.controls.enabled).toBe(true);expect(playCardActionSound).toHaveBeenCalledTimes(1)
  expect(playMiniatureSetDownSound).not.toHaveBeenCalled();expect(playCardActionSound).toHaveBeenLastCalledWith('drop')
  pointer('pointerup',460,320);expect(playCardActionSound).toHaveBeenCalledTimes(1)
})
it('does not grab or flip pieces in automated mode',()=>{
  const {root,face,start}=setup(false),initial=root.position.clone();start();pointer('pointerup',460,320);fireEvent.keyDown(window,{key:'f'})
  expect(root.position.equals(initial)).toBe(true);expect(face.rotation.z).toBe(0);expect(playMiniatureSetDownSound).not.toHaveBeenCalled()
})

it('flips a hovered card without first selecting it',()=>{
  const {root,face}=setup()
  api!.hover({root,face,flippable:true})
  fireEvent.keyDown(window,{key:'f'});frame(null,.46)
  expect(face.rotation.z).toBe(Math.PI)
  api!.hover(null);fireEvent.keyDown(window,{key:'f'});frame(null,.46)
  expect(face.rotation.z).toBe(Math.PI)
})
it('equips a card from a rotated parent into the green world slot',()=>{
  const {root,face}=setup()
  const piece={root,face,flippable:true,card:{key:'remote-gladius',component:'gladius',player:'A' as const,slot:'weapon'}}
  const unregister=api!.register(piece)
  api!.equip(piece)
  expect(playCardActionSound).toHaveBeenLastCalledWith('equip')
  const assigned=api!.equipment.snapshot().find(c=>c.key==='remote-gladius')!
  expect(assigned.player).toBe('D');expect(assigned.slot).toBe('weapon')
  const world=root.getWorldPosition(new THREE.Vector3())
  const weapon = blackCards.find(card => card.id === 'weapon')!
  expect(world.x).toBeCloseTo(weapon.x*ARENA_BOARD_SCALE);expect(world.z).toBeCloseTo(CHARACTER_MAT_PLACEMENTS.D.z+weapon.z*ARENA_BOARD_SCALE)
  expect(new THREE.Vector3(0,0,1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())).z).toBeCloseTo(1)
  unregister()
})

it('switches equipment targets across all four colors without resetting existing assignments',()=>{
  const view=render(<TabletopPieces enabled localPlayer="A"><Probe/></TabletopPieces>)
  const parent=new THREE.Group(),root=new THREE.Group(),face=new THREE.Group();parent.add(root);root.add(face);parent.updateMatrixWorld(true)
  const piece={root,face,flippable:true,card:{key:'switching-sword',component:'gladius',player:'A' as const,slot:'weapon'}}
  const unregister=api!.register(piece)
  for(const player of ['A','B','C','D'] as const){
    const before=api!.equipment.snapshot()
    view.rerender(<TabletopPieces enabled localPlayer={player}><Probe/></TabletopPieces>)
    expect(api!.equipment.snapshot()).toBe(before)
    api!.equip(piece)
    expect(api!.equipment.snapshot().find(c=>c.key==='switching-sword')?.player).toBe(player)
    const world=root.getWorldPosition(new THREE.Vector3())
    if(player==='A')expect(world.x).toBeLessThan(-10)
    if(player==='B')expect(world.x).toBeGreaterThan(10)
    if(player==='C')expect(world.z).toBeLessThan(-10)
    if(player==='D')expect(world.z).toBeGreaterThan(10)
  }
  unregister()
})

it('box-selects pieces and moves their formation together, with Escape restoring every piece',()=>{
 setup()
 const roots=[new THREE.Group(),new THREE.Group()]
 const items=roots.map((root,i)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.2));root.add(mesh);root.position.set(i*.7,0,0);view.scene.add(root);return {root,face:root,flippable:false}})
 const unregister=items.map(p=>api!.register(p))
 function down(x:number,y:number){const e=new MouseEvent('pointerdown',{bubbles:true,button:0,clientX:x,clientY:y});Object.defineProperty(e,'pointerId',{value:1});canvas.dispatchEvent(e)}
 down(350,250);pointer('pointermove',470,350);pointer('pointerup',470,350)
 const initial=roots.map(r=>r.position.clone())
 api!.start({button:0,pointerId:1,clientX:400,clientY:300,stopPropagation:vi.fn()} as unknown as ThreeEvent<PointerEvent>,items[0])
 pointer('pointermove',450,320)
 expect(roots[0].position.x).not.toBe(initial[0].x)
 expect(roots[1].position.x-roots[0].position.x).toBeCloseTo(.7)
 expect(roots[1].position.z-roots[0].position.z).toBeCloseTo(0)
 fireEvent.keyDown(window,{key:'Escape'})
 roots.forEach((r,i)=>expect(r.position.toArray()).toEqual(initial[i].toArray()))
 unregister.forEach(f=>f());roots.forEach(r=>view.scene.remove(r))
})

it('lets a piece claim the press before empty-space selection, regardless of canvas listener order',()=>{
 const {root,start}=setup(),initial=root.position.clone()
 // R3F can attach its canvas listener after the provider's effect.
 const pieceDown=()=>start()
 canvas.addEventListener('pointerdown',pieceDown)
 try {
  const e=new MouseEvent('pointerdown',{bubbles:true,button:0,clientX:400,clientY:300})
  Object.defineProperty(e,'pointerId',{value:1});canvas.dispatchEvent(e)
  pointer('pointermove',450,325)
  expect(root.position.equals(initial)).toBe(false)
  expect(document.body.querySelector<HTMLElement>('div[style*="9999"]')?.style.display).toBe('none')
  pointer('pointerup',450,325)
  expect(view.controls.enabled).toBe(true)
  expect(playCardActionSound).toHaveBeenCalledTimes(1)
 } finally {canvas.removeEventListener('pointerdown',pieceDown)}
})
it('does not draw a selection box when the press is already claimed',()=>{
  setup()
  const down=new MouseEvent('pointerdown',{bubbles:true,cancelable:true,button:0,clientX:120,clientY:140})
  Object.defineProperty(down,'pointerId',{value:1})
  down.preventDefault()
  canvas.dispatchEvent(down)
  pointer('pointermove',240,280)
  expect(document.body.querySelector<HTMLElement>('div[style*="9999"]')?.style.display).toBe('none')
  expect(view.controls.enabled).toBe(true)
})
it('shows only the hovered card while Alt is held, switches cards, and clears on release or blur',()=>{
 const drawImage=vi.fn(),context=vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({drawImage} as unknown as CanvasRenderingContext2D)
 try {
  const {root,face}=setup(),front=new THREE.CanvasTexture(document.createElement('canvas')),back=new THREE.CanvasTexture(document.createElement('canvas'))
  const piece={root,face,flippable:true,preview:{front,back,title:'Gladius'}}
  api!.hover(piece)
  fireEvent.keyDown(window,{key:'Alt',altKey:true});frame(null,.016)
  const overlay=document.querySelector<HTMLElement>('[aria-label="Gladius close-up"]')!
  expect(overlay.style.display).toBe('flex');expect(overlay.style.pointerEvents).toBe('none')
  frame(null,.016);expect(drawImage).toHaveBeenCalledTimes(1)
  api!.hover({...piece,preview:{front:back,title:'Dagger'}});frame(null,.016)
  expect(overlay.getAttribute('aria-label')).toBe('Dagger close-up')
  api!.hover(null);frame(null,.016);expect(overlay.style.display).toBe('none')
  api!.hover(piece);face.rotation.z=Math.PI;frame(null,.016)
  expect(overlay.getAttribute('aria-label')).toBe('Card back close-up')
  fireEvent.keyUp(window,{key:'Alt'});expect(overlay.style.display).toBe('none')
  fireEvent.keyDown(window,{key:'Alt',altKey:true});frame(null,.016)
  fireEvent.blur(window);expect(overlay.style.display).toBe('none')
  frame(null,.016);expect(overlay.style.display).toBe('none')
  const input=document.createElement('input');document.body.append(input)
  fireEvent.keyDown(input,{key:'Alt',altKey:true});frame(null,.016)
  expect(overlay.style.display).toBe('none');input.remove()
 } finally {context.mockRestore()}
})
it('equips an owned loose hammer instead of targeting its staging location',()=>{
 const {root,face}=setup()
 const piece={root,face,flippable:true,card:{key:'draft-hammer',component:'war-hammer',player:'D' as const,slot:'loose'}}
 const unregister=api!.register(piece);api!.equip(piece)
 expect(api!.equipment.snapshot().find(c=>c.key==='draft-hammer')?.slot).toBe('weapon')
 unregister()
})

it.each(['selected', 'held', 'group'])('R rolls %s dice and keeps their hulls above the table', mode => {
 setup()
 const items = Array.from({length: mode === 'group' ? 2 : 1}, (_, i) => {
  const root = new THREE.Group(), face = new THREE.Group(), mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.2))
  root.add(face); face.add(mesh); root.position.set(i * .7, 0, 0); root.userData.tabletopPiece = true
  mesh.position.y = .02; mesh.userData.rollNormals = [new THREE.Vector3(1, 1, 1).normalize()]
  view.scene.add(root)
  return {root, face, mesh, flippable:false, dieTrack:'attack'}
 })
 const unregister = items.map(p => api!.register(p))
 try {
  if (mode === 'group') {
   const e = new MouseEvent('pointerdown', {bubbles:true, button:0, clientX:350, clientY:250})
   Object.defineProperty(e, 'pointerId', {value:1}); canvas.dispatchEvent(e)
   pointer('pointermove', 470, 350); pointer('pointerup', 470, 350)
  } else {
   api!.start({button:0,pointerId:1,clientX:400,clientY:300,stopPropagation:vi.fn()} as unknown as ThreeEvent<PointerEvent>, items[0])
   if (mode === 'selected') {
    pointer('pointerup', 460, 320)
    expect(dieBottomWorld(items[0].root)).toBeCloseTo(-.012)
   } else pointer('pointermove', 460, 320)
  }
  fireEvent.keyDown(window, {key:'r'}); frame(null, 2)
  for (const p of items) {
   expect(dieBottomWorld(p.root)).toBeCloseTo(-.012)
   expect(p.mesh.userData.rollNormals[0].clone().applyQuaternion(p.mesh.quaternion).y).toBeCloseTo(1)
  }
  expect(view.controls.enabled).toBe(true)
  const landed = items.map(p => p.root.position.clone())
  fireEvent.keyDown(window, {key:'r',repeat:true}); frame(null, 2)
  items.forEach((p,i) => expect(p.root.position.toArray()).toEqual(landed[i].toArray()))
  fireEvent.keyDown(window, {key:'R'}); frame(null, 2)
  items.forEach((p,i) => expect(p.root.position.distanceTo(landed[i])).toBeGreaterThan(.3))
 } finally {
  unregister.forEach(f => f()); items.forEach(p => {view.scene.remove(p.root);p.mesh.geometry.dispose()})
 }
})
