import {
  keysTransposeMatch,
  parseFavoriteTransposeKeys,
} from '../lib/chords/favoriteTransposeKeys'

interface StageTransposeQuickKeysProps {
  favorites: string[]
  activeKey: string
  onSelect: (key: string) => void
}

export function StageTransposeQuickKeys({
  favorites,
  activeKey,
  onSelect,
}: StageTransposeQuickKeysProps) {
  const keys = parseFavoriteTransposeKeys(favorites, [])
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