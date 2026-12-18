import {
  filterFavoriteKeysForSongTonality,
  keysTransposeMatch,
} from '../lib/chords/favoriteTransposeKeys'

interface StageTransposeQuickKeysProps {
  favorites: string[]
  /** Chart or original key — drives major vs minor shortcut list */
  songKey: string
  activeKey: string
  onSelect: (key: string) => void
}

export function StageTransposeQuickKeys({
  favorites,
  songKey,
  activeKey,
  onSelect,
}: StageTransposeQuickKeysProps) {
  const keys = filterFavoriteKeysForSongTonality(favorites, songKey)
  if (keys.length === 0) return null

  return (
    <div className="stage-quick-keys-panel">
      <div
        className="stage-quick-keys"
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