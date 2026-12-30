'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { isWord, sentenceWith, wordsToCapture, type Annotation } from '@/lib/story-engine'
import { hanCharacters, knownCharacters, nextLevel, understood } from '@/lib/progress'
import { vocabForm } from '@/lib/gloss'
import { fetchAll } from '@/lib/supabase-pages'

async function loadEpisode(storyId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')
    const { data: story } = await supabase
        .from('chinese_stories')
        .select('id, language, annotation, series_id')
        .eq('id', storyId)
        .eq('user_id', user.id)
        .single()
    if (!story?.annotation) throw new Error('Episode not found')
    return { supabase, user, story, annotation: story.annotation as Annotation }
}

export async function recordTap(storyId: string, word: string) {
    const { supabase, annotation } = await loadEpisode(storyId)
    const gloss = annotation.gloss[word]
    const line = annotation.lines.find((l) => l.tokens.some(([t]) => t === word))
    if (!line || !isWord(word) || gloss?.name) return
    const { error } = await supabase.rpc('chinese_record_tap', {
        p_story_id: storyId,
        p_word: vocabForm(annotation.gloss, word),
        p_reading: gloss?.r ?? null,
        p_meaning: gloss?.m ?? null,
        p_sentence: sentenceWith(line.tokens, word),
    })
    if (error) throw new Error(error.message)
}

export interface EpisodeResult {
    understood: number // 0..1
    uniqueWords: number
    newlyKnown: string[]
    newCharacters: string[]
    tapped: { word: string; reading?: string; meaning?: string }[]
    knownTotal: number
}

export async function finishEpisode(storyId: string): Promise<EpisodeResult> {
    const { supabase, user, story, annotation } = await loadEpisode(storyId)
    const { data, error } = await supabase.rpc('chinese_finish_episode', {
        p_story_id: storyId,
        p_words: wordsToCapture(annotation).map((w) => w.word),
    })
    if (error) throw new Error(error.message)
    const result = data as { already_read: boolean; unique_words: number; tapped: string[]; newly_known: string[] }

    if (!result.already_read && story.series_id) {
        const { data: series } = await supabase.from('chinese_series').select('level').eq('id', story.series_id).single()
        if (series) {
            await supabase
                .from('chinese_series')
                .update({ level: nextLevel(series.level, result.tapped.length, result.unique_words) })
                .eq('id', story.series_id)
        }
    }

    const known = await fetchAll<{ word: string; known_at: string }>((from, to) =>
        supabase
            .from('chinese_vocab_items')
            .select('word, known_at')
            .eq('user_id', user.id)
            .eq('language', story.language)
            .not('known_at', 'is', null)
            .order('id')
            .range(from, to),
    )
    const fresh = new Set(result.newly_known)
    const before = knownCharacters(known.filter((w) => !fresh.has(w.word)))

    const glossOf = (form: string) =>
        annotation.gloss[form] ?? Object.values(annotation.gloss).find((g) => g.k === form)

    revalidatePath('/', 'layout')
    return {
        understood: understood(result.tapped.length, result.unique_words),
        uniqueWords: result.unique_words,
        newlyKnown: result.newly_known,
        newCharacters: hanCharacters(result.newly_known.join('')).filter((c) => !before.has(c)),
        tapped: result.tapped.map((word) => ({ word, reading: glossOf(word)?.r, meaning: glossOf(word)?.m })),
        knownTotal: known.length,
    }
}

export async function deleteSeries(seriesId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')
    const { error } = await supabase.from('chinese_series').delete().eq('id', seriesId).eq('user_id', user.id)
    if (error) throw new Error(error.message)
    revalidatePath('/')
}
