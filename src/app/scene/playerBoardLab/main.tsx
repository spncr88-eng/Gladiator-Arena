import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ConsoleStudy } from './ConsoleStudy'
import { CraftStudy } from './CraftStudy'
import { DesignLab } from './DesignLab'

const params = new URLSearchParams(window.location.search)
const root = createRoot(document.getElementById('root')!)
root.render(<StrictMode>
  {params.has('craft') ? <CraftStudy /> : params.has('proposals') ? <ConsoleStudy /> : <DesignLab />}
</StrictMode>)
