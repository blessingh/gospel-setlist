import { Link, Outlet, useMatch } from 'react-router-dom'
import { useAuth } from '../lib/auth/AuthProvider'
import { usePreferences } from '../hooks/usePreferences'
import { MainNav } from './MainNav'
import { OrgSwitcher } from './OrgSwitcher'
import { NotationToggle } from './NotationToggle'
import { SignOutButton } from './SignOutButton'
import { ThemeToggle } from './ThemeToggle'
import { APP_NAME } from '../lib/branding'

export function Layout() {
  const { prefs, update } = usePreferences()
  const { user } = useAuth()
  const onSongPage = Boolean(useMatch('/songs/:songId'))

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <header
        className="sticky top-0 z-10 border-b bg-[var(--bg)]/95 backdrop-blur"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="app-shell__inner mx-auto max-w-3xl py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/" className="shrink-0 text-lg font-semibold tracking-tight">
              {APP_NAME}
            </Link>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <OrgSwitcher />
              {onSongPage && (
                <NotationToggle
                  value={prefs.notation}
                  onChange={(notation) => update({ notation })}
                />
              )}
              <ThemeToggle
                theme={prefs.theme}
                onToggle={() =>
                  update({ theme: prefs.theme === 'light' ? 'dark' : 'light' })
                }
              />
              {user && <SignOutButton />}
              {!user && (
                <Link to="/login" className="btn-secondary hidden px-3 py-1.5 text-xs sm:inline-flex">
                  Sign in
                </Link>
              )}
            </div>
          </div>
          <div className="mt-3">
            <MainNav />
          </div>
        </div>
      </header>
      <main
        id="main-content"
        className="app-shell__main mx-auto max-w-3xl py-5"
        tabIndex={-1}
      >
        <Outlet />
      </main>
    </div>
  )
}