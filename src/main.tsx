import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { storageKey } from './lib/branding'

const THEME_SPLASH_KEY = storageKey('theme-splash')

for (const key of [
  storageKey('prefs'),
  storageKey('user-setlists'),
  storageKey('song-catalog'),
  storageKey('demo-user'),
]) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

try {
  const theme = sessionStorage.getItem(THEME_SPLASH_KEY)
  document.documentElement.dataset.theme =
    theme === 'dark' ? 'dark' : 'light'
} catch {
  document.documentElement.dataset.theme = 'light'
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)