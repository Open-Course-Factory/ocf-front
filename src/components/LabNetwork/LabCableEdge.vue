<!--
  A cable on a lab's drawing: a smooth curve in its machine's colour, its
  port's name near the machine's end (off the card), and its VLANs at the
  middle.
-->
<template>
  <BaseEdge :id="id" :path="curve[0]" :style="{ ...style, '--cable-color': data?.color }" />
  <EdgeLabelRenderer>
    <span v-if="data?.port" class="ocf-cable-port" :style="placed(portAt)">{{ data.port }}</span>
    <span v-if="label" class="ocf-cable-vlan" :style="placed({ x: curve[1], y: curve[2] })">{{ label }}</span>
  </EdgeLabelRenderer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BaseEdge, EdgeLabelRenderer, getBezierPath, Position, type EdgeProps } from '@vue-flow/core'

const props = defineProps<EdgeProps<{ id: string, port?: string, color?: string }>>()

const curve = computed(() => getBezierPath({
  sourceX: props.sourceX,
  sourceY: props.sourceY,
  sourcePosition: props.sourcePosition ?? Position.Left,
  targetX: props.targetX,
  targetY: props.targetY,
  targetPosition: props.targetPosition ?? Position.Right
}))

// Just off the machine's port, along the cable, so the name reads as the port's.
const NEAR_PORT = 0.2
const portAt = computed(() => ({
  x: props.sourceX + (props.targetX - props.sourceX) * NEAR_PORT,
  y: props.sourceY + (props.targetY - props.sourceY) * NEAR_PORT
}))

const placed = (at: { x: number, y: number }) => ({
  position: 'absolute' as const,
  transform: `translate(-50%, -50%) translate(${at.x}px, ${at.y}px)`
})
</script>
