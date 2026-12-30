'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Volume2 } from 'lucide-react'
import { findExampleSentence, submitReview } from './actions'
import { lookupWord } from '@/app/actions/lookup'
import { useSpeech } from '@/lib/hooks/use-speech'

export interface Card {
    id: string
    word: string
    pinyin: string | null
    definition: string | null
    first_sentence: string | null
}

const RATINGS = [
    { value: 1, label: 'Forgot', key: '1' },
    { value: 2, label: 'Hard', key: '2' },
    { value: 3, label: 'Got it', key: '3' },
    { value: 4, label: 'Easy', key: '4' },
]

export default function Practice({ language, cards }: { language: string; cards: Card[] }) {
    const [queue, setQueue] = useState(cards)
    const [extra, setExtra] = useState<Record<string, Partial<Card>>>({}) // details old words are missing
    const [shown, setShown] = useState(false)
    const [forgot, setForgot] = useState<Set<string>>(new Set())
    const [failed, setFailed] = useState(false)
    const [saving, setSaving] = useState(false)
    const speech = useSpeech(language)

    const card = queue[0] ? { ...queue[0], ...extra[queue[0].id] } : null
    const done = cards.length - new Set(queue.map((c) => c.id)).size

    // Fill in what older words never had saved.
    const head = queue[0]
    useEffect(() => {
        if (!head) return
        let current = true
        const add = (part: Partial<Card>) => current && setExtra((e) => ({ ...e, [head.id]: { ...e[head.id], ...part } }))
        if (!head.definition || !head.pinyin) lookupWord(head.word, language).then((d) => add({ pinyin: d.pinyin ?? null, definition: d.english })).catch(() => add({ definition: 'No definition found' }))
        if (!head.first_sentence) findExampleSentence(head.word, language).then((s) => add({ first_sentence: s })).catch(() => {})
        return () => { current = false }
    }, [head, language])

    const rate = useCallback(
        async (rating: number) => {
            if (!head || saving) return
            setSaving(true)
            setFailed(false)
            try {
                await submitReview(head.id, rating)
                setShown(false)
                // A forgotten word comes round again before the session ends.
                setQueue((q) => (rating === 1 ? [...q.slice(1), q[0]] : q.slice(1)))
                if (rating === 1) setForgot((f) => new Set(f).add(head.word))
            } catch (err) {
                console.error(err)
                setFailed(true)
            } finally {
                setSaving(false)
            }
        },
        [head, saving],
    )

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!head || e.metaKey || e.ctrlKey || e.altKey) return
            if (!shown && (e.key === ' ' || e.key === 'Enter')) {
                if ((e.target as HTMLElement).closest('a, button')) return
                e.preventDefault()
                setShown(true)
            } else if (shown) {
                const r = RATINGS.find((x) => x.key === e.key)
                if (r) rate(r.value)
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [head, shown, rate])

    if (!card) {
        return (
            <div className="page max-w-xl space-y-4 py-16 text-center sm:py-24">
                <h1 className="text-4xl">{cards.length > 0 ? 'That’s all for today' : 'Nothing to practise today'}</h1>
                <p className="text-lg text-retro-muted">
                    {cards.length > 0
                        ? `${cards.length} ${cards.length === 1 ? 'word' : 'words'} practised${forgot.size > 0 ? `, ${forgot.size} to see again soon` : ', and you remembered them all'}.`
                        : 'Words you look up while reading turn up here when it’s time to see them again.'}
                </p>
                {forgot.size > 0 && <p lang={language} className="font-serif text-2xl">{[...forgot].join('  ')}</p>}
                <Link href="/" className="btn btn-main">Back to your story</Link>
            </div>
        )
    }

    return (
        <div className="page flex min-h-[calc(100dvh-10rem)] max-w-xl flex-col gap-6 sm:min-h-[calc(100dvh-4rem)]">
            <div className="flex items-center gap-4 text-retro-muted">
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-retro-line" aria-hidden="true">
                    <span className="block h-full rounded-full bg-retro-primary transition-[width] duration-300" style={{ width: `${(done / cards.length) * 100}%` }} />
                </span>
                {cards.length - done} left
            </div>

            <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
                <h1 lang={language} className="text-6xl sm:text-7xl">{card.word}</h1>
                {card.first_sentence && (
                    <p lang={language} className="max-w-md font-serif text-xl leading-relaxed text-retro-muted">
                        {card.first_sentence.split(card.word).map((part, i) => <span key={i}>{i > 0 && <mark className="bg-transparent font-semibold text-retro-text underline decoration-retro-primary decoration-2 underline-offset-[6px]">{card.word}</mark>}{part}</span>)}
                    </p>
                )}
                <div className={shown ? 'space-y-2' : 'invisible space-y-2'} aria-live="polite">
                    {shown ? (
                        <>
                            <p className="flex items-center justify-center gap-1 text-2xl text-retro-accent">
                                {card.pinyin}
                                {speech.supported && <button onClick={() => speech.speak(card.first_sentence ?? card.word)} aria-label="Hear it" className="grid size-11 place-items-center rounded-full text-retro-primary hover:bg-retro-paper"><Volume2 size={22} /></button>}
                            </p>
                            <p className="text-2xl">{card.definition ?? 'Looking it up…'}</p>
                        </>
                    ) : <><p className="h-11" /><p className="h-8" /></>}
                </div>
            </div>

            {failed && <p role="alert" className="text-center text-retro-primary">That didn’t save. Check your connection and try again.</p>}
            {shown ? (
                <div className="grid grid-cols-4 gap-2">
                    {RATINGS.map((r) => (
                        <button key={r.value} onClick={() => rate(r.value)} disabled={saving} className={`btn min-h-14 px-2 ${r.value === 3 ? 'btn-main' : 'btn-quiet'}`}>{r.label}</button>
                    ))}
                </div>
            ) : (
                <button onClick={() => setShown(true)} className="btn btn-main min-h-14">Show meaning</button>
            )}
            <p className="hidden text-center text-sm text-retro-muted [@media(hover:hover)]:block">{shown ? 'Keys 1 to 4 work too' : 'Space works too'}</p>
        </div>
    )
}
