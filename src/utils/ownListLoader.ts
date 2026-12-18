/**
 * The generic list's page loader for a list the server answers whole: a
 * member's own payment methods or invoices (GET …/user, after a sync from
 * Stripe). The first page syncs and loads; the next ones page what was loaded,
 * the cursor being the offset.
 */
export function ownListLoader<Row>(syncAndLoad: () => Promise<unknown>, entities: Row[]) {
  let rows: Row[] = []
  return async (_endpoint?: string, cursor?: string, limit: number = 20) => {
    if (!cursor) {
      await syncAndLoad()
      rows = [...entities]
    }
    const start = Number(cursor) || 0
    const data = rows.slice(start, start + limit)
    const nextCursor = start + limit < rows.length ? String(start + limit) : null
    entities.splice(0, entities.length, ...data)
    return { data, nextCursor, hasMore: nextCursor !== null, total: rows.length }
  }
}
