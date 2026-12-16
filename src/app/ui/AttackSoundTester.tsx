import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ATTACK_IMPACT_LABELS, type AttackImpactClip } from '../scene/attackImpactSound'
import { AttackSoundPreview } from '../scene/attackSoundPreview'
import './AttackSoundTester.css'

const AttackSoundScene = lazy(() => import('./AttackSoundScene'))

function SoundTestDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [preview] = useState(() => new AttackSoundPreview())
  const [clip, setClip] = useState<AttackImpactClip>('standard')
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => { preview.stop(); node.close() }
  }, [preview])
  useEffect(() => { preview.prepare(clip) }, [clip, preview])
  return createPortal(<dialog ref={dialog} className="attack-sound-tester"
    aria-labelledby="attack-sound-title" onClose={event => {
      // StrictMode reopens the modal before the cleanup's queued close event arrives.
      if (!event.currentTarget.open) onClose()
    }}
    onCancel={onClose} onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()}>
    <div className="attack-sound-tester__header">
      <div><h2 id="attack-sound-title">Attack sound test</h2><p>Choose a sound, then play the attack. Drag to look around.</p></div>
      <button type="button" onClick={onClose} aria-label="Close attack sound test">Close ×</button>
    </div>
    <div className="attack-sound-tester__scene">
      <Suspense fallback={<p className="attack-sound-loading">Loading preview…</p>}><AttackSoundScene preview={preview} /></Suspense>
    </div>
    <div className="attack-sound-tester__controls">
      <label>Attack sound<select value={clip} onChange={event => setClip(event.target.value as AttackImpactClip)}>
        {Object.entries(ATTACK_IMPACT_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <button type="button" onClick={() => preview.play(clip)}>Play attack</button>
    </div>
  </dialog>, document.body)
}

export function AttackSoundTester() {
  const [open, setOpen] = useState(false)
  return <>
    <button type="button" className="phase-test-menu__btn" onClick={() => setOpen(true)}>Test attack sounds</button>
    {open && <SoundTestDialog onClose={() => setOpen(false)} />}
  </>
}
