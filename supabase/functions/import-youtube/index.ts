/**
 * YouTube import: video title, captions → lyric lines, optional chord URL from description.
 * Chord pages are fetched by the client via import-chord-url when chordPageUrl is returned.
 */

import { findChordUrlInText } from './_shared/findChordUrlInText.ts'
import { fetchYoutubePlayer } from './_shared/fetchYoutubePlayer.ts'
import {
  fetchYoutubeTranscriptLines,
  lyricsChartFromLines,
} from './_shared/fetchYoutubeTranscript.ts'
import { assertYoutubeVideoId } from './_shared/parseYoutubeUrl.ts'
import { splitYoutubeTitle } from './_shared/titleFromVideo.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: cors })
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  try {
    const { url } = (await req.json()) as { url?: string }
    if (!url?.trim()) {
      return json({ error: 'Missing url' }, 400)
    }

    const videoId = assertYoutubeVideoId(url.trim())
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`

    const player = await fetchYoutubePlayer(videoId)
    const title = player.title

    const { titleEn, titleTa } = splitYoutubeTitle(title)
    const chordPageUrl = findChordUrlInText(player.description)

    const { lines, languageCode } = await fetchYoutubeTranscriptLines(
      player.captionTracks,
    )
    const lyricChart = lyricsChartFromLines(lines)

    if (!lyricChart && !chordPageUrl) {
      return json(
        {
          error:
            'No captions found for this video and no supported chord link in the description. Add captions on YouTube or paste a chord page URL instead.',
        },
        400,
      )
    }

    const hints: string[] = []
    if (languageCode) {
      hints.push(`Captions: ${languageCode}`)
    }
    if (chordPageUrl) {
      hints.push('Chord page link found in description — loading chart…')
    } else if (lyricChart) {
      hints.push(
        'Lyrics from captions only — add chords manually or link a chord page in the video description.',
      )
    }

    return json({
      sourceUrl: watchUrl,
      videoId,
      titleEn,
      titleTa,
      rawChart: lyricChart,
      chordStyle: 'symbol' as const,
      chordPageUrl: chordPageUrl ?? undefined,
      hints,
    })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Import failed'
    return json({ error: message }, 400)
  }
})