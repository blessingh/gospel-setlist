import { useEffect, useMemo, useRef, useState } from 'react'
import {
  captureReferenceImagePng,
  shareReferenceImagePng,
  downloadBlob,
} from '../lib/setlists/captureReferenceImage'
import {
  formatSetlistsReferenceText,
  setlistsForReferenceShare,
} from '../lib/setlists/formatSetlistReference'
import {
  buildSetlistReferenceModel,
  type SetlistReferenceTitleLanguage,
} from '../lib/setlists/setlistReferenceModel'
import { isChristmasReferenceTheme } from '../lib/setlists/christmasSetlist'
import type { SetlistSummary } from '../types/setlist'
import type { Song } from '../types/song'
import { SetlistReferenceImageCard } from './SetlistReferenceImageCard'

type PreviewFormat = 'image' | 'text'

interface SetlistReferenceShareDialogProps {
  open: boolean
  onClose: () => void
  setlist: SetlistSummary
  siblingSetlist: SetlistSummary | null
  getSong: (id: string) => Song | undefined
}

export function SetlistReferenceShareDialog({
  open,
  onClose,
  setlist,
  siblingSetlist,
  getSong,
}: SetlistReferenceShareDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const canIncludeBoth = Boolean(siblingSetlist)
  const [includeBoth, setIncludeBoth] = useState(true)
  const [previewFormat, setPreviewFormat] = useState<PreviewFormat>('image')
  const [titleLanguage, setTitleLanguage] =
    useState<SetlistReferenceTitleLanguage>('ta')
  const [copyStatus, setCopyStatus] = useState<'idle' | 'ok' | 'fail'>('idle')
  const [imageBusy, setImageBusy] = useState(false)
  const [imageStatus, setImageStatus] = useState<string | null>(null)

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  useEffect(() => {
    if (open) {
      setIncludeBoth(Boolean(siblingSetlist))
      setCopyStatus('idle')
      setImageStatus(null)
      setPreviewFormat('image')
      setTitleLanguage('ta')
    }
  }, [open, siblingSetlist])

  const setlists = useMemo(
    () => setlistsForReferenceShare(setlist, siblingSetlist, includeBoth),
    [setlist, siblingSetlist, includeBoth],
  )

  const referenceText = useMemo(
    () => formatSetlistsReferenceText(setlists, getSong, titleLanguage),
    [setlists, getSong, titleLanguage],
  )

  const referenceModel = useMemo(
    () => buildSetlistReferenceModel(setlists, getSong, titleLanguage),
    [setlists, getSong, titleLanguage],
  )

  const christmasImageTheme = useMemo(
    () => isChristmasReferenceTheme(setlists),
    [setlists],
  )

  const hasNativeShare =
    typeof navigator !== 'undefined' && 'share' in navigator

  async function copyText() {
    try {
      await navigator.clipboard.writeText(referenceText)
      setCopyStatus('ok')
      window.setTimeout(() => setCopyStatus('idle'), 2000)
    } catch {
      setCopyStatus('fail')
      window.setTimeout(() => setCopyStatus('idle'), 2500)
    }
  }

  async function shareText() {
    try {
      await navigator.share({
        title: setlist.title,
        text: referenceText,
      })
    } catch {
      /* cancelled */
    }
  }

  async function exportImage(share: boolean) {
    const node = cardRef.current
    if (!node) return
    setImageBusy(true)
    setImageStatus(null)
    try {
      const blob = await captureReferenceImagePng(node)
      const imageFilename = christmasImageTheme
        ? 'christmas-setlist.png'
        : 'worship-setlist.png'
      if (share) {
        const result = await shareReferenceImagePng(blob, imageFilename)
        setImageStatus(
          result === 'shared' ? 'Image shared' : 'Image downloaded',
        )
      } else {
        downloadBlob(blob, imageFilename)
        setImageStatus('Image downloaded')
      }
      window.setTimeout(() => setImageStatus(null), 2500)
    } catch {
      setImageStatus('Could not create image')
      window.setTimeout(() => setImageStatus(null), 3000)
    } finally {
      setImageBusy(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="setlist-ref-dialog"
      aria-labelledby="setlist-ref-dialog-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <form method="dialog" className="setlist-ref-dialog__panel app-card">
        <header className="setlist-ref-dialog__head">
          <h2 id="setlist-ref-dialog-title" className="setlist-ref-dialog__title">
            Share song list
          </h2>
          <p className="setlist-ref-dialog__hint text-muted text-sm">
            Shareable image for WhatsApp, or plain text — choose Tamil or English
            titles and keys only.
          </p>
        </header>

        {canIncludeBoth && (
          <label className="setlist-ref-dialog__both flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={includeBoth}
              onChange={(e) => setIncludeBoth(e.target.checked)}
            />
            <span>
              Include <strong>1st</strong> and <strong>2nd</strong> service for
              this Sunday
            </span>
          </label>
        )}

        <div className="setlist-ref-dialog__field">
          <span className="text-label text-xs">Song titles</span>
          <div
            className="setlist-ref-format-toggle"
            role="group"
            aria-label="Song title language"
          >
            <button
              type="button"
              className={`tab-chip ${titleLanguage === 'ta' ? 'tab-chip--active' : ''}`}
              aria-pressed={titleLanguage === 'ta'}
              onClick={() => setTitleLanguage('ta')}
            >
              Tamil
            </button>
            <button
              type="button"
              className={`tab-chip ${titleLanguage === 'en' ? 'tab-chip--active' : ''}`}
              aria-pressed={titleLanguage === 'en'}
              onClick={() => setTitleLanguage('en')}
            >
              English
            </button>
          </div>
        </div>

        <div
          className="setlist-ref-format-toggle"
          role="tablist"
          aria-label="Preview format"
        >
          <button
            type="button"
            role="tab"
            aria-selected={previewFormat === 'image'}
            className={`tab-chip ${previewFormat === 'image' ? 'tab-chip--active' : ''}`}
            onClick={() => setPreviewFormat('image')}
          >
            Image
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={previewFormat === 'text'}
            className={`tab-chip ${previewFormat === 'text' ? 'tab-chip--active' : ''}`}
            onClick={() => setPreviewFormat('text')}
          >
            Text
          </button>
        </div>

        <div className="setlist-ref-dialog__preview-label text-label text-xs">
          Preview
        </div>

        {previewFormat === 'image' ? (
          <div className="setlist-ref-dialog__image-viewport">
            <SetlistReferenceImageCard
              ref={cardRef}
              model={referenceModel}
              variant={christmasImageTheme ? 'christmas' : 'default'}
            />
          </div>
        ) : (
          <textarea
            readOnly
            value={referenceText}
            rows={14}
            className="field-input setlist-ref-dialog__preview w-full px-3 py-2 font-mono text-sm"
            aria-label="Setlist reference preview"
          />
        )}

        {imageStatus ? (
          <p className="text-muted text-center text-xs" aria-live="polite">
            {imageStatus}
          </p>
        ) : null}

        <div className="setlist-ref-dialog__actions flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="btn-secondary px-4 py-2 text-sm"
            onClick={onClose}
          >
            Close
          </button>
          {previewFormat === 'text' ? (
            <>
              <button
                type="button"
                className="btn-secondary px-4 py-2 text-sm"
                onClick={() => void copyText()}
              >
                {copyStatus === 'ok'
                  ? 'Copied'
                  : copyStatus === 'fail'
                    ? 'Copy failed'
                    : 'Copy text'}
              </button>
              {hasNativeShare && (
                <button
                  type="button"
                  className="btn-primary px-4 py-2 text-sm"
                  onClick={() => void shareText()}
                >
                  Share text…
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn-secondary px-4 py-2 text-sm"
                disabled={imageBusy}
                onClick={() => void exportImage(false)}
              >
                Download PNG
              </button>
              <button
                type="button"
                className="btn-primary px-4 py-2 text-sm"
                disabled={imageBusy}
                onClick={() => void exportImage(true)}
              >
                {imageBusy ? 'Creating…' : 'Share image…'}
              </button>
            </>
          )}
        </div>
      </form>
    </dialog>
  )
}