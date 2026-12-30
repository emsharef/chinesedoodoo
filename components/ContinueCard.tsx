'use client'

import Link from 'next/link'
import SeriesCover from '@/components/SeriesCover'
import PrepareSteps, { PrepareError } from '@/components/PrepareSteps'
import { usePrepareEpisode } from '@/lib/hooks/use-prepare-episode'
import type { Motif } from '@/lib/covers'

export interface ContinueCardProps {
    seriesId: string
    title: string
    titleEnglish: string
    language: string
    cover: Motif
    premise: string
    total: number
    number: number // the next episode to read
    storyId: string | null // null until it's written
    teaser: string
    recap: string | null
}

// The one thing to do on the home screen: read the next episode.
export default function ContinueCard(p: ContinueCardProps) {
    const prep = usePrepareEpisode(p.seriesId, p.number, p.storyId === null)
    const storyId = p.storyId ?? prep.storyId

    return (
        <section className="grid items-center gap-6 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:gap-10">
            <Link href={`/series/${p.seriesId}`} aria-label={`${p.titleEnglish}: all episodes`} className="mx-auto w-44 sm:w-full">
                <SeriesCover title={p.title} motif={p.cover} />
            </Link>
            <div className="space-y-4">
                <div>
                    <h1 className="text-3xl sm:text-4xl">{p.titleEnglish}</h1>
                    <Pips total={p.total} done={p.number - 1} />
                </div>
                <p className="max-w-prose text-retro-muted">{p.recap ? <>Previously: {p.recap}</> : p.premise}</p>
                <p className="max-w-prose font-serif text-xl leading-snug">{p.teaser}</p>
                {storyId ? (
                    <Link href={`/story/${storyId}`} className="btn btn-main w-full sm:w-auto">Read episode {p.number}</Link>
                ) : prep.state === 'error' ? (
                    <PrepareError onRetry={prep.retry} />
                ) : (
                    <PrepareSteps stage={prep.stage} number={p.number} />
                )}
            </div>
        </section>
    )
}

function Pips({ total, done }: { total: number; done: number }) {
    return (
        <div className="mt-3 flex items-center gap-3 text-retro-muted">
            <span className="flex gap-1.5" aria-hidden="true">
                {Array.from({ length: total }, (_, i) => (
                    <span key={i} className={`size-2.5 rounded-full ${i < done ? 'bg-retro-primary' : i === done ? 'ring-2 ring-inset ring-retro-primary' : 'bg-retro-line'}`} />
                ))}
            </span>
            Episode {done + 1} of {total}
        </div>
    )
}
