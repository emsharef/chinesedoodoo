'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import SeriesCover from '@/components/SeriesCover'
import type { Motif } from '@/lib/covers'

interface Choice {
    id: string
    cover: Motif
    title: string
    hook: string
    genre: string
}

interface Props {
    classics: Choice[]
    levels: { value: number; label: string }[]
    autoLabel: string
}

export default function SeriesPicker({ classics, levels, autoLabel }: Props) {
    const router = useRouter()
    const dialog = useRef<HTMLDialogElement>(null)
    const [choice, setChoice] = useState<Choice | null>(null) // null = the reader's own idea
    const [level, setLevel] = useState('auto')
    const [idea, setIdea] = useState('')
    const [planning, setPlanning] = useState(false)
    const [error, setError] = useState<string | null>(null)

    function open(next: Choice | null) {
        setChoice(next)
        setError(null)
        dialog.current?.showModal()
    }

    async function start() {
        setPlanning(true)
        setError(null)
        dialog.current?.close()
        try {
            const res = await fetch('/api/series', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...(choice ? { catalogId: choice.id } : { idea }), level: level === 'auto' ? undefined : Number(level) }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            router.push(`/series/${data.seriesId}`)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'The story could not be planned. Please try again.')
            setPlanning(false)
        }
    }

    if (planning) {
        return (
            <div role="status" className="mx-auto flex min-h-[75vh] max-w-sm flex-col items-center justify-center gap-6 px-6 text-center">
                <SeriesCover title={choice?.title} motif={choice?.cover ?? 'lantern'} className="w-48" />
                <h1 className="text-2xl">Planning your ten episodes</h1>
                <span className="h-1.5 w-full overflow-hidden rounded-full bg-retro-line"><span className="block h-full origin-left animate-[plan_75s_cubic-bezier(0.2,0.6,0.4,1)_forwards] rounded-full bg-retro-primary" /></span>
                <p className="text-retro-muted">This takes about a minute. Deciding who lies, who runs, and where each episode stops.</p>
            </div>
        )
    }

    return (
        <div className="page space-y-10">
            <h1 className="text-3xl sm:text-4xl">What do you want to read?</h1>
            {error && <p role="alert" className="rounded-lg bg-retro-paper p-4 text-retro-primary">{error}</p>}

            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-6">
                {classics.map((c) => (
                    <li key={c.id}>
                        <button onClick={() => open(c)} className="group block w-full text-left">
                            <SeriesCover title={c.title} motif={c.cover} className="transition-transform duration-200 group-hover:-translate-y-1" />
                            <span className="sr-only">{c.title}. </span>
                            <span className="mt-3 block leading-snug group-hover:text-retro-primary">{c.hook}</span>
                        </button>
                    </li>
                ))}
            </ul>

            <form onSubmit={(e) => { e.preventDefault(); if (idea.trim()) open(null) }} className="max-w-2xl space-y-3 border-t border-retro-line pt-8">
                <label htmlFor="idea" className="block font-serif text-2xl font-semibold">Or describe your own</label>
                <textarea id="idea" value={idea} onChange={(e) => setIdea(e.target.value)} rows={3} maxLength={1000} placeholder="A night-shift taxi driver keeps picking up the same passenger, who never remembers them." className="field py-3" />
                <button disabled={!idea.trim()} className="btn btn-main">Use this idea</button>
            </form>

            <dialog
                ref={dialog}
                aria-label={choice?.title ?? 'Your story'}
                onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
                className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-2xl bg-retro-bg p-0 text-retro-text shadow-2xl backdrop:bg-black/60 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none"
            >
                <div className="relative grid gap-5 p-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:p-8">
                    <button onClick={() => dialog.current?.close()} aria-label="Close" className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full text-retro-muted hover:text-retro-text"><X size={20} /></button>
                    <SeriesCover title={choice?.title} motif={choice?.cover ?? 'lantern'} className="w-32 sm:w-full" />
                    <div className="flex flex-col gap-4">
                        <div className="pr-8">
                            <h2 className="text-2xl">{choice?.title ?? 'Your story'}</h2>
                            {choice && <p className="text-retro-muted">{choice.genre}</p>}
                        </div>
                        <p className="font-serif text-lg leading-snug">{choice?.hook ?? idea}</p>
                        <label className="mt-auto block">
                            <span className="mb-1 block font-semibold">Level</span>
                            <select value={level} onChange={(e) => setLevel(e.target.value)} className="field">
                                <option value="auto">Match me (about {autoLabel})</option>
                                {levels.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                            </select>
                        </label>
                        <button onClick={start} className="btn btn-main">Start this story</button>
                    </div>
                </div>
            </dialog>
        </div>
    )
}
