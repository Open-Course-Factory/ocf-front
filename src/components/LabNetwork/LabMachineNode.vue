<!--
  A machine on a lab's network drawing: a card with its kind's picture, its
  name in the machine's own colour and its distribution under it, and one
  handle per port on the card's side to drag a cable from.
-->
<template>
  <div
    class="editor-node node-machine"
    :class="{ 'is-selected': selected, 'is-step-machine': data.highlighted }"
    :style="{ '--machine-color': data.color }"
    :data-testid="`lab-machine-${data.name}`"
  >
    <div class="node-card">
      <i class="node-card-icon" :class="MACHINE_PICTURES[data.kind] || 'fas fa-desktop'" aria-hidden="true"></i>
      <Handle
        v-for="(port, index) in data.ports"
        :id="port"
        :key="port"
        type="source"
        :position="Position.Left"
        :title="port"
        :style="{ top: `${((index + 1) * 100) / (data.ports.length + 1)}%` }"
        :data-testid="`lab-port-${data.name}-${port}`"
      />
    </div>
    <span class="title node-name">{{ data.name }}</span>
    <span v-if="data.subtitle" class="node-subtitle">{{ data.subtitle }}</span>
    <span v-if="data.main" class="meta-badge node-main-badge" :title="t('labNetwork.mainHint')">{{ t('labNetwork.main') }}</span>
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { TEMPLATE_KIND_ICONS } from '../../utils/machineTemplateRules'

// A desk machine shows a monitor; network and storage kinds keep their own picture.
const MACHINE_PICTURES: Record<string, string> = { ...TEMPLATE_KIND_ICONS, server: 'fas fa-desktop', client: 'fas fa-desktop' }

defineProps<{
  // color: the machine's own (utils/labNetwork machineColor); subtitle: its distribution.
  // highlighted: the machine open on a run's drawing.
  data: { id: string, name: string, kind: string, main: boolean, ports: string[], color?: string, subtitle?: string, highlighted?: boolean }
  selected?: boolean
}>()
const { t } = useLabNetworkI18n()
</script>
