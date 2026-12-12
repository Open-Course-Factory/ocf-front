<!--
  A cable on a lab's drawing: a smooth curve in its machine's colour, its
  port's name beside it as it leaves the machine, and its VLANs at the middle.
  Picked by the author, it has a handle at each end, to drag it to another side
  or another device (useCableMove).
-->
<template>
  <BaseEdge :id="id" :path="curve[0]" :style="{ ...style, '--cable-color': data?.color }" />
  <EdgeLabelRenderer>
    <span v-if="data?.port" class="labinux-cable-port" :style="portPlace">{{ data.port }}</span>
    <span v-if="label" class="labinux-cable-vlan" :style="placed({ x: curve[1], y: curve[2] })">{{ label }}</span>
    <template v-if="data?.movable">
      <span
        v-for="(end, kind) in ends"
        :key="kind"
        class="labinux-cable-handle nodrag nopan"
        :class="{ 'is-held': moved?.end === kind }"
        :style="{ ...placed(end.at), '--cable-color': data.color }"
        :title="t('labNetwork.moveEnd')"
        :data-testid="`lab-cable-end-${kind}`"
        @pointerdown.stop.prevent="moving?.grabEnd(data!.id, kind, $event)"
      ></span>
    </template>
  </EdgeLabelRenderer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BaseEdge, EdgeLabelRenderer, getBezierPath, Position, type EdgeProps } from '@vue-flow/core'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { useMovingCable, type CableEndKind } from '../../composables/useCableMove'
import { portLabelCorner } from '../../utils/labNetwork'

const props = defineProps<EdgeProps<{ id: string, port?: string, color?: string, movable?: boolean }>>()
const { t } = useLabNetworkI18n()

// This cable's end being moved, if any: drawn under the pointer, from the side
// it would plug into.
const moving = useMovingCable()
const moved = computed(() => {
  const move = moving?.move.value
  return move && move.cable === props.data?.id ? move : undefined
})
const ends = computed(() => {
  const end = (kind: CableEndKind, x: number, y: number, side: Position) => (moved.value?.end === kind
    ? { at: moved.value.at, side: (moved.value.over?.side ?? side) as Position }
    : { at: { x, y }, side })
  return {
    machine: end('machine', props.sourceX, props.sourceY, props.sourcePosition ?? Position.Left),
    switch: end('switch', props.targetX, props.targetY, props.targetPosition ?? Position.Right)
  }
})

const curve = computed(() => getBezierPath({
  sourceX: ends.value.machine.at.x,
  sourceY: ends.value.machine.at.y,
  sourcePosition: ends.value.machine.side,
  targetX: ends.value.switch.at.x,
  targetY: ends.value.switch.at.y,
  targetPosition: ends.value.switch.side
}))

// The gap keeps its size on screen, as the name does.
const PORT_GAP = 8
const portPlace = computed(() => {
  const { at, side } = ends.value.machine
  const { right, below } = portLabelCorner(side, at, ends.value.switch.at, { id: props.data?.port ?? '', among: props.sourceNode?.data.ends ?? [] })
  const gap = `${PORT_GAP}px / var(--lab-zoom, 1)`
  return {
    position: 'absolute' as const,
    transform: `translate(calc(${at.x}px ${right ? '+' : '-'} ${gap}), calc(${at.y}px ${below ? '+' : '-'} ${gap} / 2)) translate(${right ? 0 : -100}%, ${below ? 0 : -100}%)`
  }
})

const placed = (at: { x: number, y: number }) => ({
  position: 'absolute' as const,
  transform: `translate(-50%, -50%) translate(${at.x}px, ${at.y}px)`
})
</script>
