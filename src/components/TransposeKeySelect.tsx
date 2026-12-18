import { CHROMATIC_KEYS, MINOR_CATALOG_KEYS } from '../lib/chords/keys'

interface TransposeKeySelectProps {
  value: string
  onChange: (key: string) => void
  className?: string
  disabled?: boolean
  id?: string
  'aria-label'?: string
}

export function TransposeKeySelect({
  value,
  onChange,
  className,
  disabled,
  id,
  'aria-label': ariaLabel,
}: TransposeKeySelectProps) {
  return (
    <select
      id={id}
      className={className}
      disabled={disabled}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
    >
      <optgroup label="Major">
        {CHROMATIC_KEYS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </optgroup>
      <optgroup label="Minor">
        {MINOR_CATALOG_KEYS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </optgroup>
    </select>
  )
}