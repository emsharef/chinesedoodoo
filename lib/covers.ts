// The pictures a story cover can carry. The planner picks one for new ideas.
export const MOTIFS = [
    'window', 'snake', 'mountain', 'ship', 'castle', 'island', 'door', 'hat', 'shadow', 'road',
    'forest', 'sword', 'lute', 'puppet', 'windmill', 'eye', 'lantern', 'house', 'blossom', 'train', 'lighthouse', 'letter',
] as const
export type Motif = (typeof MOTIFS)[number]
export const asMotif = (value: string | null | undefined): Motif => (MOTIFS.includes(value as Motif) ? (value as Motif) : 'lantern')
