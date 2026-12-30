'use client'

import { useCallback, useEffect, useState } from 'react'

export type PrepareState = 'idle' | 'working' | 'ready' | 'complete' | 'error'
export type PrepareStage = 'planned' | 'drafted' | 'edited'

// Drives POST /api/series/[id]/prepare until the episode exists.
export function usePrepareEpisode(seriesId: string, number: number, enabled: boolean) {
    const [state, setState] = useState<PrepareState>('idle')
    const [stage, setStage] = useState<PrepareStage>('planned')
    const [storyId, setStoryId] = useState<string | null>(null)
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if (!enabled) return
        let cancelled = false
        ;(async () => {
            setState('working')
            while (!cancelled) {
                try {
                    const res = await fetch(`/api/series/${seriesId}/prepare`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ number }),
                    })
                    const data = await res.json()
                    if (cancelled) return
                    if (!res.ok) throw new Error(data.error)
                    if (data.stage) setStage(data.stage)
                    if (data.state === 'ready' || data.state === 'complete') {
                        setStoryId(data.storyId ?? null)
                        setState(data.state)
                        return
                    }
                    if (data.state === 'busy') await new Promise((r) => setTimeout(r, 3000))
                } catch (err) {
                    console.error(err)
                    if (!cancelled) setState('error')
                    return
                }
            }
        })()
        return () => {
            cancelled = true
        }
    }, [seriesId, number, enabled, attempt])

    const retry = useCallback(() => setAttempt((n) => n + 1), [])
    return { state, stage, storyId, retry }
}
