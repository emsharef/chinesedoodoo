import test from 'node:test'
import assert from 'node:assert/strict'
import { dictionaryForm, vocabForm } from './gloss.ts'

test('sentence-initial capitals fold, German nouns stay', () => {
    const seen = (w: string) => ['die', 'plötzlich'].includes(w)
    assert.equal(dictionaryForm('Die', 'de', seen), 'die')
    assert.equal(dictionaryForm('Spiegel', 'de', seen), 'Spiegel')
    assert.equal(dictionaryForm('Ella', 'es', () => false), 'ella')
    assert.equal(dictionaryForm('船', 'zh-CN', () => false), '船')
})

test('vocabulary form falls back to the word itself', () => {
    assert.equal(vocabForm({ Die: { m: 'the', k: 'die' } }, 'Die'), 'die')
    assert.equal(vocabForm({}, 'Hand'), 'Hand')
})
