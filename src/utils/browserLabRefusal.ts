import type { NetworkProblem } from '../composables/useLabNetwork'

/**
 * What to say when ocf-core refuses a lab its browser run could not hold: too
 * large a network, or a machine that is not Debian. null for any other error.
 *
 * ocf-core owns the rule, the limits and the keys (models.LocalLabRunProblem).
 */
export function browserLabRefusal(err: any): NetworkProblem | null {
  const details = err?.response?.data?.error?.details
  if (details?.reason_key === 'browser_limits' && details.limits) {
    const { machines, switches, cables_per_machine: cables } = details.limits
    return { key: 'labNetwork.problem.browserLimits', params: { machines, switches, cables } }
  }
  return details?.reason_key === 'browser_image' ? { key: 'labNetwork.problem.browserImage' } : null
}
