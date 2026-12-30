export interface GlossEntry {
    r?: string // reading (pinyin / kana)
    m: string // meaning
    k?: string // the form saved as vocabulary, when it differs ("Die" -> "die")
    name?: true // a character or place name: shown in the reader, never counted as vocabulary
}

export const vocabForm = (gloss: Record<string, GlossEntry>, word: string) => gloss[word]?.k ?? word

// Sentence-initial capitals shouldn't make a new word. German nouns keep theirs:
// there, only lowercase a word the glossary or text also has in lowercase.
export function dictionaryForm(word: string, language: string, seen: (word: string) => boolean): string {
    const lower = word.toLowerCase()
    return lower !== word && (language !== 'de' || seen(lower)) ? lower : word
}
