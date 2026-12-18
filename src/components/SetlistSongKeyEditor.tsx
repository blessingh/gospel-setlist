import { useState } from 'react'
import { CHROMATIC_KEYS, MINOR_CATALOG_KEYS } from '../lib/chords/keys'
import { resolveSetlistTeamKey } from '../lib/chords/resolveSongKeys'

interface SetlistSongKeyEditorProps {
  songOriginalKey: string
  /** Raw stored team key; empty means use original for this setlist */
  storedTeamKey?: string
  disabled?: boolean
  /** Matches {@link SongKeyLegend} column (narrow select, no extra label) */
  inline?: boolean
  onSave: (teamKey: string) => Promise<void>
}

export function SetlistSongKeyEditor({
  songOriginalKey,
  storedTeamKey = '',
  disabled,
  inline,
  onSave,
}: SetlistSongKeyEditorProps) {
  const [saving, setSaving] = useState(false)
  const original = songOriginalKey.trim() || 'C'
  const effective = resolveSetlistTeamKey(storedTeamKey, original)

  const select = (
    <select
      className={
        inline
          ? 'setlist-song-key-editor__select'
          : 'field-input field-input--compact px-3 py-2 font-mono text-sm'
      }
      disabled={disabled || saving}
      value={storedTeamKey}
      title={
        inline
          ? `Setlist key · team default${effective !== original ? ` · ${effective}` : ''}`
          : undefined
      }
      aria-describedby={inline ? undefined : 'setlist-key-hint'}
      aria-label={inline ? 'Setlist key' : undefined}
      onChange={(e) => {
        setSaving(true)
        void onSave(e.target.value).finally(() => setSaving(false))
      }}
    >
      <option value="">
        {inline ? original : `Original (${original})`}
      </option>
      <optgroup label="Major">
        {CHROMATIC_KEYS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </optgroup>
      <optgroup label="Minor">
        {MINOR_CATALOG_KEYS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </optgroup>
    </select>
  )

  if (inline) {
    return select
  }

  return (
    <label className="setlist-song-key-editor flex flex-col gap-1 text-sm">
      <span className="text-label text-xs">Setlist key</span>
      {select}
      <span id="setlist-key-hint" className="text-muted text-xs">
        Team default for this service
        {effective !== original ? (
          <>
            {' '}
            · playing in <span className="font-mono font-semibold">{effective}</span>
          </>
        ) : null}
      </span>
    </label>
  )
}