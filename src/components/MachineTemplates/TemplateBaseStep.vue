<!--
  Step 1: container or VM, the distribution, the kind and the name. Container
  or VM is the author's explicit choice: never guessed from the distribution,
  and a block disk never switches it.
-->
<template>
  <div>
    <div class="form-group">
      <span class="form-label">{{ t('machineTemplates.instanceKind') }}</span>
      <SegmentedControl
        :model-value="draft.instance_kind"
        :options="instanceKindOptions"
        :label="t('machineTemplates.instanceKind')"
        data-testid="template-instance-kind"
        @update:model-value="draft.instance_kind = $event as InstanceKind"
      />
      <span class="form-text">{{ t('machineTemplates.instanceKindHint') }}</span>
    </div>

    <div class="form-group">
      <label for="template-distribution">{{ t('machineTemplates.distribution') }}</label>
      <select id="template-distribution" v-model="distribution" class="form-control" data-testid="template-distribution">
        <!-- Kept from before a switch of kind, or unknown to this catalog: shown, never picked silently. -->
        <option v-if="distribution && !offered.some(d => d.name === distribution)" :value="distribution" disabled>
          {{ t('machineTemplates.distributionNotOffered', { name: distribution }) }}
        </option>
        <option v-for="d in offered" :key="d.name" :value="d.name">{{ d.description || d.name }}</option>
      </select>
      <span v-if="catalogFailed" class="form-text text-danger" data-testid="template-distribution-error">{{ t('machineTemplates.distributionCatalogError') }}</span>
      <span v-else-if="!offered.length" class="form-text">{{ t('machineTemplates.distributionNone') }}</span>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label for="template-kind">{{ t('machineTemplates.filterKind') }}</label>
        <select id="template-kind" v-model="draft.kind" class="form-control" data-testid="template-kind">
          <option v-for="k in TEMPLATE_KINDS" :key="k" :value="k">{{ t(`machineTemplates.kind.${k}`) }}</option>
        </select>
      </div>
      <div class="form-group">
        <label for="template-name">{{ t('machineTemplates.name') }}</label>
        <input id="template-name" v-model="draft.name" type="text" :maxlength="MAX_NAME_LENGTH" class="form-control" data-testid="template-name" />
        <span class="form-text">{{ t('machineTemplates.nameHint') }}</span>
      </div>
    </div>

    <div class="form-group">
      <label for="template-title">{{ t('machineTemplates.title') }}</label>
      <input id="template-title" v-model="draft.title" type="text" :maxlength="MAX_TITLE_LENGTH" class="form-control" data-testid="template-title" />
    </div>

    <div class="form-group">
      <label for="template-category">{{ t('machineTemplates.category') }}</label>
      <select id="template-category" v-model="draft.category_id" class="form-control" data-testid="template-category">
        <option :value="null">{{ t('machineTemplates.noCategory') }}</option>
        <option v-for="c in categoriesStore.orderedCategories" :key="c.id" :value="c.id">{{ categoryLabel(c, locale) }}</option>
        <!-- Its category, missing from the list (not loaded, or deleted): shown, never cleared silently. -->
        <option v-if="draft.category_id && !categoriesStore.orderedCategories.some(c => c.id === draft.category_id)" :value="draft.category_id">
          {{ (draft.category && categoryLabel(draft.category, locale)) || draft.category_id }}
        </option>
      </select>
      <span class="form-text">{{ t('machineTemplates.categoryHint') }}</span>
    </div>

    <div class="form-group">
      <label for="template-description">{{ t('machineTemplates.description') }}</label>
      <textarea id="template-description" v-model="draft.description" class="form-control" rows="2"></textarea>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SegmentedControl from '../UI/SegmentedControl.vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { MAX_NAME_LENGTH, MAX_TITLE_LENGTH, distributionsForKind } from '../../utils/machineTemplateRules'
import { categoryLabel } from '../../utils/machineTemplateCatalogue'
import { useMachineTemplateCategoriesStore } from '../../stores/machineTemplateCategories'
import { TEMPLATE_KINDS, type InstanceKind, type MachineTemplate } from '../../types/machineTemplate'
import type { Distribution } from '../../types/terminal'

// catalogFailed: the list could not be read, which is not the same as empty.
const props = defineProps<{ draft: MachineTemplate, distributions: Distribution[], catalogFailed?: boolean }>()
const { t, locale } = useMachineTemplateI18n()
const draft = computed(() => props.draft)

const instanceKindOptions = computed(() => (['container', 'vm'] as InstanceKind[]).map(kind => ({
  value: kind,
  label: t(`machineTemplates.runtime.${kind}`),
  text: t(`machineTemplates.runtime.${kind}`)
})))

const categoriesStore = useMachineTemplateCategoriesStore()
if (!categoriesStore.entities.length) categoriesStore.loadCategories().catch(() => {})

const offered = computed(() => distributionsForKind(props.distributions, draft.value.instance_kind))

// The template's distribution is its first compatible instance type, as on a
// lab; its package manager follows it.
const distribution = computed<string>({
  get: () => draft.value.compatible_instance_types?.[0]?.instance_type ?? '',
  set: name => {
    const picked = props.distributions.find(d => d.name === name)
    draft.value.compatible_instance_types = [{ instance_type: name, os_type: picked?.os_type, priority: 0 }]
    draft.value.os_type = picked?.os_type ?? draft.value.os_type
  }
})
</script>
