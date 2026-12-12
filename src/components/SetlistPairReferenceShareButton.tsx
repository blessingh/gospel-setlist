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

/** Home / week view: share reference text for one or both Sunday services. */
export function SetlistPairReferenceShareButton({
  firstService,
  secondService,
  getSong,
  className = '',
}: SetlistPairReferenceShareButtonProps) {
  const [open, setOpen] = useState(false)
  const primary = firstService ?? secondService
  if (!primary) return null

  const sibling =
    firstService && secondService
      ? primary.id === firstService.id
        ? secondService
        : firstService
      : null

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
        setlist={primary}
        siblingSetlist={sibling}
        getSong={getSong}
      />
    </>
  )
}