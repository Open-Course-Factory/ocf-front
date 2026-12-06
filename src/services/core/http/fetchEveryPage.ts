import axios from 'axios'

/**
 * Every row of one of ocf-core's generic entity lists. They are paginated
 * (20 rows by default, 100 at most) as `{ data, hasNextPage }`: a caller that
 * reads only the first page silently loses the rest. A route answering a bare
 * array is returned as it is.
 */
export async function fetchEveryPage<T>(url: string, params: Record<string, unknown>): Promise<T[]> {
  const size = 100
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const response = await axios.get(url, { params: { ...params, page, size } })
    const body = response.data
    if (Array.isArray(body)) return body
    const pageRows: T[] = body?.data || []
    rows.push(...pageRows)
    if (pageRows.length === 0 || !body?.hasNextPage) return rows
  }
}
