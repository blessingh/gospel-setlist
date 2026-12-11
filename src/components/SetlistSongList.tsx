import { useState } from 'react'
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

interface SetlistSongListProps {
  songs: SetlistSong[]
  draggable: boolean
  onReorder: (orderedSongIds: string[]) => Promise<void>
  emptyMessage: string
}

export function SetlistSongList({
  songs,
  draggable,
  onReorder,
  emptyMessage,
}: SetlistSongListProps) {
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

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
        </p>
      )}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {saving ? 'Saving new song order…' : ''}
      </div>
      <ol
        className={`app-list app-divide ${saving ? 'opacity-80' : ''}`}
        aria-busy={saving}
        aria-describedby={draggable ? SETLIST_REORDER_HINT_ID : undefined}
      >
      {songs.map((song, index) => {
        const isDragging = dragFrom === index
        const isOver = overIndex === index && dragFrom !== null && dragFrom !== index
        return (
          <li
            key={song.id}
            aria-label={`${index + 1}. ${song.titleTa ?? song.titleEn ?? 'Song'}`}
            className={`setlist-song-row ${isDragging ? 'setlist-song-row--dragging' : ''} ${isOver ? 'setlist-song-row--drop-target' : ''}`}
            draggable={draggable && !saving}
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
          >
            <div className="setlist-song-row__inner">
              {draggable && (
                <span
                  className="setlist-drag-handle cursor-grab active:cursor-grabbing"
                  title="Drag to reorder"
                  aria-hidden
                >
                  ⠿
                </span>
              )}
              <span className="setlist-index" aria-hidden>
                {index + 1}
              </span>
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
              <span className="setlist-key-badge" title="Chart key">
                {song.originalKey}
              </span>
            </div>
          </li>
        )
      })}
      </ol>
    </div>
  )
}