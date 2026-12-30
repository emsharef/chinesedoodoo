'use client'

import { useEffect, useRef, useState } from 'react'
import { localDay } from '@/lib/progress'

// Single-series charts in the app's primary colour; text stays in text colours.
const LINE = 'var(--color-retro-primary)'
const SURFACE = 'var(--color-retro-bg)'
const GRID = 'var(--color-retro-line)'
const H = 220
const PAD = { top: 16, right: 52, bottom: 28, left: 46 }

function useWidth() {
    const ref = useRef<HTMLDivElement>(null)
    const [width, setWidth] = useState(0)
    useEffect(() => {
        const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
        ro.observe(ref.current!)
        return () => ro.disconnect()
    }, [])
    return { ref, width }
}

function niceTicks(max: number): number[] {
    const rough = max / 4 || 1
    const pow = 10 ** Math.floor(Math.log10(rough))
    const step = Math.max(1, [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= rough)!)
    const ticks = []
    for (let v = 0; v < max + step; v += step) ticks.push(v)
    return ticks
}

const dayMs = (day: string) => new Date(`${day}T00:00:00`).getTime()
const shortDate = (ms: number) => new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function GrowthChart({ points }: { points: { day: string; total: number }[] }) {
    const { ref, width } = useWidth()
    const [hover, setHover] = useState<number | null>(null)

    // Carry the line to today, and start it at zero the day before the first word.
    const today = localDay(new Date())
    const last = points[points.length - 1]
    const all = [
        { ms: dayMs(points[0].day) - 86_400_000, total: 0 },
        ...points.map((p) => ({ ms: dayMs(p.day), total: p.total })),
        ...(last.day < today ? [{ ms: dayMs(today), total: last.total }] : []),
    ]
    const ticks = niceTicks(last.total)
    const top = ticks[ticks.length - 1]
    const x = (ms: number) => PAD.left + ((ms - all[0].ms) / (all[all.length - 1].ms - all[0].ms)) * (width - PAD.left - PAD.right)
    const y = (v: number) => PAD.top + (1 - v / top) * (H - PAD.top - PAD.bottom)
    // Totals hold steady between days, so draw steps rather than slopes.
    const line = all.map((p, i) => (i === 0 ? `M${x(p.ms)},${y(p.total)}` : `H${x(p.ms)}V${y(p.total)}`)).join('')
    const end = all[all.length - 1]
    const at = hover === null ? null : all[hover]

    function nearest(clientX: number, box: DOMRect) {
        const px = clientX - box.left
        let best = 0
        all.forEach((p, i) => { if (Math.abs(x(p.ms) - px) < Math.abs(x(all[best].ms) - px)) best = i })
        setHover(best)
    }

    return (
        <div>
            <div ref={ref} className="relative" style={{ height: H }}>
                {width > 0 && (
                    <svg
                        width={width} height={H} role="img" tabIndex={0}
                        aria-label={`Words known, rising to ${last.total}. Use the arrow keys to step through days.`}
                        onPointerMove={(e) => nearest(e.clientX, e.currentTarget.getBoundingClientRect())}
                        onPointerLeave={() => setHover(null)}
                        onBlur={() => setHover(null)}
                        onKeyDown={(e) => {
                            if (e.key === 'ArrowRight') setHover((h) => Math.min(all.length - 1, (h ?? -1) + 1))
                            if (e.key === 'ArrowLeft') setHover((h) => Math.max(0, (h ?? all.length) - 1))
                        }}
                    >
                        {ticks.map((t) => (
                            <g key={t}>
                                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={GRID} />
                                <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-retro-muted text-xs tabular-nums">{t.toLocaleString()}</text>
                            </g>
                        ))}
                        <path d={`${line}V${y(0)}H${x(all[0].ms)}Z`} fill={LINE} opacity={0.1} />
                        <path d={line} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
                        <circle cx={x(end.ms)} cy={y(end.total)} r={5} fill={LINE} stroke={SURFACE} strokeWidth={2} />
                        <text x={x(end.ms) + 10} y={y(end.total) + 5} className="fill-retro-text font-semibold text-sm">{end.total.toLocaleString()}</text>
                        <text x={PAD.left} y={H - 6} className="fill-retro-muted text-xs">{shortDate(all[0].ms)}</text>
                        <text x={width - PAD.right} y={H - 6} textAnchor="end" className="fill-retro-muted text-xs">Today</text>
                        {at && (
                            <g pointerEvents="none">
                                <line x1={x(at.ms)} x2={x(at.ms)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--color-retro-text)" opacity={0.4} />
                                <circle cx={x(at.ms)} cy={y(at.total)} r={5} fill={LINE} stroke={SURFACE} strokeWidth={2} />
                            </g>
                        )}
                    </svg>
                )}
                {at && <Tip left={x(at.ms)} width={width}><strong>{at.total.toLocaleString()}</strong> words, {shortDate(at.ms)}</Tip>}
            </div>
            <Table head={['Date', 'Words known']} rows={points.map((p) => [shortDate(dayMs(p.day)), p.total.toLocaleString()])} />
        </div>
    )
}

export function UnderstandingChart({ episodes }: { episodes: { label: string; percent: number }[] }) {
    const { ref, width } = useWidth()
    const [hover, setHover] = useState<number | null>(null)
    const shown = episodes.slice(-30)
    // Bars must start at zero, so understanding is drawn as a dot plot on a 50-100 scale.
    const low = Math.min(50, Math.floor(Math.min(...shown.map((e) => e.percent)) / 10) * 10)
    const slot = (width - PAD.left - PAD.right) / shown.length
    const x = (i: number) => PAD.left + slot * (i + 0.5)
    const y = (v: number) => PAD.top + (1 - (v - low) / (100 - low)) * (H - PAD.top - PAD.bottom)
    const ticks = [low, Math.round((low + 100) / 2), 100]
    const last = shown.length - 1

    return (
        <div>
            <div ref={ref} className="relative" style={{ height: H }}>
                {width > 0 && (
                    <svg width={width} height={H} role="img" aria-label={`Understanding for the last ${shown.length} episodes, most recently ${shown[last].percent}%`} onPointerLeave={() => setHover(null)}>
                        {ticks.map((t) => (
                            <g key={t}>
                                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={GRID} />
                                <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-retro-muted text-xs tabular-nums">{t}%</text>
                            </g>
                        ))}
                        <polyline points={shown.map((e, i) => `${x(i)},${y(e.percent)}`).join(' ')} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
                        {shown.map((e, i) => (
                            <g key={i} tabIndex={0} aria-label={`${e.label}: ${e.percent}%`} onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
                                <rect x={x(i) - slot / 2} y={0} width={slot} height={H - PAD.bottom} fill="transparent" />
                                <circle cx={x(i)} cy={y(e.percent)} r={hover === i ? 6 : 5} fill={LINE} stroke={SURFACE} strokeWidth={2} />
                            </g>
                        ))}
                        <text x={x(last) + 11} y={y(shown[last].percent) + 5} className="fill-retro-text font-semibold text-sm">{shown[last].percent}%</text>
                        <text x={PAD.left} y={H - 6} className="fill-retro-muted text-xs">{shown.length > 1 ? 'Oldest' : ''}</text>
                        <text x={width - PAD.right} y={H - 6} textAnchor="end" className="fill-retro-muted text-xs">Latest</text>
                    </svg>
                )}
                {hover !== null && <Tip left={x(hover)} width={width}><strong>{shown[hover].percent}%</strong> {shown[hover].label}</Tip>}
            </div>
            <Table head={['Episode', 'Understood']} rows={episodes.map((e) => [e.label, `${e.percent}%`])} />
        </div>
    )
}

function Tip({ left, width, children }: { left: number; width: number; children: React.ReactNode }) {
    const half = 110
    return (
        <div
            className="absolute top-0 -translate-x-1/2 w-max max-w-[220px] rounded-lg bg-retro-paper text-retro-text text-sm px-3 py-1.5 shadow-lg pointer-events-none"
            style={{ left: Math.max(half, Math.min(width - half, left)) }}
        >
            {children}
        </div>
    )
}

function Table({ head, rows }: { head: [string, string]; rows: string[][] }) {
    return (
        <details className="mt-2 text-retro-muted">
            <summary className="cursor-pointer text-sm py-1">Show as a table</summary>
            <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-sm">
                    <thead><tr>{head.map((h) => <th key={h} className="text-left font-medium py-1.5">{h}</th>)}</tr></thead>
                    <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-retro-line">{r.map((c, j) => <td key={j} className="py-1.5 tabular-nums">{c}</td>)}</tr>)}</tbody>
                </table>
            </div>
        </details>
    )
}
