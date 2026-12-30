import type { PrepareStage } from '@/lib/hooks/use-prepare-episode'

const STEPS: { after: PrepareStage; label: string }[] = [
    { after: 'planned', label: 'Writing the scene' },
    { after: 'drafted', label: 'Editing it' },
    { after: 'edited', label: 'Adding word help' },
]

export default function PrepareSteps({ stage, number }: { stage: PrepareStage; number: number }) {
    const at = STEPS.findIndex((s) => s.after === stage)
    return (
        <div role="status" className="max-w-xs space-y-3">
            <p>{STEPS[at].label}. Episode {number} takes under a minute.</p>
            <div className="flex gap-1.5" aria-hidden="true">
                {STEPS.map((s, i) => (
                    <span key={s.after} className={`h-1.5 flex-1 rounded-full ${i < at ? 'bg-retro-primary' : i === at ? 'animate-pulse bg-retro-primary/60' : 'bg-retro-line'}`} />
                ))}
            </div>
        </div>
    )
}

export function PrepareError({ onRetry }: { onRetry: () => void }) {
    return (
        <div role="alert" className="space-y-3">
            <p>This episode couldn’t be written. Nothing is lost; try again to pick up where it stopped.</p>
            <button onClick={onRetry} className="btn btn-main">Try again</button>
        </div>
    )
}
