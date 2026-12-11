import { useUserOrganizations } from '../hooks/useUserOrganizations'
import { useSetlists } from '../hooks/useSetlists'
import { useSongs } from '../hooks/useSongs'

export function OrgSwitcher() {
  const { memberships, activeOrgId, hasMultiple, setActiveOrg, loading } =
    useUserOrganizations()
  const { refresh: refreshSongs } = useSongs()
  const { refresh: refreshSetlists } = useSetlists()

  if (loading || !hasMultiple) return null

  return (
    <label className="org-switcher">
      <span className="sr-only">Active church (song catalog)</span>
      <select
        className="org-switcher__select field-input"
        value={activeOrgId ?? ''}
        onChange={(e) => {
          void setActiveOrg(e.target.value).then(() => {
            refreshSongs()
            refreshSetlists()
          })
        }}
      >
        {memberships.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
    </label>
  )
}