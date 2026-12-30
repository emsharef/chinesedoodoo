import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { catalogFor } from '@/lib/catalog'
import { startingLevel } from '@/lib/starting-level'
import { levelLabel } from '@/lib/levels'
import SeriesPicker from './SeriesPicker'

export default async function NewSeriesPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: profile } = await supabase.from('chinese_profiles').select('target_language').eq('id', user.id).single()
    const language = profile?.target_language || 'zh-CN'
    const auto = Math.round(await startingLevel(supabase, user.id, language))

    return (
        <SeriesPicker
            classics={catalogFor(language).map(({ id, cover, title, hook, genre }) => ({ id, cover, title, hook, genre }))}
            levels={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: levelLabel(language, n) }))}
            autoLabel={levelLabel(language, auto)}
        />
    )
}
