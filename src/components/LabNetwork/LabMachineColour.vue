<!--
  A machine's colour, the same on every page: one of six, or automatic, by its
  place in the list. Each is named, and the one chosen is ticked.
-->
<template>
  <fieldset class="labinux-machine-colour" :disabled="readonly" data-testid="lab-part-colour">
    <legend class="form-label">{{ t('labNetwork.colour') }}</legend>
    <label class="labinux-machine-colour-automatic" :class="{ 'is-chosen': !chosen }">
      <input type="radio" name="lab-machine-colour" value="" :checked="!chosen" @change="emit('pick', '')" />
      <Monitor :size="16" :style="{ color: machineColor({ order }) }" aria-hidden="true" />
      {{ t('labNetwork.colourAutomatic') }}
    </label>
    <div class="labinux-machine-colour-swatches">
      <label
        v-for="(value, key) in MACHINE_COLORS"
        :key="key"
        class="labinux-machine-colour-swatch"
        :class="{ 'is-chosen': chosen === key }"
        :style="{ background: value }"
        :title="t(`labNetwork.colours.${key}`)"
      >
        <input type="radio" name="lab-machine-colour" :value="key" :checked="chosen === key" :aria-label="t(`labNetwork.colours.${key}`)" @change="emit('pick', key)" />
        <Check v-if="chosen === key" :size="16" aria-hidden="true" />
      </label>
    </div>
    <span class="form-text" data-testid="lab-part-colour-said">{{ chosen ? t(`labNetwork.colours.${chosen}`) : t('labNetwork.colourByPlace') }}</span>
  </fieldset>
</template>

<script setup lang="ts">
import { Check, Monitor } from 'lucide-vue-next'
import { computed } from 'vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { MACHINE_COLORS, machineColor, type MachineColorKey } from '../../utils/labNetwork'

const props = defineProps<{ order: number, color?: string, readonly: boolean }>()
const emit = defineEmits<{ pick: [color: MachineColorKey | ''] }>()

const { t } = useLabNetworkI18n()

// One this page does not know is drawn as automatic (machineColor): said so too.
const chosen = computed(() => (props.color && props.color in MACHINE_COLORS ? props.color as MachineColorKey : ''))
</script>

<style scoped>
.labinux-machine-colour {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.labinux-machine-colour > legend {
  margin: 0;
}

.labinux-machine-colour-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
}

.labinux-machine-colour label {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  margin: 0;
  border-radius: var(--border-radius-md);
  line-height: 1;
  cursor: pointer;
}

.labinux-machine-colour-automatic {
  align-self: flex-start;
  gap: var(--spacing-xs);
  padding: 0 var(--spacing-sm);
  border: var(--border-width-thin) solid var(--color-border-medium);
  font-size: var(--font-size-sm);
}

.labinux-machine-colour-swatch {
  width: 32px;
  color: var(--color-white);
}

.labinux-machine-colour-swatch > svg {
  color: inherit;
}

/* The radio covers its label: clicked and focused there, drawn by the label. */
.labinux-machine-colour input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: inherit;
}

.labinux-machine-colour label.is-chosen {
  box-shadow: 0 0 0 2px var(--color-surface), 0 0 0 4px var(--color-text-primary);
}

.labinux-machine-colour label:has(:focus-visible) {
  outline: 2px solid var(--color-primary);
  outline-offset: 5px;
}

.labinux-machine-colour:disabled label {
  cursor: default;
}

.labinux-machine-colour .form-text {
  margin: 0;
}
</style>
