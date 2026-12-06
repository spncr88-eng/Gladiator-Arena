import {prepareCardSound,playCardActionSound} from '../dice/cardSound'
import type {DraftState} from './draftState'
import {useEffect,useState} from 'react'
import {COMPONENT_ROOT,type ComponentSpec} from '../scene/playerBoardLab/componentCatalog'
import {renderGladiatorCard} from '../scene/playerBoardLab/staminaBadge'
import './screen-hand.css'
const rendered=new Map<string,Promise<string>>()
const source=(c:ComponentSpec)=>c.imageUrl??COMPONENT_ROOT+c.sheet+'.png'
function CardImage({card}:{card:ComponentSpec}){
 const [yellow,setYellow]=useState('')
 useEffect(()=>{if(card.category!=='Gladiators')return;let active=true;setYellow('');let result=rendered.get(card.id);if(!result){result=new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(renderGladiatorCard(img,card.id).toDataURL());img.onerror=reject;img.src=source(card)});rendered.set(card.id,result)}result.then(url=>{if(active)setYellow(url)});return()=>{active=false}},[card.id,card.category])
 return <img src={card.category==='Gladiators'?(yellow||undefined):source(card)} alt={card.title} draggable={false}/>
}
export function ScreenHand({draft,onChoose,onPick,onDiscard,onClose,seat=0}:{draft:DraftState<ComponentSpec>;seat?:number;onChoose:(index:number)=>void;onPick:(index:number)=>void;onDiscard:(index:number)=>void;onClose:()=>void}){
 const cards=draft.packs[seat],gladiators=draft.choices[seat],player=seat===0?'green':'red'
 const selected=draft.gladiators[seat],kept=draft.kept[seat]

 const passing=!draft.complete&&draft.ready.every(Boolean)
 const [settledRound,setSettledRound]=useState(draft.round)
 const entering=settledRound!==draft.round
 useEffect(()=>{const timer=setTimeout(()=>setSettledRound(draft.round),350);return()=>clearTimeout(timer)},[draft.round])
 const [hover,setHover]=useState<number|null>(null),[alt,setAlt]=useState(false)
 useEffect(()=>{
  const down=(e:KeyboardEvent)=>{if(e.key==='Alt'&&!e.ctrlKey&&!e.metaKey&&!(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable="true"]'))){e.preventDefault();setAlt(true)}}
  const up=(e:KeyboardEvent)=>{if(e.key==='Alt'||!e.altKey)setAlt(false)}
  const clear=()=>{setAlt(false);setHover(null)}
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear)
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)}
 },[])
 useEffect(()=>{setHover(null);setAlt(false)},[draft.round,passing])
 const focused=hover===null?null:hover===-99?selected:hover>=100?kept[hover-100]:hover<0?gladiators[-hover-1]:cards[hover]
 const events=(id:number)=>({onPointerEnter:()=>setHover(id),onPointerLeave:()=>setHover(null),onFocus:()=>setHover(id),onBlur:()=>setHover(null)})
 return <>{selected&&<section className="draft-kept" aria-label="Your drafted cards"><div className="hand-heading">{draft.complete?"DISCARD 2 · KEEP 4":"YOUR DRAFTED CARDS · "+kept.length+" / 6"}{selected&&' · '+selected.title}</div><button className="kept-card kept-gladiator" aria-label={"Your gladiator "+selected.title} {...events(-99)}><CardImage card={selected}/></button><div className="hand-row">{kept.map((c,i)=><button className={'kept-card'+(draft.discardChoices[seat].includes(i)?' discard-selected':'')} key={i} aria-label={(draft.complete?'Discard ':'Kept ')+c.title} aria-pressed={draft.complete?draft.discardChoices[seat].includes(i):undefined} onClick={()=>{if(!draft.complete||draft.finalized[seat])return;prepareCardSound();playCardActionSound('equip');setHover(null);onDiscard(i)}} {...events(100+i)}><CardImage card={c}/></button>)}</div></section>}<section className="screen-hand" aria-label={`${player} player's draft hand`}>
  <div className="draft-prompt" role="status">{!selected?'Choose your gladiator':draft.complete?'Discard 2 · '+draft.discardChoices[seat].length+' of 2 selected':kept.length===0?'You may begin your draft':draft.ready[seat]?'Waiting to pass left…':'Choose card '+draft.round+' of 6'}</div>
  {!selected&&<div className="hand-gladiators">{gladiators.map((c,i)=><button key={c.id} className="gladiator-choice" aria-label={'Choose '+c.title} onClick={()=>{prepareCardSound();playCardActionSound('equip');setHover(null);onChoose(i)}} {...events(-i-1)}><CardImage card={c}/></button>)}</div>}
  <div className="hand-heading"><strong>{player.toUpperCase()} · YOUR HAND · {cards.length} CARDS</strong><span>Hold Alt over any card to read</span><button onClick={onClose}>Hide hand</button></div>
  <div key={draft.round} className={"hand-row passing-hand "+(passing?"hand-leaving":draft.round>1?"hand-arriving":"")} aria-busy={passing||entering}>{cards.map((c,i)=><button key={i+':'+c.id} className="hand-card" aria-label={c.title} aria-disabled={!selected||draft.ready[seat]} onClick={()=>{if(!selected||draft.ready[seat]||draft.complete)return;prepareCardSound();playCardActionSound('equip');setHover(null);onPick(i)}} style={{zIndex:hover===i?30:i+1}} {...events(i)}><CardImage card={c}/></button>)}</div>
 </section>{alt&&focused&&<div className="hand-peek" role="img" aria-label={`${focused.title} close-up`}><CardImage card={focused}/></div>}</>
}
