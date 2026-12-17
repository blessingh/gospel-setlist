export function IconSearchSm() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M16.5 16.5 20 20"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconGlobeSm() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M3.75 12h16.5M12 3.75c2.5 2.75 2.5 14.75 0 16.5M12 3.75c-2.5 2.75-2.5 14.75 0 16.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconKeySm() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="8.5" cy="8.5" r="4" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M11.5 11.5 19 19M15.5 15.5l2 2M13.5 13.5l2 2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconSongsListSm() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconStarSm({ filled }: { filled?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 17.3 6.2 20.5l1.2-6.5L2.5 9.5l6.6-.95L12 2.8l2.9 5.75 6.6.95-4.9 4.5 1.2 6.5L12 17.3Z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconPlusSm() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconChecklistSm() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 6h11M9 12h11M9 18h11M4 6l1 1.5L6 6M4 12l1.5 1.5L7 12M4 18l1 1.5 6-1.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconCalendarPlusSm() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 4v2M16 4v2M5 9h14M6 6h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M12 13v5M9.5 15.5h5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconPencilSm() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 19h4l9.5-9.5-4-4L5 15v4Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 6.5 17 10"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconTrashSm() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 7h16M6 7v11.2c0 .99.81 1.8 1.8 1.8h8.4c.99 0 1.8-.81 1.8-1.8V7M9 4.5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v.5M9.5 11v5M12 11v5M14.5 11v5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconChevronLeftSm() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14 6l-6 6 6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Decorative notes for song library header (aria-hidden). */
export function SongLibraryHeroNotes() {
  return (
    <div className="song-lib-hero__notes" aria-hidden>
      <svg className="song-lib-hero__note song-lib-hero__note--a" viewBox="0 0 24 24" fill="currentColor">
        <path d="M14 4v9.2a3.2 3.2 0 1 1-1.5-2.7V6H7v10.2a3.2 3.2 0 1 1-1.5-2.7V4h8.5Z" />
      </svg>
      <svg className="song-lib-hero__note song-lib-hero__note--b" viewBox="0 0 24 24" fill="currentColor">
        <path d="M16 3v11.1a3.6 3.6 0 1 1-1.6-3V7h-5v10.1a3.6 3.6 0 1 1-1.6-3V3h8.2Z" />
      </svg>
      <svg className="song-lib-hero__note song-lib-hero__note--c" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13 5v8.4a2.8 2.8 0 1 1-1.3-2.4V7H8v9.4a2.8 2.8 0 1 1-1.3-2.4V5h6.3Z" />
      </svg>
    </div>
  )
}

export function IconChevronRightSm() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M10 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}