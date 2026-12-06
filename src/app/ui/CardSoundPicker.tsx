import { useEffect, useState } from 'react'
import { CARD_SOUNDS, getCardSound, setCardSound, prepareCardSound } from '../dice/cardSound'
import { playSelectedCardSound } from '../dice/cardSound'

export function CardSoundPicker() {
  const [choice, setChoice] = useState(getCardSound)
  const [lastPlayed, setLastPlayed] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => {
    prepareCardSound()
    const failed = () => setError(true)
    const played = (event: Event) => setLastPlayed(String((event as CustomEvent).detail))
    window.addEventListener('card-sound-played', played)
    window.addEventListener('card-sound-error', failed)
    return () => { window.removeEventListener('card-sound-error', failed); window.removeEventListener('card-sound-played', played) }
  }, [])
  const change = (selected: string, volume: number) => {
    setError(false); setCardSound(selected, volume); setChoice({selected,volume})
  }
  return <details style={{position:'relative'}}>
    <summary style={{cursor:'pointer',color:'#d9bd80'}}>Card sound</summary>
    <div className="panel" style={{position:'absolute',right:0,top:28,width:270,zIndex:20,background:'#211e18'}}>
      <p style={{fontSize:12}}>F flip: Single card flip<br/>Set down: Card stack set down<br/>Right-click equip: Card slide / pick up</p>
      <label>Preview clips
        <select aria-label="Card sound" value={choice.selected} style={{display:'block',width:'100%',margin:'10px 0'}} onChange={event => change(event.target.value,choice.volume)}>
          {CARD_SOUNDS.map((sound,i) => <option key={sound.id} value={sound.id}>{i + 1}. {sound.label}</option>)}
          <option value="off">Off</option>
        </select>
      </label>
      <button onClick={() => { setError(false); playSelectedCardSound() }}>Preview sound</button>
      <label style={{display:'block',marginTop:12}}>Clip volume · {Math.round(choice.volume * 100)}%
        <input aria-label="Card clip volume" type="range" min="0" max="1" step="0.05" value={choice.volume} onChange={event => change(choice.selected,Number(event.target.value))}/>
      </label>
      <p style={{fontSize:12}}>The preview selector does not change the action sounds above. Volume applies to all card sounds; Off mutes them.</p>
      {lastPlayed && <p role="status" style={{fontSize:12}}>Last played: {lastPlayed}</p>}
      {error && <p role="alert">Audio could not start. Try Preview sound again.</p>}
    </div>
  </details>
}
