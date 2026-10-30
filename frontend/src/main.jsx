import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ReloadWait from './components/ReloadWait.jsx'
import { reloadWaitSeconds } from './utils/reloadGuard.js'

// Too many refreshes in a minute: a short wait instead of loading everything again.
const wait = reloadWaitSeconds()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {wait ? <ReloadWait seconds={wait} /> : <App />}
  </StrictMode>,
)
