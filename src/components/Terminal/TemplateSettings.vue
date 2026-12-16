<!-- The settings of a ready-made machine: what its template decided, and its name. -->
<template>
  <MachineSettingsPanel
    :title="template.title || template.name"
    :description="template.description"
    :loading="starting"
    :disabled="busy || !!refusal"
    :remaining="remaining"
    :message="refusal"
    data-testid="template-settings"
    @start="emit('start', name.trim())"
    @back="emit('back')"
  >
    <dl class="labinux-template-facts">
      <dt>{{ t('templateSettings.system') }}</dt>
      <dd>{{ system || '—' }}</dd>
      <dt>{{ t('templateSettings.size') }}</dt>
      <dd>{{ size }}</dd>
      <template v-if="features.length">
        <dt>{{ t('templateSettings.features') }}</dt>
        <dd>{{ features.join(', ') }}</dd>
      </template>
    </dl>

    <TerminalAdvancedOptions v-model="name" name-only :name-placeholder="template.title || template.name" :disabled="starting" />
  </MachineSettingsPanel>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import MachineSettingsPanel from './MachineSettingsPanel.vue'
import TerminalAdvancedOptions from './TerminalAdvancedOptions.vue'
import { useTranslations } from '../../composables/useTranslations'
import type { MachineTemplate } from '../../types/machineTemplate'

const props = defineProps<{
  template: MachineTemplate
  system: string
  size: string
  features: string[]
  remaining?: number
  /** Why ocf-core would refuse to start it; '' when it would not. */
  refusal: string
  starting: boolean
  /** Another machine is on its way: one start at a time. */
  busy: boolean
}>()
const emit = defineEmits<{ start: [name: string], back: [] }>()

const { t } = useTranslations({
  en: { templateSettings: { system: 'System', size: 'Size', features: 'Options' } },
  fr: { templateSettings: { system: 'Système', size: 'Taille', features: 'Options' } }
})

const name = ref('')
// A name typed for one machine is not the next one's.
watch(() => props.template.id, () => { name.value = '' })
</script>

<style scoped>
.labinux-template-facts {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 6px var(--spacing-md);
  margin: 0;
  font-size: var(--font-size-control);
}

.labinux-template-facts dt {
  font-weight: var(--font-weight-normal);
  color: var(--color-text-muted);
}

.labinux-template-facts dd {
  margin: 0;
  color: var(--color-text-primary);
}
</style>
