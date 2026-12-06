import { useEffect, useState } from 'react'
import { DROP_SOUNDS, getDropSound, setDropSound } from '../dice/dropSound'
import { playMiniatureSetDownSound } from '../dice/diceSound'

export function DropSoundPicker() {
  const [choice, setChoice] = useState(getDropSound)
  const [lastPlayed, setLastPlayed] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => {
    const failed = () => setError(true)
    const played = (event: Event) => setLastPlayed(String((event as CustomEvent).detail))
    window.addEventListener('drop-sound-played', played)
    window.addEventListener('drop-sound-error', failed)
    return () => { window.removeEventListener('drop-sound-error', failed); window.removeEventListener('drop-sound-played', played) }
  }, [])
  const change = (selected: string, volume: number) => {
    setError(false); setDropSound(selected, volume); setChoice({selected,volume})
  }
  return <details style={{position:'relative'}}>
    <summary style={{cursor:'pointer',color:'#d9bd80'}}>Drop sound</summary>
    <div className="panel" style={{position:'absolute',right:0,top:28,width:270,zIndex:20,background:'#211e18'}}>
      <label>Compare drop sounds
        <select aria-label="Drop sound" value={choice.selected} style={{display:'block',width:'100%',margin:'10px 0'}} onChange={event => change(event.target.value,choice.volume)}>
          {DROP_SOUNDS.map((sound,i) => <option key={sound.id} value={sound.id}>{i + 1}. {sound.label}</option>)}
          <option value="original">Original generated clack</option>
          <option value="off">Off</option>
        </select>
      </label>
      <button onClick={() => { setError(false); playMiniatureSetDownSound() }}>Preview sound</button>
      <label style={{display:'block',marginTop:12}}>Clip volume · {Math.round(choice.volume * 100)}%
        <input aria-label="Drop clip volume" type="range" min="0" max="1" step="0.05" value={choice.volume} onChange={event => change(choice.selected,Number(event.target.value))}/>
      </label>
      <p style={{fontSize:12}}>Choose a sound, then pick up and drop a miniature, cube, or die. Cards use the separate Card sound selector.</p>
      {lastPlayed && <p role="status" style={{fontSize:12}}>Last played: {lastPlayed}</p>}
      {error && <p role="alert">Audio could not start. Try Preview sound again.</p>}
    </div>
  </details>
}
