import { useEffect, useRef } from 'react'
import { storageKey } from '../branding'
import { supabase } from '../supabaseClient'

const SESSION_KEY = storageKey('usage-session-id')
const PING_INTERVAL_MS = 60_000
const MAX_PING_SECONDS = 300

async function sendUsagePing(
  sessionId: string | null,
  elapsedSeconds: number,
): Promise<string | null> {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('gs_usage_ping', {
    p_session_id: sessionId,
    p_elapsed_seconds: Math.min(
      MAX_PING_SECONDS,
      Math.max(1, Math.round(elapsedSeconds)),
    ),
  })
  if (error) {
    console.warn('Usage ping failed', error.message)
    return sessionId
  }
  const id = typeof data === 'string' ? data : null
  if (id && typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem(SESSION_KEY, id)
  }
  return id
}

/** Record active time for signed-in users (admin usage report). */
export function useAppUsageTelemetry(enabled: boolean) {
  const sessionRef = useRef<string | null>(null)
  const lastTickRef = useRef<number>(Date.now())
  const visibleRef = useRef(
    typeof document !== 'undefined' ? !document.hidden : true,
  )

  useEffect(() => {
    if (!enabled || !supabase) return

    sessionRef.current =
      typeof sessionStorage !== 'undefined'
        ? sessionStorage.getItem(SESSION_KEY)
        : null
    lastTickRef.current = Date.now()

    let intervalId = 0

    const flush = (elapsed: number) => {
      if (!visibleRef.current || elapsed <= 0) return
      void sendUsagePing(sessionRef.current, elapsed).then((id) => {
        if (id) sessionRef.current = id
      })
    }

    const onVisibility = () => {
      const now = Date.now()
      if (document.hidden) {
        const elapsed = (now - lastTickRef.current) / 1000
        flush(elapsed)
      } else {
        lastTickRef.current = now
      }
      visibleRef.current = !document.hidden
    }

    const onInterval = () => {
      if (document.hidden) return
      const now = Date.now()
      const elapsed = (now - lastTickRef.current) / 1000
      lastTickRef.current = now
      flush(elapsed)
    }

    const onPageHide = () => {
      const elapsed = (Date.now() - lastTickRef.current) / 1000
      flush(elapsed)
    }

    intervalId = window.setInterval(onInterval, PING_INTERVAL_MS)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)

    void sendUsagePing(sessionRef.current, 1).then((id) => {
      if (id) sessionRef.current = id
    })

    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      onPageHide()
    }
  }, [enabled])
}