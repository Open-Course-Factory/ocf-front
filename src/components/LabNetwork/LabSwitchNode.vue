<!--
  A switch on a lab's network drawing, or the Internet node: a card with its
  picture (a switch with a light per port, lit where a cable is plugged), its
  name and how many of its ports take a cable. A cable arrives on the side
  that faces its machine (utils/labNetwork sideFacing).
-->
<template>
  <div class="editor-node node-switch" :class="{ 'is-selected': selected, 'is-internet': data.kind === 'internet' }" :data-testid="`lab-switch-${data.name}`">
    <div class="node-card">
      <i v-if="data.kind === 'internet'" class="node-card-icon fas fa-globe" aria-hidden="true"></i>
      <span v-else class="ocf-switch-art" aria-hidden="true">
        <span v-for="(lit, port) in portLights" :key="port" class="ocf-switch-port" :class="{ 'is-lit': lit }"></span>
      </span>
      <Handle v-for="side in SIDES" :id="side" :key="side" type="target" :position="side" />
    </div>
    <span class="title node-name">{{ data.name }}</span>
    <span class="node-subtitle">{{ t('labNetwork.switchCables', { n: data.portsInUse ?? 0 }, data.portsInUse ?? 0) }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'

const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left]

const props = defineProps<{
  data: { id: string, name: string, kind: 'lab' | 'internet', portsInUse?: number }
  selected?: boolean
}>()
const { t } = useLabNetworkI18n()

// A lab switch has no port count of its own: it shows eight, more when more cables take one.
const SHOWN_PORTS = 8
const portLights = computed(() => {
  const inUse = props.data.portsInUse ?? 0
  return Array.from({ length: Math.max(SHOWN_PORTS, inUse) }, (_, port) => port < inUse)
})
</script>
