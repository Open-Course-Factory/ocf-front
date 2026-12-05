<!--
  A machine on a lab's network drawing: its template's kind, its name, the
  main machine's badge, and one handle per port to drag a cable from.
-->
<template>
  <div class="editor-node node-machine" :class="{ 'is-selected': selected, 'is-step-machine': data.highlighted }" :data-testid="`lab-machine-${data.name}`">
    <div class="node-head">
      <i class="icon" :class="TEMPLATE_KIND_ICONS[data.kind] || 'fas fa-server'" aria-hidden="true"></i>
      <span class="title">{{ data.name }}</span>
      <span v-if="data.main" class="meta-badge node-main-badge" :title="t('labNetwork.mainHint')">{{ t('labNetwork.main') }}</span>
    </div>
    <ul class="node-ports">
      <li v-for="port in data.ports" :key="port" class="node-port">
        <span>{{ port }}</span>
        <Handle :id="port" type="source" :position="Position.Right" :data-testid="`lab-port-${data.name}-${port}`" />
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { TEMPLATE_KIND_ICONS } from '../../utils/machineTemplateRules'

defineProps<{
  // highlighted: the machine the learner's current step runs on, on a run's drawing.
  data: { id: string, name: string, kind: string, main: boolean, ports: string[], highlighted?: boolean }
  selected?: boolean
}>()
const { t } = useLabNetworkI18n()
</script>
