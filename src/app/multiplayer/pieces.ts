import * as THREE from 'three'
import { readShared, roomStatus, writeShared } from './client'
import type { EquipmentTable, CardPlacement } from '../scene/tabletopEquipment'

type Piece = {root:THREE.Group;face:THREE.Group;card?:{key:string};networkId?:string}
type Pose = {source:string;detached:boolean;p:number[];q:number[];face:number[];dice:number[][]}
const source = Math.random().toString(36).slice(2)
function hash(text:string){let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return (h>>>0).toString(36)}
function diceMeshes(root:THREE.Object3D){const dice:THREE.Object3D[]=[];const visit=(o:THREE.Object3D)=>{if(o!==root&&o.userData.tabletopPiece)return;if(o.userData.rollNormals)dice.push(o);o.children.forEach(visit)};visit(root);return dice}
export function connectPiece(piece:Piece){
  if(!roomStatus().active)return()=>{}
  piece.root.updateWorldMatrix(true,true)
  const path:number[]=[];let o:THREE.Object3D|null=piece.root
  while(o&&o.type!=='Scene'){path.push(...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray());o=o.parent}
  const key=piece.root.userData.networkKey??('piece:'+ (piece.networkId??piece.card?.key??hash(JSON.stringify(path))))
  piece.root.userData.networkKey=key
  const originalParent=piece.root.parent!
  let scene:THREE.Object3D=originalParent;while(scene.parent)scene=scene.parent
  const capture=():Pose=>({source,detached:piece.root.parent!==originalParent,p:piece.root.getWorldPosition(new THREE.Vector3()).toArray(),q:piece.root.getWorldQuaternion(new THREE.Quaternion()).toArray(),face:piece.face.quaternion.toArray(),dice:diceMeshes(piece.root).map(m=>m.quaternion.toArray())})
  const signature=(pose:Pose)=>JSON.stringify([pose.detached,pose.p,pose.q,pose.face,pose.dice],(_,v)=>typeof v==='number'?Math.round(v*10000)/10000:v)
  let baseline=signature(capture()),lastRemote='',initial=true
  const apply=(pose:Pose)=>{
    const target=pose.detached?scene:originalParent
    if(piece.root.parent!==target)target.attach(piece.root)
    const parent=piece.root.parent;if(!parent)return
    piece.root.userData.networkRemote=true
    parent.updateWorldMatrix(true,false)
    piece.root.position.copy(parent.worldToLocal(new THREE.Vector3().fromArray(pose.p)))
    piece.root.quaternion.copy(parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().fromArray(pose.q)))
    piece.face.quaternion.fromArray(pose.face)
    diceMeshes(piece.root).forEach((m,i)=>{if(pose.dice[i])m.quaternion.fromArray(pose.dice[i])})
    piece.root.updateWorldMatrix(false,true)
  }
  const timer=setInterval(()=>{
    if(!roomStatus().connected)return
    const current=capture(),sig=signature(current),remote=readShared<Pose>(key),remoteSig=remote?JSON.stringify(remote):''
    if(initial&&remote){apply(remote);baseline=signature(capture());lastRemote=remoteSig;initial=false;return}
    initial=false
    if(sig!==baseline){piece.root.userData.networkRemote=false;baseline=sig;writeShared(key,current,current)}
    else if(remote&&remoteSig!==lastRemote&&remote.source!==source){apply(remote);baseline=signature(capture())}
    lastRemote=remoteSig
  },120)
  return()=>clearInterval(timer)
}
export function connectEquipment(table:EquipmentTable){
  if(!roomStatus().active)return()=>{}
  const known=new Map<string,string>(),pending=new Set<string>()
  const timer=setInterval(()=>{
    if(!roomStatus().connected)return
    for(const card of table.snapshot()){
      const key='equipment:'+card.key,local=JSON.stringify(card),previous=known.get(key),remote=readShared<CardPlacement>(key)
      if(pending.has(key))continue
      if(previous===undefined&&remote){table.restore(remote);known.set(key,JSON.stringify(remote))}
      else if(previous===undefined&&!remote){pending.add(key);void writeShared(key,current=>current,card)?.finally(()=>pending.delete(key));known.set(key,local)}
      else if(previous!==undefined&&local!==previous){pending.add(key);void writeShared(key,card,card)?.finally(()=>pending.delete(key));known.set(key,local)}
      else if(remote&&JSON.stringify(remote)!==local){table.restore(remote);known.set(key,JSON.stringify(remote))}
      else known.set(key,local)
    }
  },150)
  return()=>clearInterval(timer)
}
