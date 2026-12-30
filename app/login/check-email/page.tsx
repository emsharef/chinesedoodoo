import Link from 'next/link'
import AuthShell from '../AuthShell'

export default function CheckEmailPage() {
    return (
        <AuthShell title="Check your email" intro="We sent you a link. Open it on this device to carry on.">
            <Link href="/login" className="link">Back to sign in</Link>
        </AuthShell>
    )
}
