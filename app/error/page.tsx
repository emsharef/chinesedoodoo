import Link from 'next/link'

export default async function ErrorPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
    const { message } = await searchParams
    return (
        <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
            <h1 className="text-3xl">That link didn’t work</h1>
            <p className="text-retro-muted">{message ?? 'It may have expired or been used already.'}</p>
            <Link href="/login" className="btn btn-main">Back to sign in</Link>
        </div>
    )
}
