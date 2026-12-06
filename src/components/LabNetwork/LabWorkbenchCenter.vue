<!--
  The lab editor's centre. With the multi-machine switches off it is the
  steps view alone, exactly as before. With them on, a Network tab sits beside
  the steps; the steps stay mounted underneath, unsaved edits included.
-->
<template>
  <div class="ocf-workbench-center-tabs">
    <TabStrip v-if="networkTabEnabled" :model-value="active" :tabs="tabs" :aria-label="t('labNetwork.canvasLabel')" @update:model-value="show" />
    <div v-show="active === 'steps' || !networkTabEnabled" :id="networkTabEnabled ? 'panel-steps' : undefined" :role="networkTabEnabled ? 'tabpanel' : undefined" class="ocf-workbench-steps">
      <slot />
    </div>
    <div v-if="networkTabEnabled && active === 'network'" id="panel-network" role="tabpanel" class="ocf-workbench-network">
      <LabNetworkTab :scenario-id="scenarioId" :lab-organization-id="labOrganizationId" :can-edit="canEdit" :allow-rewiring="allowRewiring" :in-browser="inBrowser" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import TabStrip from '../Common/TabStrip.vue'
import LabNetworkTab from './LabNetworkTab.vue'
import { useLabNetworkAccess } from '../../composables/useLabNetworkAccess'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'

defineProps<{ scenarioId: string, labOrganizationId: string | null, canEdit: boolean, allowRewiring?: boolean, inBrowser: boolean }>()
// Back on the steps after the network may have changed: the page re-reads the machines a step can name.
const emit = defineEmits<{ 'steps-shown': [] }>()

const { t } = useLabNetworkI18n()
const { networkTabEnabled } = useLabNetworkAccess()

const active = ref<'steps' | 'network'>('steps')
function show(tab: string) {
  active.value = tab === 'network' ? 'network' : 'steps'
  if (active.value === 'steps') emit('steps-shown')
}
// The page opens the machines tab from the lab's outline.
defineExpose({ show })

const tabs = computed(() => [
  { key: 'steps', label: t('labNetwork.tabSteps') },
  { key: 'network', label: t('labNetwork.tabNetwork') }
])
</script>

<style scoped>
/* display: contents keeps the steps view a direct child of the editor's
   flex column, laid out exactly as before the tabs. */
.ocf-workbench-center-tabs,
.ocf-workbench-steps {
  display: contents;
}

.ocf-workbench-network {
  flex: 1;
  min-height: 0;
  padding: var(--spacing-sm) 0;
}
</style>
