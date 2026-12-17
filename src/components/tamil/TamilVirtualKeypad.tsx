const ROWS: string[][] = [
  ['அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ'],
  ['க', 'ங', 'ச', 'ஞ', 'ட', 'ண', 'த', 'ந', 'ப', 'ம'],
  ['ய', 'ர', 'ல', 'வ', 'ழ', 'ள', 'ற', 'ன', 'ஷ', 'ஸ', 'ஹ'],
  ['ா', 'ி', 'ீ', 'ு', 'ூ', 'ெ', 'ே', 'ை', 'ொ', 'ோ', 'ௌ', '்'],
]

interface TamilVirtualKeypadProps {
  onInsert: (text: string) => void
  onBackspace: () => void
  className?: string
}

export function TamilVirtualKeypad({
  onInsert,
  onBackspace,
  className = '',
}: TamilVirtualKeypadProps) {
  return (
    <div
      className={`tamil-keypad ${className}`.trim()}
      role="group"
      aria-label="Tamil keypad"
    >
      {ROWS.map((row) => (
        <div key={row.join()} className="tamil-keypad__row">
          {row.map((ch) => (
            <button
              key={ch}
              type="button"
              className="tamil-keypad__key"
              onClick={() => onInsert(ch)}
            >
              {ch}
            </button>
          ))}
        </div>
      ))}
      <div className="tamil-keypad__row tamil-keypad__row--actions">
        <button
          type="button"
          className="tamil-keypad__key tamil-keypad__key--wide"
          onClick={() => onInsert(' ')}
        >
          space
        </button>
        <button
          type="button"
          className="tamil-keypad__key tamil-keypad__key--wide"
          onClick={onBackspace}
        >
          ⌫
        </button>
      </div>
    </div>
  )
}