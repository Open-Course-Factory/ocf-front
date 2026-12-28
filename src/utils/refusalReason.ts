/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * ocf-core puts a refusal's reason in a different place by route: at the top
 * on a custom route ({reason, …}), under details on a generic one
 * ({error_code, details: {reason}}), and under error.details on an entity
 * hook ({error: {code, details: {reason}}}). One reader for all of them.
 */
export interface Refusal {
  /** '' when the refusal names none. */
  reason: string
  /** What came with the reason: the lab, the path, the classes. */
  details: Record<string, any>
}

export function refusalOf(err: any): Refusal {
  const data = err?.response?.data ?? {}
  for (const details of [data, data.details, data.error?.details]) {
    if (details?.reason) return { reason: details.reason, details }
  }
  return { reason: '', details: {} }
}
