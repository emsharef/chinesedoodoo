import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import ContinueCard from '@/components/ContinueCard'
import SeriesCover from '@/components/SeriesCover'
import { asMotif } from '@/lib/covers'
import { continueProps, loadEpisodes, SERIES_FIELDS, type SeriesRow } from '@/lib/series-view'
import { understood } from '@/lib/progress'
import DeleteSeries from './DeleteSeries'

export default async function SeriesPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data } = await supabase.from('chinese_series').select(SERIES_FIELDS).eq('id', id).eq('user_id', user.id).maybeSingle()
    if (!data) redirect('/')
    const series = data as unknown as SeriesRow
    const episodes = await loadEpisodes(supabase, [id])
    const next = continueProps(series, episodes)
    const read = episodes.filter((e) => e.is_read)
    const ahead = series.total_episodes - read.length - (next ? 1 : 0)

    return (
        <div className="page space-y-10">
            {next ? (
                <ContinueCard {...next} />
            ) : (
                <section className="grid items-center gap-6 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:gap-10">
                    <SeriesCover title={series.title} motif={asMotif(series.cover)} className="mx-auto w-44 sm:w-full" />
                    <div className="space-y-4">
                        <h1 className="text-3xl sm:text-4xl">You finished {series.title_english}</h1>
                        <p className="text-retro-muted">All {series.total_episodes} episodes. Read any of them again below, or start something new.</p>
                        <Link href="/series/new" className="btn btn-main">Choose your next story</Link>
                    </div>
                </section>
            )}

            {read.length > 0 && (
                <section>
                    <h2 className="mb-2 text-2xl">Read so far</h2>
                    <ol className="divide-y divide-retro-line">
                        {read.map((e) => (
                            <li key={e.id}>
                                <Link href={`/story/${e.id}`} className="group grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 py-4">
                                    <span className="font-serif text-xl text-retro-muted">{e.episode_number}</span>
                                    <span>
                                        <span lang={series.language} className="block font-serif text-xl group-hover:text-retro-primary">{e.title}</span>
                                        <span className="block max-w-prose text-retro-muted">{e.recap}</span>
                                        {e.unique_word_count !== null && <span className="block text-sm text-retro-muted">You understood {Math.round(understood(e.tapped_word_count ?? 0, e.unique_word_count) * 100)}%</span>}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ol>
                </section>
            )}
            {ahead > 0 && <p className="text-retro-muted">{ahead} more {ahead === 1 ? 'episode' : 'episodes'} after this one.</p>}
            <DeleteSeries id={id} />
        </div>
    )
}
