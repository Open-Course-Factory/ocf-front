<!--
  The lab editor's body. With the multi-machine switches off it is the steps
  view alone, exactly as before. With them on, the steps go in the right column
  of a workspace laid out as a run: the equipment, then a tab per machine.
-->
<template>
  <LabEditorWorkspace
    v-if="networkTabEnabled"
    :scenario-id="scenarioId"
    :lab-organization-id="labOrganizationId"
    :can-edit="canEdit"
    :allow-rewiring="allowRewiring"
    :machine="machine"
    :step-key="stepKey"
    :step-machine="stepMachine"
    @machines="machines => emit('machines', machines)"
    @update:dirty="dirty => emit('update:dirty', dirty)"
  >
    <slot />
  </LabEditorWorkspace>
  <!-- display: contents keeps the steps view laid out by the page, as before. -->
  <div v-else class="labinux-workbench-steps">
    <slot />
  </div>
</template>

<script setup lang="ts">
import LabEditorWorkspace from './LabEditorWorkspace.vue'
import { useLabNetworkAccess } from '../../composables/useLabNetworkAccess'
import type { LabMachine } from '../../types/labNetwork'

defineProps<{
  scenarioId: string
  labOrganizationId: string | null
  canEdit: boolean
  allowRewiring?: boolean
  machine: string
  stepKey?: string | null
  stepMachine?: string
}>()
const emit = defineEmits<{ machines: [machines: LabMachine[]], 'update:dirty': [dirty: boolean] }>()

const { networkTabEnabled } = useLabNetworkAccess()
</script>

<style scoped>
.labinux-workbench-steps {
  display: contents;
}
</style>
