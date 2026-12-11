/** User-facing product name (header, PWA, titles). */
export const APP_NAME = 'Gospel Setlist'

/** Short line under the product name (login hero, marketing). */
export const APP_TAGLINE =
  'Tamil & English charts and setlists for worship teams'

/** Local project / storage namespace (no “church” in folder or keys). */
export const PROJECT_SLUG = 'test-setlist'

export const storageKey = (suffix: string) => `${PROJECT_SLUG}:${suffix}`