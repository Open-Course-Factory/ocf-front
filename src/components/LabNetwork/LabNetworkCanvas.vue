<!--
  A lab's network drawn with Vue Flow: machines with their ports, switches,
  and the cables between them. It reports what the author does (a cable
  drawn, a node dropped, something clicked); the tab saves it.
-->
<template>
  <div ref="box" class="ocf-lab-canvas ocf-flow-theme" :class="{ 'is-for-run': forRun }" role="application" :aria-label="t('labNetwork.canvasLabel')" :title="hint || undefined">
    <VueFlow
      :nodes="nodes"
      :edges="shownEdges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      :nodes-draggable="!readonly"
      :nodes-connectable="!readonly"
      :edges-updatable="false"
      :delete-key-code="null"
      :snap-to-grid="true"
      :snap-grid="[10, 10]"
      :min-zoom="forRun ? 1 : 0.5"
      :max-zoom="1.2"
      fit-view-on-init
      @pane-ready="onPaneReady"
      @nodes-change="onNodesChange"
      @connect-start="onConnectStart"
      @connect="onConnect"
      @connect-end="onConnectEnd"
      @node-drag-stop="onNodeDragStop"
      @node-click="onNodeClick"
      @edge-click="onEdgeClick"
      @pane-click="emit('select', null)"
    >
      <Background :pattern-color="patternColor" :gap="16" />
      <Controls v-if="!forRun" :show-interactive="false" />
    </VueFlow>
    <p v-if="!nodes.length" class="ocf-lab-canvas-empty">{{ t('labNetwork.empty') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, markRaw, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { VueFlow, type Connection, type NodeChange, type VueFlowStore, type EdgeMouseEvent, type NodeDragEvent, type NodeMouseEvent } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import LabMachineNode from './LabMachineNode.vue'
import LabSwitchNode from './LabSwitchNode.vue'
import LabCableEdge from './LabCableEdge.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { withActiveCables } from '../../utils/labNetwork'

export type NetworkSelection = { type: 'machine' | 'switch' | 'cable', id: string } | null

const props = defineProps<{
  nodes: any[]
  edges: any[]
  readonly: boolean
  // A tooltip over the whole drawing, for what clicking it does.
  hint?: string
  // A learner's run: no zoom controls (the drawing fits its column), nodes
  // kept readable.
  forRun?: boolean
  // The node picked or open (its "machine:" or "switch:" id): its cables stand out.
  activeNode?: string
}>()
const emit = defineEmits<{
  cable: [machineId: string, port: string, switchId: string]
  move: [type: 'machine' | 'switch', id: string, at: { x: number, y: number }]
  select: [selection: NetworkSelection]
}>()

const { t } = useLabNetworkI18n()
const nodeTypes = { machine: markRaw(LabMachineNode), switch: markRaw(LabSwitchNode) }
const edgeTypes = { cable: markRaw(LabCableEdge) }
const shownEdges = computed(() => withActiveCables(props.edges, props.activeNode))

// New parts land on free cells, maybe off screen: show them all. Vue Flow
// fits only nodes it has measured, so the fit waits for their size.
const flow = shallowRef<Pick<VueFlowStore, 'fitView'> | null>(null)
let fitPending = false
watch(() => props.nodes.length, (count, before) => {
  if (count > before) fitPending = true
})

function onNodesChange(changes: NodeChange[]) {
  if (!fitPending || !changes.some(change => change.type === 'dimensions')) return
  fitPending = false
  flow.value?.fitView({ padding: 0.2 })
}

// Node ids are "machine:<id>" and "switch:<id>" (utils/labNetwork).
function partOf(nodeId: string): { type: 'machine' | 'switch', id: string } {
  const [type, id] = nodeId.split(':')
  return { type: type as 'machine' | 'switch', id }
}

// The port a cable is being drawn from, until it is dropped.
let drawingFrom: { machineId: string, port: string } | null = null

function onConnectStart({ nodeId, handleId }: { nodeId?: string, handleId?: string | null }) {
  const from = partOf(nodeId ?? '')
  drawingFrom = from.type === 'machine' && handleId ? { machineId: from.id, port: handleId } : null
}

function onConnect(connection: Connection) {
  drawingFrom = null
  const from = partOf(connection.source)
  const to = partOf(connection.target)
  if (from.type === 'machine' && to.type === 'switch' && connection.sourceHandle) {
    emit('cable', from.id, connection.sourceHandle, to.id)
  }
}

// Vue Flow connects only on a drop onto a handle, and a switch has one small
// handle: a port dropped anywhere on the switch is a cable too. A drop on the
// handle connected already (connect comes before connect-end), so drawingFrom
// is gone by then.
function onConnectEnd(event?: MouseEvent | TouchEvent) {
  const from = drawingFrom
  drawingFrom = null
  if (!from || !event) return
  const point = 'changedTouches' in event ? event.changedTouches[0] : event
  const nodeId = document.elementFromPoint(point.clientX, point.clientY)?.closest('.vue-flow__node')?.getAttribute('data-id')
  const to = partOf(nodeId ?? '')
  if (to.type === 'switch') emit('cable', from.machineId, from.port, to.id)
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

// The drawing fits its box again whenever the box changes size: a run's
// column, or the editor's when the part panel opens beside it.
const box = ref<HTMLElement | null>(null)
let resizes: ResizeObserver | undefined
function onPaneReady(store: VueFlowStore) {
  flow.value = store
  if (!box.value || !window.ResizeObserver) return
  resizes = new ResizeObserver(() => {
    if (box.value?.clientWidth) store.fitView({ padding: 0.15 })
  })
  resizes.observe(box.value)
}
onBeforeUnmount(() => resizes?.disconnect())
</script>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
@import '@vue-flow/controls/dist/style.css';
</style>

<style scoped>
.ocf-lab-canvas {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 420px;
  background: var(--color-background);
}

.ocf-lab-canvas.is-for-run {
  min-height: 240px;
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
