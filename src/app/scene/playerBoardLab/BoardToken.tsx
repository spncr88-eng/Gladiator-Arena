import { useEffect, useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { drawCombatSymbol } from '../../dice/symbols/drawSymbol'
import { daggerFaceTexture } from './heroAssets'
import { componentFace } from './ComponentPieces'
import { drawMasteryMark } from './masteryGlyphs'
import { drawDefenseMark } from './diceGlyphs'
import { BY_ID } from './componentCatalog'

/** Flat inventory marker, deliberately without die roll normals. */
export function BoardToken({id, weapon}: {id:string;weapon?:string}) {
  const map=useMemo(()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512
    const ctx=canvas.getContext('2d')!
    ctx.fillStyle=BY_ID[id].color ?? '#25231f';ctx.fillRect(0,0,512,512)
    if(id==='white') {
      const dagger=daggerFaceTexture()
      ctx.drawImage(dagger.image as HTMLCanvasElement,-128,-128,768,768)
      dagger.dispose()
    } else if (id==='green' || id.startsWith('mastery-')) {
      const marks: Record<string,string> = {blunt:'Hammer Forged',axe:'Axe Double',spear:'Spear',sword:'Greatsword',dagger:'Dagger'}
      const family=id.startsWith('mastery-')?id.slice(8):({mace:'blunt','war-hammer':'blunt',axe:'axe',spear:'spear',trident:'spear',dagger:'dagger'} as Record<string,string>)[weapon ?? ''] ?? 'sword'
      ctx.save();ctx.translate(256,256);ctx.scale(1.65,1.65);ctx.translate(-256,-256)
      drawMasteryMark(ctx,'Weapon Reroll '+marks[family]+' Gaps');ctx.restore()
    } else if (['wood','bronze','iron','steel'].includes(id)) {
      ctx.save();ctx.translate(256,256);ctx.scale(1.65,1.65);ctx.translate(-256,-256)
      drawDefenseMark(ctx);ctx.restore()
    } else if (!['black','red','conditioning-strength'].includes(id)) {
      const face=componentFace(BY_ID[id],BY_ID[id].faces!.find(f=>f!=='Blank')!)
      ctx.drawImage(face.image as HTMLCanvasElement,-128,-128,768,768);face.dispose()
    } else {
      ctx.save();ctx.translate(256,256);ctx.scale(1.65,1.65);ctx.translate(-256,-256)
      drawCombatSymbol(ctx,id==='black'?'hit':'doubleHit',512);ctx.restore()
    }
    ctx.strokeStyle=id==='white'?'#9b8659':'#bca16c';ctx.lineWidth=10
    ctx.beginPath();ctx.roundRect(18,18,476,476,25);ctx.stroke()
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8
    return texture
  },[id,weapon])
  useEffect(()=>()=>map.dispose(),[map])
  return <group name={id+'_square_board_token'}>
    <RoundedBox args={[.35,.08,.35]} radius={.018} smoothness={3} position={[0,.043,0]} castShadow receiveShadow>
      <meshStandardMaterial color="#796544" roughness={.65} metalness={.15}/>
    </RoundedBox>
    <mesh position={[0,.084,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[.326,.326]}/><meshStandardMaterial map={map} roughness={.72} metalness={0}/>
    </mesh>
  </group>
}
