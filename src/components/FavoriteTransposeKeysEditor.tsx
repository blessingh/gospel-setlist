import { useMemo, useState } from 'react'
import {
  MAX_FAVORITE_TRANSPOSE_KEYS,
  parseFavoriteTransposeKeys,
} from '../lib/chords/favoriteTransposeKeys'
import { isSongCatalogKey, normalizeCatalogKey } from '../lib/chords/keys'
import { TransposeKeySelect } from './TransposeKeySelect'

interface FavoriteTransposeKeysEditorProps {
  value: string[]
  onChange: (keys: string[]) => void
  disabled?: boolean
}

export function FavoriteTransposeKeysEditor({
  value,
  onChange,
  disabled,
}: FavoriteTransposeKeysEditorProps) {
  const keys = useMemo(() => parseFavoriteTransposeKeys(value, []), [value])
  const [draft, setDraft] = useState('D')

  const canAdd =
    !disabled &&
    keys.length < MAX_FAVORITE_TRANSPOSE_KEYS &&
    isSongCatalogKey(draft) &&
    !keys.some((k) => normalizeCatalogKey(k) === normalizeCatalogKey(draft))

  function removeKey(key: string) {
    onChange(keys.filter((k) => k !== key))
  }

  function addKey() {
    if (!canAdd) return
    onChange([...keys, normalizeCatalogKey(draft)])
  }

  return (
    <div className="favorite-transpose-keys space-y-3">
      <p className="text-muted text-xs leading-relaxed">
        One-tap shortcuts in{' '}
        <strong className="font-medium text-[var(--text)]">stage mode</strong>{' '}
        (letter notation). Stage shows <strong>major</strong> favorites for major
        songs and <strong>minor</strong> for minor — up to{' '}
        {MAX_FAVORITE_TRANSPOSE_KEYS} keys saved.
      </p>
      {keys.length > 0 ? (
        <ul className="favorite-transpose-keys__list flex flex-wrap gap-2">
          {keys.map((key) => (
            <li key={key}>
              <span className="favorite-transpose-keys__chip">
                <span className="font-mono font-semibold">{key}</span>
                <button
                  type="button"
                  className="favorite-transpose-keys__remove"
                  disabled={disabled}
                  aria-label={`Remove ${key}`}
                  onClick={() => removeKey(key)}
                >
                  ×
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted text-sm">No shortcuts yet — add keys below.</p>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <label className="block text-sm">
          <span className="text-label text-xs">Add key</span>
          <TransposeKeySelect
            value={draft}
            onChange={setDraft}
            disabled={disabled || keys.length >= MAX_FAVORITE_TRANSPOSE_KEYS}
            className="field-input field-input--compact mt-1 px-2 py-1"
            aria-label="Key to add as shortcut"
          />
        </label>
        <button
          type="button"
          className="btn-secondary px-3 py-1.5 text-sm"
          disabled={!canAdd}
          onClick={addKey}
        >
          Add
        </button>
      </div>
    </div>
  )
}