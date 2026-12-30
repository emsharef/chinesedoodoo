'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Square, Volume2, X } from 'lucide-react'
import { finishEpisode, recordTap, type EpisodeResult } from '@/app/actions/episode'
import { lookupWord } from '@/app/actions/lookup'
import { updateFontSize } from '@/app/settings/actions'
import { usePrepareEpisode } from '@/lib/hooks/use-prepare-episode'
import { useSpeech } from '@/lib/hooks/use-speech'
import { useStored } from '@/lib/hooks/use-stored'
import { vocabForm } from '@/lib/gloss'
import { milestone } from '@/lib/progress'
import { romanizeKorean } from '@/lib/romanize'
import type { Motif } from '@/lib/covers'
import PrepareSteps, { PrepareError } from '@/components/PrepareSteps'
import Segmented from '@/components/Segmented'
import SeriesCover from '@/components/SeriesCover'
import ThemePicker from '@/components/ThemePicker'
import type { Annotation } from '@/lib/story-engine'

interface Props {
    storyId: string
    seriesId: string
    seriesTitle: string
    cover: Motif
    title: string
    number: number
    total: number
    language: string
    fontSize: string
    annotation: Annotation
    known: string[] // words in this episode the reader already knows
    recap: string | null // of the previous episode
    isRead: boolean
    initialTapped: string[]
    nextTeaser: string | null
}

type Readings = 'off' | 'new' | 'all'

const SIZES: Record<string, string> = { small: 'text-lg', medium: 'text-[1.4rem]', large: 'text-[1.65rem]', xl: 'text-[2rem]' }
const OPENING = /^["'“‘「『（(«¿¡„]+$/
const isWord = (t: string) => /\p{L}/u.test(t)

export default function EpisodeReader(p: Props) {
    const lines = p.annotation.lines
    const [readings, setReadings] = useStored<Readings>('readings', 'new')
    const [size, setSize] = useState(p.fontSize)
    const [open, setOpen] = useState<{ line: number; index: number } | null>(null)
    const [translate, setTranslate] = useState(false)
    const [tapped, setTapped] = useState(() => new Set(p.initialTapped))
    const [looked, setLooked] = useState<Record<string, string>>({})
    const [reached, setReached] = useState(p.isRead ? lines.length : 0) // lines scrolled past
    const [result, setResult] = useState<EpisodeResult | null>(null)
    const [finishing, setFinishing] = useState<'no' | 'busy' | 'failed'>('no')
    const pending = useRef<Promise<unknown>[]>([])
    const story = useRef<HTMLDivElement>(null)
    const sheet = useRef<HTMLElement>(null)
    const tappedEl = useRef<HTMLElement | null>(null)
    const speech = useSpeech(p.language)
    const known = new Set(p.known)

    const hasReadings = p.language.startsWith('zh') || p.language === 'ja' || p.language === 'ko'
    const readingOf = (word: string, own?: string) => (p.language === 'ko' ? romanizeKorean(word) : own ?? p.annotation.gloss[word]?.r)
    // Kana already spells itself out.
    const showReading = (word: string) =>
        hasReadings && (p.language !== 'ja' || /\p{Script=Han}/u.test(word)) && (readings === 'all' || (readings === 'new' && !p.annotation.gloss[word]?.name && !known.has(vocabForm(p.annotation.gloss, word))))

    // Start writing the next episode while this one is being read.
    const halfway = reached >= lines.length / 2
    const prep = usePrepareEpisode(p.seriesId, p.number + 1, (halfway || !!result) && p.number < p.total)

    // Come back to the line you left, and remember how far you get.
    const placeKey = `place:${p.storyId}`
    useEffect(() => {
        if (p.isRead) return
        const paragraphs = story.current!.children
        const saved = Number(localStorage.getItem(placeKey))
        if (saved > 2 && paragraphs[saved]) paragraphs[saved].scrollIntoView({ block: 'center' })
        let frame = 0
        const onScroll = () => {
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(() => {
                const passed = Array.from(paragraphs).filter((el) => el.getBoundingClientRect().bottom < window.innerHeight * 0.75).length
                setReached((r) => Math.max(r, passed))
                localStorage.setItem(placeKey, String(Math.max(0, passed - 1)))
            })
        }
        onScroll()
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('scroll', onScroll)
        }
    }, [placeKey, p.isRead])

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    // Keep the tapped word visible above the definition panel.
    useEffect(() => {
        if (!open || !sheet.current || !tappedEl.current) return
        const hidden = tappedEl.current.getBoundingClientRect().bottom + 24 - sheet.current.getBoundingClientRect().top
        if (hidden > 0) window.scrollBy({ top: hidden, behavior: 'smooth' })
    }, [open, translate])

    // Follow along while listening.
    useEffect(() => {
        if (speech.line !== null) story.current?.children[speech.line]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }, [speech.line])

    function toggleListen() {
        if (speech.line !== null) return speech.stop()
        const first = Array.from(story.current!.children).findIndex((el) => el.getBoundingClientRect().top > 60)
        speech.readFrom(lines.map((l) => l.tokens.map(([t]) => t).join('')), Math.max(0, first))
    }

    function tap(line: number, index: number, word: string) {
        speech.stop()
        setOpen({ line, index })
        setTranslate(false)
        if (!p.annotation.gloss[word]?.m && !looked[word]) {
            lookupWord(word, p.language)
                .then((r) => setLooked((l) => ({ ...l, [word]: r.english })))
                .catch(() => setLooked((l) => ({ ...l, [word]: 'No definition found' })))
        }
        const form = vocabForm(p.annotation.gloss, word)
        if (tapped.has(form) || p.annotation.gloss[word]?.name) return
        setTapped((s) => new Set(s).add(form))
        if (!p.isRead && !result) pending.current.push(recordTap(p.storyId, word).catch((err) => console.error('Tap not saved', err)))
    }

    async function finish() {
        setFinishing('busy')
        setOpen(null)
        speech.stop()
        try {
            await Promise.all(pending.current) // every tap must land before we count
            setResult(await finishEpisode(p.storyId))
            localStorage.removeItem(placeKey)
        } catch (err) {
            console.error(err)
            setFinishing('failed')
        }
    }

    const current = open && lines[open.line]
    const [word, ownReading] = (open && current?.tokens[open.index]) || ['']

    return (
        <>
            <header className="sticky top-0 z-30 bg-retro-bg">
                <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-2 sm:px-4">
                    <Link href={`/series/${p.seriesId}`} aria-label={`Back to ${p.seriesTitle}`} className="grid size-11 shrink-0 place-items-center rounded-full text-retro-muted hover:text-retro-text"><ArrowLeft size={21} /></Link>
                    <p className="min-w-0 flex-1 truncate text-retro-muted">{p.seriesTitle}<span className="max-sm:hidden">, episode {p.number}</span></p>
                    {speech.supported && (
                        <button onClick={toggleListen} aria-pressed={speech.line !== null} className="flex min-h-11 items-center gap-2 rounded-full px-3 text-retro-muted hover:text-retro-text aria-pressed:text-retro-primary">
                            {speech.line !== null ? <><Square size={16} fill="currentColor" /> Stop</> : <><Volume2 size={20} /> Listen</>}
                        </button>
                    )}
                    <button popoverTarget="reader-look" aria-label="Text and colours" className="grid size-11 shrink-0 place-items-center rounded-full font-serif text-xl text-retro-muted hover:text-retro-text">Aa</button>
                </div>
                <div role="progressbar" aria-label="Read so far" aria-valuenow={Math.round((reached / lines.length) * 100)} className="h-0.5 bg-retro-line">
                    <div className="h-full bg-retro-primary transition-[width] duration-300" style={{ width: `${(reached / lines.length) * 100}%` }} />
                </div>
            </header>

            <div id="reader-look" popover="auto" className="fixed inset-auto top-16 right-3 m-0 w-[min(22rem,calc(100vw-1.5rem))] space-y-5 rounded-2xl border border-retro-line bg-retro-bg p-5 text-retro-text shadow-2xl sm:right-[max(0.75rem,calc(50vw-24rem))]">
                {hasReadings && (
                    <Segmented<Readings>
                        label={p.language.startsWith('zh') ? 'Pinyin' : 'Readings'}
                        value={readings}
                        onChange={setReadings}
                        options={[{ value: 'off', label: 'Off' }, { value: 'new', label: 'New only' }, { value: 'all', label: 'All' }]}
                    />
                )}
                <Segmented
                    label="Text size"
                    value={size}
                    onChange={(next) => { setSize(next); updateFontSize(next).catch(console.error) }}
                    options={[['small', 'Small', 'text-sm'], ['medium', 'Medium', 'text-base'], ['large', 'Large', 'text-xl'], ['xl', 'Extra large', 'text-2xl']].map(([value, name, cls]) => ({ value, name, label: <span className={`font-serif ${cls}`}>A</span> }))}
                />
                <ThemePicker />
            </div>

            <article className="mx-auto max-w-2xl px-5 pt-6 pb-64">
                <div className="mb-10 flex items-end gap-5">
                    <SeriesCover motif={p.cover} className="w-20 shrink-0 sm:w-24" />
                    <div>
                        <p className="text-retro-muted">Episode {p.number} of {p.total}</p>
                        <h1 lang={p.language} className="text-3xl leading-tight sm:text-4xl">{p.title}</h1>
                    </div>
                </div>
                {p.recap && <p className="mb-8 text-retro-muted">Previously: {p.recap}</p>}
                {p.number === 1 && !p.isRead && <p className="mb-8 text-retro-muted">Tap any word you’re not sure of. Words you read past without help count as known after three episodes.</p>}

                <div ref={story} lang={p.language} className={`font-serif ${SIZES[size] ?? SIZES.medium} ${hasReadings && readings !== 'off' ? 'leading-[2.5]' : 'leading-[1.9]'}`}>
                    {lines.map((line, l) => (
                        <p key={l} className={`-mx-3 mb-3 rounded-lg px-3 transition-colors ${speech.line === l ? 'bg-retro-paper' : ''}`}>
                            {groupTokens(line.tokens).map((group, g) => (
                                <Fragment key={g}>
                                    {group.space && ' '}
                                    <span className="whitespace-nowrap">
                                        {group.parts.map(({ text, reading, index }) => {
                                            if (!isWord(text)) return <Fragment key={index}>{text}</Fragment>
                                            const r = showReading(text) ? readingOf(text, reading) : undefined
                                            const isOpen = open?.line === l && open.index === index
                                            return (
                                                <button
                                                    key={index}
                                                    onClick={(e) => {
                                                        tappedEl.current = e.currentTarget
                                                        tap(l, index, text)
                                                    }}
                                                    className={`rounded font-[inherit] ${isOpen ? 'bg-retro-primary text-retro-bg' : 'hover:text-retro-primary'} ${tapped.has(vocabForm(p.annotation.gloss, text)) ? 'underline decoration-retro-primary decoration-2 underline-offset-[6px]' : ''}`}
                                                >
                                                    {r ? <ruby>{text}<rt className={`px-px font-sans text-[0.72rem] tracking-tight ${isOpen ? '' : 'text-retro-muted'}`}>{r}</rt></ruby> : text}
                                                </button>
                                            )
                                        })}
                                    </span>
                                </Fragment>
                            ))}
                        </p>
                    ))}
                </div>

                <div className="mt-12">
                    {result ? (
                        <Finished result={result} {...p} prep={prep} />
                    ) : p.isRead ? (
                        <NextUp {...p} prep={prep} />
                    ) : (
                        <>
                            <button onClick={finish} disabled={finishing === 'busy'} className="btn btn-main w-full sm:w-auto">{finishing === 'busy' ? 'Counting your words…' : 'Finish episode'}</button>
                            {finishing === 'failed' && <p role="alert" className="mt-3 text-retro-primary">That didn’t save. Check your connection and try again.</p>}
                        </>
                    )}
                </div>
            </article>

            {open && word && (
                <aside ref={sheet} aria-live="polite" className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-retro-primary bg-retro-bg pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_#0003]">
                    <div className="relative mx-auto max-w-2xl px-5 py-4 pr-14">
                        <button onClick={() => setOpen(null)} aria-label="Close" className="absolute top-2 right-2 grid size-11 place-items-center rounded-full text-retro-muted hover:text-retro-text"><X size={20} /></button>
                        <div className="flex flex-wrap items-center gap-x-3">
                            <strong lang={p.language} className="font-serif text-3xl font-semibold">{word}</strong>
                            {hasReadings && <span className="text-lg text-retro-accent">{readingOf(word, ownReading)}</span>}
                            {speech.supported && <button onClick={() => speech.speak(word)} aria-label={`Hear ${word}`} className="grid size-11 place-items-center rounded-full text-retro-primary hover:bg-retro-paper"><Volume2 size={20} /></button>}
                        </div>
                        <p className="text-lg">{p.annotation.gloss[word]?.m ?? looked[word] ?? 'Looking it up…'}</p>
                        {current?.translation && (translate ? (
                            <p className="mt-2 text-retro-muted">{current.translation}</p>
                        ) : (
                            <button onClick={() => setTranslate(true)} className="link min-h-11">Translate this line</button>
                        ))}
                    </div>
                </aside>
            )}
        </>
    )
}

type Prep = ReturnType<typeof usePrepareEpisode>

function Finished({ result, ...p }: Props & { result: EpisodeResult; prep: Prep }) {
    const { newlyKnown, newCharacters, tapped } = result
    const passed = milestone(result.knownTotal - newlyKnown.length).next
    return (
        <section className="space-y-10 border-t border-retro-line pt-8">
            <div>
                <h2 className="text-3xl sm:text-4xl">You understood {Math.round(result.understood * 100)}%</h2>
                <p className="mt-1 text-retro-muted">
                    {tapped.length === 0 ? `All ${result.uniqueWords} different words, without help.` : `${result.uniqueWords - tapped.length} of ${result.uniqueWords} different words without help.`}
                </p>
            </div>
            {newlyKnown.length > 0 && (
                <div>
                    <h3 className="text-xl">
                        {result.knownTotal >= passed ? `You now know more than ${passed.toLocaleString()} words` : `${newlyKnown.length} more ${newlyKnown.length === 1 ? 'word' : 'words'} known`}
                    </h3>
                    <p className="mb-4 text-retro-muted">
                        You’ve read past {newlyKnown.length === 1 ? 'it' : 'each of these'} in three episodes. That makes {result.knownTotal.toLocaleString()} words
                        {newCharacters.length > 0 && `, and ${newCharacters.length} new ${newCharacters.length === 1 ? 'character' : 'characters'}`}.
                    </p>
                    <ul lang={p.language} className="flex flex-wrap gap-2">
                        {newlyKnown.map((w, i) => (
                            <li key={w} className="stamp rounded-[4px] bg-[#b3182a] px-3 py-1 font-serif text-xl text-white" style={{ animationDelay: `${Math.min(i, 20) * 60}ms` }}>{w}</li>
                        ))}
                    </ul>
                </div>
            )}
            {tapped.length > 0 && (
                <div>
                    <h3 className="text-xl">You’ll meet these again</h3>
                    <ul className="mt-2 divide-y divide-retro-line">
                        {tapped.map((t) => (
                            <li key={t.word} className="flex flex-wrap items-baseline gap-x-3 py-2.5">
                                <span lang={p.language} className="font-serif text-xl">{t.word}</span>
                                <span className="text-retro-accent">{t.reading}</span>
                                <span className="text-retro-muted">{t.meaning}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <NextUp {...p} />
        </section>
    )
}

function NextUp(p: Props & { prep: Prep }) {
    if (p.number >= p.total) {
        return (
            <div className="space-y-4">
                <p className="font-serif text-2xl">The end.</p>
                <Link href="/series/new" className="btn btn-main">Choose your next story</Link>
            </div>
        )
    }
    return (
        <div className="space-y-4 rounded-2xl bg-retro-paper p-6">
            <h3 className="text-xl">Next: episode {p.number + 1}</h3>
            <p className="font-serif text-lg">{p.nextTeaser}</p>
            {p.prep.storyId ? (
                <Link href={`/story/${p.prep.storyId}`} className="btn btn-main w-full sm:w-auto">Keep reading</Link>
            ) : p.prep.state === 'error' ? (
                <PrepareError onRetry={p.prep.retry} />
            ) : (
                <PrepareSteps stage={p.prep.stage} number={p.number + 1} />
            )}
        </div>
    )
}

// Keep punctuation on the same line as the word it belongs to.
function groupTokens(tokens: [string, string?][]) {
    const groups: { space: boolean; parts: { text: string; reading?: string; index: number }[] }[] = []
    let space = false
    let glueNext = false
    tokens.forEach(([text, reading], index) => {
        if (/^\s+$/.test(text)) {
            space = true
            glueNext = false
            return
        }
        const part = { text, reading, index }
        const opening = OPENING.test(text)
        const last = groups.at(-1)
        if (last && !space && (glueNext || (!isWord(text) && !opening))) last.parts.push(part)
        else groups.push({ space, parts: [part] })
        space = false
        glueNext = opening
    })
    return groups
}
