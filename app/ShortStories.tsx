'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import ConfirmButton from '@/components/ConfirmButton'
import { deleteStory } from '@/app/actions/delete-story'
import { levelLabel } from '@/lib/levels'

export interface ShortStory {
    id: string
    title: string
    difficulty_level: number | null
    is_read: boolean
}

// One-off stories from before series existed.
export default function ShortStories({ stories, language }: { stories: ShortStory[]; language: string }) {
    const router = useRouter()
    return (
        <ul className="divide-y divide-retro-line">
            {[...stories].sort((a, b) => Number(a.is_read) - Number(b.is_read)).map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-x-4 py-2">
                    <Link href={`/story/${s.id}`} className="min-w-48 flex-1 py-2 hover:text-retro-primary">
                        <span lang={language} className="font-serif text-lg">{s.title}</span>
                        <span className="ml-3 text-sm text-retro-muted">{levelLabel(language, s.difficulty_level)}{s.is_read && ', read'}</span>
                    </Link>
                    <ConfirmButton
                        label="Delete"
                        question="Delete this story?"
                        confirm="Delete"
                        onConfirm={async () => {
                            const result = await deleteStory(s.id)
                            if (!result.success) throw new Error(result.error)
                            router.refresh()
                        }}
                    />
                </li>
            ))}
        </ul>
    )
}
