<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The lab a person is on, on the welcome page's billboard: where they stand,
 * what it is about, and the one button that goes on. The welcome page and
 * "Mes labs" show it the same way.
 */
-->

<template>
  <ShowcaseBillboard
    :kicker="path || t('currentLab.kicker')"
    :title="text.title"
    :accent="run ? (isRebuildRun(run) ? t('currentLab.toRestart') : runStanding(run, steps)) : ''"
    :hook="text.description"
    size="compact"
    :kicker-palette="labPalette(lab)"
    :terminal="false"
  >
    <template v-if="steps" #meta>
      <ProgressBar class="labinux-current-lab-progress" :value="run?.completed_steps || 0" :max="steps" />
    </template>
    <template #actions>
      <Button v-if="run && isRebuildRun(run)" variant="primary" size="lg" :loading="rebuilding" :disabled="busy" @click="emit('rebuild')">{{ relaunch.button(run) }}</Button>
      <Button v-else-if="run?.terminal_session_id" variant="primary" size="lg" :to="`/terminal-session/${run.terminal_session_id}`">{{ t('currentLab.resume') }}</Button>
    </template>
  </ShowcaseBillboard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ProgressBar from '../Common/ProgressBar.vue'
import ShowcaseBillboard from '../Showcase/ShowcaseBillboard.vue'
import { labPalette } from '../Showcase/posterPalette'
import Button from '../UI/Button.vue'
import { labText, type MyLab } from '../../composables/useMyLabs'
import { isRebuildRun, useRelaunchWords, useRunStanding } from '../../composables/useScenarioRunLabel'
import { useTranslations } from '../../composables/useTranslations'

const props = defineProps<{
  lab: MyLab
  /** The learning path the lab belongs to, said in the kicker. */
  path?: string
  /** A launch or a rebuild is under way, on this lab or another. */
  busy?: boolean
  /** This lab is the one being rebuilt. */
  rebuilding?: boolean
}>()
const emit = defineEmits<{ rebuild: [] }>()

const { t } = useTranslations({
  en: { currentLab: { kicker: 'Lab in progress', resume: 'Resume', toRestart: 'To restart' } },
  fr: { currentLab: { kicker: 'Lab en cours', resume: 'Reprendre', toRestart: 'À relancer' } }
})

const runStanding = useRunStanding()
const relaunch = useRelaunchWords()
const run = computed(() => props.lab.run)
const steps = computed(() => props.lab.scenario?.step_count || props.lab.run?.total_steps || 0)
const text = computed(() => labText(props.lab, props.lab.run?.locale ?? ''))
</script>

<style scoped>
.labinux-current-lab-progress {
  max-width: 520px;
}
</style>
