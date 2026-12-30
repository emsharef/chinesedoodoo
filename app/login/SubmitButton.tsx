'use client'

import { useFormStatus } from 'react-dom'

export default function SubmitButton({ quiet = false, children, ...rest }: { quiet?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
    const { pending } = useFormStatus()
    return <button {...rest} disabled={pending} className={`btn w-full ${quiet ? 'btn-quiet' : 'btn-main'}`}>{children}</button>
}
