import { useEffect, useId, useRef, useState } from 'react'
import { CHROMATIC_KEYS, MINOR_CATALOG_KEYS } from '../lib/chords/keys'
import { keysTransposeMatch } from '../lib/chords/favoriteTransposeKeys'

interface StageTransposeKeyPickerProps {
  value: string
  onChange: (key: string) => void
  disabled?: boolean
  'aria-label'?: string
}

export function StageTransposeKeyPicker({
  value,
  onChange,
  disabled,
  'aria-label': ariaLabel = 'Transpose chart to this key',
}: StageTransposeKeyPickerProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    function closeIfOutside(e: MouseEvent | TouchEvent) {
      const target = e.target
      if (!(target instanceof Node) || !rootRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', closeIfOutside)
    document.addEventListener('touchstart', closeIfOutside)
    return () => {
      document.removeEventListener('mousedown', closeIfOutside)
      document.removeEventListener('touchstart', closeIfOutside)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  function pick(key: string) {
    onChange(key)
    setOpen(false)
  }

  return (
    <div
      ref={rootRef}
      className={`stage-key-picker${open ? ' stage-key-picker--open' : ''}`}
    >
      <button
        type="button"
        className="stage-key-picker__trigger perform-bar__transpose-select"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="stage-key-picker__value">{value}</span>
        <span className="stage-key-picker__chev" aria-hidden>
          ▾
        </span>
      </button>
      {open ? (
        <div className="stage-key-picker__menu" id={listId} role="listbox" aria-label={ariaLabel}>
          <p className="stage-key-picker__group-label">Major</p>
          <ul className="stage-key-picker__list">
            {CHROMATIC_KEYS.map((k) => {
              const selected = keysTransposeMatch(k, value)
              return (
                <li key={k} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`stage-key-picker__option${selected ? ' stage-key-picker__option--active' : ''}`}
                    onClick={() => pick(k)}
                  >
                    {k}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="stage-key-picker__group-label">Minor</p>
          <ul className="stage-key-picker__list">
            {MINOR_CATALOG_KEYS.map((k) => {
              const selected = keysTransposeMatch(k, value)
              return (
                <li key={k} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`stage-key-picker__option${selected ? ' stage-key-picker__option--active' : ''}`}
                    onClick={() => pick(k)}
                  >
                    {k}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}