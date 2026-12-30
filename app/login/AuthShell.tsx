import SeriesCover from '@/components/SeriesCover'

export default function AuthShell({ title, intro, message, children }: { title: string; intro: string; message?: string; children: React.ReactNode }) {
    return (
        <div className="mx-auto grid min-h-dvh max-w-5xl items-center gap-10 px-6 py-10 md:grid-cols-2 md:gap-16">
            <div aria-hidden="true" className="mx-auto flex w-full max-w-xs justify-center md:max-w-none">
                <SeriesCover title="画皮" motif="window" className="mt-8 w-1/3 -rotate-6 md:w-2/5" />
                <SeriesCover title="Dracula" motif="castle" className="relative z-10 -mx-4 w-1/3 md:w-2/5" />
                <SeriesCover title="白蛇传" motif="snake" className="mt-8 w-1/3 rotate-6 md:w-2/5" />
            </div>
            <div className="mx-auto w-full max-w-sm space-y-6">
                <div className="space-y-2">
                    <h1 className="text-4xl leading-tight">{title}</h1>
                    <p className="text-lg text-retro-muted">{intro}</p>
                </div>
                {message && <p role="alert" className="rounded-lg bg-retro-paper px-4 py-3 text-retro-primary">{message}</p>}
                {children}
            </div>
        </div>
    )
}
