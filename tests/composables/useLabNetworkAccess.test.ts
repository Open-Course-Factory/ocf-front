/**
 * The Network tab needs both platform switches, and the author's plan says
 * how many machines a lab may have.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { computed, ref } from 'vue'

const flags = ref<Record<string, boolean>>({})
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: (name: string) => computed(() => !!flags.value[name]) })
}))
const features = ref<any>(null)
vi.mock('../../src/stores/permissions', () => ({
  usePermissionsStore: () => ({ get effectiveFeatures() { return features.value } })
}))

import { useLabNetworkAccess } from '../../src/composables/useLabNetworkAccess'

describe('useLabNetworkAccess', () => {
  beforeEach(() => {
    flags.value = { multi_machine_labs: true, machine_templates: true }
    features.value = { effective_features: { max_machines_per_lab: 4 } }
  })

  it('shows the Network tab with both switches on', () => {
    expect(useLabNetworkAccess().networkTabEnabled.value).toBe(true)
  })

  it('hides it when either switch is off', () => {
    flags.value = { multi_machine_labs: true, machine_templates: false }
    expect(useLabNetworkAccess().networkTabEnabled.value).toBe(false)
    flags.value = { multi_machine_labs: false, machine_templates: true }
    expect(useLabNetworkAccess().networkTabEnabled.value).toBe(false)
  })

  it('reads the plan\'s machines per lab, one while it is unknown', () => {
    expect(useLabNetworkAccess().maxMachines.value).toBe(4)
    features.value = null
    expect(useLabNetworkAccess().maxMachines.value).toBe(1)
  })
})
