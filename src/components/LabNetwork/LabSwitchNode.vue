<!--
  A switch on a lab's network drawing, or the Internet node: cables arrive
  on its one handle.
-->
<template>
  <div class="editor-node node-switch" :class="{ 'is-selected': selected, 'is-internet': data.kind === 'internet' }" :data-testid="`lab-switch-${data.name}`">
    <Handle type="target" :position="Position.Left" />
    <div class="node-head">
      <i class="icon" :class="data.kind === 'internet' ? 'fas fa-globe' : 'fas fa-network-wired'" aria-hidden="true"></i>
      <span class="title">{{ data.name }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'

defineProps<{
  data: { id: string, name: string, kind: 'lab' | 'internet' }
  selected?: boolean
}>()
</script>
