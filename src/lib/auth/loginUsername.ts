/** Internal auth email for username-only team accounts (not used for mail). */
export const TEAM_LOGIN_EMAIL_DOMAIN = 'login.gospel-setlist.app'

export function normalizeLoginUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function isValidLoginUsername(username: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{2,31}$/.test(username)
}

export function teamLoginEmailForUsername(username: string): string {
  return `${normalizeLoginUsername(username)}@${TEAM_LOGIN_EMAIL_DOMAIN}`
}

export function looksLikeEmail(identifier: string): boolean {
  return identifier.includes('@')
}

/** Username-only team account (shared password); not personal email sign-in. */
export function isTeamSharedLogin(user: {
  email: string
  loginUsername?: string
}): boolean {
  return user.email.endsWith(`@${TEAM_LOGIN_EMAIL_DOMAIN}`)
}