<!--
  A lab's network drawn with Vue Flow: machines with their ports, switches,
  and the cables between them. It reports what the author does (a cable
  drawn, a node dropped, something clicked); the tab saves it.
-->
<template>
  <div ref="box" class="labinux-lab-canvas labinux-flow-theme" :class="{ 'is-for-run': forRun, 'is-small': zoom < SMALL_ZOOM, 'has-movable-cable': !readonly && pickedCable }" :style="{ '--lab-zoom': zoom }" role="application" :aria-label="t('labNetwork.canvasLabel')" :title="hint || undefined">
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
      :min-zoom="0.3"
      :max-zoom="1.2"
      fit-view-on-init
      @viewport-change="viewport => zoom = viewport.zoom"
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
      <Background :gap="19" />
      <Controls v-if="!forRun" :show-interactive="false" />
    </VueFlow>
    <p v-if="!nodes.length" class="labinux-lab-canvas-empty">{{ t('labNetwork.empty') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, markRaw, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { VueFlow, type Connection, type NodeChange, type VueFlowStore, type EdgeMouseEvent, type NodeDragEvent, type NodeMouseEvent } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import LabMachineNode from './LabMachineNode.vue'
import LabSwitchNode from './LabSwitchNode.vue'
import LabCableEdge from './LabCableEdge.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { provideMovingCable, useCableMove } from '../../composables/useCableMove'
import { withActiveCables, type CableDrop } from '../../utils/labNetwork'

export type NetworkSelection = { type: 'machine' | 'switch' | 'cable', id: string } | null

const props = defineProps<{
  nodes: any[]
  edges: any[]
  readonly: boolean
  // A tooltip over the whole drawing, for what clicking it does.
  hint?: string
  // A learner's run: no zoom controls, the drawing fits its column.
  forRun?: boolean
  // The node picked or open (its "machine:" or "switch:" id): its cables stand out.
  activeNode?: string
  // The cable picked: its ends may be dragged elsewhere.
  pickedCable?: string
}>()
const emit = defineEmits<{
  cable: [machineId: string, port: string, switchId: string]
  move: [type: 'machine' | 'switch', id: string, at: { x: number, y: number }]
  plug: [drop: CableDrop]
  select: [selection: NetworkSelection]
}>()

const { t } = useLabNetworkI18n()
const nodeTypes = { machine: markRaw(LabMachineNode), switch: markRaw(LabSwitchNode) }
const edgeTypes = { cable: markRaw(LabCableEdge) }
const shownEdges = computed(() => withActiveCables(props.edges, props.activeNode).map(edge => ({
  ...edge, data: { ...edge.data, movable: !props.readonly && edge.data?.id === props.pickedCable }
})))

// The drawing shrinks to fit its box; its text does not (editor-nodes.css), and
// below this scale the line under each name leaves it its room.
const SMALL_ZOOM = 0.8
const zoom = ref(1)

// New parts land on free cells, maybe off screen: show them all. Vue Flow
// fits only nodes it has measured, so the fit waits for their size.
const flow = shallowRef<VueFlowStore | null>(null)
let fitPending = false
watch(() => props.nodes.length, (count, before) => {
  if (count > before) fitPending = true
})

function onNodesChange(changes: NodeChange[]) {
  if (!fitPending || !changes.some(change => change.type === 'dimensions')) return
  fitPending = false
  fit()
}

// Twice: text keeps its size on screen, so a drawing made smaller has wider
// cards, measured once they are drawn.
function fit() {
  const fitOnce = () => flow.value?.fitView({ padding: 0.08 })
  fitOnce()
  requestAnimationFrame(() => requestAnimationFrame(fitOnce))
}

// Node ids are "machine:<id>" and "switch:<id>" (utils/labNetwork).
function partOf(nodeId: string): { type: 'machine' | 'switch', id: string } {
  const [type, id] = nodeId.split(':')
  return { type: type as 'machine' | 'switch', id }
}

// A switch takes any cable; a machine its own, or another's on a free port.
provideMovingCable(useCableMove({
  toDrawing: point => flow.value!.screenToFlowCoordinate(point),
  takes: (end, nodeId, cable) => partOf(nodeId).type === end && (
    end === 'switch'
    || props.edges.some(edge => edge.data.id === cable && edge.source === nodeId)
    || !!props.nodes.find(node => node.id === nodeId)?.data.freePort
  ),
  dropped: drop => emit('plug', drop)
}))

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
// The drawing fits its box again whenever the box changes size: a run's
// column, or the editor's when the part panel opens beside it.
const box = ref<HTMLElement | null>(null)
let resizes: ResizeObserver | undefined
function onPaneReady(store: VueFlowStore) {
  flow.value = store
  if (!box.value || !window.ResizeObserver) return
  resizes = new ResizeObserver(() => {
    if (box.value?.clientWidth) fit()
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
.labinux-lab-canvas {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 420px;
  background: var(--color-background);
}

.labinux-lab-canvas.is-for-run {
  min-height: 240px;
}

.labinux-lab-canvas-empty {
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
