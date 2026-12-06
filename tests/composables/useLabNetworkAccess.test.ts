/**
 * The lab's network needs both platform switches, and the multi-machine switch
 * alone says how many machines a lab may have: plans no longer cap them.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { computed, ref } from 'vue'

const flags = ref<Record<string, boolean>>({})
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: (name: string) => computed(() => !!flags.value[name]) })
}))

import { useLabNetworkAccess } from '../../src/composables/useLabNetworkAccess'

describe('useLabNetworkAccess', () => {
  beforeEach(() => {
    flags.value = { multi_machine_labs: true, machine_templates: true }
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

  it('lets a lab have the platform\'s 16 machines with multi-machine labs on, one with them off, whatever the plan', () => {
    expect(useLabNetworkAccess().maxMachines.value).toBe(16)
    flags.value = { multi_machine_labs: false, machine_templates: true }
    expect(useLabNetworkAccess().maxMachines.value).toBe(1)
  })
})
