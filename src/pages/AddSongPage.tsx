import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CatalogAdminOnly } from '../components/CatalogAdminOnly'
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
    <CatalogAdminOnly>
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
          draftScope={`add:${setlistId ?? 'library'}`}
          submitLabel={setlist ? 'Add & put on setlist' : 'Add to library'}
          onCancelTo={setlist ? `/setlists/${setlist.id}` : '/songs'}
          onSubmit={async (input) => {
            const song = await addSong(input)
            if (setlistId) {
              await addSongToSetlist(setlistId, song.id)
              navigate(`/setlists/${setlistId}`)
            } else {
              navigate(`/songs/${song.id}`)
            }
          }}
          onOverwriteExisting={async (existingId, input) => {
            const updated = await editSong(existingId, input)
            if (setlistId) {
              await addSongToSetlist(setlistId, updated.id)
              navigate(`/setlists/${setlistId}`)
            } else {
              navigate(`/songs/${updated.id}`)
            }
          }}
        />
      </div>
    </CatalogAdminOnly>
  )
}