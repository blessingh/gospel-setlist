import { Link, useNavigate, useParams } from 'react-router-dom'
import { CatalogAdminOnly } from '../components/CatalogAdminOnly'
import { SongEditorForm } from '../components/SongEditorForm'
import { useSongs } from '../hooks/useSongs'

export function EditSongPage() {
  const { songId } = useParams()
  const navigate = useNavigate()
  const { songs, getSong, editSong, loading } = useSongs()
  const song = songId ? getSong(songId) : undefined

  return (
    <CatalogAdminOnly>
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
            draftScope={`edit:${song.id}`}
            submitLabel="Save changes"
            onCancelTo={`/songs/${song.id}`}
            onSubmit={async (input) => {
              await editSong(song.id, input)
              navigate(`/songs/${song.id}`)
            }}
            onOverwriteExisting={async (existingId, input) => {
              await editSong(existingId, input)
              navigate(`/songs/${existingId}`)
            }}
          />
        </div>
      )}
    </CatalogAdminOnly>
  )
}