import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { getReviewQueue } from './actions'
import Practice, { type Card } from './Practice'

export default async function PracticePage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: profile } = await supabase.from('chinese_profiles').select('target_language, daily_review_target').eq('id', user.id).single()
    const language = profile?.target_language || 'zh-CN'
    const { items } = await getReviewQueue(language, profile?.daily_review_target || 30)

    return <Practice language={language} cards={items as Card[]} />
}
