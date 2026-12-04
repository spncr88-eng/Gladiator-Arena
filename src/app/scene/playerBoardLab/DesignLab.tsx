import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LabScene, type CardPreview } from './LabScene'
import { createLayout, defaults, layoutWarnings, LIMITS, PRESETS, sanitizeSettings, type CardId, type LayoutId, type NumericSetting, type Settings } from './layout'
import './lab.css'

const STORAGE = 'gladiator-player-board-lab-v1'
const ids = Object.keys(PRESETS) as LayoutId[]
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
  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (card && !node.open) node.showModal()
    if (!card && node.open) node.close()
  }, [card])
  return <dialog ref={dialog} className="card-inspector" aria-labelledby="inspector-title" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    {card && <><header><div><span className="eyebrow">Card inspection</span><h2 id="inspector-title">{card.title}</h2></div><button autoFocus onClick={onClose} aria-label="Close card inspection">Close ×</button></header>
      <img src={card.url} alt={`${card.title} card enlarged`} />
      <p>{card.sample ? 'Layout sample using existing art. Card rules are not being changed.' : 'Original weapon artwork. Printed values are shown for visual evaluation.'}</p></>}
  </dialog>
}

export function DesignLab() {
  const [layout, setLayout] = useState<LayoutId>(() => {
    const requested = new URLSearchParams(window.location.search).get('layout')
    return ids.includes(requested as LayoutId) ? requested as LayoutId : 'imperial'
  })
  const [designs, setDesigns] = useState(initial)
  const [cards, setCards] = useState<CardPreview[]>([])
  const [inspect, setInspect] = useState<CardId | null>(null)
  const [saveMessage, setSaveMessage] = useState('Changes are saved in this browser')
  const s = designs[layout]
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
    const data = { version: 1, layout, settings: s, layoutGeometry: createLayout(layout, s) }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = `player-board-${layout}.json`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setSaveMessage('Design exported. Your browser copy is also saved.')
  }
  return <div className="lab-app">
    <header className="lab-header"><div><span className="eyebrow">Gladiator Arena · Visual workshop</span><h1>Player Board Design Lab</h1></div>
      <div className="header-actions"><span className="status-pill">Separate design study</span><a href="/">Open game ↗</a></div></header>
    <nav className="layout-tabs" aria-label="Board layouts">{ids.map((id, index) => <button key={id} aria-pressed={layout === id} className={layout === id ? 'active' : ''} onClick={() => { setLayout(id); setInspect(null) }}>
      <span className="layout-number">0{index + 1}</span><span><strong>{PRESETS[id].name}</strong><small>{PRESETS[id].subtitle}</small></span>
    </button>)}</nav>
    <main className="lab-workspace">
      <section className="viewport" aria-label={`${PRESETS[layout].name} 3D player board`}>
        <SceneBoundary><LabScene layout={layout} settings={s} onCamera={setCamera} onCards={setCards} onInspect={setInspect} /></SceneBoundary>
        {cards.length === 0 && <div className="loading">Loading tabletop assets…</div>}
        <div className="viewport-top"><span>{PRESETS[layout].name.toUpperCase()} / {s.theme.toUpperCase()}</span><span>{s.width.toFixed(1)} × {s.depth.toFixed(1)} u</span></div>
        <div className="viewport-help">Drag to orbit · Right-drag to pan · Scroll to zoom · Click a card to enlarge</div>
      </section>
      <aside className="controls" aria-label="Design controls">
        <div className="design-intro"><span className="eyebrow">Layout {ids.indexOf(layout) + 1} of 3</span><h2>{PRESETS[layout].name}</h2><p>{PRESETS[layout].description}</p></div>
        <section><h3>Player color</h3><div className="swatches">{(['red', 'blue', 'green', 'yellow'] as const).map(theme => <button key={theme} className={`swatch ${theme}`} aria-label={`${theme} player theme`} aria-pressed={s.theme === theme} onClick={() => update({ theme })}>{s.theme === theme ? '✓' : ''}</button>)}</div>
          <label className="toggle"><input type="checkbox" checked={s.populated} onChange={event => update({ populated: event.target.checked })} />Show cards, dice & cubes</label></section>
        <section><h3>Cards & fit</h3>{slider('cardWidth', 'Equipment card width', ' u')}{slider('cardRatio', 'Card height / width')}{slider('spacing', 'Equipment spacing', ' u')}
          <p className="hint">All five equipment cards share one upright size: {s.cardWidth.toFixed(2)} × {(s.cardWidth * s.cardRatio).toFixed(2)} u.</p>
          <label className="select-label">Weapon sample<select value={s.weapon} onChange={event => update({ weapon: event.target.value as Settings['weapon'] })}><option value="gladius">Gladius</option><option value="axe">Battle Axe</option></select></label></section>
        <section><h3>Board dimensions</h3>{slider('width', 'Board width', ' u')}{slider('depth', 'Board depth', ' u')}
          <div className={`fit-status ${warnings.length ? 'warn' : ''}`} role="status">{warnings.length ? <><strong>{warnings.length} layout conflicts</strong><ul>{warnings.slice(0, 5).map(warning => <li key={warning}>{warning}</li>)}</ul>{warnings.length > 5 && <small>Increase board size or reduce cards/spacing to resolve the remaining overlaps.</small>}</> : '✓ All cards and tracks fit without overlap'}</div></section>
        <section><h3>Camera</h3><div className="camera-presets"><button onClick={() => update({ elevation: 64, azimuth: 0, distance: defaults(layout).distance, targetX: 0, targetZ: 0 })}>Player view</button><button onClick={() => update({ elevation: 89, azimuth: 0, distance: defaults(layout).distance, targetX: 0, targetZ: 0 })}>Overhead</button></div>
          {slider('elevation', 'Camera elevation', '°')}{slider('azimuth', 'Camera orbit', '°')}{slider('distance', 'Camera distance', ' u')}
          <details><summary>Camera target</summary>{slider('targetX', 'Camera target left / right', ' u')}{slider('targetZ', 'Camera target forward / back', ' u')}</details></section>
        <section><h3>Inspect cards</h3><div className="inspect-list">{cards.filter(c => c.id !== 'reaction').map(card => <button key={card.id} onClick={() => setInspect(card.id)}>{card.title}<span>↗</span></button>)}</div>
          <p className="hint">Original weapon cards; armor and gladiator samples reuse existing art. These arrangements do not change game rules.</p></section>
        <footer className="control-footer"><button className="primary" onClick={exportDesign}>Export this design</button><button onClick={reset}>Reset this layout</button><p>{saveMessage}</p><p>The existing game board stays unchanged until you approve a design.</p></footer>
      </aside>
    </main>
    <CardInspector card={cards.find(card => card.id === inspect)} onClose={() => setInspect(null)} />
  </div>
}
