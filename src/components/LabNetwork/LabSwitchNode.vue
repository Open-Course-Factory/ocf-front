<!--
  A switch on a lab's network drawing, or the Internet node: a cable arrives
  on the side that faces its machine (utils/labNetwork sideFacing).
-->
<template>
  <div class="editor-node node-switch" :class="{ 'is-selected': selected, 'is-internet': data.kind === 'internet' }" :data-testid="`lab-switch-${data.name}`">
    <Handle v-for="side in SIDES" :id="side" :key="side" type="target" :position="side" />
    <div class="node-head">
      <i class="icon" :class="data.kind === 'internet' ? 'fas fa-globe' : 'fas fa-network-wired'" aria-hidden="true"></i>
      <span class="title">{{ data.name }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'

const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left]

defineProps<{
  data: { id: string, name: string, kind: 'lab' | 'internet' }
  selected?: boolean
}>()
</script>
