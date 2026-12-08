import {Multiplayer} from './app/multiplayer/Multiplayer'
import { MenuChromeProvider } from './app/ui/menuChrome'
import { SelectionPanelChromeProvider } from './app/ui/selectionPanelChrome'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App.tsx'
import OpeningGame from './app/openingDraft/OpeningGame'
// setup=draft → opening draft. setup=multiplayer (or skipDraft=1) → board table for lag/playtests.
const openingDraft=new URLSearchParams(window.location.search).get('setup')==='draft'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MenuChromeProvider>
      <SelectionPanelChromeProvider>
        <Multiplayer>{openingDraft?<OpeningGame/>:<App/>}</Multiplayer>
      </SelectionPanelChromeProvider>
    </MenuChromeProvider>
  </StrictMode>,
)
