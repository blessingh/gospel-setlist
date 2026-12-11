import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  PreferencesContext,
  defaultPrefs,
  type UserPreferences,
} from '../hooks/usePreferences'
import { readCachedPrefs, writeCachedPrefs } from '../lib/cache/dbCache'
import { useAuth } from '../lib/auth/AuthProvider'
import { storageKey } from '../lib/branding'
import {
  fetchUserSettings,
  saveUserSettings,
  settingsToPrefs,
} from '../lib/supabase/userSettingsApi'

const THEME_SPLASH_KEY = storageKey('theme-splash')

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { user, supabaseReady, loading: authLoading } = useAuth()
  const [prefs, setPrefs] = useState<UserPreferences>(defaultPrefs)
  const [ready, setReady] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const cached = await readCachedPrefs()
      if (cancelled) return
      if (cached) {
        setPrefs((p) => ({ ...p, ...cached }))
      }
      if (supabaseReady && user && !user.isDemo) {
        try {
          const settings = await fetchUserSettings(user.id)
          const fromDb = settingsToPrefs(settings)
          if (Object.keys(fromDb).length > 0) {
            setPrefs((p) => ({ ...p, ...fromDb }))
          }
        } catch {
          // keep cache / defaults
        }
      }
      setReady(true)
    }
    if (!authLoading) {
      void load()
    }
    return () => {
      cancelled = true
    }
  }, [authLoading, supabaseReady, user])

  useEffect(() => {
    if (!ready) return
    document.documentElement.dataset.theme = prefs.theme
    sessionStorage.setItem(THEME_SPLASH_KEY, prefs.theme)
    void writeCachedPrefs(prefs)

    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      if (supabaseReady && user && !user.isDemo) {
        void saveUserSettings(user.id, prefs).catch(() => {})
      }
    }, 400)
  }, [prefs, ready, supabaseReady, user])

  const update = useCallback((partial: Partial<UserPreferences>) => {
    setPrefs((p) => ({ ...p, ...partial }))
  }, [])

  const value = useMemo(() => ({ prefs, update }), [prefs, update])

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  )
}