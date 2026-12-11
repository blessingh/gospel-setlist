import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SETLIST_REORDER_HINT_ID } from '../lib/setlistA11y'
import type { Song } from '../types/song'

type SetlistSong = Song & { position: number }

function moveInArray<T>(items: T[], from: number, to: number): T[] {
  const next = [...items]
  const [removed] = next.splice(from, 1)
  next.splice(to, 0, removed)
  return next
}

function IconAddSongNote() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 4h11a2 2 0 0 1 2 2v11.5a.5.5 0 0 1-.82.38L15 15H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M9 8h6M9 11h4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

interface SetlistSongListProps {
  songs: SetlistSong[]
  songNotes: Record<string, string>
  draggable: boolean
  onReorder: (orderedSongIds: string[]) => Promise<void>
  onRemove?: (songId: string) => Promise<void>
  onSongNoteChange?: (songId: string, note: string) => Promise<void>
  emptyMessage: string
}

interface SetlistSongRowItemProps {
  song: SetlistSong
  index: number
  isDragging: boolean
  isOver: boolean
  draggable: boolean
  dragFrom: number | null
  busy: boolean
  canRemove: boolean
  canEditNotes: boolean
  noteValue: string
  removingId: string | null
  onRemove?: (songId: string) => Promise<void>
  onSongNoteChange?: (songId: string, note: string) => Promise<void>
  onDragStart: () => void
  onDragEnd: () => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
  onRemoving: (songId: string) => void
  onRemoved: () => void
}

function SetlistSongRowItem({
  song,
  index,
  isDragging,
  isOver,
  draggable,
  dragFrom,
  busy,
  canRemove,
  canEditNotes,
  noteValue,
  removingId,
  onRemove,
  onSongNoteChange,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onRemoving,
  onRemoved,
}: SetlistSongRowItemProps) {
  const songLabel = song.titleTa ?? song.titleEn ?? 'song'
  const [draft, setDraft] = useState(noteValue)
  const [editing, setEditing] = useState(false)
  const [savingNote, setSavingNote] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()

  const trimmed = noteValue.trim()
  const draftTrimmed = draft.trim()
  const noteDisabled = busy || savingNote

  useEffect(() => {
    setDraft(noteValue)
  }, [noteValue])

  const showInlineNote =
    trimmed.length > 0 ||
    (canEditNotes && (editing || draftTrimmed.length > 0))

  const showAddNoteIcon =
    canEditNotes && onSongNoteChange && !showInlineNote && !editing

  function beginEdit() {
    if (noteDisabled) return
    setEditing(true)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  async function commitNote() {
    setEditing(false)
    if (!canEditNotes || !onSongNoteChange || draft === noteValue) return
    setSavingNote(true)
    try {
      await onSongNoteChange(song.id, draft)
    } finally {
      setSavingNote(false)
    }
  }

  return (
    <li
      aria-label={`${index + 1}. ${songLabel}`}
      className={`setlist-song-row ${isDragging ? 'setlist-song-row--dragging' : ''} ${isOver ? 'setlist-song-row--drop-target' : ''}`}
      draggable={draggable && !busy}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div
        className={`setlist-song-row__inner ${draggable ? '' : 'setlist-song-row__inner--no-drag'}`}
      >
        {draggable && (
          <span
            className="setlist-drag-handle setlist-song-row__handle cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
            aria-hidden
          >
            ⠿
          </span>
        )}
        <span className="setlist-index setlist-song-row__index" aria-hidden>
          {index + 1}
        </span>
        <div className="setlist-song-head setlist-song-row__head">
          <div className="setlist-song-head__main">
            <Link
              to={`/songs/${song.id}`}
              className="setlist-song-title"
              draggable={false}
              onClick={(e) => {
                if (dragFrom !== null) e.preventDefault()
              }}
            >
              {song.titleTa ?? song.titleEn}
            </Link>
            {showInlineNote &&
              (canEditNotes && onSongNoteChange ? (
                <input
                  ref={inputRef}
                  id={inputId}
                  type="text"
                  className="setlist-song-note-line setlist-song-note-line--edit setlist-song-note-line--inline"
                  value={draft}
                  disabled={noteDisabled}
                  placeholder="Note…"
                  aria-label={`Note for ${songLabel}`}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => void commitNote()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur()
                    }
                    if (e.key === 'Escape') {
                      setDraft(noteValue)
                      setEditing(false)
                      e.currentTarget.blur()
                    }
                  }}
                />
              ) : (
                <span className="setlist-song-note-line setlist-song-note-line--inline">
                  {trimmed}
                </span>
              ))}
          </div>
          <div className="setlist-song-head__actions">
            {showAddNoteIcon && (
              <button
                type="button"
                className="setlist-song-note-add"
                title="Add song note"
                aria-label={`Add note for ${songLabel}`}
                disabled={noteDisabled}
                onClick={beginEdit}
              >
                <IconAddSongNote />
              </button>
            )}
            <span className="setlist-key-badge" title="Chart key">
              {song.originalKey}
            </span>
            {canRemove && onRemove && (
              <button
                type="button"
                className="setlist-song-remove"
                title="Remove from setlist"
                aria-label={`Remove ${songLabel} from setlist`}
                disabled={busy}
                onClick={() => {
                  onRemoving(song.id)
                  void onRemove(song.id).finally(onRemoved)
                }}
              >
                {removingId === song.id ? '…' : '×'}
              </button>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

export function SetlistSongList({
  songs,
  songNotes,
  draggable,
  onReorder,
  onRemove,
  onSongNoteChange,
  emptyMessage,
}: SetlistSongListProps) {
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)

  const canRemove = Boolean(onRemove && draggable)
  const canEditNotes = Boolean(onSongNoteChange && draggable)
  const busy = saving || removingId !== null

  async function persistOrder(reordered: SetlistSong[]) {
    setSaving(true)
    try {
      await onReorder(reordered.map((s) => s.id))
    } finally {
      setSaving(false)
    }
  }

  async function finishDrop(toIndex: number) {
    if (dragFrom === null || dragFrom === toIndex) {
      setDragFrom(null)
      setOverIndex(null)
      return
    }
    const reordered = moveInArray(songs, dragFrom, toIndex)
    setDragFrom(null)
    setOverIndex(null)
    await persistOrder(reordered)
  }

  if (songs.length === 0) {
    return (
      <ol className="app-list app-card overflow-hidden">
        <li className="text-muted px-4 py-8 text-center text-sm">
          {emptyMessage}
        </li>
      </ol>
    )
  }

  const count = songs.length

  return (
    <div
      className={`setlist-songs-panel app-card overflow-hidden ${draggable ? 'setlist-songs-panel--editable' : ''}`}
    >
      <div className="setlist-songs-panel__header">
        <span className="setlist-songs-panel__label">Set order</span>
        <span className="setlist-songs-panel__count">
          {count} {count === 1 ? 'song' : 'songs'}
        </span>
      </div>
      {draggable && (
        <p id={SETLIST_REORDER_HINT_ID} className="sr-only">
          Drag a song row by the handle to change the order.
          {canRemove ? ' Use Remove to take a song off this setlist only.' : ''}
        </p>
      )}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {saving ? 'Saving new song order…' : ''}
      </div>
      <ol
        className={`app-list app-divide ${busy ? 'opacity-80' : ''}`}
        aria-busy={busy}
        aria-describedby={draggable ? SETLIST_REORDER_HINT_ID : undefined}
      >
        {songs.map((song, index) => {
          const isDragging = dragFrom === index
          const isOver =
            overIndex === index && dragFrom !== null && dragFrom !== index
          return (
            <SetlistSongRowItem
              key={song.id}
              song={song}
              index={index}
              isDragging={isDragging}
              isOver={isOver}
              draggable={draggable}
              dragFrom={dragFrom}
              busy={busy}
              canRemove={canRemove}
              canEditNotes={canEditNotes}
              noteValue={songNotes[song.id] ?? ''}
              removingId={removingId}
              onRemove={onRemove}
              onSongNoteChange={onSongNoteChange}
              onDragStart={() => {
                if (!draggable) return
                setDragFrom(index)
              }}
              onDragEnd={() => {
                setDragFrom(null)
                setOverIndex(null)
              }}
              onDragOver={(e) => {
                if (!draggable || dragFrom === null) return
                e.preventDefault()
                setOverIndex(index)
              }}
              onDrop={(e) => {
                e.preventDefault()
                void finishDrop(index)
              }}
              onRemoving={setRemovingId}
              onRemoved={() => setRemovingId(null)}
            />
          )
        })}
      </ol>
    </div>
  )
}