import type { CSSProperties } from 'react'
import type { SetlistSongSection } from '../lib/setlists/sections'
import { SETLIST_SONG_SECTION_LABEL } from '../lib/setlists/sections'
import { SETLIST_SECTION_CHIP_CLASS } from '../lib/setlists/sectionStyles'

interface SetlistSectionIconProps {
  section: SetlistSongSection
  size?: number
  className?: string
  colorful?: boolean
}

export function SetlistSectionIcon({
  section,
  size = 18,
  className = '',
  colorful = true,
}: SetlistSectionIconProps) {
  const title = SETLIST_SONG_SECTION_LABEL[section]
  const chipClass = colorful ? SETLIST_SECTION_CHIP_CLASS[section] : ''
  const glyph = renderGlyph(section)

  if (!colorful) {
    return (
      <span
        className={`setlist-section-icon-plain ${className}`.trim()}
        title={title}
      >
        {glyph(size, title)}
      </span>
    )
  }

  return (
    <span
      className={`setlist-section-chip ${chipClass} ${className}`.trim()}
      title={title}
      style={
        {
          '--chip-size': `${size + 10}px`,
          '--glyph-size': `${size}px`,
        } as CSSProperties
      }
    >
      {glyph(size, title)}
    </span>
  )
}

function renderGlyph(section: SetlistSongSection) {
  return (size: number, title: string) => {
    const common = {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      'aria-hidden': true as const,
      className: 'setlist-section-glyph',
    }

    switch (section) {
      case 'opening':
        return (
          <svg {...common}>
            <title>{title}</title>
            <circle cx="12" cy="7.5" r="2.25" fill="currentColor" opacity="0.35" />
            <path
              d="M7.5 11.5c1.2-1.8 3-2.8 4.5-2.8s3.3 1 4.5 2.8"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M9 14.5 7 17.5M15 14.5l2 3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M9.5 17.5h5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )
      case 'worship':
        return (
          <svg {...common}>
            <title>{title}</title>
            <path
              d="M8 17V8.5l9 5.25L8 17Z"
              fill="currentColor"
              opacity="0.9"
            />
            <path
              d="M5 8v9M19 10v7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )
      case 'offering':
        return (
          <svg {...common}>
            <title>{title}</title>
            <path
              d="M12 4.5 4 8.5v7l8 4 8-4v-7l-8-4Z"
              fill="currentColor"
              opacity="0.25"
            />
            <path
              d="M12 4.5 4 8.5v7l8 4 8-4v-7l-8-4Z"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M12 12.5v6.5M8.5 10.5 12 12.5l3.5-2"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )
      case 'communion':
        return (
          <svg {...common}>
            <title>{title}</title>
            <path
              d="M9 5c0 3.5 1.5 6 3 6s3-2.5 3-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M12 11v8"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <ellipse
              cx="16.5"
              cy="16"
              rx="3.5"
              ry="1.75"
              fill="currentColor"
              opacity="0.35"
            />
            <path
              d="M13 16h7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )
      default:
        return null
    }
  }
}