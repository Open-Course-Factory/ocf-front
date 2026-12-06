/**
 * The lab's network needs both platform switches, and ocf-core says how many
 * machines a lab may have: the platform's limit, no longer a plan's.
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
    features.value = { max_machines_per_lab: 16, effective_features: {} }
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

  it('reads the machines a lab may have from ocf-core\'s answer', () => {
    features.value = { max_machines_per_lab: 8, effective_features: {} }
    expect(useLabNetworkAccess().maxMachines.value).toBe(8)
  })
  it('falls back to the platform limit while ocf-core reports none: not read yet, or no organization context', () => {
    features.value = null
    expect(useLabNetworkAccess().maxMachines.value).toBe(16)
    features.value = { max_machines_per_lab: 0, effective_features: {} }
    expect(useLabNetworkAccess().maxMachines.value).toBe(16)
    flags.value = { multi_machine_labs: false, machine_templates: true }
    expect(useLabNetworkAccess().maxMachines.value).toBe(1)
  })
})
