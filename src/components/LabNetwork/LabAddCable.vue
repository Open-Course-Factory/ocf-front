<!--
  Adds a cable from two lists, a free port and a switch: the way to cable a lab
  with the keyboard, and to cable a switch that has no cable yet, where the
  drawing offers nothing to click.
-->
<template>
  <fieldset class="form-group labinux-add-cable" data-testid="lab-add-cable">
    <legend class="form-label">{{ t('labNetwork.addCable') }}</legend>
    <div class="labinux-lab-panel-row">
      <select v-model="portKey" class="form-control" :aria-label="t('labNetwork.addCablePort')" :disabled="!ports.length" data-testid="lab-add-cable-port">
        <option v-for="port in ports" :key="keyOf(port)" :value="keyOf(port)">{{ port.label }}</option>
      </select>
      <select v-model="switchId" class="form-control" :aria-label="t('labNetwork.addCableSwitch')" :disabled="!switches.length" data-testid="lab-add-cable-switch">
        <option v-for="sw in switches" :key="sw.id" :value="sw.id">{{ sw.name }}</option>
      </select>
      <button type="button" class="btn btn-sm btn-outline-primary" :disabled="!chosenPort || !switchId" data-testid="lab-add-cable-submit" @click="add">
        <Plus :size="16" aria-hidden="true" /> {{ t('labNetwork.add') }}
      </button>
    </div>
    <span class="labinux-lab-panel-slot form-text">{{ ports.length ? '' : t('labNetwork.addCableNoPort') }}</span>
  </fieldset>
</template>

<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import { computed, ref, watchEffect } from 'vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'

export interface FreePort { machineId: string, port: string, label: string }

const props = defineProps<{
  ports: FreePort[]
  switches: { id: string, name: string }[]
}>()
const emit = defineEmits<{ add: [machineId: string, port: string, switchId: string] }>()
const { t } = useLabNetworkI18n()

const keyOf = (port: FreePort) => `${port.machineId}/${port.port}`
const portKey = ref('')
const switchId = ref('')
// The first of each list, until the author picks another; again when a pick leaves the list.
watchEffect(() => {
  if (!props.ports.some(p => keyOf(p) === portKey.value)) portKey.value = props.ports[0] ? keyOf(props.ports[0]) : ''
  if (!props.switches.some(s => s.id === switchId.value)) switchId.value = props.switches[0]?.id ?? ''
})
const chosenPort = computed(() => props.ports.find(p => keyOf(p) === portKey.value))

function add() {
  if (chosenPort.value) emit('add', chosenPort.value.machineId, chosenPort.value.port, switchId.value)
}
</script>

<style scoped>
/* A fieldset only to name the group: it draws nothing of its own. */
.labinux-add-cable {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
</style>
