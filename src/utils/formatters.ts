/**
 * Shared formatting utilities for the application
 * Centralizes common formatting logic to avoid duplication across stores and components
 */

import { CANONICAL_SIZE_CATALOG } from './quotaFormatters'

/**
 * Common timezone options for user selection
 */
// shortcut: no UTC entry, since ocf-core stores 'UTC' as every user's default and dates read it as "not chosen"; add it back once ocf-core stores '' by default (ocf-core #619).
export const COMMON_TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
  { value: 'America/Chicago', label: 'Central Time (US & Canada)' },
  { value: 'America/Denver', label: 'Mountain Time (US & Canada)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)' },
  { value: 'America/Anchorage', label: 'Alaska' },
  { value: 'Pacific/Honolulu', label: 'Hawaii' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Europe/Paris', label: 'Paris' },
  { value: 'Europe/Berlin', label: 'Berlin' },
  { value: 'Europe/Rome', label: 'Rome' },
  { value: 'Europe/Madrid', label: 'Madrid' },
  { value: 'Europe/Amsterdam', label: 'Amsterdam' },
  { value: 'Europe/Brussels', label: 'Brussels' },
  { value: 'Europe/Zurich', label: 'Zurich' },
  { value: 'Europe/Stockholm', label: 'Stockholm' },
  { value: 'Europe/Moscow', label: 'Moscow' },
  { value: 'Asia/Dubai', label: 'Dubai' },
  { value: 'Asia/Kolkata', label: 'Mumbai, Kolkata, New Delhi' },
  { value: 'Asia/Shanghai', label: 'Beijing, Shanghai' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
  { value: 'Asia/Seoul', label: 'Seoul' },
  { value: 'Asia/Singapore', label: 'Singapore' },
  { value: 'Australia/Sydney', label: 'Sydney' },
  { value: 'Australia/Melbourne', label: 'Melbourne' },
  { value: 'Pacific/Auckland', label: 'Auckland' },
]

/**
 * The IANA timezone the viewer's own machine is set to.
 * Used whenever no explicit preference was saved, so dates read as local time
 * instead of UTC. Engines that report nothing fall back to UTC.
 */
export function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch (e) {
    return 'UTC'
  }
}

/**
 * The Intl locale for an app language. English reads day first (en-GB): most
 * of our English-speaking users are in Europe. Anything else passes through.
 */
export function intlLocale(appLocale: string): string {
  return ({ en: 'en-GB', fr: 'fr-FR' } as Record<string, string>)[appLocale] ?? appLocale
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 86400], ['month', 30 * 86400], ['week', 7 * 86400],
  ['day', 86400], ['hour', 3600], ['minute', 60]
]

/**
 * How long ago a date was, in the largest whole unit: "il y a 6 mois",
 * "3 days ago", "now" under a minute. '' for a missing or bad date.
 */
export function formatRelativeDate(dateString: string | null | undefined, appLocale: string, now: Date = new Date()): string {
  const time = dateString ? new Date(dateString).getTime() : NaN
  if (Number.isNaN(time)) return ''
  const seconds = Math.round((time - now.getTime()) / 1000)
  const format = new Intl.RelativeTimeFormat(intlLocale(appLocale), { numeric: 'auto' })
  const unit = RELATIVE_UNITS.find(([, size]) => Math.abs(seconds) >= size)
  return unit ? format.format(Math.trunc(seconds / unit[1]), unit[0]) : format.format(0, 'second')
}

/**
 * A day and a time in the reader's time zone, as a deadline reads:
 * "4 déc. à 18:00", "4 Dec at 18:00". '' for a missing or bad date.
 */
export function formatDayAtTime(dateString: string | null | undefined, appLocale: string): string {
  const ms = dateString ? Date.parse(dateString) : NaN
  if (!Number.isFinite(ms)) return ''
  const locale = intlLocale(appLocale)
  const date = new Date(ms)
  const day = date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  return appLocale.startsWith('fr') ? `${day} à ${time}` : `${day} at ${time}`
}

/**
 * Format a monetary amount from cents to a currency string
 * @param amount - Amount in cents (e.g., 1999 for $19.99)
 * @param currency - Currency code (default: 'EUR')
 * @param locale - Locale for formatting (required; e.g. 'fr-FR', or intlLocale(appLocale))
 * @returns Formatted currency string (e.g., "19,99 €")
 *
 * @example
 * formatCurrency(1999, 'EUR', 'fr-FR') // "19,99 €"
 * formatCurrency(1999, 'USD', 'en-US') // "$19.99"
 */
export function formatCurrency(
  amount: number,
  currency: string = 'EUR',
  locale: string
): string {
  // A default parameter only fires on `undefined`, so an empty string reached
  // Intl and threw RangeError — from inside a render function, which blanked a
  // whole admin page over one bad row. Absent and empty mean the same thing here.
  const code = currency?.trim() || 'EUR'

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code.toUpperCase(),
  }).format(amount / 100)
}

/**
 * Format a date string to a localized date string
 * @param dateString - ISO date string or timestamp
 * @param locale - Locale for formatting (required; e.g. 'fr-FR', or intlLocale(appLocale))
 * @param fallback - Fallback value if date is invalid (default: '-')
 * @param timezone - IANA timezone string (e.g., 'America/New_York', 'Europe/Paris')
 * @returns Formatted date string (e.g., "13/10/2025")
 *
 * @example
 * formatDate('2025-10-13T12:00:00Z', 'fr-FR') // "13/10/2025"
 * formatDate('2025-10-13T12:00:00Z', 'fr-FR', '-', 'America/New_York') // "13/10/2025" (in NY time)
 * formatDate('invalid', 'fr-FR', 'N/A') // "N/A"
 */
export function formatDate(
  dateString: string | null | undefined,
  locale: string,
  fallback: string = '-',
  timezone?: string
): string {
  if (!dateString) return fallback
  try {
    const options: Intl.DateTimeFormatOptions = timezone ? { timeZone: timezone } : {}
    return new Date(dateString).toLocaleDateString(locale, options)
  } catch (e) {
    return dateString
  }
}

/**
 * Format a date string to a localized date and time string
 * @param dateString - ISO date string or timestamp
 * @param locale - Locale for formatting (required; e.g. 'fr-FR', or intlLocale(appLocale))
 * @param fallback - Fallback value if date is invalid (default: '-')
 * @param timezone - IANA timezone string (e.g., 'America/New_York', 'Europe/Paris')
 * @returns Formatted date and time string (e.g., "13/10/2025 12:30:45")
 *
 * @example
 * formatDateTime('2025-10-13T12:30:45Z', 'fr-FR') // "13/10/2025 12:30:45"
 * formatDateTime('2025-10-13T12:30:45Z', 'fr-FR', '-', 'America/New_York') // "13/10/2025 08:30:45" (in NY time)
 */
export function formatDateTime(
  dateString: string | null | undefined,
  locale: string,
  fallback: string = '-',
  timezone?: string,
  /** Such as { dateStyle: 'short', timeStyle: 'short' }, which leaves the seconds out. */
  style: Intl.DateTimeFormatOptions = {}
): string {
  if (!dateString) return fallback
  try {
    const options: Intl.DateTimeFormatOptions = timezone ? { ...style, timeZone: timezone } : style
    return new Date(dateString).toLocaleString(locale, options)
  } catch (e) {
    return dateString
  }
}

/**
 * Format a storage size in bytes to a human-readable string
 * @param bytes - Size in bytes
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted size string (e.g., "1.5 GB", "512 KB")
 *
 * @example
 * formatStorageSize(1536) // "1.50 KB"
 * formatStorageSize(1073741824) // "1.00 GB"
 * formatStorageSize(512) // "512 B"
 */
export function formatStorageSize(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return '0 B'

  const units = [
    { threshold: 1099511627776, label: 'TB' }, // 1024^4
    { threshold: 1073741824, label: 'GB' },     // 1024^3
    { threshold: 1048576, label: 'MB' },        // 1024^2
    { threshold: 1024, label: 'KB' },           // 1024^1
  ]

  for (const unit of units) {
    if (bytes >= unit.threshold) {
      return `${(bytes / unit.threshold).toFixed(decimals)} ${unit.label}`
    }
  }

  return `${bytes} B`
}

/**
 * Format a CPU budget expressed in millicores (mCPU) as a vCPU float string.
 *
 * The backend transports CPU budgets as integer millicores on the wire — for
 * example XS = 500 mCPU, a 10 vCPU plan = 10000 mCPU. Users still think in
 * vCPU, so the UI converts at the edge:
 *
 *   - divide by 1000 → vCPU
 *   - drop the trailing `.0` for whole numbers (`"1"`, not `"1.0"`)
 *   - keep up to 3 decimals so values like 250 mCPU render as `"0.25"`
 *
 * Returns `"0"` for 0, NaN, or non-finite input. This helper has no opinion
 * on semantics: a plan budget is always positive (the backend refuses 0), and
 * whether a budget exists at all is signalled separately by `quota.scope`.
 *
 * @example
 * formatMcpuAsVcpu(500)   // "0.5"
 * formatMcpuAsVcpu(1000)  // "1"
 * formatMcpuAsVcpu(2500)  // "2.5"
 * formatMcpuAsVcpu(10000) // "10"
 */
export function formatMcpuAsVcpu(mcpu: number): string {
  if (!Number.isFinite(mcpu) || mcpu === 0) return '0'
  const vcpu = mcpu / 1000
  // Round to 3 decimals to dodge floating-point noise (1500/1000 → 1.5 exactly,
  // but some divisions like 333/1000 stay 0.333).
  const rounded = Math.round(vcpu * 1000) / 1000
  // Drop trailing ".0" / unnecessary zeros so whole numbers render as "1" not "1.0".
  return rounded.toString()
}

/**
 * Parse a vCPU float into an integer millicore (mCPU) value for the wire.
 * Inverse of {@link formatMcpuAsVcpu}.
 *
 * Rounds to the nearest integer mCPU so user-entered values like `0.5` survive
 * the round-trip exactly (`0.5 vCPU → 500 mCPU → "0.5"`). Returns `0` for
 * non-finite input.
 *
 * @example
 * parseVcpuToMcpu(0.5) // 500
 * parseVcpuToMcpu(1)   // 1000
 * parseVcpuToMcpu(2.5) // 2500
 */
export function parseVcpuToMcpu(vcpu: number): number {
  if (!Number.isFinite(vcpu) || vcpu <= 0) return 0
  return Math.round(vcpu * 1000)
}

/**
 * Resolves the effective CPU budget cost (in mCPU) for a size object.
 * Prefers the backend's cpu_mcpu field; falls back to the canonical catalog
 * when the backend didn't populate it (e.g., custom size unknown to ocf-core).
 *
 * SSOT for vCPU display in size dropdowns and pills — never use raw `size.cpu`
 * (the tt-backend cpuset count) for user-facing labels, because it ignores the
 * CPU allowance (XS reports `cpu=1` but the budget engine charges 500 mCPU).
 *
 * @example
 * effectiveCpuMcpu({ key: 'xs', cpu_mcpu: 500 }) // 500
 * effectiveCpuMcpu({ key: 'xs' })                // 500 (fallback to catalog)
 * effectiveCpuMcpu({ key: 'unknown' })           // 0 (no catalog entry)
 */
export function effectiveCpuMcpu(size: { key: string; cpu_mcpu?: number }): number {
  if (size.cpu_mcpu && size.cpu_mcpu > 0) return size.cpu_mcpu
  const fallback = CANONICAL_SIZE_CATALOG[size.key.toLowerCase() as keyof typeof CANONICAL_SIZE_CATALOG]
  return fallback ? fallback.cpu : 0
}

/**
 * Format a number with locale-specific thousand separators
 * @param value - Number to format
 * @param locale - Locale for formatting (required; e.g. 'fr-FR', or intlLocale(appLocale))
 * @returns Formatted number string (e.g., "1 234 567")
 *
 * @example
 * formatNumber(1234567, 'fr-FR') // "1 234 567"
 * formatNumber(1234567, 'en-US') // "1,234,567"
 */
export function formatNumber(value: number, locale: string): string {
  return value.toLocaleString(locale)
}

/**
 * Format a percentage value
 * @param value - Decimal value (0.5 for 50%)
 * @param decimals - Number of decimal places (default: 0)
 * @param locale - Locale for formatting (required; e.g. 'fr-FR', or intlLocale(appLocale))
 * @returns Formatted percentage string (e.g., "50 %", "33.33 %")
 *
 * @example
 * formatPercentage(0.5, 0, 'fr-FR') // "50 %"
 * formatPercentage(0.3333, 2, 'en-GB') // "33.33%"
 */
export function formatPercentage(
  value: number,
  decimals: number = 0,
  locale: string
): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

/**
 * Format a duration in seconds to a human-readable string
 * @param seconds - Duration in seconds
 * @returns Formatted duration string (e.g., "2h 30m", "45s")
 *
 * @example
 * formatDuration(9000) // "2h 30m"
 * formatDuration(90) // "1m 30s"
 * formatDuration(45) // "45s"
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  const parts: string[] = []
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`)

  return parts.join(' ')
}

/**
 * Truncate a string to a maximum length with ellipsis
 * @param text - String to truncate
 * @param maxLength - Maximum length (default: 50)
 * @param ellipsis - Ellipsis string (default: '...')
 * @returns Truncated string
 *
 * @example
 * truncate('A very long text that needs truncation', 20) // "A very long text ..."
 */
export function truncate(
  text: string,
  maxLength: number = 50,
  ellipsis: string = '...'
): string {
  if (!text || text.length <= maxLength) return text
  return text.substring(0, maxLength - ellipsis.length) + ellipsis
}

/**
 * Extract error message from axios error response
 * Provides consistent error message extraction across the application
 * @param error - Error object (typically from axios)
 * @param fallback - Fallback message if no error message found (default: 'An error occurred')
 * @returns Extracted error message
 *
 * @example
 * try {
 *   await axios.get('/api/endpoint')
 * } catch (err) {
 *   const message = extractErrorMessage(err, t('myStore.loadError'))
 *   error.value = message
 * }
 */
export function extractErrorMessage(
  error: any,
  fallback: string = 'An error occurred'
): string {
  const data = error?.response?.data
  // The backend answers { error_message }, { error: { message } }, { message }, { error, detail } or { error: "text" }.
  const bodyError = data?.error
  return (
    data?.error_message ||
    (typeof bodyError === 'object' && bodyError?.message) ||
    data?.message ||
    (typeof data?.detail === 'string' && data.detail) ||
    (typeof bodyError === 'string' && bodyError) ||
    // Axios' own text ("Network Error", "Request failed with status code N") is not for readers
    (!(error?.isAxiosError || error?.response || error?.request) && error?.message) ||
    fallback
  )
}

/**
 * ocf-core's refusal to add a member by an email no account has (#722). Its
 * message is a generic "Validation failed", so the box says it in its own words.
 */
export function isUnknownMemberEmail(error: any): boolean {
  const body = error?.response?.data?.error
  return error?.response?.status === 400 && body?.code === 'ENT004' && body?.details?.field === 'user_email'
}

/**
 * Format a duration in minutes for a reader.
 *
 * The estimate is stored as a number precisely so that the words around it can
 * be chosen here, once, in the reader's language — it used to be stored as the
 * English sentence "90 minutes", which a French learner then read in English.
 *
 * Hours appear only once there is at least one: "45 min", not "0 h 45".
 *
 * Not formatDuration, which takes seconds and words itself the same way in
 * every language — it renders elapsed time in a table, where "1h 30m" is a
 * measurement. This renders an estimate a learner reads in a sentence, which
 * is why it needs to know their language.
 *
 * @param minutes - whole minutes; 0 or absent means no estimate was given
 * @param locale - 'fr' or 'en'
 * @returns the duration, or an empty string when there is nothing to say
 *
 * @example
 * formatMinutes(90, 'fr')  // "1 h 30"
 * formatMinutes(90, 'en')  // "1h 30min"
 * formatMinutes(45, 'fr')  // "45 min"
 * formatMinutes(0, 'fr')   // ""
 */
export function formatMinutes(minutes: number | null | undefined, locale: string = 'fr'): string {
  if (!minutes || !Number.isFinite(minutes) || minutes <= 0) return ''

  const whole = Math.round(minutes)
  const hours = Math.floor(whole / 60)
  const rest = whole % 60
  const french = locale.startsWith('fr')

  if (!hours) return french ? `${rest} min` : `${rest}min`
  if (!rest) return french ? `${hours} h` : `${hours}h`
  return french ? `${hours} h ${rest}` : `${hours}h ${rest}min`
}

/**
 * Who a member box adds (ocf-core #722), and who gets a batch licence (#730).
 * The email decides on a core that reads it; the id is for the core still in
 * production, which ignores the email, and for an account with no email,
 * which only an admin can pick.
 * ponytail: drop user_id next to an email once ocf-core !932 and !941 are live.
 */
export function memberToAdd(userId: string, email: string): { user_id: string, user_email?: string } {
  return email ? { user_email: email, user_id: userId } : { user_id: userId }
}
