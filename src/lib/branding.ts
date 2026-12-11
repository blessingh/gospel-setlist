/** User-facing product name (header, PWA, titles). */
export const APP_NAME = 'Gospel Setlist'

/** Local project / storage namespace (no “church” in folder or keys). */
export const PROJECT_SLUG = 'test-setlist'

export const storageKey = (suffix: string) => `${PROJECT_SLUG}:${suffix}`