/**
 * Whether a lab's network shows, and how many machines a lab may have.
 * ocf-core decides both on save, from its platform switches alone: plans no
 * longer cap machines (the lab's summed sizes must fit the plan instead). This
 * only shapes the editor, and reads the same switches through the feature
 * flags, never the subscription answer, which an organization without a
 * subscription does not have.
 */
import { computed } from 'vue'
import { useFeatureFlags } from './useFeatureFlags'

/**
 * ocf-core's LabMachinesCeiling, the most machines tt-backend runs for one lab
 * (LabMachinesCap: the multi_machine_labs switch on, this; off, one machine).
 * Keep the two in step; ocf-core refuses more on save with too_many_machines.
 */
export const LAB_MACHINES_CEILING = 16

export function useLabNetworkAccess() {
  const flags = useFeatureFlags()
  const multiMachineLabs = flags.createReactiveFlag('multi_machine_labs')
  const machineTemplates = flags.createReactiveFlag('machine_templates')

  const networkTabEnabled = computed(() => multiMachineLabs.value && machineTemplates.value)
  const maxMachines = computed(() => multiMachineLabs.value ? LAB_MACHINES_CEILING : 1)

  return { networkTabEnabled, maxMachines }
}
