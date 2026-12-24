import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { OfflineUpdate } from './components/OfflineUpdate'
import './styles.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /><OfflineUpdate /></StrictMode>)
