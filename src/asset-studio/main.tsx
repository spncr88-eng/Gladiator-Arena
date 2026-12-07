import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AssetStudioApp } from './AssetStudioApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AssetStudioApp />
  </StrictMode>,
)
