import { describe, expect, it } from 'vitest'
import { readCardFrontManifest, CARD_FRONT_CONTRACT } from './publishedCardAssets'
import { CARD_RENDERING_STANDARD } from './cardRendering'
const entry = () => ({catalogId:'shield',file:'shield.png',backUrl:'/models/card-back.png',pixelSize:{width:1070,height:1470},rendering:{standard:CARD_RENDERING_STANDARD,material:'unlit',colorSpace:'srgb',toneMapped:false,sides:'independent-front-and-back'}})
describe('shared Studio card-front import',()=>{
  it('accepts the v2 digital contract for any registered category',()=>{
    const cards=[entry(),{...entry(),catalogId:'future-consumable',file:'future-consumable.png'}]
    expect(readCardFrontManifest({contract:CARD_FRONT_CONTRACT,cards})).toBe(cards)
  })
  it('rejects legacy or lighting-degraded contracts instead of silently converting',()=>{
    expect(()=>readCardFrontManifest({contract:'gladiator-arena.card-front/1',cards:[]})).toThrow()
    expect(()=>readCardFrontManifest({contract:CARD_FRONT_CONTRACT,cards:[{...entry(),rendering:{...entry().rendering,toneMapped:true}}]})).toThrow()
  })
  it('allows an intentionally absent back without substituting a front',()=>{
    expect(readCardFrontManifest({contract:CARD_FRONT_CONTRACT,cards:[{...entry(),backUrl:null}]} )[0].backUrl).toBeNull()
  })
  it('rejects duplicate identities and unexpected file paths',()=>{
    expect(()=>readCardFrontManifest({contract:CARD_FRONT_CONTRACT,cards:[entry(),entry()]})).toThrow()
    expect(()=>readCardFrontManifest({contract:CARD_FRONT_CONTRACT,cards:[{...entry(),file:'../secret.png'}]})).toThrow()
  })
})
