'use client'

import { useId } from 'react'

// One choice from a few, applied straight away.
export default function Segmented<T extends string>({ label, options, value, onChange }: {
    label: string
    options: { value: T; label: React.ReactNode; name?: string }[]
    value: T
    onChange: (value: T) => void
}) {
    const group = useId()
    return (
        <fieldset className="min-w-0">
            <legend className="mb-2 font-semibold">{label}</legend>
            <div className="flex rounded-full bg-retro-paper p-1">
                {options.map((o) => (
                    <label key={o.value} className="flex flex-1 min-h-10 items-center justify-center rounded-full px-3 text-center text-retro-muted transition-colors has-checked:bg-retro-bg has-checked:text-retro-text has-checked:font-semibold has-checked:shadow-sm has-focus-visible:outline-3 has-focus-visible:outline-retro-primary">
                        <input type="radio" name={group} className="sr-only" checked={value === o.value} aria-label={o.name} onChange={() => onChange(o.value)} />
                        {o.label}
                    </label>
                ))}
            </div>
        </fieldset>
    )
}
