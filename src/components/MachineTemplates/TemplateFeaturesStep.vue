<!--
  Step 2: the session features, and the smallest size they allow, which the
  author reads but does not choose.
-->
<template>
  <div>
    <div class="form-group">
      <span class="form-label">{{ t('machineTemplates.features') }}</span>
      <p class="labinux-checkbox-list-hint">{{ t('machineTemplates.featuresHint') }}</p>
      <div class="labinux-checkbox-list-options">
        <label v-for="feature in features" :key="feature.key" class="labinux-checkbox-list-option">
          <input
            type="checkbox"
            :checked="chosen.includes(feature.key)"
            :data-testid="`template-feature-${feature.key}`"
            @change="toggle(feature.key, ($event.target as HTMLInputElement).checked)"
          />
          <span>{{ feature.name || feature.key }}</span>
        </label>
      </div>
    </div>

    <div class="form-group">
      <label for="template-smallest-size">{{ t('machineTemplates.smallestSize') }}</label>
      <input id="template-smallest-size" :value="sizeKey.toUpperCase()" class="form-control" readonly data-testid="template-smallest-size" />
      <span class="form-text">{{ t('machineTemplates.smallestSizeHint') }}</span>
    </div>
  </div>
</template>

<script lang="ts">
/** A session feature, from the admin catalog or a distribution's session options. */
export interface TemplateFeature {
  key: string
  name?: string
  min_size_key?: string
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { templateSizeKey } from '../../utils/machineTemplateRules'
import { featureList } from '../../utils/featureList'
import type { MachineTemplate } from '../../types/machineTemplate'
import type { Distribution, Size } from '../../types/terminal'

const props = defineProps<{
  draft: MachineTemplate
  features: TemplateFeature[]
  sizes: Size[]
  distribution?: Distribution
}>()
const { t } = useMachineTemplateI18n()
const draft = computed(() => props.draft)

const chosen = computed(() => featureList(draft.value.required_features))

function toggle(key: string, checked: boolean) {
  const next = checked ? [...chosen.value, key] : chosen.value.filter(k => k !== key)
  draft.value.required_features = next.length ? JSON.stringify(next) : ''
}

// Shown, not chosen: the save sets instance_type from the same rule.
const sizeKey = computed(() =>
  templateSizeKey(draft.value, props.sizes, props.distribution, props.features) || draft.value.instance_type)
</script>
