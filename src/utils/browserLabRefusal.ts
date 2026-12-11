import type { NetworkProblem } from '../composables/useLabNetwork'

/**
 * What to say when ocf-core refuses a lab its browser run could not hold: too
 * large a network, or a machine that is not Debian. null for any other error.
 *
 * ocf-core owns the rule and the sizes (models.LocalLabRunProblem), and sends
 * both as one English sentence on the field "machine": change the two sides
 * together.
 */
export function browserLabRefusal(err: any): NetworkProblem | null {
  const details = err?.response?.data?.error?.details
  if (err?.response?.status !== 400 || details?.field !== 'machine') return null
  const reason = String(details.reason)
  const sizes = /at most (\d+) machines, (\d+) switches and (\d+) cables/.exec(reason)
  if (sizes) {
    const [, machines, switches, cables] = sizes
    return { key: 'labNetwork.problem.browserLimits', params: { machines, switches, cables } }
  }
  return reason.includes('Debian only') ? { key: 'labNetwork.problem.browserImage' } : null
}
