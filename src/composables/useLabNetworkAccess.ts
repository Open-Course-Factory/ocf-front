/**
 * Whether a lab's Network tab shows, and how many machines the author's plan
 * lets a lab have. ocf-core decides both on save (multi_machine_labs, which
 * needs machine_templates, and the plan's max_machines_per_lab): this only
 * shapes the editor.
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
  const maxMachines = computed(() => usePermissionsStore().effectiveFeatures?.effective_features?.max_machines_per_lab ?? 1)

  return { networkTabEnabled, maxMachines }
}
