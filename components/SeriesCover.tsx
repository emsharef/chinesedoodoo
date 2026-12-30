import CoverArt from '@/components/CoverArt'
import type { Motif } from '@/lib/covers'
import { titleFont } from '@/lib/fonts'

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u

// A book cover. Type is sized from the cover's own width (cqw), so one component
// works from thumbnail to hero. Pass no title for a thumbnail with art only.
export default function SeriesCover({ title, motif, className = '' }: { title?: string; motif: Motif; className?: string }) {
    const letters = Array.from(title ?? '')
    const vertical = !!title && CJK.test(title)
    return (
        <div aria-hidden="true" className={`@container relative overflow-hidden aspect-[3/4] rounded-[3px] shadow-[0_1px_2px_#0004,0_10px_24px_-10px_#0008] select-none ${className}`}>
            <CoverArt motif={motif} className="absolute inset-0 size-full" />
            {title && (
                <span
                    className={`absolute text-white ${titleFont(title)} ${vertical ? '[writing-mode:vertical-rl] top-[6cqw] left-[6cqw] max-h-[86%] leading-[1.05]' : 'top-[7cqw] inset-x-[7cqw] font-semibold leading-[1.08] text-balance'}`}
                    style={{ fontSize: vertical ? `${letters.length <= 4 ? 21 : letters.length <= 7 ? 15 : 11}cqw` : `${letters.length <= 14 ? 14 : letters.length <= 28 ? 11.5 : 9.5}cqw`, textShadow: '0 1px 10px #0006' }}
                >
                    {title}
                </span>
            )}
            <span className="absolute inset-y-0 left-0 w-[3cqw] bg-gradient-to-r from-black/25 to-transparent" />
        </div>
    )
}
