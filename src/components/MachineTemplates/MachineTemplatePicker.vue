<!--
  The lab editor's machine: one template, with links to edit it or to copy
  it. Both open in a new tab, so the lab being edited stays as it is.
-->
<template>
  <div class="form-group" data-testid="lab-template-picker">
    <label for="lab-template">{{ t('machineTemplates.pickerLabel') }}</label>
    <select id="lab-template" class="form-control" :value="modelValue" @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)">
      <!-- An ocf-core that does not send the lab's template yet: nothing reads as chosen. -->
      <option v-if="!modelValue" value="" disabled>-</option>
      <option v-if="modelValue && !chosen" :value="modelValue">{{ store.isLoading ? '…' : t('machineTemplates.unknownTemplate') }}</option>
      <option v-for="template in templates" :key="template.id" :value="template.id">
        {{ template.title || template.name }}{{ template.frozen_at ? ` (${t('machineTemplates.frozen')})` : '' }}
      </option>
    </select>
    <span class="form-text">{{ t('machineTemplates.pickerHint') }}</span>

    <div v-if="chosen" class="labinux-mt-picker-links">
      <span class="text-muted">{{ t('machineTemplates.runsIn', { where: templateRuntimes(chosen).map(r => t(`machineTemplates.runtime.${r}`)).join(', ') }) }}</span>
      <router-link v-if="editable" :to="`/machine-templates/${chosen.id}`" target="_blank" data-testid="lab-template-edit">
        {{ t('machineTemplates.editTemplate') }}
      </router-link>
      <router-link :to="{ path: '/machine-templates/new', query: { from: chosen.id } }" target="_blank" data-testid="lab-template-copy">
        {{ t('machineTemplates.copyAndEdit') }}
      </router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { canEditTemplate, templateRuntimes, templatesForLab } from '../../utils/machineTemplateRules'
import type { MachineTemplate } from '../../types/machineTemplate'

// labOrganizationId: the lab's organization, whose templates it may move to.
const props = defineProps<{
  modelValue: string
  labOrganizationId?: string | null
  // The lab picking: only the templates it may use are read.
  labId?: string
}>()
const emit = defineEmits<{
  'update:modelValue': [id: string]
  // The chosen template, so the lab can follow what it allows.
  chosen: [template: MachineTemplate | null]
}>()

const { t } = useMachineTemplateI18n()
const store = useMachineTemplatesStore()

const desktopOn = useFeatureFlags().createReactiveFlag('local_machine_desktop')
const templates = computed(() =>
  templatesForLab(store.entities as MachineTemplate[], props.labOrganizationId, props.modelValue, desktopOn.value))
const chosen = computed(() => templates.value.find(tp => tp.id === props.modelValue) ?? null)
const editable = computed(() => !!chosen.value && canEditTemplate(chosen.value))

onMounted(async () => {
  // Unreachable list: the lab keeps its template, shown by its id.
  await store.loadTemplates(props.labId).catch(() => [])
})

// Reported on every change, the first load included.
watch(chosen, template => emit('chosen', template), { immediate: true })
</script>

<style scoped>
.labinux-mt-picker-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-md);
  font-size: var(--font-size-sm);
}
</style>
