'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { BookOpen, ChartLine, Layers, List, Settings } from 'lucide-react'
import { getDueCount } from '@/app/review/actions'
import { brandingFor } from '@/lib/branding'
import { brandFont } from '@/lib/fonts'

const LINKS = [
    { href: '/', label: 'Read', icon: BookOpen, also: '/series' },
    { href: '/review', label: 'Practice', icon: Layers },
    { href: '/vocabulary', label: 'Words', icon: List },
    { href: '/progress', label: 'Progress', icon: ChartLine },
]

// Top bar, plus tabs at the bottom on phones. Gone while reading a story.
export default function AppNav({ language, children }: { language: string | null; children: React.ReactNode }) {
    const pathname = usePathname()
    const [due, setDue] = useState(0)
    const bare = !language || /^\/(login|error|auth|story)(\/|$)/.test(pathname)

    useEffect(() => {
        if (bare || !language) return
        let current = true
        getDueCount(language).then((n) => current && setDue(n)).catch(() => {})
        return () => { current = false }
    }, [pathname, bare, language])

    if (bare) return <main>{children}</main>

    const brand = brandingFor(language)
    const isActive = (l: (typeof LINKS)[number]) => pathname === l.href || (!!l.also && pathname.startsWith(l.also))

    return (
        <>
            <header className="border-b border-retro-line">
                <div className="mx-auto flex h-16 max-w-4xl items-center gap-1 px-4">
                    <Link href="/" lang={language} className={`${brandFont(brand.font)} mr-auto text-3xl text-retro-primary`}>{brand.title}</Link>
                    <nav aria-label="Main" className="hidden gap-1 sm:flex">
                        {LINKS.map((l) => (
                            <Link key={l.href} href={l.href} aria-current={isActive(l) ? 'page' : undefined} className="flex min-h-11 items-center gap-2 rounded-full px-4 text-retro-muted hover:text-retro-text aria-[current]:bg-retro-paper aria-[current]:font-semibold aria-[current]:text-retro-text">
                                {l.label}{l.href === '/review' && due > 0 && <Due n={due} />}
                            </Link>
                        ))}
                    </nav>
                    <Link href="/settings" aria-label="Settings" aria-current={pathname === '/settings' ? 'page' : undefined} className="grid size-11 place-items-center rounded-full text-retro-muted hover:text-retro-text aria-[current]:bg-retro-paper aria-[current]:text-retro-text">
                        <Settings size={21} />
                    </Link>
                </div>
            </header>
            <main className="pb-24 sm:pb-0">{children}</main>
            <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-retro-line bg-retro-bg pb-[env(safe-area-inset-bottom)] sm:hidden">
                {LINKS.map((l) => {
                    const Icon = l.icon
                    return (
                        <Link key={l.href} href={l.href} aria-current={isActive(l) ? 'page' : undefined} className="flex min-h-16 flex-col items-center justify-center gap-1 text-[0.8rem] text-retro-muted aria-[current]:font-semibold aria-[current]:text-retro-primary">
                            <span className="relative">
                                <Icon size={22} />
                                {l.href === '/review' && due > 0 && <span className="absolute -top-2 left-3.5"><Due n={due} /></span>}
                            </span>
                            {l.label}
                        </Link>
                    )
                })}
            </nav>
        </>
    )
}

const Due = ({ n }: { n: number }) => (
    <span className="inline-block min-w-5 rounded-full bg-retro-primary px-1.5 text-center text-xs leading-5 font-semibold text-retro-bg">{n}<span className="sr-only"> due</span></span>
)
