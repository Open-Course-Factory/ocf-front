<!--
  A switch on a lab's network drawing, or the Internet node: a card with its
  picture (a switch with a light per port, lit where a cable is plugged), its
  name and how many cables it takes, each plugged on its side (LabCableEnds).
-->
<template>
  <div class="editor-node node-switch" :class="{ 'is-selected': selected, 'is-internet': data.kind === 'internet' }" :data-testid="`lab-switch-${data.name}`">
    <Globe v-if="data.kind === 'internet'" :size="30" class="node-card-icon" aria-hidden="true" />
    <LabDeviceArt v-else kind="switch" :ports="shownPorts" :ports-in-use="data.ends.length" />
    <span class="title node-name" :class="{ 'is-shortened': cardName(data.name) !== data.name }" :title="data.name">{{ cardName(data.name) }}</span>
    <span class="node-subtitle">{{ t('labNetwork.switchCables', { n: data.ends.length }, data.ends.length) }}</span>
    <LabCableEnds :node="switchNodeId(data.id)" :device="data.name" type="target" :ends="data.ends" />
  </div>
</template>

<script setup lang="ts">
import { Globe } from 'lucide-vue-next'
import { computed } from 'vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { cardName, switchNodeId, type CableEnd } from '../../utils/labNetwork'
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
