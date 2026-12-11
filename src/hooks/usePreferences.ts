import { createContext, useContext } from 'react'
import type { NotationMode } from '../lib/chords/renderSong'

export interface UserPreferences {
  notation: NotationMode
  userKey: string
  theme: 'light' | 'dark'
}

export const defaultPrefs: UserPreferences = {
  notation: 'number',
  userKey: 'D',
  theme: 'light',
}

export type PreferencesContextValue = {
  prefs: UserPreferences
  update: (partial: Partial<UserPreferences>) => void
}

export const PreferencesContext =
  createContext<PreferencesContextValue | null>(null)

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext)
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider')
  }
  return ctx
}
