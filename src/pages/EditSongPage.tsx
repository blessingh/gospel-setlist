import { Link, useNavigate, useParams } from 'react-router-dom'
import { AdminOnly } from '../components/AdminOnly'
import { SongEditorForm } from '../components/SongEditorForm'
import { useSongs } from '../hooks/useSongs'

export function EditSongPage() {
  const { songId } = useParams()
  const navigate = useNavigate()
  const { songs, getSong, editSong, loading } = useSongs()
  const song = songId ? getSong(songId) : undefined

  return (
    <AdminOnly>
      {loading && !song ? (
        <p className="text-muted text-sm">Loading…</p>
      ) : !song ? (
        <p>
          Song not found.{' '}
          <Link to="/songs" className="underline">
            Back
          </Link>
        </p>
      ) : (
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">Edit song</h1>
          <p className="text-muted text-sm">{song.titleTa ?? song.titleEn}</p>
          <SongEditorForm
            initial={song}
            catalog={songs}
            submitLabel="Save changes"
            onCancelTo={`/songs/${song.id}`}
            onSubmit={(input) => {
              void editSong(song.id, input).then(() =>
                navigate(`/songs/${song.id}`),
              )
            }}
            onOverwriteExisting={(existingId, input) => {
              void editSong(existingId, input).then(() =>
                navigate(`/songs/${existingId}`),
              )
            }}
          />
        </div>
      )}
    </AdminOnly>
  )
}