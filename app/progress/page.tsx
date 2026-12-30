import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { fetchAll } from '@/lib/supabase-pages'
import { isCharCountedLang } from '@/lib/levels'
import { understood } from '@/lib/progress'
import hsk from '@/lib/data/hsk.json'
import ProgressView, { type ProgressWord } from '@/components/progress/ProgressView'

interface ReadStory {
    title: string
    content: string
    read_at: string
    episode_number: number | null
    tapped_word_count: number | null
    unique_word_count: number | null
    chinese_series: { title_english: string } | null
}

export default async function ProgressPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: profile } = await supabase.from('chinese_profiles').select('target_language').eq('id', user.id).single()
    const language = profile?.target_language || 'zh-CN'

    const [words, stories] = await Promise.all([
        fetchAll<ProgressWord>((from, to) =>
            supabase
                .from('chinese_vocab_items')
                .select('word, pinyin, definition, status, known_at, clean_reads, taps')
                .eq('user_id', user.id)
                .eq('language', language)
                .or('status.neq.seen,clean_reads.gt.0')
                .order('id')
                .range(from, to),
        ),
        fetchAll<ReadStory>((from, to) =>
            supabase
                .from('chinese_stories')
                .select('title, content, read_at, episode_number, tapped_word_count, unique_word_count, chinese_series(title_english)')
                .eq('user_id', user.id)
                .eq('language', language)
                .eq('is_read', true)
                .order('read_at')
                .range(from, to),
        ),
    ])

    const charCounted = isCharCountedLang(language)
    const textRead = stories.reduce(
        (n, s) => n + (charCounted ? (s.content.match(/\p{L}/gu)?.length ?? 0) : s.content.split(/\s+/).filter(Boolean).length),
        0,
    )

    // HSK lists are simplified only.
    let levels: { level: number; known: number; total: number }[] = []
    if (language === 'zh-CN') {
        const known = new Set(words.filter((w) => w.known_at).map((w) => w.word))
        levels = [1, 2, 3, 4, 5, 6].map((level) => {
            const list = Object.entries(hsk as Record<string, number>).filter(([, l]) => l === level)
            return { level, total: list.length, known: list.filter(([w]) => known.has(w)).length }
        })
    }

    return (
        <ProgressView
            language={language}
            words={words}
            textRead={textRead}
            textUnit={charCounted ? 'characters read' : 'words read'}
            storiesRead={stories.length}
            levels={levels}
            episodes={stories
                .filter((s) => s.unique_word_count)
                .map((s) => ({
                    label: s.chinese_series ? `${s.chinese_series.title_english}, episode ${s.episode_number}` : s.title,
                    percent: Math.round(understood(s.tapped_word_count ?? 0, s.unique_word_count!) * 100),
                }))}
        />
    )
}
