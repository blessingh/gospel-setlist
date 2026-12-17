export const SONGS_PAGE_SIZE = 25

type SongListPaginationProps = {
  page: number
  totalItems: number
  pageSize?: number
  onPageChange: (page: number) => void
  idPrefix?: string
}

export function songPageCount(totalItems: number, pageSize: number): number {
  if (totalItems <= 0) return 1
  return Math.ceil(totalItems / pageSize)
}

export function clampSongPage(page: number, totalItems: number, pageSize: number): number {
  const max = songPageCount(totalItems, pageSize)
  if (!Number.isFinite(page) || page < 1) return 1
  return Math.min(page, max)
}

function pageRange(current: number, total: number): number[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages = new Set<number>([1, total, current, current - 1, current + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  return sorted
}

export function SongListPagination({
  page,
  totalItems,
  pageSize = SONGS_PAGE_SIZE,
  onPageChange,
  idPrefix = 'songs',
  variant = 'standalone',
}: SongListPaginationProps & { variant?: 'standalone' | 'foot' }) {
  const totalPages = songPageCount(totalItems, pageSize)
  const showNav = totalItems > pageSize

  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, totalItems)
  const pages = pageRange(page, totalPages)

  if (!showNav && totalItems === 0) return null

  return (
    <nav
      className={`song-pagination ${variant === 'foot' ? 'song-pagination--foot' : ''}`}
      aria-label="Song list pages"
    >
      <p className="song-pagination__summary text-label">
        {totalItems === 0
          ? 'No songs'
          : showNav
            ? `${from}–${to} of ${totalItems}`
            : `${totalItems} ${totalItems === 1 ? 'song' : 'songs'}`}
      </p>
      {showNav && (
      <div className="song-pagination__controls">
        <button
          type="button"
          className="btn-secondary song-pagination__btn song-pagination__btn--icon song-pagination__btn--wide"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          ‹
        </button>
        <ol className="song-pagination__pages">
          {pages.map((p, idx) => {
            const prev = pages[idx - 1]
            const gap = prev != null && p - prev > 1
            return (
              <li key={p} className="song-pagination__page-item">
                {gap && <span className="song-pagination__ellipsis" aria-hidden>…</span>}
                <button
                  type="button"
                  id={`${idPrefix}-page-${p}`}
                  className={`song-pagination__page ${p === page ? 'song-pagination__page--active' : ''}`}
                  aria-current={p === page ? 'page' : undefined}
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </button>
              </li>
            )
          })}
        </ol>
        <button
          type="button"
          className="btn-secondary song-pagination__btn song-pagination__btn--icon song-pagination__btn--wide"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          ›
        </button>
      </div>
      )}
    </nav>
  )
}