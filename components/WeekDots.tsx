'use client'

import { useSyncExternalStore } from 'react'
import { localDay } from '@/lib/progress'

const noop = () => () => {}

// The last seven days, with the ones you read on filled in.
export default function WeekDots({ reads }: { reads: string[] }) {
    // Days depend on the reader's time zone, so this is drawn in the browser.
    const today = useSyncExternalStore(noop, () => localDay(new Date()), () => '')
    const read = new Set(reads.map((r) => localDay(new Date(r))))
    const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(`${today || '2026-01-07'}T12:00:00`)
        d.setDate(d.getDate() - 6 + i)
        return { key: localDay(d), letter: d.toLocaleDateString('en', { weekday: 'narrow' }) }
    })
    const count = days.filter((d) => read.has(d.key)).length
    return (
        <div className={today ? '' : 'invisible'}>
            <p><strong className="font-serif text-2xl font-semibold">{count}</strong> {count === 1 ? 'day' : 'days'} of reading this week</p>
            <div className="mt-2 flex gap-2" aria-hidden="true">
                {days.map((d) => (
                    <span key={d.key} className={`grid size-7 place-items-center rounded-full text-xs ${read.has(d.key) ? 'bg-retro-primary font-semibold text-retro-bg' : d.key === today ? 'ring-2 ring-inset ring-retro-line' : 'bg-retro-paper text-retro-muted'}`}>{d.letter}</span>
                ))}
            </div>
        </div>
    )
}
