import Link from 'next/link'
import { login, signup } from './actions'
import AuthShell from './AuthShell'
import SubmitButton from './SubmitButton'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
    const { message } = await searchParams
    return (
        <AuthShell title="Learn a language by needing to know what happens next" intro="Ghost stories, heists and revenge, one short episode at a time, written at your level." message={message}>
            <form className="space-y-4">
                <div>
                    <label htmlFor="email" className="mb-1 block font-semibold">Email</label>
                    <input id="email" name="email" type="email" autoComplete="email" required className="field" />
                </div>
                <div>
                    <div className="mb-1 flex justify-between gap-3">
                        <label htmlFor="password" className="font-semibold">Password</label>
                        <Link href="/login/forgot-password" className="link">Forgot it?</Link>
                    </div>
                    <input id="password" name="password" type="password" autoComplete="current-password" required minLength={6} className="field" />
                </div>
                <div className="space-y-2 pt-2">
                    <SubmitButton formAction={login}>Sign in</SubmitButton>
                    <SubmitButton formAction={signup} quiet>Create an account</SubmitButton>
                </div>
            </form>
        </AuthShell>
    )
}
