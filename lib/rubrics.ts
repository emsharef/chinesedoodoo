// What each internal level (1-6) means in the target language, for LLM prompts.

const HSK = [
    'HSK 1: ~150 words; present-tense subject-verb-object; 5-10 characters a sentence',
    'HSK 2: ~300 words; 了/过, simple time expressions, basic questions',
    'HSK 3: ~600 words; complex sentences, opinions, more connectives',
    'HSK 4: ~1200 words; abstract topics, argument',
    'HSK 5: ~2500 words; news and literary register, idioms',
    'HSK 6: ~5000 words; advanced literary prose',
]
const TOPIK = [
    'TOPIK 1: ~800 words; present tense, simple sentences',
    'TOPIK 2: ~1500-2000 words; past and future, daily routines',
    'TOPIK 3: ~3000 words; opinions, social topics',
    'TOPIK 4: ~4000 words; abstract topics, Sino-Korean vocabulary',
    'TOPIK 5: ~5000+ words; idiomatic, formal register',
    'TOPIK 6: native-level literary reading',
]
const JLPT = [
    'JLPT N5: ~100 kanji, ~800 words; simple present tense',
    'JLPT N4: ~300 kanji, ~1500 words; past tense, te-form',
    'JLPT N3: ~650 kanji, ~3700 words; intermediate connectives',
    'JLPT N2: ~1000 kanji, ~6000 words; complex grammar',
    'JLPT N1: ~2000 kanji, ~10000 words; literary register',
    'Beyond N1: native-level literary reading',
]
const CEFR = [
    'A1: ~500 words; present tense, simple sentences',
    'A2: ~1000 words; past tense, daily life, basic description',
    'B1: ~2000 words; future and conditional, opinions',
    'B2: ~4000 words; complex grammar, abstract topics',
    'C1: ~8000 words; idiomatic, nuanced, varied registers',
    'C2: native-level literary reading',
]

export function rubricFor(language: string, level: number): string {
    const table = language.startsWith('zh') ? HSK : language === 'ko' ? TOPIK : language === 'ja' ? JLPT : CEFR
    const n = Math.max(1, Math.min(6, Math.round(level)))
    const lean = level - n >= 0.25 ? ' (lean slightly harder)' : level - n <= -0.25 ? ' (lean slightly easier)' : ''
    return table[n - 1] + lean
}

export const LANGUAGE_NAMES: Record<string, string> = {
    'zh-CN': 'Chinese (Simplified)',
    'zh-TW': 'Chinese (Traditional)',
    ja: 'Japanese',
    ko: 'Korean',
    de: 'German',
    it: 'Italian',
    es: 'Spanish',
}
