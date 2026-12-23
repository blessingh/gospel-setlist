/** True on Add song or Edit song — avoid background refresh that remounts the form. */
export function isSongEditorRoute(pathname = window.location.pathname): boolean {
  if (pathname === '/songs/new') return true
  return /^\/songs\/[^/]+\/edit$/.test(pathname)
}