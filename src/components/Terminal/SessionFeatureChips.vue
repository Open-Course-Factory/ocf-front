<!-- The optional features of a session (Docker…), switched on and off one by one. -->
<template>
  <fieldset class="labinux-feature-chips">
    <legend>{{ t('sessionFeatureChips.label') }}</legend>
    <label
      v-for="feature in shownFeatures"
      :key="feature.key"
      class="feature-chip"
      :class="{ disabled: !feature.allowed }"
      :title="feature.allowed ? feature.description : reasonText(feature.reason)"
    >
      <input
        type="checkbox"
        :checked="enabled[feature.key]"
        :disabled="!feature.allowed || disabled"
        @change="emit('toggle', feature.key, ($event.target as HTMLInputElement).checked)"
      />
      <span class="feature-chip-text">
        <strong>{{ feature.name }}</strong>
        <small>{{ feature.allowed ? feature.description : reasonText(feature.reason) }}</small>
      </span>
    </label>
  </fieldset>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSessionOptionReason } from '../../composables/useSessionOptionReason'
import { useTranslations } from '../../composables/useTranslations'
import type { SessionOptionFeature } from '../../types/terminal'

const props = defineProps<{
  features: SessionOptionFeature[]
  enabled: Record<string, boolean>
  disabled?: boolean
}>()
const emit = defineEmits<{ toggle: [key: string, enabled: boolean] }>()

const { t } = useTranslations({
  en: { sessionFeatureChips: { label: 'Additional options' } },
  fr: { sessionFeatureChips: { label: 'Options supplémentaires' } }
})
const { reasonText } = useSessionOptionReason()

// What the member can switch on first, the locked options after: never mixed.
const shownFeatures = computed(() => [...props.features.filter(f => f.allowed), ...props.features.filter(f => !f.allowed)])
</script>

<style scoped>
.labinux-feature-chips {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  min-width: 0;
  margin: 0 0 var(--spacing-md);
  padding: 0;
  border: 0;
}

.labinux-feature-chips legend {
  margin-bottom: var(--spacing-sm);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.feature-chip {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.feature-chip.disabled {
  color: var(--color-text-muted);
  cursor: not-allowed;
}

.feature-chip input {
  flex: none;
  width: 20px;
  height: 20px;
  margin: 1px 0 0;
  accent-color: var(--color-primary);
}

.feature-chip-text {
  display: flex;
  flex-direction: column;
}

.feature-chip-text strong {
  font-weight: var(--font-weight-semibold);
}

.feature-chip-text small {
  color: var(--color-text-muted);
}
</style>
