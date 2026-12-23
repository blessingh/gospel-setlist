import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ensureAppServiceWorkerRegistered } from '../lib/pwa/registerAppServiceWorker'

/** Register PWA only outside Add/Edit song so SW updates never reload mid-edit. */
export function ServiceWorkerRegistration() {
  const { pathname } = useLocation()

  useEffect(() => {
    ensureAppServiceWorkerRegistered()
  }, [pathname])

  return null
}