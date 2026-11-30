// Helpers for reading more rows than one Supabase request returns.
//
// The Data API returns at most 1000 rows per request (the project's "max rows" setting), and
// silently stops there. Long `.in(column, ids)` filters go in the URL, which gets too long after a
// few hundred uuids. These page and batch so the admin pages stay complete as applications grow.

type Result<T> = { data: T[] | null; error: { code?: string; message?: string } | null }

/** Rows per page. Must not exceed the project's max rows (1000 by default). */
const PAGE_SIZE = 1000
/** Ids per `.in()` filter, to keep request URLs short. */
const IDS_PER_BATCH = 100

/**
 * Every row of a query, fetched a page at a time. `page(from, to)` must apply `.range(from, to)`
 * to a query with a stable order (e.g. ordered by primary key), or rows can repeat or go missing
 * between pages.
 */
export async function fetchAllPages<T>(
  page: (from: number, to: number) => PromiseLike<Result<T>>
): Promise<Result<T>> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1)
    if (error) return { data: null, error }
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE_SIZE) return { data: rows, error: null }
  }
}

/** The rows for `ids`, fetched `IDS_PER_BATCH` ids at a time. `batch(ids)` applies `.in(...)`. */
export async function fetchByIds<T>(
  ids: string[],
  batch: (ids: string[]) => PromiseLike<Result<T>>
): Promise<Result<T>> {
  const chunks: string[][] = []
  for (let i = 0; i < ids.length; i += IDS_PER_BATCH) chunks.push(ids.slice(i, i + IDS_PER_BATCH))

  const results = await Promise.all(chunks.map((chunk) => batch(chunk)))
  const failed = results.find((result) => result.error)
  if (failed) return { data: null, error: failed.error }
  return { data: results.flatMap((result) => result.data ?? []), error: null }
}
