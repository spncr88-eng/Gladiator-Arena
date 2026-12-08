import { useEffect, useState, type ReactNode } from 'react'
import { ShowMenuButton } from '../ui/menuChrome'
import { useMenuChrome } from '../ui/menuChromeContext'
import { boardPlaytestUrl, createRoom, roomId, skipOpeningDraft, startRoom, useRoom } from './client'
export function Multiplayer({children}:{children:ReactNode}){
  const room=useRoom(),[error,setError]=useState(''),[copied,setCopied]=useState(false)
  const {collapsed}=useMenuChrome()
  const boardOnly=skipOpeningDraft()
  useEffect(startRoom,[])
  const style={background:'#211b15',color:'#f3d9a3',padding:'8px 16px',display:'flex',gap:12,alignItems:'center',font:'14px Georgia',position:'relative' as const,zIndex:100,flexWrap:'wrap' as const}
  return <><ShowMenuButton/><div id="match-menu-online" hidden={collapsed} className={collapsed?'menu-chrome-collapsed':undefined} style={style}>
    {roomId?<><strong>Online · {room.seat===0?'Green':'Red'}</strong><span role="status">{room.message} · {room.players.filter(Boolean).length}/2 online</span><button onClick={async()=>{try{await navigator.clipboard.writeText(location.href);setCopied(true)}catch{setError('Copy the address from your browser to invite your friend.')}}}>{copied?'Link copied':'Copy invite link'}</button>{!boardOnly&&<button type="button" onClick={()=>{location.href=boardPlaytestUrl(location.search,{deployment:'1'})}}>Skip draft → board</button>}<a href="/" style={{color:'inherit'}}>Leave room</a></>:<><button onClick={()=>void createRoom().catch(e=>setError(e.message))}>Host online game</button>{!boardOnly&&<button type="button" onClick={()=>void createRoom({skipDraft:true}).catch(e=>setError(e.message))}>Skip draft → board</button>}<span>{boardOnly?'Two players · Skip draft · Shared tabletop for lag playtests':'Two players · Invite a friend · Shared opening draft and tabletop'}</span></>}
    {error&&<span role="alert">{error}</span>}
  </div>{(!roomId||room.connected)?children:<p style={{padding:24}}>Connecting to your room… {room.message}</p>}</>
}
