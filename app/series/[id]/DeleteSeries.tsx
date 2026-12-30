'use client'

import { useRouter } from 'next/navigation'
import ConfirmButton from '@/components/ConfirmButton'
import { deleteSeries } from '@/app/actions/episode'

export default function DeleteSeries({ id }: { id: string }) {
    const router = useRouter()
    return (
        <ConfirmButton
            label="Delete this story"
            question="Delete all its episodes? The words you learned stay."
            confirm="Delete"
            onConfirm={async () => {
                await deleteSeries(id)
                router.push('/')
            }}
        />
    )
}
