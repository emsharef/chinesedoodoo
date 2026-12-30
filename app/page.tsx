import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import ShortStories, { type ShortStory } from './ShortStories'
import { getDueCount } from './review/actions'
import ContinueCard from '@/components/ContinueCard'
import SeriesCover from '@/components/SeriesCover'
import WeekDots from '@/components/WeekDots'
import { catalogFor } from '@/lib/catalog'
import { asMotif } from '@/lib/covers'
import { continueProps, loadEpisodes, SERIES_FIELDS, type SeriesRow } from '@/lib/series-view'
import { milestone } from '@/lib/progress'

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('chinese_profiles').select('target_language').eq('id', user.id).single()
  const language = profile?.target_language || 'zh-CN'
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)

  const [{ data: seriesRows }, { data: shorts }, { data: reads }, { count: knownCount }, due] = await Promise.all([
    supabase
      .from('chinese_series')
      .select(SERIES_FIELDS)
      .eq('user_id', user.id)
      .eq('language', language)
      .neq('status', 'dropped')
      .order('last_read_at', { ascending: false }),
    supabase
      .from('chinese_stories')
      .select('id, title, difficulty_level, is_read')
      .eq('user_id', user.id)
      .eq('language', language)
      .is('series_id', null)
      .order('created_at', { ascending: false }),
    supabase
      .from('chinese_stories')
      .select('read_at')
      .eq('user_id', user.id)
      .eq('language', language)
      .gte('read_at', weekAgo.toISOString()),
    supabase
      .from('chinese_vocab_items')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('language', language)
      .not('known_at', 'is', null),
    getDueCount(language),
  ])

  const series = (seriesRows ?? []) as unknown as SeriesRow[]
  const episodes = await loadEpisodes(supabase, series.map((s) => s.id))
  const episodesOf = (s: SeriesRow) => episodes.filter((e) => e.series_id === s.id)
  const current = series.find((s) => continueProps(s, episodesOf(s)))
  const others = series.filter((s) => s !== current)
  const known = knownCount ?? 0
  const goal = milestone(known)

  return (
    <div className="page space-y-10 sm:space-y-14">
      {current ? <ContinueCard key={current.id} {...continueProps(current, episodesOf(current))!} /> : <Welcome language={language} />}

      <section aria-label="Your week" className="grid gap-x-10 gap-y-6 border-y border-retro-line py-6 sm:grid-cols-3">
        <WeekDots reads={(reads ?? []).map((r) => r.read_at as string)} />
        <Link href="/progress" className="group">
          <p><strong className="font-serif text-2xl font-semibold">{known.toLocaleString()}</strong> words known</p>
          <span className="mt-3 block h-2 overflow-hidden rounded-full bg-retro-line">
            <span className="block h-full rounded-full bg-retro-primary" style={{ width: `${((known - goal.previous) / (goal.next - goal.previous)) * 100}%` }} />
          </span>
          <span className="mt-1.5 block text-sm text-retro-muted group-hover:text-retro-primary">{goal.next - known} more to reach {goal.next.toLocaleString()}</span>
        </Link>
        {due > 0 ? (
          <div>
            <p><strong className="font-serif text-2xl font-semibold">{due}</strong> {due === 1 ? 'word' : 'words'} to practise</p>
            <Link href="/review" className="btn btn-quiet mt-2 min-h-11">Practise now</Link>
          </div>
        ) : (
          <p className="text-retro-muted">Nothing to practise today. Words you look up while reading come back here.</p>
        )}
      </section>

      {series.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl">Your shelf</h2>
          <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5 sm:gap-6">
            {others.map((s) => {
              const read = episodesOf(s).filter((e) => e.is_read).length
              return (
                <li key={s.id}>
                  <Link href={`/series/${s.id}`} className="group block">
                    <SeriesCover title={s.title} motif={asMotif(s.cover)} />
                    <span className="mt-2 block leading-snug group-hover:text-retro-primary">{s.title_english}</span>
                    <span className="block text-sm text-retro-muted">{read === s.total_episodes ? 'Finished' : `${read} of ${s.total_episodes} read`}</span>
                  </Link>
                </li>
              )
            })}
            <li>
              <Link href="/series/new" className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-[3px] border-2 border-dashed border-retro-line text-center text-retro-muted hover:border-retro-primary hover:text-retro-primary">
                <Plus size={26} /> New story
              </Link>
            </li>
          </ul>
        </section>
      )}

      {(shorts?.length ?? 0) > 0 && (
        <details>
          <summary className="min-h-11 content-center font-serif text-xl font-semibold">Earlier short stories ({shorts!.length})</summary>
          <ShortStories stories={shorts as ShortStory[]} language={language} />
        </details>
      )}
    </div>
  )
}

function Welcome({ language }: { language: string }) {
  return (
    <section className="grid items-center gap-8 sm:grid-cols-2">
      <div className="space-y-4">
        <h1 className="text-4xl leading-tight sm:text-5xl">Pick a story you’ll want to finish</h1>
        <p className="max-w-prose text-lg text-retro-muted">Ten short episodes, written at your level. Every one stops just when it gets good.</p>
        <Link href="/series/new" className="btn btn-main">Choose a story</Link>
      </div>
      <Link href="/series/new" aria-hidden="true" tabIndex={-1} className="grid grid-cols-3 gap-3">
        {catalogFor(language).slice(0, 6).map((c) => <SeriesCover key={c.id} title={c.title} motif={c.cover} />)}
      </Link>
    </section>
  )
}
