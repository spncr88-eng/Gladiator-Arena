import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CharacterSheet } from './CharacterSheetPanel'
import { characterSheet } from './characterSheet'
import { LabScene, type CardPreview } from './LabScene'
import { createLayout, defaults, layoutWarnings, LIMITS, PRESETS, sanitizeSettings, type LayoutId, type NumericSetting, type Settings } from './layout'
import './lab.css'
import { WEAPONS } from './heroAssets'
import { HERO, shownCount } from './heroLayout'
import { BY_ID, GLADIATORS } from './componentCatalog'
import { ComponentLibrary, ComponentText } from './ComponentLibrary'

const STORAGE = 'gladiator-master-design-lab-v1'
const experiments = new URLSearchParams(window.location.search).has('experiments')
const ids = Object.keys(PRESETS) as LayoutId[]
const ignoreComparisonUpdate = () => {}
function initial() {
  const fallback = Object.fromEntries(ids.map(id => [id, defaults(id)])) as Record<LayoutId, Settings>
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? '{}')
    return Object.fromEntries(ids.map(id => [id, sanitizeSettings(id, saved[id])])) as Record<LayoutId, Settings>
  } catch { return fallback }
}
class SceneBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state: { error: string | null } = { error: null }
  static getDerivedStateFromError(error: Error) { return { error: error.message } }
  render() { return this.state.error ? <div className="scene-error">The 3D preview could not load. <p>{this.state.error}</p><button onClick={() => window.location.reload()}>Retry preview</button></div> : this.props.children }
}
function CardInspector({ card, onClose }: { card: CardPreview | undefined; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (card && !node.open) { node.showModal(); setZoom(1) }
    if (!card && node.open) node.close()
  }, [card])
  return <dialog ref={dialog} className="card-inspector" aria-labelledby="inspector-title" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    {card && <><header><div><span className="eyebrow">Card inspection</span><h2 id="inspector-title">{card.title}</h2></div><button autoFocus onClick={onClose} aria-label="Close card inspection">Close ×</button></header>
      <div className="zoom-controls" aria-label="Card zoom">{[1, 1.5, 2].map(value => <button key={value} aria-pressed={zoom === value} onClick={() => setZoom(value)}>{value === 1 ? 'Fit' : `${value * 100}%`}</button>)}</div>
      <div className={`card-scroll ${zoom > 1 ? 'zoomed' : ''}`}><img style={{ width: `${zoom * 100}%` }} src={card.url} alt={`${card.title} card enlarged`} /></div>
      {card.componentId && BY_ID[card.componentId] ? <ComponentText spec={BY_ID[card.componentId]}/> : <p>Earlier concept artwork.</p>}</>}
  </dialog>
}

export function DesignLab() {
  const [layout, setLayout] = useState<LayoutId>(() => {
    const requested = new URLSearchParams(window.location.search).get('layout')
    return ids.includes(requested as LayoutId) ? requested as LayoutId : 'hero'
  })
  const [designs, setDesigns] = useState(initial)
  const [cards, setCards] = useState<CardPreview[]>([])
  const [inspect, setInspect] = useState<CardPreview['id'] | null>(null)
  const [saveMessage, setSaveMessage] = useState('Changes are saved in this browser')
  const [focused, setFocused] = useState(false)
  const [compareSand, setCompareSand] = useState(false)
  const [sandPreview, setSandPreview] = useState<'sand' | 'dunes' | 'ripples' | 'ridges'>('ripples')
  const [libraryOpen,setLibraryOpen] = useState(false)
  const s = designs[layout]
  const hero = layout === 'hero'
  const warnings = useMemo(() => layoutWarnings(createLayout(layout, s)), [layout, s])
  useEffect(() => {
    try { localStorage.setItem(STORAGE, JSON.stringify(designs)) }
    catch { queueMicrotask(() => setSaveMessage('Browser storage unavailable; export to keep your design')) }
  }, [designs])
  const update = useCallback((patch: Partial<Settings>) => setDesigns(all => ({ ...all, [layout]: sanitizeSettings(layout, { ...all[layout], ...patch }) })), [layout])
  const setCamera = useCallback((patch: Partial<Settings>) => update(patch), [update])
  const slider = (key: NumericSetting, label: string, suffix = '') => <label className="slider" key={key}>
    <span>{label}<output htmlFor={`control-${key}`}>{s[key].toFixed(key === 'elevation' || key === 'azimuth' ? 0 : 2)}{suffix}</output></span>
    <input id={`control-${key}`} type="range" aria-label={label} min={LIMITS[key][0]} max={LIMITS[key][1]} step={LIMITS[key][2]} value={s[key]} onChange={event => update({ [key]: Number(event.target.value) })} />
  </label>
  const reset = () => setDesigns(all => ({ ...all, [layout]: { ...defaults(layout), theme: s.theme } }))
  const exportDesign = () => {
    const data = { version: 2, layout, settings: s, layoutGeometry: createLayout(layout, s), ...(hero ? { physicalComponents: HERO } : {}) }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = `player-board-${layout}.json`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setSaveMessage('Design exported. Your browser copy is also saved.')
  }
  return <div className={`lab-app ${focused || compareSand ? 'board-focused' : ''}`}>
    <header className="lab-header"><div><span className="eyebrow">Gladiator Arena · Shared collection</span><h1>Master Design Lab</h1></div>
      <div className="header-actions">{hero && <button className="primary" onClick={()=>setLibraryOpen(true)}>Component library</button>}<span className="status-pill">{hero ? 'Approved hero design' : 'Earlier layout study'}</span><button onClick={() => setFocused(!focused)}>{focused ? 'Show controls' : 'Focus board'}</button><a href="/player-board-lab.html?craft=1">Concept C craft study</a><a href="/master-design-lab.html">Collection home</a><a href="/experiments.html">Experiments &amp; archive</a></div></header>
    {!hero && <nav className="layout-tabs" aria-label="Board layouts">{ids.map((id, index) => <button key={id} aria-pressed={layout === id} className={layout === id ? 'active' : ''} onClick={() => { setLayout(id); setInspect(null) }}>
      <span className="layout-number">0{index + 1}</span><span><strong>{PRESETS[id].name}</strong><small>{PRESETS[id].subtitle}</small></span>
    </button>)}</nav>}
    {hero && experiments && <div className="surface-comparison-toolbar"><button aria-pressed={compareSand} onClick={() => setCompareSand(!compareSand)}>{compareSand ? 'Return to selected sand' : 'Compare with parchment'}</button><span>{compareSand ? 'Left: previous parchment · Right: selected sand' : 'Wind ripples saved as default'}</span></div>}
    {hero && experiments && <div className="surface-comparison-toolbar"><label>Sand artwork <select aria-label="Sand artwork" value={sandPreview} onChange={e => setSandPreview(e.target.value as typeof sandPreview)}><option value="sand">Original sand — preserved</option><option value="dunes">1 · Gentle dunes</option><option value="ripples">2 · Wind ripples — saved</option><option value="ridges">3 · Sandy ridges</option></select></label><span>Wind ripples is the saved default; original sand is preserved.</span></div>}
    <main className="lab-workspace">
      <section className="viewport" aria-label={`${PRESETS[layout].name} 3D player board`}>
        <SceneBoundary>{compareSand && hero ? <div className="surface-comparison">
          <div><h2>Previous version · Parchment</h2><LabScene layout={layout} settings={s} surface="parchment" comparison onCamera={ignoreComparisonUpdate} onCards={setCards} onInspect={setInspect} /></div>
          <div><h2>Arena sand · {sandPreview}</h2><LabScene layout={layout} settings={s} surface={sandPreview} comparison onCamera={ignoreComparisonUpdate} onCards={ignoreComparisonUpdate} onInspect={setInspect} /></div>
        </div> : <LabScene layout={layout} settings={s} surface={sandPreview} onCamera={setCamera} onCards={setCards} onInspect={setInspect} />}</SceneBoundary>
        {cards.length === 0 && <div className="loading">Loading tabletop assets…</div>}
        <div className="viewport-top"><span>{PRESETS[layout].name.toUpperCase()} / {s.theme.toUpperCase()} FABRIC</span><span>{hero ? `STAMINA ${characterSheet(s).stamina.current} / ${characterSheet(s).stamina.max}` : `${s.width.toFixed(1)} × ${s.depth.toFixed(1)} u`}</span></div>
        <div className="viewport-help">Drag to orbit · Right-drag to pan · Scroll to zoom · Click a card to enlarge</div>
      </section>
      <aside className="controls" aria-label="Design controls">
        <div className="design-intro"><span className="eyebrow">{hero ? 'One board · Four players' : 'Earlier study'}</span><h2>{PRESETS[layout].name}</h2><p>{PRESETS[layout].description}</p></div>
        {hero && <CharacterSheet settings={s} onChange={update}/>}
        <section><h3>Player color</h3><div className="swatches">{(['red', 'blue', 'green', 'yellow'] as const).map(theme => <button key={theme} className={`swatch ${theme}`} aria-label={`${theme} player theme`} aria-pressed={s.theme === theme} onClick={() => update({ theme })}>{s.theme === theme ? '✓' : ''}</button>)}</div>
          <label className="toggle"><input type="checkbox" checked={s.populated} onChange={event => update({ populated: event.target.checked })} />Show cards, dice & cubes</label></section>
        <section><h3>Cards & fit</h3>{!hero && <>{slider('cardWidth', 'Equipment card width', ' u')}{slider('cardRatio', 'Card height / width')}{slider('spacing', 'Equipment spacing', ' u')}</>}
          <p className="hint">{hero ? <>Five identical 41 × 56.3 mm equipment cards.<br />Gladiator: 63 × 88 mm standard trading card.<br />Recesses include clearance around the cards.</> : <>All five equipment cards share one upright size: {s.cardWidth.toFixed(2)} × {(s.cardWidth * s.cardRatio).toFixed(2)} u.</>}</p>
          {hero && <label className="select-label">Gladiator<select aria-label="Gladiator card" value={s.gladiator} onChange={event=>update({gladiator:event.target.value})}>{GLADIATORS.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>}
          <label className="select-label">Main Hand<select aria-label="Main Hand card" value={s.weapon} onChange={event => update({ weapon: event.target.value as Settings['weapon'] })}>{Object.entries(WEAPONS).filter(([id]) => hero || id === 'gladius' || id === 'axe').map(([id, weapon]) => <option key={id} value={id}>{weapon.title}</option>)}</select></label>
          {hero && <label className="select-label">Offhand<select aria-label="Offhand card" value={s.offhand} onChange={event => update({ offhand: event.target.value as Settings['offhand'] })}><option value="shield">Wooden Shield</option>{(['gladius', 'mace', 'dagger'] as const).map(id => <option key={id} value={id}>{WEAPONS[id].title}</option>)}</select></label>}</section>
        {hero && <section><h3>Component set</h3><button onClick={()=>setLibraryOpen(true)}>Browse all cards, pieces & rules</button><label className="select-label">Reactions<select aria-label="Reaction cards" value={s.reactionSet} onChange={e=>update({reactionSet:e.target.value as Settings['reactionSet']})}><option value="defensive">Dodge & Block</option><option value="advanced">Advanced reactions</option></select></label><label className="select-label">Character dice<select aria-label="Character dice family" value={s.blueDie} onChange={e=>update({blueDie:e.target.value as Settings['blueDie']})}>{['endurance','concentration','adrenaline','brawling'].map(id=><option key={id} value={id}>{BY_ID[id].title}</option>)}</select></label></section>}
        {hero && <section><h3>Other component previews</h3><label className="select-label">Population<select aria-label="Progression preview" value={s.progression} onChange={event => update({ progression: event.target.value as Settings['progression'] })}><option value="starting">Starting</option><option value="developed">Developed</option><option value="full">Full capacity</option></select></label>
          <p className="hint capacity-note">{createLayout('hero', s).tracks.filter(t => ['attack', 'focus'].includes(t.id)).map(t => <span key={t.id}>{t.label}: {shownCount(t, s.progression)} / {t.count}</span>)}<span>All five dice trays hold 10 dice.</span></p></section>}
        <section><h3>{hero ? 'Layout check' : 'Board dimensions'}</h3>{!hero && <>{slider('width', 'Board width', ' u')}{slider('depth', 'Board depth', ' u')}</>}
          <div className={`fit-status ${warnings.length ? 'warn' : ''}`} role="status">{warnings.length ? <><strong>{warnings.length} layout conflicts</strong><ul>{warnings.slice(0, 5).map(warning => <li key={warning}>{warning}</li>)}</ul>{warnings.length > 5 && <small>Increase board size or reduce cards/spacing to resolve the remaining overlaps.</small>}</> : '✓ All cards and tracks fit without overlap'}</div></section>
        <section><h3>Camera</h3><div className="camera-presets"><button onClick={() => update({ elevation: hero ? 58 : 64, azimuth: 0, distance: defaults(layout).distance, targetX: 0, targetZ: 0 })}>Player view</button><button onClick={() => update({ elevation: 89, azimuth: 0, distance: defaults(layout).distance, targetX: 0, targetZ: 0 })}>Overhead</button></div>
          {slider('elevation', 'Camera elevation', '°')}{slider('azimuth', 'Camera orbit', '°')}{slider('distance', 'Camera distance', ' u')}
          <details><summary>Camera target</summary>{slider('targetX', 'Camera target left / right', ' u')}{slider('targetZ', 'Camera target forward / back', ' u')}</details></section>
        <section><h3>Inspect cards</h3><div className="inspect-list">{cards.filter(card=>!card.id.startsWith('component:')).map(card => <button key={card.id} onClick={() => setInspect(card.id)}>{card.title}<span>↗</span></button>)}</div>
          <p className="hint">Click any card to enlarge its artwork and read its rules. The component library contains the complete supplied set.</p></section>
        <footer className="control-footer"><button className="primary" onClick={exportDesign}>Export this design</button><button onClick={reset}>Reset this layout</button><p>{saveMessage}</p>{experiments && <details><summary>Earlier layout studies</summary><select aria-label="Design study" value={layout} onChange={event => { setLayout(event.target.value as LayoutId); setInspect(null) }}>{ids.map(id => <option key={id} value={id}>{PRESETS[id].name}</option>)}</select></details>}</footer>
      </aside>
    </main>
    <ComponentLibrary open={libraryOpen} onClose={()=>setLibraryOpen(false)} cards={cards} onPlace={update}/>
    <CardInspector card={cards.find(card => card.id === inspect)} onClose={() => setInspect(null)} />
  </div>
}
