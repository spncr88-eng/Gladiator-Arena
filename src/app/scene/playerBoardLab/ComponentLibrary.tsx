import { useEffect, useRef, useState } from 'react'
import type { Category, ComponentSpec } from './componentCatalog'
import { LIBRARY_BY_ID as BY_ID, LIBRARY_CATALOG as CATALOG, WOOD_DEFENSE_APPROVED } from './libraryReviewCandidates'
import { WoodDefenseApprovedPreview, WoodDefenseComparison } from './WoodDefenseReview'
import './woodDefenseReview.css'
import { PiecePreview } from './ComponentPieces'
import { GladiatorPreview } from './GladiatorPreview'
import type { CardPreview } from './LabScene'
import type { Settings } from './layout'

export function ComponentText({spec}: {spec:ComponentSpec}) {
  const distribution=spec.faces?.reduce<Record<string,number>>((all,face)=>({...all,[face]:(all[face]??0)+1}),{})
  return <div className="component-copy">{spec.text.map((line,i)=><p key={i}>{line}</p>)}
    {distribution&&<><h3>Face distribution</h3><dl className="face-distribution">{Object.entries(distribution).map(([face,count])=><div key={face}><dt>{face}</dt><dd>{count} ×</dd></div>)}</dl></>}
    {spec.note&&<p className="reference-note">{spec.note}</p>}
  </div>
}
export function ComponentLibrary({open,onClose,cards,onPlace}: {open:boolean;onClose:()=>void;cards:CardPreview[];onPlace:(patch:Partial<Settings>)=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const [category,setCategory]=useState<Category>('Gladiators'),[selected,setSelected]=useState('varro'),[mode,setMode]=useState<'art'|'back'|'3d'>('art'),[zoom,setZoom]=useState(1)
  const [compareWood,setCompareWood]=useState(false)
  const isApprovedWood=selected===WOOD_DEFENSE_APPROVED.id,woodReview=selected==='wood'||isApprovedWood
  const spec=BY_ID[selected],card=spec.imageUrl?{url:spec.imageUrl,backUrl:undefined}:cards.find(c=>c.id==='component:'+selected)
  useEffect(()=>{if(open&&!dialog.current?.open)dialog.current?.showModal();if(!open&&dialog.current?.open)dialog.current.close()},[open])
  const choose=(id:string)=>{document.querySelector('.collection-detail')?.scrollTo(0,0);setSelected(id);setCompareWood(false);setZoom(1);setMode(previous=>BY_ID[id].category==='Gladiators'&&category==='Gladiators'&&previous==='3d'?'3d':['Dice','Tokens','Resources'].includes(BY_ID[id].category)?'3d':'art')}
  const changeCategory=(value:Category)=>{document.querySelector('.collection-grid')?.scrollTo(0,0);setCategory(value);choose(CATALOG.find(c=>c.category===value)!.id)}
  useEffect(()=>{if(compareWood)dialog.current?.querySelector('.wood-defense-comparison')?.scrollIntoView({block:'start'})},[compareWood])
  const placement=spec.category==='Gladiators'?{gladiator:spec.id}:spec.category==='Weapons'?{weapon:spec.id as Settings['weapon']}:['endurance','concentration','adrenaline','brawling'].includes(spec.id)?{blueDie:spec.id as Settings['blueDie']}:null
  return <dialog ref={dialog} className={`component-library${compareWood?' wood-review-comparing':''}`} aria-labelledby="library-title" onCancel={onClose}>
    <header><div><span className="eyebrow">Master Design Lab · Current collection</span><h2 id="library-title">Gladiator Arena</h2></div><button onClick={onClose}>Return to board ×</button></header>
    <nav aria-label="Component categories">{([...new Set(CATALOG.map(c=>c.category))]).map(c=><button key={c} aria-pressed={c===category} onClick={()=>changeCategory(c)}>{c}<small>{CATALOG.filter(item=>item.category===c).length}</small></button>)}</nav>
    <div className="collection-body"><section className="collection-grid" aria-label={`${category} collection`}>
      {CATALOG.filter(c=>c.category===category).map(c=>{const asset=c.id===WOOD_DEFENSE_APPROVED.id?{url:WOOD_DEFENSE_APPROVED.thumbnailUrl}:c.imageUrl?{url:c.imageUrl}:cards.find(a=>a.id==='component:'+c.id);return <button key={c.id} aria-pressed={selected===c.id} onClick={()=>choose(c.id)}>
        {asset?.url?<img src={asset.url} alt="" loading="lazy"/>:<div className={`piece-swatch ${c.category==='Dice'&&c.faces?.length===8?'die-swatch':'cube-swatch'}`} style={{background:c.color}}><span>{c.faces?`d${c.faces.length}`:''}</span></div>}
        <strong>{c.title}</strong>{c.id===WOOD_DEFENSE_APPROVED.id?<span className="wood-review-badge approved">Current approved</span>:c.id==='wood'?<span className="wood-review-badge">Previous approved · In game</span>:null}</button>})}
    </section><section className="collection-detail" aria-label="Selected component">
      <div className="detail-title"><div><span className="eyebrow">{spec.category}</span><h2>{spec.title}</h2></div>{placement&&<button className="primary" onClick={()=>{onPlace(placement);onClose()}}>Place on board</button>}</div>
      {woodReview&&<section className="wood-review-tools" aria-label="Wooden Defense die review"><span className={`wood-review-badge${isApprovedWood?' approved':''}`}>{isApprovedWood?'Approved for Master Design Lab':'Previous approved · Still used in game'}</span><p>Black Walnut v1.1 is the approved wooden die for the Master Design Lab collection. Both versions have four shield faces and four blanks (50% each). The previous version remains in the daily game.</p><button aria-pressed={compareWood} onClick={()=>setCompareWood(value=>!value)}>{compareWood?'Return to selected version':'Compare approved and previous'}</button></section>}
      {spec.category!=='Rules'&&card?.url&&<div className="preview-modes"><button aria-pressed={mode==='art'} onClick={()=>setMode('art')}>Artwork</button>{card.backUrl&&<button aria-pressed={mode==='back'} onClick={()=>setMode('back')}>Card back</button>}<button aria-pressed={mode==='3d'} onClick={()=>setMode('3d')}>{spec.category==='Gladiators'?'3D miniature':'3D piece'}</button></div>}
      {open&&compareWood?<WoodDefenseComparison/>:open&&isApprovedWood?<WoodDefenseApprovedPreview/>:open&&mode==='3d'&&spec.category==='Gladiators'?<GladiatorPreview key={spec.id} id={spec.id} title={spec.title}/>:open&&(mode==='3d'||!card?.url)?<PiecePreview key={spec.id} spec={spec} url={card?.url} backUrl={card?.backUrl}/>:card?.url&&<><div className="zoom-controls">{[1,1.5,2].map(z=><button key={z} aria-pressed={zoom===z} onClick={()=>setZoom(z)}>{z===1?'Fit':`${z*100}%`}</button>)}</div><div className={`collection-art ${zoom>1?'zoomed':''}`}><img src={mode==='back'?card.backUrl:card.url} alt={mode==='back'?`${spec.title} back`:spec.title} style={{width:`${zoom*100}%`}}/></div></>}
      {(isApprovedWood||compareWood)&&<div className="wood-review-downloads"><a href={WOOD_DEFENSE_APPROVED.modelUrl} download="wood-defense-die.glb">Download approved die GLB · {Math.round(WOOD_DEFENSE_APPROVED.downloadBytes / 1_000_000)} MB</a><a href={WOOD_DEFENSE_APPROVED.faceCheckUrl} target="_blank" rel="noopener noreferrer">Inspect all eight approved faces</a></div>}
      <ComponentText spec={spec}/>{card?.url&&<a className="component-download" href={mode==='back'?card.backUrl:card.url} download={`${spec.id}${mode==='back'?'-back':''}.png`}>Save component artwork ↓</a>}<p className="collection-provenance">{isApprovedWood?'Approved by Spencer · Master Design Lab collection':'Selected artwork · Visual component preview'}</p>
    </section></div>
  </dialog>
}
