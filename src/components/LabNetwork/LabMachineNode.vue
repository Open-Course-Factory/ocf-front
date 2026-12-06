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
    <div class="node-card" :class="{ 'has-port-labels': data.portLabels }">
      <i class="node-card-icon" :class="MACHINE_PICTURES[data.kind] || 'fas fa-desktop'" aria-hidden="true"></i>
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
      <template v-if="data.portLabels">
        <span v-for="handle in handles" :key="`label-${handle.port}`" class="node-port-label" :class="`is-${handle.side}`" :style="handle.style">{{ handle.port }}</span>
      </template>
    </div>
    <span class="title node-name">{{ data.name }}</span>
    <span v-if="data.subtitle" class="node-subtitle">{{ data.subtitle }}</span>
    <span v-if="data.main" class="meta-badge node-main-badge" :title="t('labNetwork.mainHint')">{{ t('labNetwork.main') }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { TEMPLATE_KIND_ICONS } from '../../utils/machineTemplateRules'

// A desk machine shows a monitor; network and storage kinds keep their own picture.
const MACHINE_PICTURES: Record<string, string> = { ...TEMPLATE_KIND_ICONS, server: 'fas fa-desktop', client: 'fas fa-desktop' }

const props = defineProps<{
  // color: the machine's own (utils/labNetwork machineColor); subtitle: its distribution.
  // portSides: each port's side, facing its switch. highlighted: the machine open on a run's drawing.
  data: {
    id: string, name: string, kind: string, main: boolean, ports: string[]
    portSides?: Record<string, `${Position}`>, color?: string, subtitle?: string, highlighted?: boolean
    // The author's drawing names each port by its handle.
    portLabels?: boolean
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
