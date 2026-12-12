<!--
  Step 6: whether the template can also run in the learner's browser, what a
  browser run shows, whether the terminal servers build it ahead (Prebuild),
  and a summary before saving.
-->
<template>
  <div>
    <div class="form-group">
      <label class="checkbox-label" for="template-browser-ready">
        <input id="template-browser-ready" v-model="draft.browser_ready" type="checkbox" data-testid="template-browser-ready" />
        {{ t('machineTemplates.browserReady') }}
      </label>
      <span class="form-text">{{ t('machineTemplates.browserReadyHint') }}</span>
    </div>

    <MachineDisplayFields :model="draft" :in-browser="draft.browser_ready" subject="template" />

    <div class="form-group">
      <label class="checkbox-label" for="template-prebuild">
        <input id="template-prebuild" v-model="draft.prebuild" type="checkbox" data-testid="template-prebuild" />
        {{ t('machineTemplates.prebuild') }}
      </label>
      <span class="form-text">{{ t('machineTemplates.prebuildHint') }}</span>
      <span class="form-text text-warning" data-testid="template-prebuild-warning">{{ t('machineTemplates.prebuildWarning') }}</span>
      <span v-if="prebuildRefusal" class="form-text text-danger" role="alert" data-testid="template-prebuild-refusal">{{ prebuildRefusal }}</span>
    </div>

    <h3 class="form-label">{{ t('machineTemplates.summary') }}</h3>
    <ul class="labinux-mt-summary" data-testid="template-summary">
      <li>{{ draft.title || draft.name }} · {{ t(`machineTemplates.kind.${draft.kind}`) }}</li>
      <li>{{ runtimes }}</li>
      <li>{{ line('distribution', distributionLabel(distributions, draft.compatible_instance_types?.[0]?.instance_type) || '-') }}</li>
      <li>{{ line('smallestSize', draft.instance_type?.toUpperCase() || '-') }}</li>
      <li>{{ line('disks', draft.disks.length) }} · {{ line('ports', Math.max(draft.ports.length, 1)) }}</li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import MachineDisplayFields from '../ScenarioEditor/MachineDisplayFields.vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { distributionLabel, templateRuntimes } from '../../utils/machineTemplateRules'
import type { MachineTemplate } from '../../types/machineTemplate'
import type { Distribution } from '../../types/terminal'

const props = defineProps<{
  draft: MachineTemplate
  distributions: Distribution[]
  // Why ocf-core refused the last save's prebuild: a run could never copy this machine.
  prebuildRefusal?: string
}>()
const { t } = useMachineTemplateI18n()
const draft = computed(() => props.draft)

const line = (label: string, value: string | number) =>
  t('machineTemplates.labelValue', { label: t(`machineTemplates.${label}`), value })

const runtimes = computed(() =>
  t('machineTemplates.runsIn', { where: templateRuntimes(draft.value).map(r => t(`machineTemplates.runtime.${r}`)).join(', ') })
)
</script>

<style scoped>
.labinux-mt-summary {
  margin: 0;
  padding-left: var(--spacing-lg);
  color: var(--color-text-primary);
}
</style>
