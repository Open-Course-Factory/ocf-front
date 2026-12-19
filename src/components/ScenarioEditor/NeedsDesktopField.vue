<!--
  Whether a lab makes no sense without its desktop. Unticked, the desktop is a
  preference; ticked, ocf-core refuses a run that could not show one
  (models.Scenario.NeedsDesktop), so the author reads here what that means for
  where this lab runs.
-->
<template>
  <div class="form-group" data-testid="needs-desktop">
    <label class="checkbox-label" for="scenario-needs-desktop">
      <input id="scenario-needs-desktop" v-model="needed" type="checkbox" aria-describedby="needs-desktop-hint needs-desktop-consequences" />
      {{ t('scenarioEditor.needsDesktop') }}
    </label>
    <span id="needs-desktop-hint" class="form-hint">{{ t('scenarioEditor.needsDesktopHint') }}</span>
    <!-- The sentences share one place, as high as the longest: ticking the box
         or moving the lab moves nothing. -->
    <div id="needs-desktop-consequences" class="labinux-consequences" aria-live="polite">
      <p
        v-for="consequence in CONSEQUENCES"
        :key="consequence"
        class="alert"
        :class="[consequence === 'byAccount' ? 'alert-info' : 'alert-warning', { 'is-shown': consequence === shown }]"
        :aria-hidden="consequence !== shown"
        data-testid="needs-desktop-consequence"
      >
        <component :is="consequence === 'byAccount' ? Info : TriangleAlert" :size="16" aria-hidden="true" />
        <span>{{ t(`scenarioEditor.needsDesktopOn.${consequence}`) }}</span>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Info, TriangleAlert } from 'lucide-vue-next'
import { computed } from 'vue'
import { useScenarioEditorI18n } from '../../composables/useScenarioEditorI18n'

const needed = defineModel<boolean>({ required: true })
const props = defineProps<{
  /** Where the lab runs: its machine setting. */
  machine: string
  /** ocf-core runs a lab with crash traps in a container, whatever its setting. */
  crashTraps: boolean
}>()

const { t } = useScenarioEditorI18n()

const CONSEQUENCES = ['incus', 'crashTraps', 'byAccount'] as const
const shown = computed<typeof CONSEQUENCES[number] | null>(() => {
  if (!needed.value) return null
  if (props.machine === 'incus') return 'incus'
  if (props.crashTraps) return 'crashTraps'
  return props.machine === 'by_account' ? 'byAccount' : null
})
</script>

<style scoped src="./labSettings.css"></style>
<style scoped>
.labinux-consequences {
  display: grid;
}

.labinux-consequences > .alert {
  grid-area: 1 / 1;
  align-self: start;
  margin: var(--spacing-xs) 0 0;
  visibility: hidden;
}

.labinux-consequences > .alert.is-shown {
  visibility: visible;
}
</style>
