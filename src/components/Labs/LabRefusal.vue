<!--
  Why a lab cannot start, in a few words that open the whole sentence on a
  tap, so a phone or a tablet reads it too, with the way out when there is
  one. The sentence opens over the whole of the nearest positioned ancestor
  (the poster), so nothing beside it moves; it can be long, and a compact
  poster has room for it nowhere else.
-->

<template>
  <span class="labinux-lab-refusal">
    <button type="button" class="labinux-lab-refusal-label" :aria-expanded="open" data-testid="lab-refusal" @click="open = !open">
      <Lock :size="14" aria-hidden="true" />{{ label }}
    </button>
    <span v-if="open" class="labinux-lab-refusal-full" data-testid="lab-refusal-full">
      <!-- The way out first: a long sentence scrolls under it, the link stays in sight. -->
      <span class="labinux-lab-refusal-head">
        <router-link v-if="action" :to="action.to" class="labinux-lab-refusal-link">{{ action.label }} ›</router-link>
        <button type="button" class="labinux-lab-refusal-close" :aria-label="t('labRefusal.close')" :title="t('labRefusal.close')" data-testid="lab-refusal-close" @click="open = false">
          <X :size="16" aria-hidden="true" />
        </button>
      </span>
      <span class="labinux-lab-refusal-sentence">{{ sentence }}</span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Lock, X } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import type { LabAction } from '../../composables/useLabAvailability'

defineProps<{
  label: string
  sentence: string
  action?: LabAction | null
}>()

const { t } = useTranslations({
  en: { labRefusal: { close: 'Close' } },
  fr: { labRefusal: { close: 'Fermer' } }
})

const open = ref(false)
</script>

<style scoped>
/* Inline, so the lock stays beside the words when a long label wraps. */
.labinux-lab-refusal-label {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-warning-text);
  font-size: inherit;
  font-weight: var(--font-weight-semibold);
  text-align: end;
  cursor: pointer;
}

.labinux-lab-refusal-label svg {
  margin-right: 4px;
  vertical-align: -2px;
}

.labinux-lab-refusal-full {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 10px 12px;
  overflow: hidden;
  background: var(--color-bg-primary);
  font-size: var(--font-size-sm);
  line-height: 1.45;
  color: var(--color-text-primary);
  white-space: normal;
  text-align: left;
}

.labinux-lab-refusal-head {
  display: flex;
  align-items: center;
  align-self: stretch;
  gap: 8px;
}

.labinux-lab-refusal-sentence {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.labinux-lab-refusal-link {
  color: var(--color-link);
  font-weight: var(--font-weight-bold);
}

.labinux-lab-refusal-close {
  display: inline-flex;
  margin-left: auto;
  padding: 4px;
  border: 0;
  background: none;
  color: var(--color-text-secondary);
}
</style>
