import {
  STAGE_QUICK_TRANSPOSE_KEY_LIMIT,
  filterFavoriteKeysForSongTonality,
  keysTransposeMatch,
} from '../lib/chords/favoriteTransposeKeys'

interface StageTransposeQuickKeysProps {
  favorites: string[]
  /** Chart or original key — drives major vs minor shortcut list */
  songKey: string
  activeKey: string
  onSelect: (key: string) => void
  /** Cap shortcuts (stage header defaults to 2) */
  maxKeys?: number
}

export function StageTransposeQuickKeys({
  favorites,
  songKey,
  activeKey,
  onSelect,
  maxKeys = STAGE_QUICK_TRANSPOSE_KEY_LIMIT,
}: StageTransposeQuickKeysProps) {
  const keys = filterFavoriteKeysForSongTonality(favorites, songKey).slice(
    0,
    Math.max(0, maxKeys),
  )
  if (keys.length === 0) return null

  return (
    <div className="stage-quick-keys-panel stage-quick-keys-panel--compact">
      <div
        className="stage-quick-keys stage-quick-keys--compact"
        role="group"
        aria-label="Favorite transpose keys"
      >
      {keys.map((key) => {
        const active = keysTransposeMatch(key, activeKey)
        return (
          <button
            key={key}
            type="button"
            className={`stage-quick-keys__btn${active ? ' stage-quick-keys__btn--active' : ''}`}
            aria-pressed={active}
            aria-label={`Transpose to ${key}`}
            onClick={() => onSelect(key)}
          >
            {key}
          </button>
        )
      })}
      </div>
    </div>
  )
}