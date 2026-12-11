interface SongFavoriteButtonProps {
  isFavorite: boolean
  disabled?: boolean
  onToggle: () => void | Promise<void>
  size?: 'default' | 'compact'
}

export function SongFavoriteButton({
  isFavorite,
  disabled,
  onToggle,
  size = 'compact',
}: SongFavoriteButtonProps) {
  const label = isFavorite ? 'Remove song from favorites' : 'Add song to favorites'
  const iconPx = size === 'compact' ? 20 : 22

  return (
    <button
      type="button"
      className={[
        'setlist-favorite-btn',
        `setlist-favorite-btn--${size}`,
        isFavorite ? 'setlist-favorite-btn--on' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-pressed={isFavorite}
      aria-label={label}
      data-tooltip={label}
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void onToggle()
      }}
    >
      <svg width={iconPx} height={iconPx} viewBox="0 0 24 24" aria-hidden>
        <path
          d="M12 17.3 6.2 20.5l1.2-6.5L2.5 9.5l6.6-.95L12 2.8l2.9 5.75 6.6.95-4.9 4.5 1.2 6.5L12 17.3Z"
          fill={isFavorite ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}