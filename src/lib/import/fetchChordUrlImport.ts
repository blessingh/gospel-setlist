import { bracketChartLinesToChart } from '../chords/bracketChartLines'
import { normalizePastedChartText } from '../chords/pasteChartNormalize'
import { resolveImportChartKey } from '../chords/resolveImportChartKey'
import { ensureChartSectionRules } from '../chords/sectionLabels'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '../supabaseClient'
import type { SongEditorImportPayload } from '../../components/SongEditorToolbar'

export interface ChordUrlImportResult extends SongEditorImportPayload {
  sourceUrl: string
  titleEn?: string
  titleTa?: string
}

export async function fetchChordUrlImport(
  url: string,
): Promise<ChordUrlImportResult> {
  if (!supabase) {
    throw new Error('Sign in is required to import from a link')
  }

  const { data, error } = await supabase.functions.invoke('import-chord-url', {
    body: { url: url.trim() },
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
    }
    const msg = error.message || 'Import request failed'
    if (/edge function|failed to send a request/i.test(msg)) {
      throw new Error(
        'Chord import service is not available. Deploy the import-chord-url Edge Function in Supabase (see docs/SUPABASE_DASHBOARD_IMPORT_CHORD_URL.md in the repo).',
      )
    }
    throw new Error(msg)
  }

  const payload = data as {
    error?: string
    titleEn?: string
    titleTa?: string
    key?: string
    rawChart?: string
    chordStyle?: 'symbol' | 'number'
    sourceUrl?: string
  }

  if (payload.error) {
    throw new Error(payload.error)
  }

  if (!payload.rawChart?.trim()) {
    throw new Error('No chart text returned')
  }

  const fromSite = payload.rawChart ?? ''
  const withBrackets = fromSite.includes('[')
    ? bracketChartLinesToChart(fromSite)
    : fromSite
  const rawChart = ensureChartSectionRules(
    normalizePastedChartText(withBrackets),
  )

  return {
    sourceUrl: payload.sourceUrl ?? url.trim(),
    titleEn: payload.titleEn,
    titleTa: payload.titleTa,
    key: resolveImportChartKey(rawChart, payload.key),
    rawChart,
    chordStyle: payload.chordStyle === 'number' ? 'number' : 'symbol',
  }
}