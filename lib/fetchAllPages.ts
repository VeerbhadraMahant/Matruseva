/** Matches supabase/config.toml max_rows and the hosted default: PostgREST silently truncates past it. */
const SERVER_PAGE_SIZE = 1000;

/**
 * Fetches every row of a query by paging with .range() until a short page.
 * `page(from, to)` must use a stable, unique ordering so pages never skip rows.
 * Throws on a query error so callers fail visibly instead of showing partial data.
 */
export async function fetchAllPages<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  size = SERVER_PAGE_SIZE
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw new Error(error.message);
    all.push(...(data ?? []));
    if ((data?.length ?? 0) < size) return all;
  }
}
