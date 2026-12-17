import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AdminOnly } from '../components/AdminOnly'
import { SongEditorForm } from '../components/SongEditorForm'
import { useSetlists } from '../hooks/useSetlists'
import { useSongs } from '../hooks/useSongs'

export function AddSongPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const setlistId = searchParams.get('setlistId')
  const { songs, addSong, editSong } = useSongs()
  const { addSongToSetlist, setlists } = useSetlists()
  const setlist = setlistId ? setlists.find((s) => s.id === setlistId) : undefined

  return (
    <AdminOnly>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Add song</h1>
        {setlist ? (
          <p className="text-muted text-sm">
            New song will be added to{' '}
            <Link
              to={`/setlists/${setlist.id}`}
              className="underline"
            >
              {setlist.title}
            </Link>
            .
          </p>
        ) : (
          <p className="text-muted text-sm">Admin only — saved to Supabase.</p>
        )}
        <SongEditorForm
          catalog={songs}
          submitLabel={setlist ? 'Add & put on setlist' : 'Add to library'}
          onCancelTo={setlist ? `/setlists/${setlist.id}` : '/songs'}
          onSubmit={(input) => {
            void addSong(input).then(async (song) => {
              if (setlistId) {
                await addSongToSetlist(setlistId, song.id)
                navigate(`/setlists/${setlistId}`)
              } else {
                navigate(`/songs/${song.id}`)
              }
            })
          }}
          onOverwriteExisting={(existingId, input) => {
            void editSong(existingId, input).then((updated) => {
              if (setlistId) {
                void addSongToSetlist(setlistId, updated.id).then(() =>
                  navigate(`/setlists/${setlistId}`),
                )
              } else {
                navigate(`/songs/${updated.id}`)
              }
            })
          }}
        />
      </div>
    </AdminOnly>
  )
}