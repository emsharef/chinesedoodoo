// Writes serial fiction: plan a whole series once, then produce each episode in
// three short stages (draft -> edit -> annotate). Stages are separate calls so
// each fits a serverless time limit and a failed stage can be retried alone.

import { pinyin } from 'pinyin-pro'
import { complete, completeJson, type LLMProvider } from '@/lib/llm'
import { lookupCedict } from '@/lib/dictionary/cedict'
import { segmentText } from '@/lib/segment'
import { isCharCountedLang } from '@/lib/levels'
import { dictionaryForm, vocabForm, type GlossEntry } from '@/lib/gloss'
import { MOTIFS } from '@/lib/covers'
import { LANGUAGE_NAMES, rubricFor } from '@/lib/rubrics'

export interface PlannedEpisode {
    summary: string // one spoiler-free English line for the episode list
    beats: string // what happens, for the writer
    cut: string // the exact moment it ends on
    words: string[] // target-language words this episode teaches
}

export interface SeriesPlan {
    title: string
    title_english: string
    premise: string
    world: string
    cover: string // one of MOTIFS
    episodes: PlannedEpisode[]
}

export interface AnnotatedLine {
    tokens: [string, string?][] // [text, reading?]; punctuation has no reading
    translation: string
}

export interface Annotation {
    lines: AnnotatedLine[]
    gloss: Record<string, GlossEntry>
    recap: string // English "previously", shown to the reader
    notes: string // who and what is where at the end, for the next episode's writer
}

export interface EpisodeDraft {
    number: number
    stage: 'drafted' | 'edited'
    title: string
    body: string
    planned: string[]
    prompt: string
}

const isChinese = (language: string) => language === 'zh-CN' || language === 'zh-TW'
export const isWord = (token: string) => /\p{L}/u.test(token)

const strings = { type: 'array', items: { type: 'string' } }
const object = (properties: Record<string, unknown>) => ({
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
})

// --- Plan ------------------------------------------------------------------

const PLAN_SCHEMA = object({
    title: { type: 'string' },
    title_english: { type: 'string' },
    premise: { type: 'string' },
    world: { type: 'string' },
    cover: { type: 'string', enum: [...MOTIFS] },
    episodes: {
        type: 'array',
        items: object({
            summary: { type: 'string' },
            beats: { type: 'string' },
            cut: { type: 'string' },
            words: strings,
        }),
    },
})

export async function planSeries(input: {
    provider: LLMProvider
    language: string
    level: number
    source: string | null
    idea: string
    episodes: number
}): Promise<SeriesPlan> {
    const lang = LANGUAGE_NAMES[input.language] ?? input.language
    const plan = await completeJson<SeriesPlan>({
        provider: input.provider,
        effort: 'low',
        schema: PLAN_SCHEMA,
        system: 'You are the head writer of a gripping serial. You plan stories people stay up late to finish.',
        user: `Plan a ${input.episodes}-episode serial for a learner of ${lang} reading at ${rubricFor(input.language, input.level)}.

${input.source ? `It retells: ${input.source}. Keep what made the original last: its best scenes, reversals and ending. Compress freely.` : 'It is an original story.'}
${input.idea}

The language will be very simple. The story must not be. Each episode is only a page long, so give it ONE strong scene.

Return:
- title: in ${lang}, short. title_english: in English.
- premise: two English sentences that make someone want to start. No spoilers.
- world: for the writer, in English. Three to five characters (name in ${lang}, what they want, what they hide, how they talk), the setting, the tone.
- cover: the picture that best fits the story's setting or central object.
- episodes: exactly ${input.episodes}. For each:
  - summary: one English line shown BEFORE reading. Tease, never reveal.
  - beats: English. What happens, in order, with one concrete, surprising physical detail. Someone wants something and something stands in the way.
  - cut: the exact image or line it ends on. A question, reversal or threat the reader needs answered. The last episode ends the story for real, paying off something from episode 1.
  - words: 5 useful ${lang} words the scene naturally needs, in dictionary form, at or just above the reader's level. No names. Never repeat a word across episodes.

Let tension rise across the series. Plant things early that matter later.`,
    })
    if (plan.episodes.length === 0) throw new Error('The plan came back empty')
    return plan
}

// --- Draft + edit ----------------------------------------------------------

// Episode length by level: characters for Chinese/Japanese, words otherwise.
function targetLength(language: string, level: number): string {
    const n = Math.max(1, Math.min(6, Math.round(level)))
    const chars = [160, 270, 400, 600, 800, 1000][n - 1]
    return isCharCountedLang(language) ? `${chars} characters` : `${Math.round(chars * 0.6)} words`
}

const NO_NOTES = 'Only story text. Never explain a word: no readings, translations or notes in brackets. The app shows meanings when a word is tapped.'

// Beginner drafts sometimes slip in "灯台（とうだい: lighthouse）" anyway.
const stripNotes = (body: string) => body.replace(/(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}])\s*[（(][^（()）]*[A-Za-z]{2}[^（()）]*[）)]/gu, '')

const FORMAT = `Output only:
[TITLE]short title[/TITLE]
the episode, one paragraph per line`

function parseFramed(text: string): { title: string; body: string } {
    const title = text.match(/\[TITLE\]([\s\S]*?)\[\/TITLE\]/i)?.[1].trim() ?? ''
    const body = text
        .replace(/\[TITLE\][\s\S]*?\[\/TITLE\]/i, '')
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean)
        .join('\n')
    if (!title || !body) throw new Error('The episode came back incomplete')
    return { title, body: stripNotes(body) }
}

export interface EpisodeContext {
    provider: LLMProvider
    language: string
    level: number
    world: string
    plan: PlannedEpisode[]
    number: number
    previous: { number: number; title: string; content: string; notes: string }[] // oldest first
    known: string[]
    due: string[] // words the reader tapped and should meet again
}

function storySoFar(ctx: EpisodeContext): string {
    if (ctx.previous.length === 0) return 'This is the first episode. Start inside a scene, not with background.'
    const full = ctx.previous.slice(-2)
    const older = ctx.previous.slice(0, -2)
    return [
        ...older.map((e) => `Episode ${e.number} (summary): ${e.notes}`),
        ...full.map((e) => `Episode ${e.number}, "${e.title}":\n${e.content}`),
    ].join('\n\n')
}

export async function draftEpisode(ctx: EpisodeContext): Promise<EpisodeDraft> {
    const ep = ctx.plan[ctx.number - 1]
    const lang = LANGUAGE_NAMES[ctx.language] ?? ctx.language
    const next = ctx.plan[ctx.number]
    const prompt = `WORLD
${ctx.world}

STORY SO FAR
${storySoFar(ctx)}

WRITE EPISODE ${ctx.number} OF ${ctx.plan.length}
What happens: ${ep.beats}
Where it ends: ${ep.cut}
${next ? `Do not use up what comes next: ${next.beats}` : 'This is the final episode. End the story.'}

LANGUAGE
- ${lang}. Reader's level: ${rubricFor(ctx.language, ctx.level)}.
- About ${targetLength(ctx.language, ctx.level)}.
- Teach these words, each at least once where the scene makes its meaning clear: ${ep.words.join(', ')}
${ctx.due.length > 0 ? `- The reader recently struggled with these. Use the ones that fit naturally, skip the rest: ${ctx.due.join(', ')}` : ''}
${ctx.known.length > 0 ? `- Words the reader already knows: ${ctx.known.join(' ')}` : ''}
- Everything else should be common words at or below the reader's level, with at most 3 harder ones the scene truly needs.
- ${NO_NOTES}

CRAFT
- Slow down at the tensest moment and give it the most lines. Move fast everywhere else.
- Short paragraphs. A lot of dialogue, where people want things and avoid saying so.
- Concrete, physical, specific. Never explain a feeling, a moral or a clue the reader can work out.
- Keep people, places and objects where the last episode left them.
- End exactly on the final beat.

${FORMAT}`
    const { title, body } = parseFramed(
        await complete({
            provider: ctx.provider,
            effort: 'medium',
            system: `You are a novelist who writes gripping serial fiction in very simple ${lang} for adult learners. The language is easy; the story is not childish.`,
            user: prompt,
        }),
    )
    return { number: ctx.number, stage: 'drafted', title, body, planned: ep.words, prompt }
}

export async function editEpisode(ctx: EpisodeContext, draft: EpisodeDraft): Promise<EpisodeDraft> {
    const ep = ctx.plan[ctx.number - 1]
    const lang = LANGUAGE_NAMES[ctx.language] ?? ctx.language
    const last = ctx.previous.at(-1)
    const { title, body } = parseFramed(
        await complete({
            provider: ctx.provider,
            effort: 'low',
            system: `You are a demanding native ${lang} fiction editor who specialises in graded readers.`,
            user: `WORLD
${ctx.world}

${last ? `PREVIOUS EPISODE\n${last.content}\n` : ''}
PLAN FOR THIS EPISODE
What happens: ${ep.beats}
Where it ends: ${ep.cut}
Words it teaches: ${ep.words.join(', ')}

DRAFT
[TITLE]${draft.title}[/TITLE]
${draft.body}

Edit this draft for publication.
- Fix anything a native reader would find wrong or unnatural, above all words forced in where they don't fit.
- Fix continuity with the previous episode: who is where, what is broken, open, lost or known.
- Cut lines that explain what the reader can already work out.
- Give the tensest moment room. End exactly on the planned final beat.
- ${NO_NOTES}
- Reader's level: ${rubricFor(ctx.language, ctx.level)}. About ${targetLength(ctx.language, ctx.level)}. Swap needlessly hard words for simple ones. Keep every taught word.
If a line is already good, leave it alone.

${FORMAT}`,
        }),
    )
    return { ...draft, stage: 'edited', title, body }
}

// --- Annotate --------------------------------------------------------------

const ANNOTATE_SCHEMA = object({
    lines: {
        type: 'array',
        items: object({ number: { type: 'integer' }, words: strings, translation: { type: 'string' } }),
    },
    glosses: {
        type: 'array',
        items: object({ word: { type: 'string' }, reading: { type: 'string' }, meaning: { type: 'string' }, is_name: { type: 'boolean' } }),
    },
})

const RECAP_SCHEMA = object({ recap: { type: 'string' }, notes: { type: 'string' } })

interface RawAnnotation {
    lines: { number: number; words: string[]; translation: string }[]
    glosses: { word: string; reading: string; meaning: string; is_name: boolean }[]
}

const LINES_PER_CALL = 9

export async function annotateEpisode(ctx: EpisodeContext, draft: EpisodeDraft): Promise<Annotation> {
    const lang = LANGUAGE_NAMES[ctx.language] ?? ctx.language
    const lines = draft.body.split('\n')
    const system = `You prepare ${lang} graded readers for publication. You are exact.`

    // Chunks run side by side so long episodes don't take longer.
    const chunks: { start: number; lines: string[] }[] = []
    for (let i = 0; i < lines.length; i += LINES_PER_CALL) chunks.push({ start: i, lines: lines.slice(i, i + LINES_PER_CALL) })

    const [{ recap, notes }, ...parts] = await Promise.all([
        completeJson<{ recap: string; notes: string }>({
            provider: ctx.provider,
            effort: 'low',
            schema: RECAP_SCHEMA,
            system: 'You write tight, factual story notes in English.',
            user: `From this episode, write:
- recap: one sentence under 25 words, present tense, for a "Previously" line shown to readers.
- notes: two or three sentences for the next episode's writer. What happened, and where every person and important object is at the end.

${draft.body}`,
        }),
        ...chunks.map((c) =>
            completeJson<RawAnnotation>({
                provider: ctx.provider,
                effort: 'low',
                schema: ANNOTATE_SCHEMA,
                system,
                user: `For each numbered line:
- words: the line split into dictionary words and punctuation, in order. Joined together${isCharCountedLang(ctx.language) ? '' : ' (with the original spaces)'} they must reproduce the line exactly. Do not drop, add or change anything.
- translation: natural English.
Then glosses: one entry for every different word used, except punctuation. reading: ${isChinese(ctx.language) ? 'pinyin with tone marks' : ctx.language === 'ja' ? 'hiragana' : 'empty string'}. meaning: a short English gloss for the sense used here, under 8 words. is_name: true only for names of particular people or places in the story.
Keep each of these as a single word where it appears: ${draft.planned.join(', ')}

${c.lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`,
            }),
        ),
    ])

    const gloss: Record<string, GlossEntry> = {}
    for (const g of parts.flatMap((p) => p.glosses)) {
        const word = g.word.trim()
        if (word && g.meaning && !gloss[word]) gloss[word] = { m: g.meaning, ...(g.reading && { r: g.reading }), ...(g.is_name && { name: true as const }) }
    }

    const annotated = lines.map((line, i) => {
        const chunk = Math.floor(i / LINES_PER_CALL)
        const raw = parts[chunk].lines.find((l) => l.number === i - chunks[chunk].start + 1)
        return { tokens: tokenize(line, raw?.words, ctx.language, gloss), translation: raw?.translation ?? '' }
    })
    return { lines: annotated, gloss: completeGloss(annotated, gloss, ctx.language), recap: recap.trim(), notes: notes.trim() }
}

// Align the model's word list with the real line. The line always wins: if the
// two disagree anywhere, fall back to our own segmenter so no text is ever lost.
export function tokenize(
    line: string,
    words: string[] | undefined,
    language: string,
    gloss: Record<string, GlossEntry>,
): [string, string?][] {
    let texts: string[] = []
    let at = 0
    for (const word of words ?? []) {
        const w = word.trim()
        if (!w) continue
        const gap = line.slice(at).match(/^\s*/)![0]
        if (!line.startsWith(w, at + gap.length)) {
            texts = []
            break
        }
        if (gap) texts.push(gap)
        texts.push(w)
        at += gap.length + w.length
    }
    if (texts.length === 0 || line.slice(at).trim() !== '') texts = segmentText(line, language)

    if (isChinese(language)) {
        // Whole-line pinyin resolves characters with several readings (还, 得, 长)
        // far better than looking words up one at a time.
        const perChar = pinyin(line, { type: 'array', toneType: 'symbol' })
        const chars = Array.from(line)
        if (perChar.length === chars.length) {
            let c = 0
            return texts.map((t) => {
                const n = Array.from(t).length
                const reading = perChar.slice(c, c + n).join(' ')
                c += n
                return isWord(t) ? [t, reading] : [t]
            })
        }
    }
    return texts.map((t) => (isWord(t) && gloss[t]?.r ? [t, gloss[t].r] : [t]))
}

function completeGloss(lines: AnnotatedLine[], gloss: Record<string, GlossEntry>, language: string) {
    const out: Record<string, GlossEntry> = {}
    const inText = new Set(lines.flatMap((l) => l.tokens.map(([t]) => t)))
    for (const { tokens } of lines) {
        for (const [word, reading] of tokens) {
            if (!isWord(word) || out[word]) continue
            const k = dictionaryForm(word, language, (w) => w in gloss || inText.has(w))
            const found = gloss[word] ?? gloss[k] ?? gloss[k.charAt(0).toUpperCase() + k.slice(1)]
            const m = found?.m ?? (isChinese(language) ? lookupCedict(word)?.english : undefined)
            if (m) out[word] = { ...found, m, ...((reading ?? found?.r) && { r: reading ?? found?.r }), ...(k !== word && !found?.name && { k }) }
        }
    }
    return out
}

// Every distinct word with the sentence it appears in, ready to save as vocabulary.
export function wordsToCapture(annotation: Annotation) {
    const out = new Map<string, { word: string; reading: string | null; meaning: string | null; sentence: string }>()
    for (const line of annotation.lines) {
        for (const [word] of line.tokens) {
            const g = annotation.gloss[word]
            const form = vocabForm(annotation.gloss, word)
            if (!isWord(word) || g?.name || out.has(form)) continue
            out.set(form, { word: form, reading: g?.r ?? null, meaning: g?.m ?? null, sentence: sentenceWith(line.tokens, word) })
        }
    }
    return Array.from(out.values())
}

const SENTENCE_END = /[。.!?！？…]/

export function sentenceWith(tokens: [string, string?][], word: string): string {
    const at = tokens.findIndex(([t]) => t === word)
    let start = at
    while (start > 0 && !SENTENCE_END.test(tokens[start - 1][0])) start--
    let end = at
    while (end < tokens.length - 1 && !SENTENCE_END.test(tokens[end][0])) end++
    if (end + 1 < tokens.length && /^["'”’」』]/.test(tokens[end + 1][0])) end++
    const sentence = tokens
        .slice(start, end + 1)
        .map(([t]) => t)
        .join('')
        .replace(/^[\s”’」』]+/, '')
        .trim()
    // A sentence cut out of longer speech can keep one quote mark of a pair. Drop it.
    // (’ only counts after punctuation: it's also an apostrophe.)
    let out = sentence
    for (const [open, close] of ['“”', '‘’', '「」', '『』', '„“', '«»']) {
        if (out.startsWith(open) && !out.slice(1).includes(close)) out = out.slice(1)
        if (out.endsWith(close) && !out.slice(0, -1).includes(open) && /\p{P}$/u.test(out.slice(0, -1))) out = out.slice(0, -1)
    }
    return out
}
