import Link from 'next/link'
import { requestPasswordReset } from '../actions'
import AuthShell from '../AuthShell'
import SubmitButton from '../SubmitButton'

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
    const { message } = await searchParams
    return (
        <AuthShell title="Choose a new password" intro="Enter your email and we’ll send you a link to set one." message={message}>
            <form action={requestPasswordReset} className="space-y-4">
                <div>
                    <label htmlFor="email" className="mb-1 block font-semibold">Email</label>
                    <input id="email" name="email" type="email" autoComplete="email" required className="field" />
                </div>
                <SubmitButton>Send the link</SubmitButton>
            </form>
            <Link href="/login" className="link">Back to sign in</Link>
        </AuthShell>
    )
}
