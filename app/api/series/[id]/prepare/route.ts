import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import {
    annotateEpisode, draftEpisode, editEpisode, wordsToCapture,
    type EpisodeContext, type EpisodeDraft, type PlannedEpisode,
} from '@/lib/story-engine'
import type { LLMProvider } from '@/lib/llm'

export const runtime = 'nodejs'
export const maxDuration = 60

// Make sure episode `number` exists. Each call does ONE stage (draft, edit,
// annotate + save) and reports back; the client calls again until 'ready'.
// Work is saved between calls, so closing the tab loses nothing.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const { number } = (await req.json()) as { number: number }
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: series } = await supabase.from('chinese_series').select('*').eq('id', id).eq('user_id', user.id).single()
    if (!series) return NextResponse.json({ error: 'Series not found' }, { status: 404 })

    const { data: rows, error: rowsError } = await supabase
        .from('chinese_stories')
        .select('id, episode_number, title, content, annotation')
        .eq('series_id', id)
        .order('episode_number')
    if (rowsError) return NextResponse.json({ error: 'Could not load this story' }, { status: 500 })
    const episodes = rows
    const existing = episodes.find((e) => e.episode_number === number)
    if (existing) return NextResponse.json({ state: 'ready', storyId: existing.id })
    if (number > series.total_episodes) return NextResponse.json({ state: 'complete' })
    if (number !== episodes.length + 1) return NextResponse.json({ error: 'Read the earlier episodes first' }, { status: 400 })

    const { data: claim, error: claimError } = await supabase.rpc('chinese_claim_series', { p_series_id: id })
    if (claimError) {
        console.error('Claim failed:', claimError)
        return NextResponse.json({ error: 'Could not start writing' }, { status: 500 })
    }
    const stageOf = (d: EpisodeDraft | null) => (d?.number === number ? d.stage : 'planned')
    if (!claim) return NextResponse.json({ state: 'busy', stage: stageOf(series.draft) })

    try {
        const [{ data: profile }, { data: known, error: knownError }, { data: due, error: dueError }] = await Promise.all([
            supabase.from('chinese_profiles').select('llm_provider, debug_mode').eq('id', user.id).single(),
            supabase
                .from('chinese_vocab_items')
                .select('word')
                .eq('user_id', user.id)
                .eq('language', series.language)
                .or('known_at.not.is.null,clean_reads.gt.0')
                .order('known_at', { ascending: false, nullsFirst: false })
                .limit(400),
            supabase
                .from('chinese_vocab_items')
                .select('word')
                .eq('user_id', user.id)
                .eq('language', series.language)
                .is('known_at', null)
                .in('status', ['learning', 'review', 'relearning'])
                .order('next_review', { ascending: false, nullsFirst: false })
                .limit(12),
        ])
        if (knownError || dueError) throw new Error((knownError ?? dueError)!.message)
        const ctx: EpisodeContext = {
            provider: (profile?.llm_provider as LLMProvider) || 'anthropic',
            language: series.language,
            level: series.level,
            world: series.world,
            plan: series.plan as PlannedEpisode[],
            number,
            previous: episodes.map((e) => ({
                number: e.episode_number, title: e.title, content: e.content, notes: e.annotation?.notes ?? '',
            })),
            known: known!.map((r) => r.word),
            due: due!.map((r) => r.word),
        }

        const draft = claim.draft as EpisodeDraft | null
        if (stageOf(draft) !== 'edited') {
            const next = stageOf(draft) === 'drafted' ? await editEpisode(ctx, draft!) : await draftEpisode(ctx)
            const { error } = await supabase.from('chinese_series').update({ draft: next, preparing_since: null }).eq('id', id)
            if (error) throw new Error(error.message)
            return NextResponse.json({ state: 'working', stage: next.stage })
        }

        const annotation = await annotateEpisode(ctx, draft!)
        const { data: storyId, error } = await supabase.rpc('chinese_publish_episode', {
            p_series_id: id,
            p_episode: {
                number,
                title: draft!.title,
                content: draft!.body,
                level: Math.round(series.level),
                planned_words: draft!.planned,
                annotation,
                debug_prompt: profile?.debug_mode ? draft!.prompt : null,
            },
            p_words: wordsToCapture(annotation),
        })
        if (error) throw new Error(error.message)
        return NextResponse.json({ state: 'ready', storyId })
    } catch (err) {
        console.error(`Episode ${number} failed:`, err)
        await supabase.from('chinese_series').update({ preparing_since: null }).eq('id', id)
        return NextResponse.json({ error: 'This episode could not be written. Please try again.' }, { status: 500 })
    }
}
