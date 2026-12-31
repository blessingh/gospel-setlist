import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SETLIST_REORDER_HINT_ID } from '../lib/setlistA11y'
import {
  areRowIndicesConsecutive,
  buildSetlistDisplayRows,
  formatMedleyKeys,
  groupDisplayRowsBySection,
  songTitleForList,
} from '../lib/setlists/medley'
import { SETLIST_SONG_NOTES_ENABLED } from '../lib/setlists/setlistSongNotesFeature'
import {
  SETLIST_SONG_SECTION_LABEL,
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

function IconCombineMedley() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 12h8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M6 9V7a3 3 0 0 1 3-3h1M18 9V7a3 3 0 0 0-3-3h-1M6 15v2a3 3 0 0 0 3 3h1M18 15v2a3 3 0 0 1-3 3h-1"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconSplitMedley() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="6" r="2.25" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="7" cy="18" r="2.25" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="17" cy="18" r="2.25" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M12 8.25v2.2M12 10.45 7.85 15.2M12 10.45l4.15 4.75"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconRemoveFromSetlist() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 7h16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M7 7l1 13h8l1-13M10 11v5M14 11v5M9 7V5h6v2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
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
  songMedleyIds?: Record<string, string>
  /** `setlist=…` (+ share params) appended to song links */
  setlistSongQuery?: string
  draggable: boolean
  onReorder: (orderedSongIds: string[]) => Promise<void>
  onCombineMedley?: (songIds: string[]) => Promise<void>
  onSplitMedley?: (songIds: string[]) => Promise<void>
  onRemove?: (songId: string) => Promise<void>
  onSongNoteChange?: (songId: string, note: string) => Promise<void>
  onSongSectionChange?: (
    songId: string,
    section: SetlistSongSection,
  ) => Promise<void>
  emptyMessage: string
}

interface SetlistSongRowItemProps {
  songs: SetlistSong[]
  rowIndex: number
  isMedley: boolean
  isDragging: boolean
  isOver: boolean
  draggable: boolean
  dragFrom: number | null
  busy: boolean
  canRemove: boolean
  showRowRemove: boolean
  canEditNotes: boolean
  canEditSection: boolean
  songTeamKeys: Record<string, string>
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
  rowCount: number
  onRemoving: (songId: string) => void
  onRemoved: () => void
  setlistSongQuery?: string
  selectable: boolean
  showSelectSlot: boolean
  selected: boolean
  onToggleSelect: () => void
  onSplitMedley?: () => void
  showMedleyActionSlot: boolean
}

function SetlistSongRowItem({
  songs,
  rowIndex,
  isMedley,
  isDragging,
  isOver,
  draggable,
  dragFrom,
  busy,
  canRemove,
  showRowRemove,
  canEditNotes,
  canEditSection,
  songTeamKeys,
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
  rowCount,
  onRemoving,
  onRemoved,
  setlistSongQuery,
  selectable,
  showSelectSlot,
  selected,
  onToggleSelect,
  onSplitMedley,
  showMedleyActionSlot,
}: SetlistSongRowItemProps) {
  const song = songs[0]!
  const songLabel = isMedley
    ? songs.map((s) => songTitleForList(s)).join(' / ')
    : songTitleForList(song)
  const [draft, setDraft] = useState(noteValue)
  const [editing, setEditing] = useState(false)
  const [savingNote, setSavingNote] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()

  const trimmed = noteValue.trim()
  const draftTrimmed = draft.trim()
  const noteDisabled = busy || savingNote
  const [sectionSaving, setSectionSaving] = useState(false)
  const [sectionError, setSectionError] = useState<string | null>(null)
  useEffect(() => {
    setDraft(noteValue)
  }, [noteValue])

  const showInlineNote =
    SETLIST_SONG_NOTES_ENABLED &&
    (trimmed.length > 0 ||
      (canEditNotes && (editing || draftTrimmed.length > 0)))

  const showAddNoteIcon =
    SETLIST_SONG_NOTES_ENABLED &&
    canEditNotes &&
    onSongNoteChange &&
    !showInlineNote &&
    !editing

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
      aria-label={`${rowIndex + 1}. ${songLabel}`}
      className={`setlist-song-row ${isMedley ? 'setlist-song-row--medley' : ''} ${isDragging ? 'setlist-song-row--dragging' : ''} ${isOver ? 'setlist-song-row--drop-target' : ''} ${selected ? 'setlist-song-row--selected' : ''}`}
      draggable={draggable && !busy}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div
        className={`setlist-song-row__inner ${draggable ? '' : 'setlist-song-row__inner--no-drag'}`}
      >
        <div className="setlist-song-row__gutter">
          {showSelectSlot ? (
            <span className="setlist-row-select-slot">
              {selectable ? (
                <input
                  type="checkbox"
                  className="setlist-row-select"
                  checked={selected}
                  aria-label={`Select ${songLabel}`}
                  disabled={busy}
                  onChange={onToggleSelect}
                />
              ) : (
                <span className="setlist-row-select-spacer" aria-hidden />
              )}
            </span>
          ) : null}
          {draggable ? (
            <span
              className="setlist-drag-handle setlist-song-row__handle cursor-grab active:cursor-grabbing"
              title="Drag to reorder"
              aria-hidden
            >
              ⠿
            </span>
          ) : null}
          {draggable ? (
            <span className="setlist-reorder-mobile" aria-hidden={busy}>
              <button
                type="button"
                className="setlist-reorder-mobile__btn"
                disabled={busy || rowIndex <= 0}
                aria-label={`Move ${songLabel} up`}
                onClick={() => onMoveBy(-1)}
              >
                ↑
              </button>
              <button
                type="button"
                className="setlist-reorder-mobile__btn"
                disabled={busy || rowIndex >= rowCount - 1}
                aria-label={`Move ${songLabel} down`}
                onClick={() => onMoveBy(1)}
              >
                ↓
              </button>
            </span>
          ) : null}
        </div>
        <span className="setlist-index setlist-song-row__index" aria-hidden>
          {rowIndex + 1}
        </span>
        <div className="setlist-song-head setlist-song-row__head">
          <div className="setlist-song-head__main">
            <div
              className={`setlist-song-title${isMedley ? ' setlist-song-title--medley' : ''}`}
            >
              {songs.map((s, i) => (
                <Fragment key={s.id}>
                  {i > 0 ? (
                    <span className="setlist-medley-sep" aria-hidden>
                      {' '}
                      /{' '}
                    </span>
                  ) : null}
                  <Link
                    to={
                      setlistSongQuery
                        ? `/songs/${s.id}?${setlistSongQuery}`
                        : `/songs/${s.id}`
                    }
                    className="setlist-song-title__link"
                    draggable={false}
                    onClick={(e) => {
                      if (dragFrom !== null) e.preventDefault()
                    }}
                  >
                    {s.titleTa ?? s.titleEn ?? 'Song'}
                  </Link>
                </Fragment>
              ))}
            </div>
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
            {showMedleyActionSlot ? (
              <span className="setlist-medley-action-slot">
                {isMedley && onSplitMedley ? (
                  <button
                    type="button"
                    className="setlist-medley-icon-btn setlist-medley-icon-btn--split"
                    title="Split medley"
                    aria-label={`Split medley: ${songLabel}`}
                    disabled={busy}
                    onClick={() => onSplitMedley()}
                  >
                    <IconSplitMedley />
                  </button>
                ) : (
                  <span className="setlist-medley-action-spacer" aria-hidden />
                )}
              </span>
            ) : null}
            <span className="setlist-song-head__section">
              {sectionError ? (
                <span
                  className="setlist-section-save-error text-xs"
                  role="alert"
                  title={sectionError}
                >
                  Section not saved
                </span>
              ) : null}
              {canEditSection && onSongSectionChange ? (
                <SetlistSectionMenu
                  value={sectionValue}
                  disabled={busy || sectionSaving}
                  ariaLabel={`Section for ${songLabel}`}
                  onChange={(next) => {
                    setSectionError(null)
                    setSectionSaving(true)
                    void (async () => {
                      try {
                        for (const s of songs) {
                          await onSongSectionChange!(s.id, next)
                        }
                      } catch (e) {
                        setSectionError(
                          e instanceof Error
                            ? e.message
                            : 'Could not save section',
                        )
                      } finally {
                        setSectionSaving(false)
                      }
                    })()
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
              className="setlist-key-badge setlist-key-badge--medley"
              title="Setlist key"
            >
              {formatMedleyKeys(
                songs.map((s) =>
                  resolveSetlistTeamKey(
                    songTeamKeys[s.id] ?? '',
                    normalizeCatalogKey(s.originalKey || 'C'),
                  ),
                ),
              )}
            </span>
            {showRowRemove && canRemove && onRemove && (
              <button
                type="button"
                className="setlist-song-remove"
                title="Remove from setlist"
                aria-label={`Remove ${songLabel} from setlist`}
                disabled={busy}
                onClick={() => {
                  const ids = songs.map((s) => s.id)
                  onRemoving(ids[0]!)
                  void (async () => {
                    for (const id of ids) {
                      await onRemove!(id)
                    }
                  })().finally(onRemoved)
                }}
              >
                {songs.some((s) => removingId === s.id) ? '…' : '×'}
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
  songMedleyIds = {},
  draggable,
  onReorder,
  onRemove,
  onSongNoteChange,
  onSongSectionChange,
  onCombineMedley,
  onSplitMedley,
  emptyMessage,
  setlistSongQuery,
}: SetlistSongListProps) {
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set())
  const [medleyError, setMedleyError] = useState<string | null>(null)
  const [combining, setCombining] = useState(false)

  const canRemove = Boolean(onRemove && draggable)
  const canEditNotes = Boolean(
    SETLIST_SONG_NOTES_ENABLED && onSongNoteChange && draggable,
  )
  const canEditSection = Boolean(onSongSectionChange && draggable)
  const canMedley = Boolean(onCombineMedley && draggable)
  const bulkSelectionUi = canMedley || (canRemove && draggable)
  const busy = saving || removingId !== null || combining

  const displayRows = useMemo(() => {
    const built = buildSetlistDisplayRows(
      songs.map((s) => s.id),
      songMedleyIds,
    )
    return built.map((row, rowIndex) => ({
      rowIndex,
      isMedley: row.kind === 'medley',
      songIds: row.songIds,
      songs: row.songIds
        .map((id) => songs.find((s) => s.id === id))
        .filter((s): s is SetlistSong => Boolean(s)),
    }))
  }, [songs, songMedleyIds])

  const grouped = groupDisplayRowsBySection(displayRows, songSections)

  async function persistRowOrder(
    reordered: typeof displayRows,
  ): Promise<void> {
    const flat = reordered.flatMap((r) => r.songIds)
    setSaving(true)
    try {
      await onReorder(flat)
    } finally {
      setSaving(false)
    }
  }

  async function moveRow(rowIndex: number, delta: -1 | 1) {
    const toIndex = rowIndex + delta
    if (toIndex < 0 || toIndex >= displayRows.length) return
    await persistRowOrder(moveInArray(displayRows, rowIndex, toIndex))
  }

  async function finishDrop(toIndex: number) {
    if (dragFrom === null || dragFrom === toIndex) {
      setDragFrom(null)
      setOverIndex(null)
      return
    }
    const reordered = moveInArray(displayRows, dragFrom, toIndex)
    setDragFrom(null)
    setOverIndex(null)
    await persistRowOrder(reordered)
  }

  function selectionCanCombine(indices: number[]): boolean {
    if (indices.length < 2) return false
    if (!areRowIndicesConsecutive(indices)) return false
    return indices.every((i) => !displayRows[i]?.isMedley)
  }

  async function handleCombineMedley() {
    if (!onCombineMedley) return
    const indices = [...selectedRows]
    if (indices.length < 2) {
      setMedleyError('Select at least two songs')
      return
    }
    if (!selectionCanCombine(indices)) {
      setMedleyError(
        'Pick consecutive single songs (not medleys) to combine',
      )
      return
    }
    const songIds = indices.flatMap((i) => displayRows[i]?.songIds ?? [])
    setMedleyError(null)
    setCombining(true)
    try {
      await onCombineMedley(songIds)
      setSelectedRows(new Set())
    } catch (e) {
      setMedleyError(
        e instanceof Error ? e.message : 'Could not create medley',
      )
    } finally {
      setCombining(false)
    }
  }

  async function handleRemoveSelected() {
    if (!onRemove || selectedRows.size === 0) return
    const songIds = [...selectedRows].flatMap(
      (i) => displayRows[i]?.songIds ?? [],
    )
    if (songIds.length === 0) return
    const prompt =
      songIds.length === 1
        ? 'Remove this song from the setlist?'
        : `Remove ${songIds.length} songs from the setlist?`
    if (!window.confirm(prompt)) return
    setMedleyError(null)
    setRemovingId(songIds[0]!)
    try {
      for (const id of songIds) {
        await onRemove(id)
      }
      setSelectedRows(new Set())
    } finally {
      setRemovingId(null)
    }
  }

  const selectedIndices = [...selectedRows]
  const showCombineAction =
    canMedley && selectionCanCombine(selectedIndices)
  const showRemoveAction = canRemove && selectedRows.size >= 1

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
  const rowCount = displayRows.length
  const showMedleyActionSlot = canMedley

  return (
    <div
      className={`setlist-songs-panel app-card ${draggable ? 'setlist-songs-panel--editable' : ''}${bulkSelectionUi ? ' setlist-songs-panel--medley-ui' : ''}`}
    >
      <div className="setlist-songs-panel__header">
        <div className="setlist-songs-panel__header-main">
          <span className="setlist-songs-panel__label">Set order</span>
          <span className="setlist-songs-panel__count">
            {count} {count === 1 ? 'song' : 'songs'}
            {rowCount !== count && (
              <span className="text-muted">
                {' '}
                · {rowCount} {rowCount === 1 ? 'slot' : 'slots'}
              </span>
            )}
          </span>
        </div>
        {(showRemoveAction || showCombineAction) && (
          <div className="setlist-songs-panel__header-actions">
            {showRemoveAction ? (
              <button
                type="button"
                className="setlist-medley-icon-btn setlist-medley-icon-btn--remove"
                title="Remove selected from setlist"
                aria-label="Remove selected songs from setlist"
                disabled={busy}
                onClick={() => void handleRemoveSelected()}
              >
                <IconRemoveFromSetlist />
              </button>
            ) : null}
            {showCombineAction ? (
              <button
                type="button"
                className="setlist-medley-icon-btn setlist-medley-icon-btn--combine"
                title="Combine selected songs as medley"
                aria-label="Combine selected songs as medley"
                disabled={busy}
                onClick={() => void handleCombineMedley()}
              >
                <IconCombineMedley />
              </button>
            ) : null}
          </div>
        )}
      </div>
      {medleyError ? (
        <p className="setlist-medley-banner__error text-sm" role="alert">
          {medleyError}
        </p>
      ) : null}
      {draggable && (
        <p id={SETLIST_REORDER_HINT_ID} className="sr-only">
          Drag a song by the handle on desktop, or use the up and down buttons on
          each row on mobile, to change the order.
          {bulkSelectionUi
            ? ' Select rows and use the toolbar to remove or combine.'
            : canRemove
              ? ' Use Remove to take a song off this setlist only.'
              : ''}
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
        {grouped.map(({ section, rows: sectionRows }) => (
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
              {sectionRows.map((row) => {
                const { rowIndex, songs: rowSongs, isMedley, songIds } = row
                if (rowSongs.length === 0) return null
                const isDragging = dragFrom === rowIndex
                const isOver =
                  overIndex === rowIndex &&
                  dragFrom !== null &&
                  dragFrom !== rowIndex
                const leadId = rowSongs[0]!.id
                const sectionValue = normalizeSetlistSongSection(
                  songSections[leadId],
                )
                return (
                  <SetlistSongRowItem
                    key={`${rowIndex}-${songIds.join('-')}`}
                    songs={rowSongs}
                    rowIndex={rowIndex}
                    isMedley={isMedley}
                    isDragging={isDragging}
                    isOver={isOver}
                    draggable={draggable}
                    dragFrom={dragFrom}
                    busy={busy}
                    canRemove={canRemove}
                    showRowRemove={canRemove && !bulkSelectionUi}
                    canEditNotes={canEditNotes && !isMedley}
                    canEditSection={canEditSection}
                    songTeamKeys={songTeamKeys}
                    sectionValue={sectionValue}
                    noteValue={songNotes[leadId] ?? ''}
                    removingId={removingId}
                    onRemove={onRemove}
                    onSongNoteChange={onSongNoteChange}
                    onSongSectionChange={onSongSectionChange}
                    onDragStart={() => {
                      if (!draggable) return
                      setDragFrom(rowIndex)
                    }}
                    onDragEnd={() => {
                      setDragFrom(null)
                      setOverIndex(null)
                    }}
                    onDragOver={(e) => {
                      if (!draggable || dragFrom === null) return
                      e.preventDefault()
                      setOverIndex(rowIndex)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      void finishDrop(rowIndex)
                    }}
                    onMoveBy={(delta) => void moveRow(rowIndex, delta)}
                    rowCount={displayRows.length}
                    onRemoving={setRemovingId}
                    onRemoved={() => setRemovingId(null)}
                    setlistSongQuery={setlistSongQuery}
                    selectable={bulkSelectionUi}
                    showSelectSlot={bulkSelectionUi}
                    selected={selectedRows.has(rowIndex)}
                    showMedleyActionSlot={showMedleyActionSlot}
                    onToggleSelect={() => {
                      setMedleyError(null)
                      setSelectedRows((prev) => {
                        const next = new Set(prev)
                        if (next.has(rowIndex)) next.delete(rowIndex)
                        else next.add(rowIndex)
                        return next
                      })
                    }}
                    onSplitMedley={
                      isMedley && onSplitMedley
                        ? () => void onSplitMedley(songIds)
                        : undefined
                    }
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