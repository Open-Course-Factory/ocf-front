/**
 * Whether a lab's network shows, and how many machines a lab may have.
 * ocf-core decides both on save (multi_machine_labs, which needs
 * machine_templates; then its platform limit, 16 with the switch on and 1
 * off, which /users/me/features reports): this only shapes the editor. Plans
 * no longer cap machines; the lab's summed sizes must fit the plan instead.
 */
import { computed } from 'vue'
import { useFeatureFlags } from './useFeatureFlags'
import { usePermissionsStore } from '../stores/permissions'

/** ocf-core's LabMachinesCeiling: the most machines tt-backend runs for one lab. */
export const LAB_MACHINES_CEILING = 16

export function useLabNetworkAccess() {
  const flags = useFeatureFlags()
  const multiMachineLabs = flags.createReactiveFlag('multi_machine_labs')
  const machineTemplates = flags.createReactiveFlag('machine_templates')

  const networkTabEnabled = computed(() => multiMachineLabs.value && machineTemplates.value)

  // ocf-core's figure when it gives one. It sends 0 without an organization
  // context, and nothing before the features are read: the platform's own
  // rule then, as ocf-core applies it on save (LabMachinesCap: the switch on,
  // LabMachinesCeiling; off, one machine). Keep the two in step.
  const maxMachines = computed(() =>
    usePermissionsStore().effectiveFeatures?.max_machines_per_lab || (multiMachineLabs.value ? LAB_MACHINES_CEILING : 1))

  return { networkTabEnabled, maxMachines }
}
