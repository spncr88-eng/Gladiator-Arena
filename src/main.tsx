import {Multiplayer} from './app/multiplayer/Multiplayer'
import { MenuChromeProvider } from './app/ui/menuChrome'
import { SideColChromeProvider } from './app/ui/sideColChrome'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App.tsx'
import OpeningGame from './app/openingDraft/OpeningGame'
import { applyPreviewLabel } from './previewLabel'
import { installButtonClickSound } from './app/ui/buttonClickSound'
// setup=draft → opening draft. setup=multiplayer (or skipDraft=1) → board table for lag/playtests.
const openingDraft=new URLSearchParams(window.location.search).get('setup')==='draft'

applyPreviewLabel()
installButtonClickSound()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MenuChromeProvider>
      <SideColChromeProvider>
        <Multiplayer>{openingDraft?<OpeningGame/>:<App/>}</Multiplayer>
      </SideColChromeProvider>
    </MenuChromeProvider>
  </StrictMode>,
)
