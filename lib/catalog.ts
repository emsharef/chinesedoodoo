// Public-domain classics worth serialising. `for` limits a story to the
// languages it belongs to; without it, it's offered everywhere.

import type { Motif } from '@/lib/covers'

export interface CatalogEntry {
    id: string
    cover: Motif
    title: string
    source: string // told to the planner
    hook: string // told to the reader
    genre: string
    for?: string[]
}

const ZH = ['zh-CN', 'zh-TW']

export const CATALOG: CatalogEntry[] = [
    { id: 'painted-skin', cover: 'window', title: 'The Painted Skin', genre: 'Ghost story', for: ZH, source: 'The Painted Skin (画皮) from Strange Tales from a Chinese Studio by Pu Songling (c. 1740)', hook: 'He brings home a beautiful stranger. Then he looks through her window.' },
    { id: 'white-snake', cover: 'snake', title: 'Legend of the White Snake', genre: 'Forbidden love', for: ZH, source: 'Legend of the White Snake (白蛇传), the Chinese folk legend', hook: 'His wife is perfect. A monk tells him to give her one cup of wine and watch.' },
    { id: 'monkey-king', cover: 'mountain', title: 'Journey to the West', genre: 'Adventure', for: ZH, source: 'Journey to the West (西游记) by Wu Cheng’en (1592): the Monkey King’s rebellion and the White Bone Demon', hook: 'A monkey declares war on heaven, and heaven is not ready.' },
    { id: 'hoichi', cover: 'lute', title: 'Hōichi the Earless', genre: 'Ghost story', for: ['ja'], source: 'Hōichi the Earless (耳なし芳一), the Japanese ghost legend', hook: 'A blind musician plays every night for an audience nobody else can see.' },
    { id: 'ronin', cover: 'sword', title: 'The Forty-Seven Rōnin', genre: 'Revenge', for: ['ja'], source: 'The Forty-Seven Rōnin (忠臣蔵), the Japanese legend', hook: 'They have lost everything except their patience.' },
    { id: 'hong-gildong', cover: 'forest', title: 'Hong Gildong', genre: 'Outlaw', for: ['ko'], source: 'The Tale of Hong Gildong (홍길동전), the Joseon-era novel', hook: 'He may not call his own father “father”. So he robs the rich instead.' },
    { id: 'chunhyang', cover: 'blossom', title: 'Chunhyang', genre: 'Forbidden love', for: ['ko'], source: 'The Tale of Chunhyang (춘향전), the Korean folk romance', hook: 'The new governor wants her. She has already promised someone else.' },
    { id: 'sandman', cover: 'eye', title: 'The Sandman', genre: 'Horror', for: ['de'], source: 'The Sandman (Der Sandmann) by E. T. A. Hoffmann (1816)', hook: 'The man who stole children’s eyes in bedtime stories is selling glasses next door.' },
    { id: 'pinocchio', cover: 'puppet', title: 'Pinocchio', genre: 'Dark fairy tale', for: ['it'], source: 'The Adventures of Pinocchio by Carlo Collodi (1883), with its original darkness', hook: 'The original: stranger, funnier and much more dangerous.' },
    { id: 'quixote', cover: 'windmill', title: 'Don Quixote', genre: 'Tragicomedy', for: ['es'], source: 'Don Quixote by Miguel de Cervantes (1605-1615)', hook: 'He has read too many books, and now he has a sword.' },
    { id: 'monte-cristo', cover: 'island', title: 'The Count of Monte Cristo', genre: 'Revenge', source: 'The Count of Monte Cristo by Alexandre Dumas (1844)', hook: 'Three friends destroyed his life. He has had years to plan theirs.' },
    { id: 'speckled-band', cover: 'door', title: 'Sherlock Holmes: The Speckled Band', genre: 'Mystery', source: 'The Adventure of the Speckled Band by Arthur Conan Doyle (1892)', hook: 'Her sister died in a locked room. Now she has to sleep in it.' },
    { id: 'lupin', cover: 'hat', title: 'Arsène Lupin, Gentleman Thief', genre: 'Heist', source: 'Arsène Lupin, Gentleman Burglar by Maurice Leblanc (1907)', hook: 'The most wanted thief in France is on this ship, and everyone is a suspect.' },
    { id: 'dracula', cover: 'castle', title: 'Dracula', genre: 'Horror', source: 'Dracula by Bram Stoker (1897)', hook: 'His host is polite, generous, and has no reflection.' },
    { id: 'jekyll', cover: 'shadow', title: 'Jekyll and Hyde', genre: 'Thriller', source: 'Strange Case of Dr Jekyll and Mr Hyde by Robert Louis Stevenson (1886)', hook: 'A good doctor leaves everything to a man nobody can bear to look at.' },
    { id: 'treasure-island', cover: 'ship', title: 'Treasure Island', genre: 'Adventure', source: 'Treasure Island by Robert Louis Stevenson (1883)', hook: 'A boy, a map, and a ship full of men who are not who they say they are.' },
]

export const catalogFor = (language: string) => CATALOG.filter((c) => !c.for || c.for.includes(language))
