import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { resetPassword } from '../actions'
import AuthShell from '../AuthShell'
import SubmitButton from '../SubmitButton'

export default async function UpdatePasswordPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
    const { message } = await searchParams
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login/forgot-password?message=' + encodeURIComponent('That link has expired. Send yourself a new one.'))

    return (
        <AuthShell title="Set your new password" intro={`For ${user.email}`} message={message}>
            <form action={resetPassword} className="space-y-4">
                <div>
                    <label htmlFor="password" className="mb-1 block font-semibold">New password</label>
                    <input id="password" name="password" type="password" autoComplete="new-password" required minLength={6} className="field" />
                </div>
                <SubmitButton>Save password</SubmitButton>
            </form>
        </AuthShell>
    )
}
