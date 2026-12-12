import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import {
  SETLIST_SONG_SECTIONS,
  SETLIST_SONG_SECTION_LABEL,
  type SetlistSongSection,
} from '../lib/setlists/sections'
import { SetlistSectionIcon } from './SetlistSectionIcon'

interface SetlistSectionMenuProps {
  value: SetlistSongSection
  onChange: (section: SetlistSongSection) => void
  disabled?: boolean
  ariaLabel?: string
  size?: 'sm' | 'md'
}

export function SetlistSectionMenu({
  value,
  onChange,
  disabled = false,
  ariaLabel = 'Setlist section',
  size = 'sm',
}: SetlistSectionMenuProps) {
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState<'below' | 'above'>('below')
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const menuId = useId()
  const glyphSize = size === 'md' ? 20 : 17

  useLayoutEffect(() => {
    if (!open) return
    const trigger = triggerRef.current
    const menu = menuRef.current
    if (!trigger || !menu) return

    const gap = 6
    const triggerRect = trigger.getBoundingClientRect()
    const menuHeight = menu.offsetHeight
    const spaceBelow = window.innerHeight - triggerRect.bottom - gap
    const spaceAbove = triggerRect.top - gap
    setPlacement(
      spaceBelow >= menuHeight || spaceBelow >= spaceAbove ? 'below' : 'above',
    )
  }, [open])

  useEffect(() => {
    if (!open) return
    function onDocPointer(e: MouseEvent | TouchEvent) {
      const el = rootRef.current
      if (el && !el.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocPointer)
    document.addEventListener('touchstart', onDocPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocPointer)
      document.removeEventListener('touchstart', onDocPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div
      ref={rootRef}
      className={`setlist-section-menu-wrap ${open ? 'setlist-section-menu-wrap--open' : ''}`}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`setlist-section-menu-trigger ${open ? 'setlist-section-menu-trigger--open' : ''}`}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${ariaLabel}: ${SETLIST_SONG_SECTION_LABEL[value]}. Click to change.`}
        onClick={() => {
          if (disabled) return
          setOpen((v) => !v)
        }}
      >
        <SetlistSectionIcon section={value} size={glyphSize} />
      </button>
      {open && (
        <ul
          ref={menuRef}
          id={menuId}
          className={`setlist-section-menu setlist-section-menu--${placement}`}
          role="menu"
          aria-label={ariaLabel}
        >
          {SETLIST_SONG_SECTIONS.map((sec) => {
            const selected = sec === value
            return (
              <li key={sec} role="none">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  className={`setlist-section-menu__item ${selected ? 'setlist-section-menu__item--active' : ''}`}
                  onClick={() => {
                    if (sec !== value) onChange(sec)
                    setOpen(false)
                  }}
                >
                  <SetlistSectionIcon section={sec} size={18} />
                  <span className="setlist-section-menu__label">
                    {SETLIST_SONG_SECTION_LABEL[sec]}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}