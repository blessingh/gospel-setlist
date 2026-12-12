import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useUserOrganizations } from '../hooks/useUserOrganizations'
import { useSetlists } from '../hooks/useSetlists'
import { nextSundayIso } from '../lib/dates/calendarDate'
import type { SetlistScope } from '../types/setlist'

export function CreateSetlistPage() {
  useDocumentTitle('New setlist')
  const navigate = useNavigate()
  const { createOne, createSundayPair } = useSetlists()
  const { memberships, activeOrgId } = useUserOrganizations()
  const [organizationId, setOrganizationId] = useState<string>('')
  const [template, setTemplate] = useState<'sunday' | 'custom'>('sunday')
  const [scope, setScope] = useState<SetlistScope>('shared')
  const [serviceDate, setServiceDate] = useState(() => nextSundayIso())
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [sharePersonal, setSharePersonal] = useState(false)

  const targetOrgId =
    organizationId || activeOrgId || memberships[0]?.id || undefined

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (template === 'sunday') {
      if (!serviceDate) return
      void createSundayPair(serviceDate, scope, targetOrgId).then((lists) =>
        navigate(`/setlists/${lists[0]?.id ?? '/setlists'}`),
      )
      return
    }

    if (!title.trim()) return
    void createOne({
      title: title.trim(),
      scope,
      serviceDate: serviceDate || null,
      kind: 'general',
      notes: notes || undefined,
      shareEnabled: scope === 'shared' ? true : sharePersonal,
      organizationId: targetOrgId,
    }).then((list) => navigate(`/setlists/${list.id}`))
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Create setlist</h1>
        <p className="text-muted mt-1 text-sm">
          Sundays use two services by default. You can also add a one-off team or
          personal list.
        </p>
      </div>

      <form className="app-card space-y-4 p-5" onSubmit={handleSubmit}>
        {memberships.length > 0 && (
          <label className="block text-sm">
            <span className="text-label text-xs">Church</span>
            <select
              className="field-input mt-1 w-full px-3 py-2"
              value={organizationId || activeOrgId || memberships[0]?.id || ''}
              onChange={(e) => setOrganizationId(e.target.value)}
            >
              {memberships.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <span className="text-muted mt-1 block text-xs">
              Team setlists are saved under this church. You only see setlists
              for churches you belong to.
            </span>
          </label>
        )}

        <fieldset className="space-y-2">
          <legend className="text-label text-xs font-semibold uppercase tracking-wide">
            Template
          </legend>
          <label className="flex cursor-pointer gap-2 text-sm">
            <input
              type="radio"
              name="template"
              checked={template === 'sunday'}
              onChange={() => setTemplate('sunday')}
            />
            <span>
              <strong>Sunday (standard)</strong> — creates{' '}
              <em>1st service</em> and <em>2nd service</em> for one date
            </span>
          </label>
          <label className="flex cursor-pointer gap-2 text-sm">
            <input
              type="radio"
              name="template"
              checked={template === 'custom'}
              onChange={() => setTemplate('custom')}
            />
            <span>
              <strong>Custom</strong> — single list (rehearsal, youth, personal,
              etc.)
            </span>
          </label>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-label text-xs font-semibold uppercase tracking-wide">
            Who is it for?
          </legend>
          <label className="flex cursor-pointer gap-2 text-sm">
            <input
              type="radio"
              name="scope"
              checked={scope === 'shared'}
              onChange={() => setScope('shared')}
            />
            <span>
              <strong>Team / shared</strong> — visible to the worship team; link
              sharing on by default
            </span>
          </label>
          <label className="flex cursor-pointer gap-2 text-sm">
            <input
              type="radio"
              name="scope"
              checked={scope === 'personal'}
              onChange={() => setScope('personal')}
            />
            <span>
              <strong>Personal</strong> — only yours unless you enable sharing
            </span>
          </label>
        </fieldset>

        <label className="block text-sm">
          <span className="text-label text-xs">
            {template === 'sunday' ? 'Sunday date' : 'Service date (optional)'}
          </span>
          <input
            type="date"
            required={template === 'sunday'}
            value={serviceDate}
            onChange={(e) => setServiceDate(e.target.value)}
            className="field-input mt-1 w-full px-3 py-2"
          />
        </label>

        {template === 'custom' && (
          <>
            <label className="block text-sm">
              <span className="text-label text-xs">Title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="field-input mt-1 w-full px-3 py-2"
                placeholder="e.g. Good Friday, Retreat"
                required
              />
            </label>
            <label className="block text-sm">
              <span className="text-label text-xs">Notes (optional)</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="field-input mt-1 w-full px-3 py-2"
              />
            </label>
          </>
        )}

        {template === 'custom' && scope === 'personal' && (
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={sharePersonal}
              onChange={(e) => setSharePersonal(e.target.checked)}
            />
            Enable share link when created
          </label>
        )}

        <div className="flex flex-wrap gap-2 pt-2">
          <button type="submit" className="btn-primary px-4 py-2 text-sm">
            {template === 'sunday' ? 'Create both services' : 'Create setlist'}
          </button>
          <Link to="/setlists" className="btn-secondary px-4 py-2 text-sm">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}