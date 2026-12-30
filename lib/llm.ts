import OpenAI from 'openai'
import Anthropic from '@anthropic-ai/sdk'

export type LLMProvider = 'anthropic' | 'openai'

const ANTHROPIC_WRITING_MODEL = 'claude-sonnet-5-6'
const ANTHROPIC_LOOKUP_MODEL = 'claude-haiku-4-5'
const OPENAI_WRITING_MODEL = 'gpt-5.4'
const OPENAI_LOOKUP_MODEL = 'gpt-5.4-nano'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface CompleteInput {
    provider: LLMProvider
    system: string
    user: string
    // How hard Claude thinks before writing. Thinking is always on for this model.
    effort?: 'low' | 'medium' | 'high'
    // When set, the reply is JSON matching this schema.
    schema?: Record<string, unknown>
}

// One prompt in, text out. All story work goes through here.
export async function complete({ provider, system, user, effort = 'medium', schema }: CompleteInput): Promise<string> {
    if (provider === 'anthropic') {
        const response = await anthropic.messages.create({
            model: ANTHROPIC_WRITING_MODEL,
            max_tokens: 16000,
            output_config: { effort, ...(schema && { format: { type: 'json_schema' as const, schema } }) },
            system,
            messages: [{ role: 'user', content: user }],
        })
        const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
        if (!text || response.stop_reason === 'max_tokens') {
            throw new Error(`Incomplete reply from Claude (stop_reason=${response.stop_reason})`)
        }
        return text
    }

    const completion = await openai.chat.completions.create({
        model: OPENAI_WRITING_MODEL,
        messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
        ],
        ...(schema && {
            response_format: { type: 'json_schema' as const, json_schema: { name: 'reply', strict: true, schema } },
        }),
    })
    const text = completion.choices[0].message.content
    if (!text) throw new Error('Empty reply from OpenAI')
    return text
}

export async function completeJson<T>(input: CompleteInput & { schema: Record<string, unknown> }): Promise<T> {
    return JSON.parse(await complete(input)) as T
}

export interface LookupWordInput {
    provider: LLMProvider
    word: string
    language: string
}

export interface LookupWordResult {
    pinyin?: string
    english: string
}

const LOOKUP_SCHEMA = {
    type: 'object',
    properties: {
        pinyin: { type: 'string' },
        english: { type: 'string' },
    },
    required: ['english'],
    additionalProperties: false,
} as const

export async function lookupWord(
    input: LookupWordInput,
): Promise<LookupWordResult> {
    const pronunciationLabel = (() => {
        if (input.language === 'zh-CN' || input.language === 'zh-TW') return 'pinyin with tone marks'
        if (input.language === 'ja') return 'hiragana reading (no kanji)'
        if (input.language === 'ko') return 'revised romanization'
        return 'phonetic pronunciation (IPA or standard transcription)'
    })()
    const prompt = `Define the word "${input.word}" (Language: ${input.language}).
Output JSON: { "pinyin": "${pronunciationLabel}", "english": "concise english definition" }`

    if (input.provider === 'anthropic') {
        const response = await anthropic.messages.create({
            model: ANTHROPIC_LOOKUP_MODEL,
            max_tokens: 256,
            output_config: {
                format: { type: 'json_schema', schema: LOOKUP_SCHEMA },
            },
            messages: [{ role: 'user', content: prompt }],
        })
        const textBlock = response.content.find((b) => b.type === 'text')
        if (!textBlock || textBlock.type !== 'text') {
            throw new Error('No text response from Claude')
        }
        return JSON.parse(textBlock.text)
    }

    const completion = await openai.chat.completions.create({
        model: OPENAI_LOOKUP_MODEL,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
    })
    return JSON.parse(completion.choices[0].message.content || '{}')
}
