import { registerSW } from 'virtual:pwa-register'
import { isSongEditorRoute } from '../routes/isSongEditorRoute'

export const APP_UPDATE_READY_EVENT = 'gs:app-update-ready'

let registered = false

const notifyUpdateReady = () => {
  window.dispatchEvent(new CustomEvent(APP_UPDATE_READY_EVENT))
}

/**
 * Register the PWA without forcing reloads.
 * Skipped on Add/Edit song until you navigate away (see ServiceWorkerRegistration).
 */
export function ensureAppServiceWorkerRegistered() {
  if (!import.meta.env.PROD || registered) return
  if (isSongEditorRoute()) return

  registered = true

  registerSW({
    immediate: true,
    onNeedRefresh: notifyUpdateReady,
    onNeedReload: notifyUpdateReady,
  })
}

/** @deprecated Use ensureAppServiceWorkerRegistered via ServiceWorkerRegistration */
export function registerAppServiceWorker() {
  ensureAppServiceWorkerRegistered()
}