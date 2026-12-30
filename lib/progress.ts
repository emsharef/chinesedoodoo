// Pure progression rules. No imports, so it runs in the browser, on the server
// and under `npm test`. The SQL functions in
// supabase/migrations/20261229180000_series_and_progress.sql apply CLEAN_READS_TO_KNOW.

export const CLEAN_READS_TO_KNOW = 3
// A flashcard counts as known once FSRS expects you to hold it for three weeks.
export const KNOWN_STABILITY_DAYS = 21

export interface WordEvidence {
    word: string
    known_at: string | null
    clean_reads: number
    taps: number
    status: string
}

const HAN = /\p{Script=Han}/u

export function hanCharacters(text: string): string[] {
    return Array.from(new Set(Array.from(text).filter((c) => HAN.test(c))))
}

// You know a character from the moment you know any word containing it.
export function knownCharacters(words: Pick<WordEvidence, 'word' | 'known_at'>[]): Map<string, string> {
    const out = new Map<string, string>()
    for (const w of words) {
        if (!w.known_at) continue
        for (const c of hanCharacters(w.word)) {
            const prev = out.get(c)
            if (!prev || w.known_at < prev) out.set(c, w.known_at)
        }
    }
    return out
}

// Running total by local day: [{day: '2026-05-01', total: 12}, …], days with a change only.
export function cumulativeByDay(dates: string[]): { day: string; total: number }[] {
    const perDay = new Map<string, number>()
    for (const iso of dates) {
        const day = localDay(new Date(iso))
        perDay.set(day, (perDay.get(day) ?? 0) + 1)
    }
    let total = 0
    return Array.from(perDay.keys())
        .sort()
        .map((day) => ({ day, total: (total += perDay.get(day)!) }))
}

export function localDay(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const MILESTONES = [25, 50, 100, 150, 250, 400, 600, 800, 1000, 1500, 2000, 2500, 3000, 4000, 5000]

export function milestone(count: number): { previous: number; next: number } {
    const next = MILESTONES.find((m) => m > count) ?? (Math.floor(count / 1000) + 1) * 1000
    const previous = [...MILESTONES].reverse().find((m) => m <= count) ?? 0
    return { previous: count >= 5000 ? next - 1000 : previous, next }
}

// Share of an episode's distinct words read without help, 0..1.
export function understood(tapped: number, unique: number): number {
    return unique > 0 ? Math.max(0, 1 - tapped / unique) : 1
}

// Nudge the reading level after an episode. Extensive reading works best when
// roughly 95-98% of words are familiar, so aim for that band and move slowly.
export function nextLevel(level: number, tapped: number, unique: number): number {
    const u = understood(tapped, unique)
    const step = u >= 0.98 ? 0.2 : u >= 0.95 ? 0.1 : u >= 0.9 ? 0 : u >= 0.82 ? -0.15 : -0.3
    return Math.round(Math.max(1, Math.min(6, level + step)) * 100) / 100
}
