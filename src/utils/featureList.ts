/**
 * A required_features value as a list: a JSON array (as stored), an array
 * already, or the comma-separated list older labs carry. Anything else is none.
 */
export function featureList(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw
  if (typeof raw !== 'string' || !raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return raw.split(',').map(f => f.trim()).filter(Boolean)
  }
}
