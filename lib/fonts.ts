import { Caveat, Gaegu, Literata, Ma_Shan_Zheng, Noto_Sans, Yuji_Syuku } from 'next/font/google'
import type { FontKey } from '@/lib/branding'

export const literata = Literata({ subsets: ['latin', 'latin-ext'], variable: '--font-literata' })
export const notoSans = Noto_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-noto-sans' })

const chinese = Ma_Shan_Zheng({ weight: '400', subsets: ['latin'], preload: false })
const japanese = Yuji_Syuku({ weight: '400', subsets: ['latin'], preload: false })
const korean = Gaegu({ weight: '700', subsets: ['latin'], preload: false })
const latin = Caveat({ subsets: ['latin'], preload: false })

const BRAND: Record<FontKey, string> = { chinese: chinese.className, japanese: japanese.className, korean: korean.className, latin: latin.className }
export const brandFont = (key: FontKey) => BRAND[key]

// Brush lettering for a title in the reader's language; Latin titles use the book face.
export function titleFont(title: string): string {
    if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(title)) return japanese.className
    if (/\p{Script=Han}/u.test(title)) return chinese.className
    if (/\p{Script=Hangul}/u.test(title)) return korean.className
    return literata.className
}
