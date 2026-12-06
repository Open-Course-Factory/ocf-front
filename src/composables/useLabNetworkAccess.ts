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

export function useLabNetworkAccess() {
  const flags = useFeatureFlags()
  const multiMachineLabs = flags.createReactiveFlag('multi_machine_labs')
  const machineTemplates = flags.createReactiveFlag('machine_templates')

  const networkTabEnabled = computed(() => multiMachineLabs.value && machineTemplates.value)

  // Unknown (features not loaded, an older ocf-core) reads as one machine.
  const maxMachines = computed(() => usePermissionsStore().effectiveFeatures?.max_machines_per_lab ?? 1)

  return { networkTabEnabled, maxMachines }
}
