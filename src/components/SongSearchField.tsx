import { useCallback, useId, useRef, useState, type ReactNode } from 'react'
import { TamilVirtualKeypad } from './tamil/TamilVirtualKeypad'

export interface SongSearchFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  'aria-label'?: string
  className?: string
  inputClassName?: string
  leading?: ReactNode
  autoFocus?: boolean
}

function insertAtSelection(
  input: HTMLInputElement,
  insert: string,
): { value: string; caret: number } {
  const start = input.selectionStart ?? input.value.length
  const end = input.selectionEnd ?? start
  const next = input.value.slice(0, start) + insert + input.value.slice(end)
  return { value: next, caret: start + insert.length }
}

export function SongSearchField({
  value,
  onChange,
  placeholder,
  'aria-label': ariaLabel,
  className = 'song-search-field',
  inputClassName,
  leading,
  autoFocus,
}: SongSearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const keypadId = useId()
  const [showTamilKeypad, setShowTamilKeypad] = useState(false)

  const focusInput = useCallback(() => {
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [])

  const applyValue = useCallback(
    (next: string, caret?: number) => {
      onChange(next)
      if (caret === undefined) return
      requestAnimationFrame(() => {
        const el = inputRef.current
        if (!el) return
        el.setSelectionRange(caret, caret)
      })
    },
    [onChange],
  )

  function handleInsert(text: string) {
    const el = inputRef.current
    if (!el) {
      onChange(value + text)
      return
    }
    const { value: next, caret } = insertAtSelection(el, text)
    applyValue(next, caret)
    focusInput()
  }

  function handleBackspace() {
    const el = inputRef.current
    if (!el) {
      onChange(value.slice(0, -1))
      return
    }
    const start = el.selectionStart ?? el.value.length
    const end = el.selectionEnd ?? start
    if (start !== end) {
      const next = el.value.slice(0, start) + el.value.slice(end)
      applyValue(next, start)
    } else if (start > 0) {
      const next = el.value.slice(0, start - 1) + el.value.slice(start)
      applyValue(next, start - 1)
    }
    focusInput()
  }

  return (
    <div className={className}>
      <label className="song-search-field__label">
        {leading}
        <input
          ref={inputRef}
          type="search"
          placeholder={placeholder}
          value={value}
          aria-label={ariaLabel}
          className={inputClassName}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className={`song-search-field__tamil-toggle ${showTamilKeypad ? 'song-search-field__tamil-toggle--on' : ''}`}
          aria-expanded={showTamilKeypad}
          aria-controls={keypadId}
          title="Tamil keypad"
          onClick={() => setShowTamilKeypad((on) => !on)}
        >
          த
        </button>
      </label>
      {showTamilKeypad && (
        <div id={keypadId}>
          <TamilVirtualKeypad onInsert={handleInsert} onBackspace={handleBackspace} />
        </div>
      )}
    </div>
  )
}