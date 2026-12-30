import type { SupabaseClient } from '@supabase/supabase-js'

const RATING_OFFSET: Record<string, number> = { easy: 1, good: 0, hard: -0.5 }

// Where a new series should start: the level the last series reached, else an
// estimate from old one-off stories (recent ones count more), else vocabulary size.
export async function startingLevel(supabase: SupabaseClient, userId: string, language: string): Promise<number> {
    const { data: last } = await supabase
        .from('chinese_series')
        .select('level')
        .eq('user_id', userId)
        .eq('language', language)
        .order('last_read_at', { ascending: false })
        .limit(1)
        .maybeSingle()
    if (last) return last.level

    const { data: stories } = await supabase
        .from('chinese_stories')
        .select('difficulty_level, difficulty_rating')
        .eq('user_id', userId)
        .eq('language', language)
        .eq('is_read', true)
        .order('read_at', { ascending: false })
        .limit(5)
    if (stories && stories.length > 0) {
        let sum = 0
        let weights = 0
        stories.forEach((s, i) => {
            const weight = 0.7 ** i
            sum += ((s.difficulty_level ?? 2) + (RATING_OFFSET[s.difficulty_rating ?? 'good'] ?? 0)) * weight
            weights += weight
        })
        return Math.max(1, Math.min(6, sum / weights))
    }

    const { count } = await supabase
        .from('chinese_vocab_items')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('language', language)
        .not('known_at', 'is', null)
    return (count ?? 0) > 600 ? 3 : (count ?? 0) > 200 ? 2 : 1
}
