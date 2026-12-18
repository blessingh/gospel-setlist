import { createContext, useContext } from 'react'
import { DEFAULT_FAVORITE_TRANSPOSE_KEYS } from '../lib/chords/favoriteTransposeKeys'
import type { NotationMode } from '../lib/chords/renderSong'

export interface UserPreferences {
  notation: NotationMode
  userKey: string
  theme: 'light' | 'dark'
  /** One-tap transpose keys in stage mode (letter notation). */
  favoriteTransposeKeys: string[]
}

export const defaultPrefs: UserPreferences = {
  notation: 'number',
  userKey: 'D',
  theme: 'light',
  favoriteTransposeKeys: [...DEFAULT_FAVORITE_TRANSPOSE_KEYS],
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
