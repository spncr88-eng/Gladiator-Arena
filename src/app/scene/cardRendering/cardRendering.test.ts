import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { CARD_FACE_SETTINGS, configureCardTexture, visibleCardMaps, updateCardArtwork } from './cardRendering'
import { cardLayoutAspect, originalCardBack } from './cardArtwork'
import type { ComponentSpec } from '../playerBoardLab/componentCatalog'

describe('approved digital card rendering standard', () => {
  it('preserves image data and UVs while configuring the approved sampler once', () => {
    const image = {width:979,height:1606}, texture = new THREE.Texture(image)
    texture.offset.set(.1,.2); texture.repeat.set(.3,.4)
    configureCardTexture(texture,8)
    expect(texture.image).toBe(image)
    expect(texture.colorSpace).toBe(THREE.SRGBColorSpace)
    expect(texture.anisotropy).toBe(8)
    expect(texture.minFilter).toBe(THREE.LinearMipmapLinearFilter)
    expect(texture.magFilter).toBe(THREE.LinearFilter)
    expect(texture.offset.toArray()).toEqual([.1,.2])
    expect(texture.repeat.toArray()).toEqual([.3,.4])
    const version=texture.version
    configureCardTexture(texture,8)
    expect(texture.version).toBe(version)
  })
  it('has no lighting, tone mapping, fog, reverse-side bleed or disabled depth occlusion', () => {
    expect(CARD_FACE_SETTINGS).toMatchObject({color:'#ffffff',toneMapped:false,fog:false,side:THREE.FrontSide,depthTest:true,depthWrite:true})
    expect(CARD_FACE_SETTINGS.alphaTest).toBeGreaterThan(0)
  })
  it('withholds unauthorized fronts and never uses one as a missing back', () => {
    const secret=new THREE.Texture(), back=new THREE.Texture()
    expect(visibleCardMaps(secret,back,false)).toEqual({front:undefined,back})
    expect(visibleCardMaps(secret,undefined,true)).toEqual({front:secret,back:undefined})
    expect(visibleCardMaps(secret,undefined,false)).toEqual({front:undefined,back:undefined})
  })
  it('uploads dynamic content only when explicitly dirtied', () => {
    const map=configureCardTexture(new THREE.Texture()),before=map.version
    let frames=0; updateCardArtwork(map,()=>frames++)
    expect(map.version).toBe(before+1);expect(frames).toBe(1)
  })
  it('keeps existing physical layout aspects independent of native source resolution', () => {
    expect(cardLayoutAspect({id:'test',title:'Test',text:[],category:'Armor',rect:[0,0,979,1606]} as ComponentSpec)).toBe(1070/1470)
    expect(cardLayoutAspect({id:'test',title:'Test',text:[],category:'Gladiators',rect:[0,0,1126,1397]} as ComponentSpec)).toBe(63/88)
    expect(cardLayoutAspect({id:'test',title:'Test',text:[],category:'Reactions',rect:[0,0,625,884]} as ComponentSpec)).toBe(625/884)
  })
  it('shares one native-resolution back texture without repainting it for every card', () => {
    const image={width:2048,height:3072} as HTMLImageElement
    const first=originalCardBack(image)
    expect(originalCardBack(image)).toBe(first)
    expect(first.image).toBe(image)
  })
  it('back orientation remains upright after the existing left/right flip', () => {
    const front=new THREE.Matrix4().makeRotationX(-Math.PI/2)
    const back=front.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI))
    const flip=new THREE.Matrix4().makeRotationZ(Math.PI)
    const faceNormal=new THREE.Vector3(0,0,1).transformDirection(front)
    const backNormal=new THREE.Vector3(0,0,1).transformDirection(back)
    expect(faceNormal.y).toBeCloseTo(1);expect(backNormal.y).toBeCloseTo(-1)
    expect(backNormal.clone().transformDirection(flip).y).toBeCloseTo(1)
    expect(new THREE.Vector3(0,1,0).transformDirection(back).transformDirection(flip).z).toBeCloseTo(-1)
  })
})
