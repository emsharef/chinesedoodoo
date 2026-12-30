import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { getVocabulary } from './actions'
import WordList, { type Word } from './WordList'

export default async function WordsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: profile } = await supabase.from('chinese_profiles').select('target_language').eq('id', user.id).single()
    const language = profile?.target_language || 'zh-CN'

    return <WordList language={language} words={(await getVocabulary(language)) as Word[]} />
}
