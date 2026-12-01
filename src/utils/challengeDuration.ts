/**
 * A challenge's time as people say it: "45 s", "4 min 12" ("4 min 12 s" in
 * English), "1 h 05". Seconds are padded once minutes come first.
 */
export function formatChallengeDuration(totalSeconds: number, locale: string): string {
  const s = Math.max(0, Math.round(totalSeconds))
  const pad = (n: number) => String(n).padStart(2, '0')
  if (s < 60) return `${s} s`
  if (s < 3600) {
    const tail = locale.startsWith('fr') ? '' : ' s'
    return `${Math.floor(s / 60)} min ${pad(s % 60)}${tail}`
  }
  const tail = locale.startsWith('fr') ? '' : ' min'
  return `${Math.floor(s / 3600)} h ${pad(Math.floor((s % 3600) / 60))}${tail}`
}
