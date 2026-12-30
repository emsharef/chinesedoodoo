// Build lib/data/hsk.json ({word: level 1-6}) from the MIT-licensed
// complete-hsk-vocabulary list (https://github.com/drkameleon/complete-hsk-vocabulary).
// Uses the classic HSK 2.0 levels, matching lib/levels.ts.
//
//   node scripts/sync-hsk.mjs
import fs from 'node:fs'

const URL_ = 'https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.min.json'
const res = await fetch(URL_)
if (!res.ok) throw new Error(`Download failed: ${res.status}`)

const out = {}
for (const entry of await res.json()) {
    const levels = entry.l.filter((l) => l.startsWith('o')).map((l) => Number(l.slice(1)))
    if (levels.length > 0) out[entry.s] = Math.min(...levels)
}
fs.writeFileSync(new URL('../lib/data/hsk.json', import.meta.url), JSON.stringify(out))
console.log(`Wrote ${Object.keys(out).length} words`)
