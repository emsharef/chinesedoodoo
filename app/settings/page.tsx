import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { signout } from '@/app/login/actions'
import SettingsForm from './SettingsForm'

export default async function SettingsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: profile } = await supabase
        .from('chinese_profiles')
        .select('debug_mode, font_size, target_language, llm_provider')
        .eq('id', user.id)
        .single()

    return (
        <div className="page max-w-2xl space-y-10">
            <h1 className="text-3xl sm:text-4xl">Settings</h1>
            <SettingsForm
                email={user.email ?? ''}
                language={profile?.target_language || 'zh-CN'}
                fontSize={profile?.font_size || 'medium'}
                provider={profile?.llm_provider || 'anthropic'}
                debug={!!profile?.debug_mode}
                signOut={<form action={signout}><button className="btn btn-quiet">Sign out</button></form>}
            />
            <footer className="space-y-1 border-t border-retro-line pt-6 text-sm text-retro-muted">
                <p>Chinese definitions from <a className="link" href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict" target="_blank" rel="noopener noreferrer">CC-CEDICT</a> (CC BY-SA 4.0).</p>
                <p>HSK word lists from <a className="link" href="https://github.com/drkameleon/complete-hsk-vocabulary" target="_blank" rel="noopener noreferrer">complete-hsk-vocabulary</a> (MIT).</p>
            </footer>
        </div>
    )
}
