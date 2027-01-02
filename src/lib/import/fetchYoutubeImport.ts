import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '../supabaseClient'
import type { SongEditorImportPayload } from '../../components/SongEditorToolbar'
import { fetchChordUrlImport } from './fetchChordUrlImport'
import { assertYoutubeWatchUrl } from './parseYoutubeVideoId'

export interface YoutubeImportResult extends SongEditorImportPayload {
  sourceUrl: string
  hints: string[]
}

function invokeErrorMessage(error: FunctionsHttpError, fallbackDeployDoc: string): never {
  const msg = error.message || 'Import request failed'
  if (/edge function|failed to send a request/i.test(msg)) {
    throw new Error(fallbackDeployDoc)
  }
  throw new Error(msg)
}

export async function fetchYoutubeImport(
  url: string,
): Promise<YoutubeImportResult> {
  if (!supabase) {
    throw new Error('Sign in is required to import from YouTube')
  }

  const watchUrl = assertYoutubeWatchUrl(url)

  const { data, error } = await supabase.functions.invoke('import-youtube', {
    body: { url: watchUrl },
  })

  if (error) {
    if (error instanceof FunctionsHttpError) {
      try {
        const body = (await error.context.json()) as { error?: string }
        if (body?.error?.trim()) {
          throw new Error(body.error.trim())
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== error.message) {
          throw parseErr
        }
      }
      invokeErrorMessage(
        error,
        'YouTube import is not available. Deploy the import-youtube Edge Function (npm run deploy:import-youtube).',
      )
    } else {
      throw new Error(error.message || 'YouTube import failed')
    }
  }

  const payload = data as {
    error?: string
    titleEn?: string
    titleTa?: string
    key?: string
    rawChart?: string
    chordStyle?: 'symbol' | 'number'
    sourceUrl?: string
    chordPageUrl?: string
    hints?: string[]
  }

  if (payload.error) {
    throw new Error(payload.error)
  }

  const hints = [...(payload.hints ?? [])]

  let chart: SongEditorImportPayload = {
    titleEn: payload.titleEn,
    titleTa: payload.titleTa,
    key: payload.key,
    rawChart: payload.rawChart?.trim() ?? '',
    chordStyle: payload.chordStyle === 'number' ? 'number' : 'symbol',
  }

  if (payload.chordPageUrl?.trim()) {
    try {
      const chord = await fetchChordUrlImport(payload.chordPageUrl.trim())
      chart = {
        titleEn: chord.titleEn ?? chart.titleEn,
        titleTa: chord.titleTa ?? chart.titleTa,
        key: chord.key ?? chart.key,
        rawChart: chord.rawChart,
        chordStyle: chord.chordStyle,
      }
      hints.push(`Chords loaded from ${payload.chordPageUrl.trim()}`)
    } catch (chordErr) {
      const reason =
        chordErr instanceof Error ? chordErr.message : 'Chord page import failed'
      hints.push(`Could not load chord page: ${reason}`)
      if (!chart.rawChart.trim()) {
        throw new Error(reason)
      }
    }
  }

  if (!chart.rawChart.trim()) {
    throw new Error('No lyrics or chart text returned')
  }

  return {
    sourceUrl: payload.sourceUrl ?? watchUrl,
    hints,
    ...chart,
  }
}