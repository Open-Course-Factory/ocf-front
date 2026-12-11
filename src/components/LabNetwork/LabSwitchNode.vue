<!--
  A switch on a lab's network drawing, or the Internet node: a card with its
  picture (a switch with a light per port, lit where a cable is plugged), its
  name and how many cables it takes, each plugged on its side (LabCableEnds).
-->
<template>
  <div class="editor-node node-switch" :class="{ 'is-selected': selected, 'is-internet': data.kind === 'internet' }" :data-testid="`lab-switch-${data.name}`">
    <div class="node-card">
      <i v-if="data.kind === 'internet'" class="node-card-icon fas fa-globe" aria-hidden="true"></i>
      <LabDeviceArt v-else kind="switch" :ports="shownPorts" :ports-in-use="data.ends.length" />
      <LabCableEnds :node="switchNodeId(data.id)" :device="data.name" type="target" :ends="data.ends" />
    </div>
    <span class="title node-name">{{ data.name }}</span>
    <span class="node-subtitle">{{ t('labNetwork.switchCables', { n: data.ends.length }, data.ends.length) }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { switchNodeId, type CableEnd } from '../../utils/labNetwork'
import LabCableEnds from './LabCableEnds.vue'
import LabDeviceArt from './LabDeviceArt.vue'

const props = defineProps<{
  data: { id: string, name: string, kind: 'lab' | 'internet', ends: CableEnd[] }
  selected?: boolean
}>()
const { t } = useLabNetworkI18n()

// A lab switch has no port count of its own: it shows eight, more when more cables take one.
const SHOWN_PORTS = 8
const shownPorts = computed(() => Math.max(SHOWN_PORTS, props.data.ends.length))
</script>
