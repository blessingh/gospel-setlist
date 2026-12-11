import type { Session, User } from '@supabase/supabase-js'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '../supabaseClient'

import { storageKey } from '../branding'
import { isValidLoginUsername, normalizeLoginUsername } from './loginUsername'
import { resolveLoginEmail, saveLoginUsernameForCurrentUser } from '../supabase/loginApi'
import { clearOrganizationSessionCache } from '../supabase/org'
import {
  fetchUserSettings,
  worshipRoleFromSettings,
} from '../supabase/userSettingsApi'
import type { UserRole } from './roles'

const DEMO_USER_KEY = storageKey('demo-user')

export interface AuthUser {
  id: string
  email: string
  displayName: string
  isDemo: boolean
  role: UserRole
}

type AuthContextValue = {
  user: AuthUser | null
  loading: boolean
  supabaseReady: boolean
  signIn: (identifier: string, password: string) => Promise<{ error?: string }>
  signUp: (
    email: string,
    password: string,
    displayName: string,
    loginUsername?: string,
  ) => Promise<{ error?: string }>
  signInDemo: () => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function roleFromMetadata(user: User): UserRole {
  const meta =
    (user.app_metadata?.role as string | undefined) ??
    (user.user_metadata?.role as string | undefined)
  if (meta === 'admin') return 'admin'
  if (meta === 'viewer') return 'viewer'
  return 'musician'
}

function mapUser(user: User, displayName?: string, role?: UserRole): AuthUser {
  return {
    id: user.id,
    email: user.email ?? '',
    displayName:
      displayName ??
      (user.user_metadata?.display_name as string | undefined) ??
      user.email?.split('@')[0] ??
      'Musician',
    isDemo: false,
    role: role ?? roleFromMetadata(user),
  }
}

function readDemoUser(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem(DEMO_USER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthUser
    if (!parsed.role) {
      parsed.role = parsed.isDemo ? 'admin' : 'musician'
    }
    return parsed
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const supabaseReady = Boolean(supabase)

  const applySession = useCallback(async (session: Session | null) => {
    if (session?.user) {
      sessionStorage.removeItem(DEMO_USER_KEY)
      let authUser = mapUser(session.user)
      try {
        const settings = await fetchUserSettings(session.user.id)
        if (settings?.display_name) {
          authUser = { ...authUser, displayName: settings.display_name }
        }
        const settingsRole = worshipRoleFromSettings(settings)
        if (settingsRole) {
          authUser = { ...authUser, role: settingsRole }
        }
      } catch {
        // keep metadata role
      }
      setUser(authUser)
    } else {
      setUser(readDemoUser())
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      setUser(readDemoUser())
      setLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data }) => {
      void applySession(data.session).finally(() => setLoading(false))
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void applySession(session)
    })

    return () => sub.subscription.unsubscribe()
  }, [applySession])

  const signIn = useCallback(async (identifier: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase is not configured. Use demo sign-in or add .env keys.' }
    }
    try {
      const email = await resolveLoginEmail(identifier)
      if (!email) {
        return {
          error:
            'Enter a valid email or username (letters, numbers, hyphens, underscores).',
        }
      }
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      return error ? { error: error.message } : {}
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Sign in failed',
      }
    }
  }, [])

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
      loginUsername?: string,
    ) => {
      if (!supabase) {
        return { error: 'Supabase is not configured.' }
      }
      const username = loginUsername
        ? normalizeLoginUsername(loginUsername)
        : ''
      if (username && !isValidLoginUsername(username)) {
        return {
          error:
            'Username: 3–32 characters, lowercase letters, numbers, _ or -',
        }
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName } },
      })
      if (error) return { error: error.message }

      if (username) {
        try {
          await saveLoginUsernameForCurrentUser(username)
        } catch (e) {
          return {
            error:
              e instanceof Error
                ? e.message
                : 'Account created but username could not be saved',
          }
        }
      }

      return {}
    },
    [],
  )

  const signInDemo = useCallback(() => {
    if (supabaseReady) return
    const demo: AuthUser = {
      id: 'demo-admin',
      email: 'admin@demo.local',
      displayName: 'Demo Admin',
      isDemo: true,
      role: 'admin',
    }
    sessionStorage.setItem(DEMO_USER_KEY, JSON.stringify(demo))
    setUser(demo)
  }, [supabaseReady])

  const signOut = useCallback(async () => {
    sessionStorage.removeItem(DEMO_USER_KEY)
    clearOrganizationSessionCache()
    setUser(null)
    if (supabase) {
      await supabase.auth.signOut()
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      supabaseReady,
      signIn,
      signUp,
      signInDemo,
      signOut,
    }),
    [user, loading, supabaseReady, signIn, signUp, signInDemo, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth requires AuthProvider')
  return ctx
}