<!--
  A lab's network drawn with Vue Flow: machines with their ports, switches,
  and the cables between them. It reports what the author does (a cable
  drawn, a node dropped, something clicked); the tab saves it.
-->
<template>
  <div class="ocf-lab-canvas ocf-flow-theme" role="application" :aria-label="t('labNetwork.canvasLabel')" :title="hint || undefined">
    <VueFlow
      :nodes="nodes"
      :edges="edges"
      :node-types="nodeTypes"
      :nodes-draggable="!readonly"
      :nodes-connectable="!readonly"
      :edges-updatable="false"
      :delete-key-code="null"
      :snap-to-grid="true"
      :snap-grid="[10, 10]"
      :min-zoom="0.3"
      :max-zoom="1.5"
      fit-view-on-init
      @connect="onConnect"
      @node-drag-stop="onNodeDragStop"
      @node-click="onNodeClick"
      @edge-click="onEdgeClick"
      @pane-click="emit('select', null)"
    >
      <Background :pattern-color="patternColor" :gap="16" />
      <Controls :show-interactive="false" />
      <MiniMap />
    </VueFlow>
    <p v-if="!nodes.length" class="ocf-lab-canvas-empty">{{ t('labNetwork.empty') }}</p>
  </div>
</template>

<script setup lang="ts">
import { markRaw, onMounted, ref } from 'vue'
import { VueFlow, type Connection, type EdgeMouseEvent, type NodeDragEvent, type NodeMouseEvent } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'
import LabMachineNode from './LabMachineNode.vue'
import LabSwitchNode from './LabSwitchNode.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'

export type NetworkSelection = { type: 'machine' | 'switch' | 'cable', id: string } | null

defineProps<{
  nodes: any[]
  edges: any[]
  readonly: boolean
  // A tooltip over the whole drawing, for what clicking it does.
  hint?: string
}>()
const emit = defineEmits<{
  cable: [machineId: string, port: string, switchId: string]
  move: [type: 'machine' | 'switch', id: string, at: { x: number, y: number }]
  select: [selection: NetworkSelection]
}>()

const { t } = useLabNetworkI18n()
const nodeTypes = { machine: markRaw(LabMachineNode), switch: markRaw(LabSwitchNode) }

// Node ids are "machine:<id>" and "switch:<id>" (utils/labNetwork).
function partOf(nodeId: string): { type: 'machine' | 'switch', id: string } {
  const [type, id] = nodeId.split(':')
  return { type: type as 'machine' | 'switch', id }
}

function onConnect(connection: Connection) {
  const from = partOf(connection.source)
  const to = partOf(connection.target)
  if (from.type === 'machine' && to.type === 'switch' && connection.sourceHandle) {
    emit('cable', from.id, connection.sourceHandle, to.id)
  }
}

// One save per drop, not per pixel of the drag.
function onNodeDragStop({ node }: NodeDragEvent) {
  const part = partOf(node.id)
  emit('move', part.type, part.id, { x: Math.round(node.position.x), y: Math.round(node.position.y) })
}

function onNodeClick({ node }: NodeMouseEvent) {
  emit('select', partOf(node.id))
}

function onEdgeClick({ edge }: EdgeMouseEvent) {
  emit('select', { type: 'cable', id: edge.data.id })
}

// The grid follows the theme: Vue Flow's Background takes a colour, not a variable.
const patternColor = ref('')
onMounted(() => {
  patternColor.value = getComputedStyle(document.documentElement).getPropertyValue('--color-border-light').trim()
})
</script>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
@import '@vue-flow/controls/dist/style.css';
@import '@vue-flow/minimap/dist/style.css';
</style>

<style scoped>
.ocf-lab-canvas {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 420px;
  background: var(--color-background);
}

.ocf-lab-canvas-empty {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  max-width: 320px;
  margin: 0;
  text-align: center;
  color: var(--color-text-secondary);
  pointer-events: none;
}
</style>
