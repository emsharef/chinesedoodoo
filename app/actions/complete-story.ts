'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

// Finish an old one-off story. Series episodes use finishEpisode in ./episode.ts.
export async function markStoryAsRead(storyId: string, rating: 'easy' | 'good' | 'hard', words: string[]) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Not authenticated')

    const { error } = await supabase.rpc('chinese_finish_episode', { p_story_id: storyId, p_words: words })
    if (error) throw new Error(error.message)

    await supabase
        .from('chinese_stories')
        .update({ difficulty_rating: rating })
        .eq('id', storyId)
        .eq('user_id', user.id)

    revalidatePath('/', 'layout')
    return { success: true }
}
