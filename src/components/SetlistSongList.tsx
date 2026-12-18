import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SETLIST_REORDER_HINT_ID } from '../lib/setlistA11y'
import {
  SETLIST_SONG_SECTION_LABEL,
  groupSetlistSongsBySection,
  normalizeSetlistSongSection,
  type SetlistSongSection,
} from '../lib/setlists/sections'
import { SetlistSectionIcon } from './SetlistSectionIcon'
import { SetlistSectionMenu } from './SetlistSectionMenu'
import { normalizeCatalogKey } from '../lib/chords/keys'
import { resolveSetlistTeamKey } from '../lib/chords/resolveSongKeys'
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
  songSections?: Record<string, SetlistSongSection>
  songTeamKeys?: Record<string, string>
  /** `setlist=…` (+ share params) appended to song links */
  setlistSongQuery?: string
  draggable: boolean
  onReorder: (orderedSongIds: string[]) => Promise<void>
  onRemove?: (songId: string) => Promise<void>
  onSongNoteChange?: (songId: string, note: string) => Promise<void>
  onSongSectionChange?: (
    songId: string,
    section: SetlistSongSection,
  ) => Promise<void>
  emptyMessage: string
}

interface SetlistSongRowItemProps {
  song: SetlistSong
  globalIndex: number
  isDragging: boolean
  isOver: boolean
  draggable: boolean
  dragFrom: number | null
  busy: boolean
  canRemove: boolean
  canEditNotes: boolean
  canEditSection: boolean
  teamKeyValue: string
  sectionValue: SetlistSongSection
  noteValue: string
  removingId: string | null
  onRemove?: (songId: string) => Promise<void>
  onSongNoteChange?: (songId: string, note: string) => Promise<void>
  onSongSectionChange?: (
    songId: string,
    section: SetlistSongSection,
  ) => Promise<void>
  onDragStart: () => void
  onDragEnd: () => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
  onMoveBy: (delta: -1 | 1) => void
  songCount: number
  onRemoving: (songId: string) => void
  onRemoved: () => void
  setlistSongQuery?: string
}

function SetlistSongRowItem({
  song,
  globalIndex,
  isDragging,
  isOver,
  draggable,
  dragFrom,
  busy,
  canRemove,
  canEditNotes,
  canEditSection,
  teamKeyValue,
  sectionValue,
  noteValue,
  removingId,
  onRemove,
  onSongNoteChange,
  onSongSectionChange,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onMoveBy,
  songCount,
  onRemoving,
  onRemoved,
  setlistSongQuery,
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
  const [sectionSaving, setSectionSaving] = useState(false)
  const setlistDisplayKey = resolveSetlistTeamKey(
    teamKeyValue,
    normalizeCatalogKey(song.originalKey || 'C'),
  )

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
      aria-label={`${globalIndex + 1}. ${songLabel}`}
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
        {draggable && (
          <span className="setlist-reorder-mobile" aria-hidden={busy}>
            <button
              type="button"
              className="setlist-reorder-mobile__btn"
              disabled={busy || globalIndex <= 0}
              aria-label={`Move ${songLabel} up`}
              onClick={() => onMoveBy(-1)}
            >
              ↑
            </button>
            <button
              type="button"
              className="setlist-reorder-mobile__btn"
              disabled={busy || globalIndex >= songCount - 1}
              aria-label={`Move ${songLabel} down`}
              onClick={() => onMoveBy(1)}
            >
              ↓
            </button>
          </span>
        )}
        <span className="setlist-index setlist-song-row__index" aria-hidden>
          {globalIndex + 1}
        </span>
        <div className="setlist-song-head setlist-song-row__head">
          <div className="setlist-song-head__main">
            <Link
              to={
                setlistSongQuery
                  ? `/songs/${song.id}?${setlistSongQuery}`
                  : `/songs/${song.id}`
              }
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
            <span className="setlist-song-head__section">
              {canEditSection && onSongSectionChange ? (
                <SetlistSectionMenu
                  value={sectionValue}
                  disabled={busy || sectionSaving}
                  ariaLabel={`Section for ${songLabel}`}
                  onChange={(next) => {
                    setSectionSaving(true)
                    void onSongSectionChange(song.id, next).finally(() =>
                      setSectionSaving(false),
                    )
                  }}
                />
              ) : (
                <SetlistSectionIcon section={sectionValue} size={17} />
              )}
            </span>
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
            <span
              className="setlist-key-badge"
              title={`Setlist key (original ${song.originalKey})`}
            >
              {setlistDisplayKey}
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
  songSections = {},
  songTeamKeys = {},
  draggable,
  onReorder,
  onRemove,
  onSongNoteChange,
  onSongSectionChange,
  emptyMessage,
  setlistSongQuery,
}: SetlistSongListProps) {
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)

  const canRemove = Boolean(onRemove && draggable)
  const canEditNotes = Boolean(onSongNoteChange && draggable)
  const canEditSection = Boolean(onSongSectionChange && draggable)
  const busy = saving || removingId !== null

  const grouped = groupSetlistSongsBySection(songs, songSections)

  const songGlobalIndex = new Map(songs.map((s, i) => [s.id, i]))

  async function persistOrder(reordered: SetlistSong[]) {
    setSaving(true)
    try {
      await onReorder(reordered.map((s) => s.id))
    } finally {
      setSaving(false)
    }
  }

  async function moveSong(globalIndex: number, delta: -1 | 1) {
    const toIndex = globalIndex + delta
    if (toIndex < 0 || toIndex >= songs.length) return
    await persistOrder(moveInArray(songs, globalIndex, toIndex))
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
      className={`setlist-songs-panel app-card ${draggable ? 'setlist-songs-panel--editable' : ''}`}
    >
      <div className="setlist-songs-panel__header">
        <span className="setlist-songs-panel__label">Set order</span>
        <span className="setlist-songs-panel__count">
          {count} {count === 1 ? 'song' : 'songs'}
        </span>
      </div>
      {draggable && (
        <p id={SETLIST_REORDER_HINT_ID} className="sr-only">
          Drag a song by the handle on desktop, or use the up and down buttons on
          each row on mobile, to change the order.
          {canRemove ? ' Use Remove to take a song off this setlist only.' : ''}
        </p>
      )}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {saving ? 'Saving new song order…' : ''}
      </div>
      <div
        className={`setlist-songs-grouped ${busy ? 'opacity-80' : ''}`}
        aria-busy={busy}
        aria-describedby={draggable ? SETLIST_REORDER_HINT_ID : undefined}
      >
        {grouped.map(({ section, items }) => (
          <section
            key={section}
            className="setlist-songs-group"
            aria-labelledby={`setlist-section-${section}`}
          >
            <h3
              id={`setlist-section-${section}`}
              className="setlist-section-heading"
            >
              {SETLIST_SONG_SECTION_LABEL[section]}
            </h3>
            <ol className="app-list app-divide setlist-songs-group__list">
              {items.map((song) => {
                const globalIndex = songGlobalIndex.get(song.id) ?? 0
                const isDragging = dragFrom === globalIndex
                const isOver =
                  overIndex === globalIndex &&
                  dragFrom !== null &&
                  dragFrom !== globalIndex
                const sectionValue = normalizeSetlistSongSection(
                  songSections[song.id],
                )
                return (
                  <SetlistSongRowItem
                    key={song.id}
                    song={song}
                    globalIndex={globalIndex}
                    isDragging={isDragging}
                    isOver={isOver}
                    draggable={draggable}
                    dragFrom={dragFrom}
                    busy={busy}
                    canRemove={canRemove}
                    canEditNotes={canEditNotes}
                    canEditSection={canEditSection}
                    teamKeyValue={songTeamKeys[song.id] ?? ''}
                    sectionValue={sectionValue}
                    noteValue={songNotes[song.id] ?? ''}
                    removingId={removingId}
                    onRemove={onRemove}
                    onSongNoteChange={onSongNoteChange}
                    onSongSectionChange={onSongSectionChange}
                    onDragStart={() => {
                      if (!draggable) return
                      setDragFrom(globalIndex)
                    }}
                    onDragEnd={() => {
                      setDragFrom(null)
                      setOverIndex(null)
                    }}
                    onDragOver={(e) => {
                      if (!draggable || dragFrom === null) return
                      e.preventDefault()
                      setOverIndex(globalIndex)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      void finishDrop(globalIndex)
                    }}
                    onMoveBy={(delta) => void moveSong(globalIndex, delta)}
                    songCount={songs.length}
                    onRemoving={setRemovingId}
                    onRemoved={() => setRemovingId(null)}
                    setlistSongQuery={setlistSongQuery}
                  />
                )
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}