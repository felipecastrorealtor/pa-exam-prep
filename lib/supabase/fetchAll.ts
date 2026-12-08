/**
 * Supabase (PostgREST) returns at most 1,000 rows per request unless the
 * project's "Max rows" setting is raised. The question bank is larger than
 * that (1,320 questions since Dec 2026), so any list that can grow past
 * 1,000 rows must be read in pages.
 *
 * Pass a function that builds the query (filters and an ORDER BY on a stable
 * key); it is called once per page because a query builder can only run once.
 */
export async function fetchAll<T = any>(
  build: () => any,
  pageSize = 1000,
): Promise<{ data: T[]; error: any }> {
  const out: T[] = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await build().range(from, from + pageSize - 1)
    if (error) return { data: out, error }
    const rows = (data ?? []) as T[]
    out.push(...rows)
    if (rows.length < pageSize) return { data: out, error: null }
  }
}
