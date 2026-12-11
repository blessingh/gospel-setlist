import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminOnly } from '../components/AdminOnly'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import {
  createManagedOrganization,
  listManagedOrganizations,
  type ManagedOrganization,
} from '../lib/supabase/adminUsersApi'

export function AdminChurchesPage() {
  useDocumentTitle('Churches')
  const [organizations, setOrganizations] = useState<ManagedOrganization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setOrganizations(await listManagedOrganizations())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load churches')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await createManagedOrganization({
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
      })
      setName('')
      setSlug('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminOnly>
      <div className="admin-users mx-auto max-w-3xl space-y-5">
        <header className="admin-users__hero app-card">
          <div className="admin-users__hero-main">
            <div className="admin-users__hero-icon" aria-hidden>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <p className="text-label text-xs uppercase tracking-wide">Admin</p>
              <h1 className="admin-users__title">Churches / organizations</h1>
              <p className="text-muted mt-1 text-sm">
                Each church has its own song catalog and team setlists. Users
                can belong to more than one church.
              </p>
            </div>
          </div>
        </header>

        {error && (
          <p className="admin-users__error banner banner--error" role="alert">
            {error}
          </p>
        )}

        <form
          className="admin-users__card admin-users__card--create app-card"
          onSubmit={(e) => void handleCreate(e)}
        >
          <div className="admin-users__card-head">
            <span
              className="admin-users__card-icon admin-users__card-icon--teal"
              aria-hidden
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 5v14M5 12h14"
                  stroke="currentColor"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h2 className="admin-users__card-title">Add church</h2>
          </div>
          <div className="admin-users__fields">
            <label className="admin-users__field">
              <span className="text-label">Display name</span>
              <input
                className="field-input w-full px-3 py-2"
                placeholder="Church of God — Pudur"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label className="admin-users__field">
              <span className="text-label">Slug (URL id)</span>
              <input
                className="field-input w-full px-3 py-2 font-mono text-sm"
                placeholder="cog-pudur"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                required
              />
            </label>
          </div>
          <button type="submit" className="admin-users__submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create church'}
          </button>
        </form>

        <section className="admin-users__card admin-users__card--list app-card overflow-hidden">
          <div className="admin-users__card-head admin-users__card-head--border">
            <h2 className="admin-users__card-title">All churches</h2>
          </div>
          {loading ? (
            <p className="text-muted px-5 py-8 text-center text-sm">Loading…</p>
          ) : organizations.length === 0 ? (
            <p className="text-muted px-5 py-8 text-center text-sm">
              No churches yet.
            </p>
          ) : (
            <ul className="admin-users__list">
              {organizations.map((org) => (
                <li key={org.id} className="admin-users__row">
                  <div className="admin-users__row-main min-w-0">
                    <span className="font-medium">{org.name}</span>
                    <span className="text-label font-mono text-xs">
                      {org.slug}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="text-muted flex flex-wrap justify-center gap-3 text-center text-sm">
          <Link to="/admin/users" className="underline">
            User management
          </Link>
          <Link to="/account" className="underline">
            Account
          </Link>
        </p>
      </div>
    </AdminOnly>
  )
}