'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search, Volume2 } from 'lucide-react'
import ConfirmButton from '@/components/ConfirmButton'
import { useSpeech } from '@/lib/hooks/use-speech'
import { CLEAN_READS_TO_KNOW } from '@/lib/progress'
import { bulkDeleteVocab, bulkMarkKnown, bulkResetSchedule } from './actions'

export interface Word {
    id: string
    word: string
    pinyin: string | null
    definition: string | null
    status: string
    next_review: string | null
    created_at: string
    known_at: string | null
    clean_reads: number
    taps: number
    first_sentence: string | null
}

type Group = 'known' | 'met' | 'learning'
type Sort = 'newest' | 'word' | 'closest'

const groupOf = (w: Word): Group => (w.known_at ? 'known' : w.status === 'seen' ? 'met' : 'learning')
const GROUPS: { value: Group | 'all'; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'known', label: 'Known' },
    { value: 'learning', label: 'Learning' },
    { value: 'met', label: 'Met' },
]
const PAGE = 100

function nextPractice(iso: string | null): string {
    if (!iso) return 'Ready to practise now'
    const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)
    return days <= 0 ? 'Ready to practise now' : days === 1 ? 'Next practice tomorrow' : `Next practice in ${days} days`
}

// Accent-free matching, so "xie" finds "xiè".
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function WordList({ language, words }: { language: string; words: Word[] }) {
    const router = useRouter()
    const speech = useSpeech(language)
    const [search, setSearch] = useState('')
    const [group, setGroup] = useState<Group | 'all'>('all')
    const [sort, setSort] = useState<Sort>('newest')
    const [limit, setLimit] = useState(PAGE)
    const [openId, setOpenId] = useState<string | null>(null)
    const [selected, setSelected] = useState<Set<string> | null>(null) // null = not selecting
    const [failed, setFailed] = useState(false)

    const counts = useMemo(() => {
        const c = { all: words.length, known: 0, learning: 0, met: 0 }
        for (const w of words) c[groupOf(w)]++
        return c
    }, [words])

    const shown = useMemo(() => {
        const q = plain(search.trim())
        const list = words.filter((w) => (group === 'all' || groupOf(w) === group) && (!q || [w.word, w.pinyin ?? '', w.definition ?? ''].some((t) => plain(t).replace(/\s/g, '').includes(q.replace(/\s/g, '')))))
        if (sort === 'word') return list.sort((a, b) => a.word.localeCompare(b.word, language))
        if (sort === 'closest') return list.sort((a, b) => Number(!!a.known_at) - Number(!!b.known_at) || b.clean_reads - a.clean_reads)
        return list // already newest first
    }, [words, search, group, sort, language])

    async function act(action: (ids: string[]) => Promise<unknown>, ids: string[]) {
        setFailed(false)
        await action(ids)
        setSelected((s) => s && new Set())
        router.refresh()
    }
    const tryAct = (action: (ids: string[]) => Promise<unknown>, ids: string[]) => act(action, ids).catch((err) => { console.error(err); setFailed(true) })

    if (words.length === 0) {
        return (
            <div className="page max-w-xl space-y-4 py-16 text-center">
                <h1 className="text-4xl">Your words will collect here</h1>
                <p className="text-lg text-retro-muted">Every word in an episode is saved when you finish it, with the sentence you met it in.</p>
                <Link href="/" className="btn btn-main">Start reading</Link>
            </div>
        )
    }

    const picked = [...(selected ?? [])]

    return (
        <div className="page space-y-5">
            <div className="flex items-end justify-between gap-4">
                <h1 className="text-3xl sm:text-4xl">Your words</h1>
                <button onClick={() => setSelected(selected ? null : new Set())} className="link min-h-11">{selected ? 'Done' : 'Select'}</button>
            </div>

            <div className="relative">
                <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-retro-muted" />
                <input type="search" aria-label="Search your words" value={search} onChange={(e) => { setSearch(e.target.value); setLimit(PAGE) }} placeholder="Search a word or its meaning" className="field pl-11" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="group" aria-label="Show" className="flex flex-wrap gap-1">
                    {GROUPS.map((g) => (
                        <button key={g.value} aria-pressed={group === g.value} onClick={() => { setGroup(g.value); setLimit(PAGE) }} className="min-h-11 rounded-full px-3 max-sm:text-[0.95rem] text-retro-muted hover:text-retro-text aria-pressed:bg-retro-text aria-pressed:text-retro-bg">
                            {g.label}{g.value !== 'all' && ` ${counts[g.value]}`}
                        </button>
                    ))}
                </div>
                <select aria-label="Order" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-11 rounded-full bg-retro-paper px-4">
                    <option value="newest">Newest first</option>
                    <option value="closest">Closest to known</option>
                    <option value="word">Alphabetical</option>
                </select>
            </div>

            {failed && <p role="alert" className="text-retro-primary">That didn’t save. Check your connection and try again.</p>}

            {selected && (
                <div className="sticky top-2 z-20 flex flex-wrap items-center rounded-2xl bg-retro-text px-3 py-1 text-retro-bg shadow-lg">
                    <span className="mr-auto px-2">{picked.length} selected</span>
                    <button onClick={() => setSelected(new Set(shown.map((w) => w.id)))} className="min-h-11 px-2 underline underline-offset-4">Select all {shown.length}</button>
                    <button disabled={picked.length === 0} onClick={() => tryAct(bulkMarkKnown, picked)} className="min-h-11 px-2 underline underline-offset-4 disabled:opacity-50">I know these</button>
                    <button disabled={picked.length === 0} onClick={() => tryAct(bulkResetSchedule, picked)} className="min-h-11 px-2 underline underline-offset-4 disabled:opacity-50">Learn again</button>
                    {picked.length > 0 && <ConfirmButton className="min-h-11 px-2 underline underline-offset-4" label="Remove" question={`Remove ${picked.length}?`} confirm="Remove" onConfirm={() => act(bulkDeleteVocab, picked)} />}
                </div>
            )}

            {shown.length === 0 ? (
                <p className="py-10 text-center text-retro-muted">No words match. <button onClick={() => { setSearch(''); setGroup('all') }} className="link">Show all words</button></p>
            ) : (
                <ul className="divide-y divide-retro-line border-t border-retro-line">
                    {shown.slice(0, limit).map((w) => {
                        const isOpen = openId === w.id && !selected
                        const isPicked = !!selected?.has(w.id)
                        return (
                            <li key={w.id}>
                                <button
                                    aria-expanded={selected ? undefined : isOpen}
                                    aria-pressed={selected ? isPicked : undefined}
                                    onClick={() => {
                                        if (!selected) return setOpenId(isOpen ? null : w.id)
                                        const next = new Set(selected)
                                        if (!next.delete(w.id)) next.add(w.id)
                                        setSelected(next)
                                    }}
                                    className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-3 text-left hover:text-retro-primary sm:grid-cols-[9rem_minmax(0,1fr)_auto] ${isPicked ? 'bg-retro-paper shadow-[-0.75rem_0_0_var(--color-retro-paper),0.75rem_0_0_var(--color-retro-paper)]' : ''}`}
                                >
                                    <span lang={language} className="font-serif text-2xl">{w.word}</span>
                                    <span className={`col-start-1 row-start-2 min-w-0 sm:col-start-2 sm:row-start-1 ${isOpen ? '' : 'truncate'}`}>
                                        {w.pinyin && <span className="mr-3 text-retro-accent">{w.pinyin}</span>}
                                        <span className="text-retro-muted">{w.definition ?? 'No meaning saved yet'}</span>
                                    </span>
                                    <span className="col-start-2 row-span-2 row-start-1 sm:col-start-3"><Strength word={w} /></span>
                                </button>
                                {isOpen && (
                                    <div className="space-y-3 pb-5">
                                        {w.first_sentence && (
                                            <p className="flex items-center gap-1 font-serif text-xl">
                                                <span lang={language}>{w.first_sentence}</span>
                                                {speech.supported && <button onClick={() => speech.speak(w.first_sentence!)} aria-label="Hear the sentence" className="grid size-11 shrink-0 place-items-center rounded-full text-retro-primary hover:bg-retro-paper"><Volume2 size={20} /></button>}
                                            </p>
                                        )}
                                        <p className="text-retro-muted">
                                            {w.known_at
                                                ? `Known since ${new Date(w.known_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}`
                                                : `${CLEAN_READS_TO_KNOW - Math.min(w.clean_reads, CLEAN_READS_TO_KNOW - 1)} more ${CLEAN_READS_TO_KNOW - Math.min(w.clean_reads, CLEAN_READS_TO_KNOW - 1) === 1 ? 'episode' : 'episodes'} without looking it up and you know it`}
                                            {groupOf(w) === 'learning' && `. ${nextPractice(w.next_review)}`}
                                            {w.taps > 1 && `. Looked up ${w.taps} times`}.
                                        </p>
                                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                                            {w.known_at
                                                ? <button onClick={() => tryAct(bulkResetSchedule, [w.id])} className="link min-h-11">Learn it again</button>
                                                : <button onClick={() => tryAct(bulkMarkKnown, [w.id])} className="link min-h-11">I know this one</button>}
                                            <ConfirmButton label="Remove" question="Remove this word?" confirm="Remove" onConfirm={() => act(bulkDeleteVocab, [w.id])} />
                                        </div>
                                    </div>
                                )}
                            </li>
                        )
                    })}
                </ul>
            )}
            {shown.length > limit && <button onClick={() => setLimit(limit + PAGE)} className="btn btn-quiet mx-auto flex">Show {Math.min(PAGE, shown.length - limit)} more</button>}
        </div>
    )
}

// Three marks: one for each episode read without looking the word up.
function Strength({ word }: { word: Word }) {
    if (word.known_at) return <span className="rounded-[4px] bg-[#b3182a] px-2 py-0.5 text-sm font-semibold text-white">Known</span>
    const n = Math.min(word.clean_reads, CLEAN_READS_TO_KNOW - 1)
    return (
        <span className="flex gap-1.5">
            <span className="sr-only">{n} of {CLEAN_READS_TO_KNOW} episodes</span>
            {Array.from({ length: CLEAN_READS_TO_KNOW }, (_, i) => <span key={i} aria-hidden="true" className={`size-2.5 rounded-full ${i < n ? 'bg-retro-primary' : 'bg-retro-line'}`} />)}
        </span>
    )
}
