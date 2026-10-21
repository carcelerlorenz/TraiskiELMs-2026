import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { applyTextSize, savedTextSize } from './utils/textSize'

// Before the first paint, so a chosen text size never flashes small.
applyTextSize(savedTextSize())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
