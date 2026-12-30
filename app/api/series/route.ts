import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { planSeries } from '@/lib/story-engine'
import { asMotif } from '@/lib/covers'
import { CATALOG } from '@/lib/catalog'
import { startingLevel } from '@/lib/starting-level'
import type { LLMProvider } from '@/lib/llm'

export const runtime = 'nodejs'
export const maxDuration = 120

const EPISODES = 10

// Create a series: plan the whole story up front. Episodes are written later,
// one at a time, by ./[id]/prepare.
export async function POST(req: NextRequest) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = (await req.json()) as { catalogId?: string; idea?: string; level?: number }
    const classic = CATALOG.find((c) => c.id === body.catalogId)
    const idea = body.idea?.trim().slice(0, 1000) ?? ''
    if (!classic && !idea) return NextResponse.json({ error: 'Pick a story or describe one' }, { status: 400 })

    const { data: profile } = await supabase
        .from('chinese_profiles')
        .select('target_language, llm_provider')
        .eq('id', user.id)
        .single()
    const language = profile?.target_language || 'zh-CN'
    const level =
        typeof body.level === 'number' && body.level >= 1 && body.level <= 6
            ? body.level
            : await startingLevel(supabase, user.id, language)

    try {
        const plan = await planSeries({
            provider: (profile?.llm_provider as LLMProvider) || 'anthropic',
            language,
            level,
            source: classic?.source ?? null,
            idea: idea ? `The reader asked for: ${idea}` : '',
            episodes: EPISODES,
        })
        const { data: series, error } = await supabase
            .from('chinese_series')
            .insert({
                user_id: user.id,
                language,
                title: plan.title,
                title_english: plan.title_english,
                source: classic?.source ?? null,
                premise: plan.premise,
                world: plan.world,
                cover: classic?.cover ?? asMotif(plan.cover),
                plan: plan.episodes,
                total_episodes: plan.episodes.length,
                level,
            })
            .select('id')
            .single()
        if (error) throw new Error(error.message)
        return NextResponse.json({ seriesId: series.id })
    } catch (err) {
        console.error('Planning failed:', err)
        return NextResponse.json({ error: 'The story could not be planned. Please try again.' }, { status: 500 })
    }
}
