/** Colored, filled-style toolbar glyphs (24×24 viewBox) */

export function IconLinkShare({ enabled }: { enabled: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9.5 13.5a3.25 3.25 0 0 1 0-4.6l2.9-2.9a3.25 3.25 0 0 1 4.6 4.6l-1 1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M14.5 10.5a3.25 3.25 0 0 1 0 4.6l-2.9 2.9a3.25 3.25 0 0 1-4.6-4.6l1-1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {!enabled && (
        <path
          d="M5 5l14 14"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

export function IconCopy() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="8"
        y="8"
        width="12"
        height="12"
        rx="2.5"
        fill="currentColor"
        opacity="0.2"
      />
      <rect
        x="4"
        y="4"
        width="12"
        height="12"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  )
}

export function IconCopied() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.18" />
      <path
        d="M7.5 12.2 10.5 15.2 16.5 8.8"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconShareOut() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="18" cy="5" r="2.5" fill="currentColor" />
      <circle cx="6" cy="12" r="2.5" fill="currentColor" />
      <circle cx="18" cy="19" r="2.5" fill="currentColor" />
      <path
        d="M8.2 11 15.5 6.2M8.2 13l7.3 4.8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconSearchSongs() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle
        cx="10.5"
        cy="10.5"
        r="5.5"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="m15.5 15.5 4 4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M10.5 8v5M8 10.5h5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconSongLibrary() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 5h5v14H6a1 1 0 0 1-1-1V5Z"
        fill="currentColor"
        opacity="0.35"
      />
      <path
        d="M10 4h5v15h-5V4Z"
        fill="currentColor"
        opacity="0.55"
      />
      <path
        d="M15 6h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-3V6Z"
        fill="currentColor"
        opacity="0.85"
      />
      <path
        d="M7 8h1M12 8h1M17 8h1M7 11h1M12 11h1M17 11h1"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  )
}

export function IconEditSetlist() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 19h3.8l9.7-9.7-3.8-3.8L5 15.2V19z"
        fill="currentColor"
        opacity="0.22"
      />
      <path
        d="M5 19h3.8l9.7-9.7-3.8-3.8L5 15.2V19z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 6.5l3 3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconSongListReference() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="5"
        y="3"
        width="14"
        height="18"
        rx="2.5"
        fill="currentColor"
        opacity="0.18"
      />
      <path
        d="M8 7h8M8 11h5M8 15h8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M17.5 14.5v3.5M16 16h3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconNewSong() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="4"
        y="3"
        width="16"
        height="18"
        rx="3"
        fill="currentColor"
        opacity="0.2"
      />
      <path
        d="M8 12h8M12 8v8"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
      <path
        d="M7 7h3M14 17h3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.5"
      />
    </svg>
  )
}

export function IconStageMode() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="3"
        y="5"
        width="18"
        height="12"
        rx="2"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M8 19h8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12 9v4M10.5 11.5h3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}