import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/globals.css'
import { Root } from './Root.tsx'
import { startSmoothScroll } from './lib/smoothScroll'

startSmoothScroll()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
