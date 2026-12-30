import type { SupabaseClient } from '@supabase/supabase-js'
import { asMotif } from '@/lib/covers'
import type { PlannedEpisode } from '@/lib/story-engine'

export interface SeriesRow {
    id: string
    language: string
    cover: string
    title: string
    title_english: string
    premise: string
    source: string | null
    plan: PlannedEpisode[]
    total_episodes: number
    level: number
    status: 'active' | 'finished' | 'dropped'
}

export interface EpisodeRow {
    id: string
    series_id: string
    episode_number: number
    title: string
    is_read: boolean
    read_at: string | null
    tapped_word_count: number | null
    unique_word_count: number | null
    recap: string | null
}

export const SERIES_FIELDS = 'id, language, cover, title, title_english, premise, source, plan, total_episodes, level, status'
const EPISODE_FIELDS = 'id, series_id, episode_number, title, is_read, read_at, tapped_word_count, unique_word_count, recap:annotation->>recap'

export async function loadEpisodes(supabase: SupabaseClient, seriesIds: string[]): Promise<EpisodeRow[]> {
    if (seriesIds.length === 0) return []
    const { data, error } = await supabase
        .from('chinese_stories')
        .select(EPISODE_FIELDS)
        .in('series_id', seriesIds)
        .order('episode_number')
    if (error) throw new Error(error.message)
    return data as unknown as EpisodeRow[]
}

// What the reader should open next in a series; null when they've finished it.
export function continueProps(series: SeriesRow, episodes: EpisodeRow[]) {
    const unread = episodes.find((e) => !e.is_read)
    const number = unread?.episode_number ?? episodes.length + 1
    if (number > series.total_episodes) return null
    return {
        seriesId: series.id,
        title: series.title,
        titleEnglish: series.title_english,
        language: series.language,
        cover: asMotif(series.cover),
        premise: series.premise,
        total: series.total_episodes,
        number,
        storyId: unread?.id ?? null,
        teaser: series.plan[number - 1]?.summary ?? '',
        recap: episodes.find((e) => e.episode_number === number - 1)?.recap ?? null,
    }
}
