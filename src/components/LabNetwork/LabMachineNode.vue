<!--
  A machine on a lab's network drawing: a card with its kind's picture
  (LabDeviceArt), its name in the machine's own colour and its distribution,
  all inside the card so that no cable crosses them, and its ports
  (LabCableEnds), to draw a cable from.
-->
<template>
  <div
    class="editor-node node-machine"
    :class="{ 'is-selected': selected, 'is-step-machine': data.highlighted }"
    :style="{ '--machine-color': data.color, '--machine-text-color': data.textColor }"
    :data-testid="`lab-machine-${data.name}`"
  >
    <LabDeviceArt :kind="data.kind" />
    <!-- The main machine: a small star in the card's corner, named on hover. -->
    <span v-if="data.main" class="node-main-badge" :title="t('labNetwork.mainHint')" :aria-label="t('labNetwork.main')">
      <Star :size="16" aria-hidden="true" />
    </span>
    <span class="title node-name" :class="{ 'is-shortened': cardName(data.name) !== data.name }" :title="data.name">{{ cardName(data.name) }}</span>
    <span v-if="data.subtitle" class="node-subtitle">{{ data.subtitle }}</span>
    <LabCableEnds :node="machineNodeId(data.id)" :device="data.name" type="source" :ends="data.ends" />
  </div>
</template>

<script setup lang="ts">
import { Star } from 'lucide-vue-next'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { cardName, machineNodeId, type CableEnd } from '../../utils/labNetwork'
import LabCableEnds from './LabCableEnds.vue'
import LabDeviceArt from './LabDeviceArt.vue'

defineProps<{
  // color, textColor: the machine's own and its name's (utils/labNetwork); subtitle: its distribution.
  // ends: its ports (utils/labNetwork cableEnds). highlighted: the machine open on a run's drawing.
  data: {
    id: string, name: string, kind: string, main: boolean, ends: CableEnd[]
    color?: string, textColor?: string, subtitle?: string, highlighted?: boolean
  }
  selected?: boolean
}>()
const { t } = useLabNetworkI18n()
</script>
