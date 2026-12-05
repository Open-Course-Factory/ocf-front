<!--
  Step 2: the session features, and the smallest size they allow, which the
  author reads but does not choose.
-->
<template>
  <div>
    <div class="form-group">
      <span class="form-label">{{ t('machineTemplates.features') }}</span>
      <p class="ocf-languages-hint">{{ t('machineTemplates.featuresHint') }}</p>
      <div class="ocf-language-options">
        <label v-for="feature in features" :key="feature.key" class="ocf-language-option">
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
      <span class="form-hint">{{ t('machineTemplates.smallestSizeHint') }}</span>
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
import { computed, watch } from 'vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { smallestSizeKey } from '../../utils/machineTemplateRules'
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

/** The stored required_features JSON array, as a list. Unparseable reads as none. */
const chosen = computed<string[]>(() => {
  try {
    const parsed = JSON.parse(draft.value.required_features || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
})

function toggle(key: string, checked: boolean) {
  const next = checked ? [...chosen.value, key] : chosen.value.filter(k => k !== key)
  draft.value.required_features = next.length ? JSON.stringify(next) : ''
}

const sizeKey = computed(() => smallestSizeKey(props.sizes, [
  props.distribution?.min_size_key,
  ...props.features.filter(f => chosen.value.includes(f.key)).map(f => f.min_size_key)
]))

// instance_type is the size a run asks for, so it follows what the author reads here.
watch(sizeKey, key => { if (key) draft.value.instance_type = key }, { immediate: true })
</script>
