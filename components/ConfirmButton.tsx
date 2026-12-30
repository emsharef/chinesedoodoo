'use client'

import { useState, useTransition } from 'react'

// A destructive action that asks once, in place.
export default function ConfirmButton({ label, question, confirm, onConfirm, className = '' }: {
    label: React.ReactNode
    question: string
    confirm: string
    onConfirm: () => Promise<unknown>
    className?: string
}) {
    const [asking, setAsking] = useState(false)
    const [failed, setFailed] = useState(false)
    const [pending, start] = useTransition()

    if (!asking) {
        return <button type="button" onClick={() => setAsking(true)} className={className || 'min-h-11 text-retro-muted underline decoration-retro-line underline-offset-4 hover:text-retro-primary'}>{label}</button>
    }
    return (
        <div role="alertdialog" aria-label={question} className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span>{failed ? 'That didn’t work. Check your connection and try again.' : question}</span>
            <button
                type="button"
                autoFocus
                disabled={pending}
                onClick={() => start(async () => {
                    setFailed(false)
                    try {
                        await onConfirm()
                        setAsking(false)
                    } catch (err) {
                        console.error(err)
                        setFailed(true)
                    }
                })}
                className="btn btn-main min-h-11 px-5"
            >
                {pending ? 'Working…' : confirm}
            </button>
            <button type="button" onClick={() => { setAsking(false); setFailed(false) }} className="btn btn-quiet min-h-11 px-5">Cancel</button>
        </div>
    )
}
