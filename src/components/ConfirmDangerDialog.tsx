import { useEffect, useRef } from 'react'

export interface ConfirmDangerDialogProps {
  open: boolean
  title: string
  description?: string
  warnings?: string[]
  confirmLabel?: string
  cancelLabel?: string
  busy?: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDangerDialog({
  open,
  title,
  description,
  warnings = [],
  confirmLabel = 'Remove',
  cancelLabel = 'Cancel',
  busy,
  error,
  onConfirm,
  onCancel,
}: ConfirmDangerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="confirm-danger-dialog"
      aria-labelledby="confirm-danger-title"
      onClose={onCancel}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
    >
      <div className="confirm-danger-dialog__panel app-card">
        <div className="confirm-danger-dialog__icon" aria-hidden>
          !
        </div>
        <h2 id="confirm-danger-title" className="confirm-danger-dialog__title">
          {title}
        </h2>
        {description && (
          <p className="confirm-danger-dialog__desc">{description}</p>
        )}
        {warnings.length > 0 && (
          <ul className="confirm-danger-dialog__warnings">
            {warnings.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {error ? (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}
        <div className="confirm-danger-dialog__actions">
          <button
            type="button"
            className="btn-secondary text-sm"
            disabled={busy}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn-danger text-sm"
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? 'Removing…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}