/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A date input's day ("YYYY-MM-DD", on the visitor's clock) and the time
 * ocf-core reads (RFC3339: a bare day once made it answer 500, #464).
 */

/** The day a date input shows for a time; '' for none. sv-SE writes a day that way. */
export const dayOf = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString('sv-SE') : ''

/** A day from its first second: an opening date. */
export const startOfDay = (day: string) => new Date(`${day}T00:00:00`).toISOString()

/** A day through its last second: "through that day", a deadline or an expiry. */
export const endOfDay = (day: string) => new Date(`${day}T23:59:59`).toISOString()
