import type { Song } from '../types/song'

/** Demo charts in minor keys — Nashville numbers (1 = minor tonic). */
export const minorSampleSongs: Song[] = [
  {
    id: 'irulin-naduvae',
    titleTa: 'இருளின் நடுவே வெளிச்சம்',
    titleEn: 'Irulin Naduvae',
    titleTranslit: 'Irulin Naduvae Velicham',
    language: 'ta',
    originalKey: 'Am',
    timeSignature: '4/4',
    tags: ['tamil', 'worship', 'minor'],
    chordproContent: `{key: Am}
{chord_style: number}
{start_of_verse: VERSE 1}
[1m]
இருளின் நடுவே வெளிச்சம் நீரே
[4]     [5]        [1m]
என் பாதை தெளிவாக்கும்
[6m]    [4]        [5]        [1m]
உம்மைத் துதிக்கிறேன்
{end_of_verse}
{start_of_verse: CHORUS}
[1m]    [4]        [5]        [1m]
உம்மை நோக்கி நடப்பேன் -2
[6m]    [4]        [5]        [1m]
நம்பிக்கை உண்டு எனக்கு
{end_of_verse}`,
  },
  {
    id: 'en-aathumaa',
    titleTa: 'என் ஆத்துமா உம்மில் இளைப்பாறும்',
    titleEn: 'En Aathumaa',
    titleTranslit: 'En Aathumaa Ummil',
    language: 'ta',
    originalKey: 'Em',
    timeSignature: '4/4',
    tags: ['tamil', 'worship', 'minor', 'devotion'],
    chordproContent: `{key: Em}
{chord_style: number}
{start_of_verse: INTRO}
[1m]     [4]        [1m]
{end_of_verse}
{start_of_verse: VERSE 1}
[1m]
என் ஆத்துமா உம்மில் இளைப்பாறும்
[4]     [1m]
உம்மை மட்டும் விரும்புகிறேன்
[6m]    [4]        [5]        [1m]
உம் நாமத்தைத் துதிப்பேன்
{end_of_verse}
{start_of_verse: CHORUS}
[4]     [5]        [1m]
பரிசுத்தம் பரிசுத்தம்
[4]     [5]        [1m]
உமக்கே மகிமை -2
{end_of_verse}`,
  },
  {
    id: 'un-arulal',
    titleTa: 'உன் அருளால் நிற்கிறேன்',
    titleEn: 'Un Arulal',
    titleTranslit: 'Un Arulal Nirkiren',
    language: 'ta',
    originalKey: 'Dm',
    timeSignature: '6/8',
    tags: ['tamil', 'worship', 'minor'],
    chordproContent: `{key: Dm}
{chord_style: number}
{start_of_verse: VERSE 1}
[1m]
உன் அருளால் நிற்கிறேன்
[7]     [1m]
விழுந்து எழுந்தேன் நீரல்லாமல்
[4]     [1m]       [7]
எனக்கு நன்மை இல்லையே
{end_of_verse}
{start_of_verse: CHORUS}
[1m]    [7]        [1m]
கர்த்தரே என் பாடல்
[4]     [1m]       [7]        [1m]
உமக்கே காணிக்கை -2
{end_of_verse}`,
  },
  {
    id: 'abide-with-me-minor',
    titleEn: 'Abide With Me',
    language: 'en',
    originalKey: 'Em',
    timeSignature: '4/4',
    tags: ['english', 'hymn', 'minor'],
    chordproContent: `{key: Em}
{chord_style: number}
{start_of_verse: VERSE 1}
[1m]
Abide with me; fast falls the eventide
[4]     [1m]
The darkness deepens; Lord, with me abide
[6m]    [4]        [5]        [1m]
When other helpers fail and comforts flee
[6m]    [4]        [5]        [1m]
Help of the helpless, O abide with me
{end_of_verse}`,
  },
  {
    id: 'blessed-be-the-name',
    titleEn: 'Blessed Be Your Name',
    language: 'en',
    originalKey: 'Bm',
    timeSignature: '4/4',
    tags: ['english', 'worship', 'minor'],
    chordproContent: `{key: Bm}
{chord_style: number}
{start_of_verse: VERSE 1}
[1m]     [4]        [1m]
Blessed be Your name in the land of plenty
[4]     [5]        [1m]
Blessed be Your name
[6m]    [4]        [5]        [1m]
Blessed be Your name when paths grow weary
[4]     [5]        [1m]
Blessed be Your name
{end_of_verse}
{start_of_verse: CHORUS}
[1m]    [4]        [5]        [1m]
You give and take away -2
[6m]    [4]        [5]        [1m]
My heart will choose to say
[4]     [5]        [1m]
Blessed be Your name
{end_of_verse}`,
  },
]