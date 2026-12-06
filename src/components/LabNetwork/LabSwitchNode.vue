<!--
  A switch on a lab's network drawing, or the Internet node: a card with its
  picture, its name and how many of its ports take a cable. A cable arrives
  on the side that faces its machine (utils/labNetwork sideFacing).
-->
<template>
  <div class="editor-node node-switch" :class="{ 'is-selected': selected, 'is-internet': data.kind === 'internet' }" :data-testid="`lab-switch-${data.name}`">
    <div class="node-card">
      <i class="node-card-icon" :class="data.kind === 'internet' ? 'fas fa-globe' : 'fas fa-network-wired'" aria-hidden="true"></i>
      <Handle v-for="side in SIDES" :id="side" :key="side" type="target" :position="side" />
    </div>
    <span class="title node-name">{{ data.name }}</span>
    <span class="node-subtitle">{{ t('labNetwork.switchCables', { n: data.portsInUse ?? 0 }, data.portsInUse ?? 0) }}</span>
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'

const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left]

defineProps<{
  data: { id: string, name: string, kind: 'lab' | 'internet', portsInUse?: number }
  selected?: boolean
}>()
const { t } = useLabNetworkI18n()
</script>
