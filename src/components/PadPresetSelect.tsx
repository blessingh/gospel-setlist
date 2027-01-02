import { PAD_PRESET_IDS, PAD_PRESETS, type PadPresetId } from '../lib/pads/padPresets'

type PadPresetSelectProps = {
  value: PadPresetId
  onChange: (id: PadPresetId) => void
  disabled?: boolean
  id?: string
}

export function PadPresetSelect({
  value,
  onChange,
  disabled,
  id = 'pad-preset-select',
}: PadPresetSelectProps) {
  return (
    <label className="pads-studio__select-wrap" htmlFor={id}>
      <span className="pads-native__label">Pad voice</span>
      <select
        id={id}
        className="field-input pads-studio__select w-full px-3 py-2.5 text-sm font-medium"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as PadPresetId)}
      >
        {PAD_PRESET_IDS.map((presetId) => (
          <option key={presetId} value={presetId}>
            {PAD_PRESETS[presetId].label}
          </option>
        ))}
      </select>
      <p className="pads-studio__select-hint text-muted">{PAD_PRESETS[value].description}</p>
    </label>
  )
}