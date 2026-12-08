/** Incremental-rendering helpers for long lists. */
export const PAGE_SIZE = 50;

/** Next render limit after pressing "Show more", clamped to the total. */
export function nextLimit(current: number, total: number, pageSize: number = PAGE_SIZE): number {
  return Math.min(Math.max(current, 0) + pageSize, Math.max(total, 0));
}

/** How many items are not rendered yet. */
export function remainingCount(total: number, limit: number): number {
  return Math.max(total - limit, 0);
}

const DATABASE_PAGE_SIZE = 500;

/** Read pages ordered by a unique, non-null database key until no rows remain. */
export async function readAllPages<Row>(
  fetchPage: (after: string | null, size: number) => PromiseLike<{ data: Row[] | null; error: unknown }>,
  key: (row: Row) => string | null,
): Promise<Row[]> {
  const rows: Row[] = [];
  let after: string | null = null;
  while (true) {
    const { data, error } = await fetchPage(after, DATABASE_PAGE_SIZE);
    if (error) throw error;
    if (!data) throw new Error("Database page has no result");
    if (data.length === 0) return rows;

    const last = key(data[data.length - 1]);
    if (!last || last === after) throw new Error("Database page has an invalid continuation key");
    rows.push(...data);
    after = last;
  }
}
