'use server'

import { pinyin } from 'pinyin-pro'
import { createClient } from '@/utils/supabase/server'
import { lookupWord as llmLookupWord, type LLMProvider } from '@/lib/llm'
import { lookupCedict } from '@/lib/dictionary/cedict'

// Definition for a word: the user's own vocab, then CC-CEDICT (Chinese), then the LLM.
// With a storyId this was a tap while reading, so it also counts as "didn't know it".
export async function lookupWord(word: string, language: string = 'zh-CN', storyId?: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Not authenticated')

    const { data: existing } = await supabase
        .from('chinese_vocab_items')
        .select('pinyin, definition')
        .eq('user_id', user.id)
        .eq('word', word)
        .eq('language', language)
        .maybeSingle()

    const isChinese = language === 'zh-CN' || language === 'zh-TW'
    let result: { pinyin?: string; english: string } | null = existing?.definition
        ? { pinyin: existing.pinyin ?? undefined, english: existing.definition }
        : null

    if (!result && isChinese) {
        const entry = lookupCedict(word)
        // CC-CEDICT lists every reading of a character; pinyin-pro picks the common one.
        if (entry) result = { pinyin: pinyin(word, { toneType: 'symbol' }), english: entry.english }
    }

    if (!result) {
        const { data: profile } = await supabase
            .from('chinese_profiles')
            .select('llm_provider')
            .eq('id', user.id)
            .single()
        const provider: LLMProvider = (profile?.llm_provider as LLMProvider) || 'anthropic'
        result = await llmLookupWord({ provider, word, language })
    }

    if (storyId) {
        const { error } = await supabase.rpc('chinese_record_tap', {
            p_story_id: storyId,
            p_word: word,
            p_reading: result.pinyin ?? null,
            p_meaning: result.english,
            p_sentence: null,
        })
        if (error) console.error('Failed to record tap:', error)
    } else if (!existing?.definition) {
        await supabase
            .from('chinese_vocab_items')
            .update({ pinyin: result.pinyin, definition: result.english })
            .eq('user_id', user.id)
            .eq('word', word)
            .eq('language', language)
    }

    return result
}
