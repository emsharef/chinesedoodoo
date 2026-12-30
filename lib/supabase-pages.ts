// Supabase returns at most 1,000 rows per request. Read them all, a page at a time.
const PAGE = 1000

export async function fetchAll<T>(
    page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>,
): Promise<T[]> {
    const out: T[] = []
    for (let from = 0; ; from += PAGE) {
        const { data, error } = await page(from, from + PAGE - 1)
        if (error) throw new Error(error.message)
        out.push(...((data ?? []) as T[]))
        if (!data || data.length < PAGE) return out
    }
}
