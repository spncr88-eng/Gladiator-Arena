import { useEffect, useState, type ReactNode } from 'react'
import { createRoom, roomId, skipOpeningDraft, startRoom, useRoom } from './client'
export function Multiplayer({children}:{children:ReactNode}){
  const room=useRoom(),[error,setError]=useState(''),[copied,setCopied]=useState(false)
  const boardOnly=skipOpeningDraft()
  useEffect(startRoom,[])
  const style={background:'#211b15',color:'#f3d9a3',padding:'8px 16px',display:'flex',gap:12,alignItems:'center',font:'14px Georgia',position:'relative' as const,zIndex:100}
  return <><div style={style}>
    {roomId?<><strong>Online · {room.seat===0?'Green':'Red'}</strong><span role="status">{room.message} · {room.players.filter(Boolean).length}/2 online</span><button onClick={async()=>{try{await navigator.clipboard.writeText(location.href);setCopied(true)}catch{setError('Copy the address from your browser to invite your friend.')}}}>{copied?'Link copied':'Copy invite link'}</button><a href="/" style={{color:'inherit'}}>Leave room</a></>:<><button onClick={()=>void createRoom().catch(e=>setError(e.message))}>Host online game</button><span>{boardOnly?'Two players · Skip draft · Shared tabletop for lag playtests':'Two players · Invite a friend · Shared opening draft and tabletop'}</span></>}
    {error&&<span role="alert">{error}</span>}
  </div>{(!roomId||room.connected)?children:<p style={{padding:24}}>Connecting to your room… {room.message}</p>}</>
}
