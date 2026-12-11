import { useEffect } from 'react'
import { APP_NAME } from '../lib/branding'

/** Sets `document.title` to `{pageTitle} | Gospel Setlist` while mounted. */
export function useDocumentTitle(pageTitle?: string) {
  useEffect(() => {
    const previous = document.title
    document.title = pageTitle?.trim()
      ? `${pageTitle.trim()} | ${APP_NAME}`
      : APP_NAME
    return () => {
      document.title = previous
    }
  }, [pageTitle])
}