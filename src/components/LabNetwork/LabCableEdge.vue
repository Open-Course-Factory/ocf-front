<!--
  A cable on a lab's drawing: a smooth curve in its machine's colour, its
  port's name beside it as it leaves the machine, and its VLANs at the middle.
-->
<template>
  <BaseEdge :id="id" :path="curve[0]" :style="{ ...style, '--cable-color': data?.color }" />
  <EdgeLabelRenderer>
    <span v-if="data?.port" class="ocf-cable-port" :style="portPlace">{{ data.port }}</span>
    <span v-if="label" class="ocf-cable-vlan" :style="placed({ x: curve[1], y: curve[2] })">{{ label }}</span>
  </EdgeLabelRenderer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BaseEdge, EdgeLabelRenderer, getBezierPath, Position, type EdgeProps } from '@vue-flow/core'
import { portLabelCorner } from '../../utils/labNetwork'

const props = defineProps<EdgeProps<{ id: string, port?: string, color?: string }>>()

const curve = computed(() => getBezierPath({
  sourceX: props.sourceX,
  sourceY: props.sourceY,
  sourcePosition: props.sourcePosition ?? Position.Left,
  targetX: props.targetX,
  targetY: props.targetY,
  targetPosition: props.targetPosition ?? Position.Right
}))

// The gap keeps its size on screen, as the name does.
const PORT_GAP = 8
const portPlace = computed(() => {
  const port = { x: props.sourceX, y: props.sourceY }
  const { right, below } = portLabelCorner(props.sourcePosition ?? 'left', port, { x: props.targetX, y: props.targetY })
  const gap = `${PORT_GAP}px / var(--lab-zoom, 1)`
  return {
    position: 'absolute' as const,
    transform: `translate(calc(${port.x}px ${right ? '+' : '-'} ${gap}), calc(${port.y}px ${below ? '+' : '-'} ${gap} / 2)) translate(${right ? 0 : -100}%, ${below ? 0 : -100}%)`
  }
})

const placed = (at: { x: number, y: number }) => ({
  position: 'absolute' as const,
  transform: `translate(-50%, -50%) translate(${at.x}px, ${at.y}px)`
})
</script>
