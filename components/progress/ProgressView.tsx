'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { cumulativeByDay, knownCharacters, milestone } from '@/lib/progress'
import { GrowthChart, UnderstandingChart } from './charts'

export interface ProgressWord {
    word: string
    pinyin: string | null
    definition: string | null
    status: string
    known_at: string | null
    clean_reads: number
    taps: number
}

interface Props {
    language: string
    words: ProgressWord[]
    textRead: number
    textUnit: string
    storiesRead: number
    levels: { level: number; known: number; total: number }[]
    episodes: { label: string; percent: number }[]
}

const WEEK = 7 * 24 * 60 * 60 * 1000
const SHOWN_CHARACTERS = 120
const noop = () => () => {}

export default function ProgressView({ language, words, textRead, textUnit, storiesRead, levels, episodes }: Props) {
    // Days depend on the viewer's time zone, so charts are drawn in the browser only.
    const inBrowser = useSyncExternalStore(noop, () => true, () => false)
    const [now] = useState(() => Date.now())
    const [allCharacters, setAllCharacters] = useState(false)

    const known = words.filter((w) => w.known_at)
    const thisWeek = known.filter((w) => now - new Date(w.known_at!).getTime() < WEEK).length
    const goal = milestone(known.length)
    const inProgress = words.length - known.length
    const hasCharacters = language.startsWith('zh') || language === 'ja'
    const characters = [...knownCharacters(known)].sort((a, b) => b[1].localeCompare(a[1]))
    const almost = words.filter((w) => !w.known_at && w.clean_reads === 2)
    const tricky = words.filter((w) => !w.known_at && w.taps >= 2).sort((a, b) => b.taps - a.taps).slice(0, 8)

    if (words.length === 0) {
        return (
            <div className="container mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
                <h1 className="text-3xl font-bold text-retro-text">Your progress starts with one episode</h1>
                <p className="text-retro-muted">Finish one and the words you know will be counted here.</p>
                <Link href="/" className="btn btn-main">Start reading</Link>
            </div>
        )
    }

    return (
        <div className="page space-y-12">
            <header>
                <h1 className="font-sans text-retro-text">
                    <span className="block text-6xl font-semibold tracking-tight">{known.length.toLocaleString()}</span>
                    <span className="block text-xl font-normal mt-1">words known{thisWeek > 0 && <span className="text-retro-muted">, {thisWeek} of them this week</span>}</span>
                </h1>
                <div className="mt-5 h-2.5 rounded-full bg-retro-line overflow-hidden">
                    <div className="h-full rounded-full bg-retro-primary" style={{ width: `${((known.length - goal.previous) / (goal.next - goal.previous)) * 100}%` }} />
                </div>
                <p className="mt-2 text-retro-muted">{goal.next - known.length} more to reach {goal.next.toLocaleString()}</p>
            </header>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-6">
                {hasCharacters && <Stat label={language === 'ja' ? 'kanji known' : 'characters known'} value={characters.length} />}
                <Stat label="words in progress" value={inProgress} />
                <Stat label="stories and episodes read" value={storiesRead} />
                <Stat label={textUnit} value={textRead} />
            </dl>

            {inBrowser && known.length > 0 && (
                <Section title="Words known over time">
                    <GrowthChart points={cumulativeByDay(known.map((w) => w.known_at!))} />
                </Section>
            )}

            {inBrowser && episodes.length > 0 && (
                <Section title="How much you understood" note="Share of each episode’s different words you read without help.">
                    <UnderstandingChart episodes={episodes} />
                </Section>
            )}

            {levels.length > 0 && (
                <Section title="HSK words" note="How much of each official word list you know.">
                    <ul className="space-y-3">
                        {levels.map((l) => (
                            <li key={l.level} className="grid grid-cols-[4rem_minmax(0,1fr)_7rem] items-center gap-3 text-retro-text">
                                <span>HSK {l.level}</span>
                                <span className="h-2.5 rounded-full bg-retro-line overflow-hidden" aria-hidden="true">
                                    <span className="block h-full rounded-full bg-retro-primary" style={{ width: `${(l.known / l.total) * 100}%` }} />
                                </span>
                                <span className="text-right tabular-nums text-retro-muted">{l.known} of {l.total.toLocaleString()}</span>
                            </li>
                        ))}
                    </ul>
                </Section>
            )}

            {almost.length > 0 && (
                <Section title="One episode away" note="Read past these once more and they’re yours.">
                    <ul lang={language} className="flex flex-wrap gap-2">
                        {almost.slice(0, 30).map((w) => (
                            <li key={w.word} title={w.definition ?? undefined} className="rounded-lg bg-retro-paper text-retro-text font-serif text-lg px-3 py-1">{w.word}</li>
                        ))}
                    </ul>
                </Section>
            )}

            {tricky.length > 0 && (
                <Section title="Words that keep catching you">
                    <ul className="divide-y divide-retro-line">
                        {tricky.map((w) => (
                            <li key={w.word} className="flex flex-wrap items-baseline gap-x-3 py-2 text-retro-text">
                                <span lang={language} className="font-serif text-xl">{w.word}</span>
                                <span className="text-retro-accent">{w.pinyin}</span>
                                <span className="text-retro-muted flex-1 min-w-40">{w.definition}</span>
                                <span className="text-sm text-retro-muted">looked up {w.taps} times</span>
                            </li>
                        ))}
                    </ul>
                    <Link href="/review" className="inline-block mt-3 link">Practise them</Link>
                </Section>
            )}

            {hasCharacters && characters.length > 0 && (
                <Section title={language === 'ja' ? 'Your kanji' : 'Your characters'} note="Newest first. You know a character once you know a word that uses it.">
                    <p lang={language} className="font-serif text-2xl leading-relaxed tracking-[0.25em] text-retro-text break-all">
                        {(allCharacters ? characters : characters.slice(0, SHOWN_CHARACTERS)).map(([c]) => c).join('')}
                    </p>
                    {characters.length > SHOWN_CHARACTERS && (
                        <button onClick={() => setAllCharacters(!allCharacters)} className="mt-2 py-2 link">
                            {allCharacters ? 'Show fewer' : `Show all ${characters.length}`}
                        </button>
                    )}
                </Section>
            )}
        </div>
    )
}

function Stat({ label, value }: { label: string; value: number }) {
    return (
        <div className="flex flex-col-reverse justify-end">
            <dt className="text-retro-muted">{label}</dt>
            <dd className="text-3xl font-semibold text-retro-text">{value.toLocaleString()}</dd>
        </div>
    )
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
    return (
        <section>
            <h2 className="text-2xl">{title}</h2>
            {note && <p className="text-retro-muted">{note}</p>}
            <div className="mt-4">{children}</div>
        </section>
    )
}
