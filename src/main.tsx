import {Multiplayer} from './app/multiplayer/Multiplayer'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App.tsx'
import OpeningGame from './app/openingDraft/OpeningGame'
const openingDraft=new URLSearchParams(window.location.search).get('setup')==='draft'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Multiplayer>{openingDraft?<OpeningGame/>:<App/>}</Multiplayer>
  </StrictMode>,
)
