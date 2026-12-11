<!--
  A machine on a lab's network drawing: a card with its kind's picture
  (LabDeviceArt), its
  name in the machine's own colour and its distribution under it, and one
  handle per port on the card's side to drag a cable from.
-->
<template>
  <div
    class="editor-node node-machine"
    :class="{ 'is-selected': selected, 'is-step-machine': data.highlighted }"
    :style="{ '--machine-color': data.color, '--machine-text-color': data.textColor }"
    :data-testid="`lab-machine-${data.name}`"
  >
    <div class="node-card">
      <LabDeviceArt :kind="data.kind" />
      <!-- The main machine: a small star in the card's corner, named on hover. -->
      <span v-if="data.main" class="node-main-badge" :title="t('labNetwork.mainHint')" :aria-label="t('labNetwork.main')">
        <i class="fas fa-star" aria-hidden="true"></i>
      </span>
      <Handle
        v-for="handle in handles"
        :id="handle.port"
        :key="handle.port"
        type="source"
        :position="handle.side"
        :title="handle.port"
        :style="handle.style"
        :data-testid="`lab-port-${data.name}-${handle.port}`"
      />
    </div>
    <span class="title node-name">{{ data.name }}</span>
    <span v-if="data.subtitle" class="node-subtitle">{{ data.subtitle }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import LabDeviceArt from './LabDeviceArt.vue'

const props = defineProps<{
  // color, textColor: the machine's own and its name's (utils/labNetwork); subtitle: its distribution.
  // portSides: each port's side, facing its switch. highlighted: the machine open on a run's drawing.
  data: {
    id: string, name: string, kind: string, main: boolean, ports: string[]
    portSides?: Record<string, `${Position}`>, color?: string, textColor?: string, subtitle?: string, highlighted?: boolean
  }
  selected?: boolean
}>()
const { t } = useLabNetworkI18n()

// Each port on its side of the card, the ports of one side spread evenly.
const handles = computed(() => {
  const side = (port: string) => (props.data.portSides?.[port] ?? 'left') as Position
  return props.data.ports.map(port => {
    const along = props.data.ports.filter(p => side(p) === side(port))
    const at = `${((along.indexOf(port) + 1) * 100) / (along.length + 1)}%`
    const vertical = side(port) === Position.Left || side(port) === Position.Right
    return { port, side: side(port), style: vertical ? { top: at } : { left: at } }
  })
})
</script>
