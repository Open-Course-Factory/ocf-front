/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Why ocf-core refuses a learning path change: one shape for every route,
 * {error: {code, message, details: {reason, …}}}, the details carrying what
 * goes with the reason (the lab, the path, the classes).
 */
export interface Refusal {
  /** '' when the refusal names none. */
  reason: string
  details: Record<string, any>
}

export function refusalOf(err: any): Refusal {
  const details = err?.response?.data?.error?.details
  return details?.reason ? { reason: details.reason, details } : { reason: '', details: {} }
}
