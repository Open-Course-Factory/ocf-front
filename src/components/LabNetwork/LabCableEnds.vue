<!--
  Where cables plug into a device of a lab's drawing: one handle per end on the
  side it is drawn on, those of one side spread evenly along it.
-->
<template>
  <Handle
    v-for="end in placed"
    :id="end.id"
    :key="end.id"
    :type="type"
    :position="end.side as Position"
    :title="type === 'source' ? end.id : undefined"
    :style="end.style"
    :data-testid="type === 'source' ? `lab-port-${device}-${end.id}` : undefined"
  />
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { Handle, useVueFlow, type Position } from '@vue-flow/core'
import type { CableEnd } from '../../utils/labNetwork'

const props = defineProps<{
  /** The device's node on the drawing, and its name. */
  node: string
  device: string
  /** source: a machine's ports, which cables are drawn from; target: the ends on a switch. */
  type: 'source' | 'target'
  ends: CableEnd[]
}>()

const placed = computed(() => props.ends.map(end => {
  const along = props.ends.filter(other => other.side === end.side)
  const at = `${((along.indexOf(end) + 1) * 100) / (along.length + 1)}%`
  return { ...end, style: end.side === 'left' || end.side === 'right' ? { top: at } : { left: at } }
}))

// Vue Flow measures a node's handles when its size changes, not when they move.
const { updateNodeInternals } = useVueFlow()
watch(placed, () => updateNodeInternals([props.node]), { flush: 'post' })
</script>
