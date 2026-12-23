import { useEffect, useState } from 'react'
import {
  APP_UPDATE_READY_EVENT,
} from '../lib/pwa/registerAppServiceWorker'

/** Optional refresh when a new deploy is waiting — never auto-reloads. */
export function AppUpdateBanner() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    function onReady() {
      setShow(true)
    }
    window.addEventListener(APP_UPDATE_READY_EVENT, onReady)
    return () => window.removeEventListener(APP_UPDATE_READY_EVENT, onReady)
  }, [])

  if (!show) return null

  return (
    <div
      className="app-update-banner"
      role="status"
      aria-live="polite"
    >
      <span>A new version is ready.</span>
      <button
        type="button"
        className="app-update-banner__action"
        onClick={() => window.location.reload()}
      >
        Refresh
      </button>
      <button
        type="button"
        className="app-update-banner__dismiss"
        aria-label="Dismiss"
        onClick={() => setShow(false)}
      >
        ×
      </button>
    </div>
  )
}