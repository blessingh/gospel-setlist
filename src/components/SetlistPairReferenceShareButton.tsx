import { useState } from 'react'
import { SetlistReferenceShareDialog } from './SetlistReferenceShareDialog'
import type { SetlistSummary } from '../types/setlist'
import type { Song } from '../types/song'

interface SetlistPairReferenceShareButtonProps {
  firstService: SetlistSummary | null
  secondService: SetlistSummary | null
  getSong: (id: string) => Song | undefined
  className?: string
}

/** Share song-list image/text for any setlist (optional Sunday sibling pair). */
export function SetlistReferenceShareButton({
  setlist,
  siblingSetlist = null,
  getSong,
  className = '',
}: {
  setlist: SetlistSummary
  siblingSetlist?: SetlistSummary | null
  getSong: (id: string) => Song | undefined
  className?: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className={`btn-secondary px-3 py-1.5 text-sm ${className}`.trim()}
        onClick={() => setOpen(true)}
      >
        Share song list
      </button>
      <SetlistReferenceShareDialog
        open={open}
        onClose={() => setOpen(false)}
        setlist={setlist}
        siblingSetlist={siblingSetlist}
        getSong={getSong}
      />
    </>
  )
}

/** Home / week view: share reference for one or both Sunday services. */
export function SetlistPairReferenceShareButton({
  firstService,
  secondService,
  getSong,
  className = '',
}: SetlistPairReferenceShareButtonProps) {
  const primary = firstService ?? secondService
  if (!primary) return null

  const sibling =
    firstService && secondService
      ? primary.id === firstService.id
        ? secondService
        : firstService
      : null

  return (
    <SetlistReferenceShareButton
      setlist={primary}
      siblingSetlist={sibling}
      getSong={getSong}
      className={className}
    />
  )
}