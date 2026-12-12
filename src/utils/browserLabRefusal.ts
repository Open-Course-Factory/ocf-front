import type { NetworkProblem } from '../composables/useLabNetwork'
import { browserRefusalOf } from './machineTemplateRules'

/**
 * What to say when ocf-core refuses a lab its browser run could not hold: too
 * large a network, a machine that is not Debian, or a virtual machine or one
 * with extra disks. null for any other error.
 *
 * ocf-core owns the rule, the limits and the keys (models.LocalLabRunProblem).
 */
export function browserLabRefusal(err: any): NetworkProblem | null {
  const details = err?.response?.data?.error?.details
  if (details?.reason_key === 'browser_limits' && details.limits) {
    const { machines, switches, cables_per_machine: cables } = details.limits
    return { key: 'labNetwork.problem.browserLimits', params: { machines, switches, cables } }
  }
  const key = BROWSER_REFUSALS[details?.reason_key]
  return key ? { key } : null
}

// ocf-core's other keys (models.LocalLabRun*), each with its own words.
const BROWSER_REFUSALS: Record<string, string> = {
  browser_image: 'labNetwork.problem.browserImage',
  browser_vm_or_disks: 'labNetwork.problem.browserVmOrDisks'
}

/**
 * The words for why a template's machine cannot run in the browser: those of
 * ocf-core's reason (browser_refusal), else the general ones.
 */
export function notInBrowserMessageKey(template: Parameters<typeof browserRefusalOf>[0]): string {
  return BROWSER_REFUSALS[browserRefusalOf(template)] ?? 'machineTemplates.pickerNotBrowserReady'
}
