import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChordSheetView } from '../components/ChordSheetView'
import { SongFavoriteButton } from '../components/SongFavoriteButton'
import { CHROMATIC_KEYS } from '../lib/chords/keys'
import { useAuth } from '../lib/auth/AuthProvider'
import { isAdmin } from '../lib/auth/roles'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { usePreferences } from '../hooks/usePreferences'
import { useSongs } from '../hooks/useSongs'

export function SongPage() {
  const { songId } = useParams()
  const navigate = useNavigate()
  const { prefs, update } = usePreferences()
  const { user } = useAuth()
  const { getSong, removeSong, toggleSongFavorite } = useSongs()
  const song = songId ? getSong(songId) : undefined
  const admin = isAdmin(user)
  const displayTitle = song
    ? (song.titleTa ?? song.titleEn ?? 'Untitled')
    : undefined

  useDocumentTitle(displayTitle)

  if (!song) {
    return (
      <p>
        Song not found.{' '}
        <Link to="/songs" className="underline">
          Back to library
        </Link>
      </p>
    )
  }

  const titleForDisplay = song.titleTa ?? song.titleEn ?? 'Untitled'
  const lettersMode = prefs.notation === 'letter'

  function handleDelete() {
    if (
      !window.confirm(
        `Remove “${titleForDisplay}” from the library? This cannot be undone.`,
      )
    ) {
      return
    }
    void removeSong(songId!).then(() => navigate('/songs'))
  }

  return (
    <div className="space-y-4">
      <div className="app-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1
              className="text-xl font-semibold"
              lang={song.titleTa && song.language !== 'en' ? 'ta' : undefined}
            >
              {titleForDisplay}
            </h1>
            <p className="text-muted mt-1 text-sm">
              Key {song.originalKey}
              {' · '}
              {song.timeSignature}
              {' · '}
              {song.language === 'ta'
                ? 'Tamil'
                : song.language === 'en'
                  ? 'English'
                  : 'Tamil & English'}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <SongFavoriteButton
              size="default"
              isFavorite={!!song.isFavorite}
              onToggle={() =>
                toggleSongFavorite(song.id, !song.isFavorite)
              }
            />
          {lettersMode && (
            <label className="flex items-center gap-2 text-sm">
              <span className="text-label text-xs whitespace-nowrap">
                Your key
              </span>
              <select
                value={prefs.userKey}
                onChange={(e) => update({ userKey: e.target.value })}
                className="field-input px-3 py-2"
              >
                {CHROMATIC_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
          )}
          </div>
        </div>
        {admin && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
            <Link
              to={`/songs/${song.id}/edit`}
              className="btn-secondary px-3 py-1.5 text-sm"
            >
              Edit
            </Link>
            <button
              type="button"
              onClick={handleDelete}
              className="btn-danger px-3 py-1.5 text-sm"
            >
              Remove
            </button>
          </div>
        )}
      </div>

      <ChordSheetView
        chordproContent={song.chordproContent}
        originalKey={song.originalKey}
        userKey={prefs.userKey}
        notation={prefs.notation}
        chartLabel={`Chord chart for ${titleForDisplay}`}
      />

      <div className="flex justify-stretch pb-[max(2rem,env(safe-area-inset-bottom))] sm:justify-end">
        <Link
          to={`/perform/${song.id}`}
          className="btn-primary inline-flex w-full items-center justify-center gap-2 px-5 py-3 text-sm shadow-lg sm:w-auto sm:py-2.5"
        >
          Stage
        </Link>
      </div>
    </div>
  )
}