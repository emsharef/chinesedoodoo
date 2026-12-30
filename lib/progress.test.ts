import test from 'node:test'
import assert from 'node:assert/strict'
import { cumulativeByDay, hanCharacters, knownCharacters, milestone, nextLevel, understood } from './progress.ts'

test('characters come from known words only, dated by the earliest word', () => {
    const known = knownCharacters([
        { word: '书房', known_at: '2026-02-01T00:00:00Z' },
        { word: '房间', known_at: '2026-01-01T00:00:00Z' },
        { word: '秘密', known_at: null },
    ])
    assert.deepEqual([...known.keys()].sort(), ['书', '房', '间'].sort())
    assert.equal(known.get('房'), '2026-01-01T00:00:00Z')
    assert.deepEqual(hanCharacters('Hello 你好你'), ['你', '好'])
})

test('running total adds up and is in date order', () => {
    const rows = cumulativeByDay(['2026-03-02T12:00:00', '2026-03-01T12:00:00', '2026-03-02T13:00:00'])
    assert.deepEqual(rows, [{ day: '2026-03-01', total: 1 }, { day: '2026-03-02', total: 3 }])
})

test('milestones bracket the count', () => {
    assert.deepEqual(milestone(0), { previous: 0, next: 25 })
    assert.deepEqual(milestone(100), { previous: 100, next: 150 })
    assert.deepEqual(milestone(5200), { previous: 5000, next: 6000 })
})

test('level rises when reading is easy, falls when it is hard, and stays in range', () => {
    assert.ok(nextLevel(2, 0, 100) > 2)
    assert.equal(nextLevel(2, 8, 100), 2)
    assert.ok(nextLevel(2, 30, 100) < 2)
    assert.equal(nextLevel(6, 0, 100), 6)
    assert.equal(nextLevel(1, 100, 100), 1)
    assert.equal(understood(0, 0), 1)
})
