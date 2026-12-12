<!--
  The machine a step's scripts run on, in a lab with several: the main one
  (an empty value) or another by name. A step may name the main one too, as lab
  files do and ocf-core takes it: shown as the main, stored as it is until the
  author picks.
-->
<template>
  <div class="form-group labinux-step-machine">
    <label for="step-machine">{{ t('labNetwork.stepMachine') }}</label>
    <select
      id="step-machine"
      class="form-control"
      :value="picked"
      :disabled="disabled"
      data-testid="step-machine"
      @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
    >
      <option value="">{{ t('labNetwork.stepMachineMain', { name: main?.name ?? '' }) }}</option>
      <option v-for="machine in others" :key="machine.id" :value="machine.name">{{ machine.name }}</option>
    </select>
    <span class="form-text">{{ t('labNetwork.stepMachineHint') }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import type { LabMachine } from '../../types/labNetwork'
import { isMainMachine, mainMachine } from '../../utils/labNetwork'

const props = defineProps<{ modelValue?: string, machines: LabMachine[], disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [name: string] }>()
const { t } = useLabNetworkI18n()

const main = computed(() => mainMachine(props.machines))
const picked = computed(() => (props.modelValue === main.value?.name ? '' : props.modelValue))
const others = computed(() => [...props.machines].filter(m => !isMainMachine(m)).sort((a, b) => a.order - b.order))
</script>

<style scoped>
.labinux-step-machine {
  max-width: 22rem;
}
</style>
