'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { fetchAll } from '@/lib/supabase-pages'

export async function getVocabulary(language: string = 'zh-CN') {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Not authenticated')

    // Words captured from an episode you haven't finished yet stay hidden.
    return fetchAll((from, to) =>
        supabase
            .from('chinese_vocab_items')
            .select('*')
            .eq('user_id', user.id)
            .eq('language', language)
            .or('status.neq.seen,clean_reads.gt.0')
            .order('created_at', { ascending: false })
            .order('id')
            .range(from, to),
    )
}

export async function deleteVocabularyItem(id: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized')

    const { error } = await supabase
        .from('chinese_vocab_items')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)

    if (error) {
        throw new Error(error.message)
    }

    revalidatePath('/vocabulary')
    revalidatePath('/review')
}

export async function bulkDeleteVocab(ids: string[]) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Unauthorized')
    if (ids.length === 0) return { deleted: 0 }

    const { error, count } = await supabase
        .from('chinese_vocab_items')
        .delete({ count: 'exact' })
        .in('id', ids)
        .eq('user_id', user.id)
    if (error) throw new Error(error.message)

    revalidatePath('/vocabulary')
    revalidatePath('/review')
    return { deleted: count ?? 0 }
}

export async function bulkMarkKnown(ids: string[]) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Unauthorized')
    if (ids.length === 0) return { updated: 0 }

    const { error, count } = await supabase
        .from('chinese_vocab_items')
        .update({
            status: 'known',
            known_at: new Date().toISOString(),
            stability: 1.0,
            next_review: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        }, { count: 'exact' })
        .in('id', ids)
        .eq('user_id', user.id)
    if (error) throw new Error(error.message)

    revalidatePath('/vocabulary')
    revalidatePath('/review')
    return { updated: count ?? 0 }
}

export async function bulkResetSchedule(ids: string[]) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Unauthorized')
    if (ids.length === 0) return { updated: 0 }

    const { error, count } = await supabase
        .from('chinese_vocab_items')
        .update({
            status: 'new',
            known_at: null,
            clean_reads: 0,
            stability: 0,
            difficulty: 0,
            repetition_count: 0,
            lapses: 0,
            last_review: null,
            next_review: null,
        }, { count: 'exact' })
        .in('id', ids)
        .eq('user_id', user.id)
    if (error) throw new Error(error.message)

    revalidatePath('/vocabulary')
    revalidatePath('/review')
    return { updated: count ?? 0 }
}
