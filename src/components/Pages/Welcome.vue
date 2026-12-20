<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The welcome page: what a person can do here, in the look of the challenges.
 * The labs they started and have not finished, their classes, and the labs
 * open to all they have never run. Same data as "Mes labs", laid out to invite.
 */
-->

<template>
  <PageFrame class="labinux-welcome">
    <div class="labinux-welcome-body">
      <ShowcasePromise :title="t('welcome.promise')" :accent="t('welcome.promiseAccent')" :sub="t('welcome.promiseSub')" />

      <div v-if="!labs.length && isLoading" class="labinux-welcome-skeleton" aria-busy="true"><span></span><span></span></div>
      <EmptyState v-else-if="error" :icon="TriangleAlert" :title="error" description="" :action-text="t('welcome.retry')" @action="load" />

      <template v-else>
        <ShowcaseSection v-if="current" :title="t('welcome.resumeTitle')" data-testid="welcome-resume">
          <ShowcaseBillboard
            :kicker="currentCourse || t('welcome.resumeKicker')"
            :title="labText(current, current.run?.locale ?? '').title"
            :accent="runStanding(current.run!, stepsOf(current))"
            :hook="labText(current, current.run?.locale ?? '').description"
            data-testid="welcome-resume-current"
          >
            <template v-if="stepsOf(current)" #meta>
              <ProgressBar class="labinux-welcome-progress" :value="current.run?.completed_steps || 0" :max="stepsOf(current)" />
            </template>
            <template #actions>
              <Button v-if="isRebuildRun(current.run!)" variant="primary" size="lg" :loading="busyLabId === current.id" :disabled="!!busyLabId" @click="handleRebuild(current)">{{ t('welcome.rebuild') }}</Button>
              <Button v-else-if="current.run?.terminal_session_id" variant="primary" size="lg" :to="runPage(current)">{{ t('welcome.resume') }}</Button>
            </template>
          </ShowcaseBillboard>
          <template v-if="othersUnderWay.length" #posters>
            <template v-for="other in othersUnderWay" :key="other.id">
              <ShowcasePoster
                v-if="isRebuildRun(other.run!)"
                :seed="other.id"
                :tag="runStanding(other.run!, stepsOf(other))"
                :title="labText(other, other.run?.locale ?? '').title"
                data-testid="welcome-resume-other"
              >
                <template #cta>
                  <Button variant="outline-primary" size="sm" :loading="busyLabId === other.id" :disabled="!!busyLabId" @click="handleRebuild(other)">{{ t('welcome.rebuild') }}</Button>
                </template>
              </ShowcasePoster>
              <ShowcasePoster
                v-else
                :seed="other.id"
                :tag="runStanding(other.run!, stepsOf(other))"
                :title="labText(other, other.run?.locale ?? '').title"
                :to="runPage(other)"
                :cta="runPage(other) ? t('welcome.resume') : ''"
                data-testid="welcome-resume-other"
              />
            </template>
          </template>
        </ShowcaseSection>
      </template>
    </div>

    <!-- While the launch is asked; the run page shows the rest. -->
    <ScenarioProvisioningOverlay
      v-if="isAskingLaunch"
      phase="terminal_creation"
      :preparation="launchPreparation ?? undefined"
      cancellable
      fullscreen
      @cancel="cancelLaunch"
    />
  </PageFrame>
</template>

<script setup lang="ts">
import { TriangleAlert } from 'lucide-vue-next'
import { computed } from 'vue'
import EmptyState from '../Common/EmptyState.vue'
import PageFrame from '../Common/PageFrame.vue'
import ProgressBar from '../Common/ProgressBar.vue'
import ShowcaseBillboard from '../Showcase/ShowcaseBillboard.vue'
import ShowcasePoster from '../Showcase/ShowcasePoster.vue'
import ShowcasePromise from '../Showcase/ShowcasePromise.vue'
import ShowcaseSection from '../Showcase/ShowcaseSection.vue'
import ScenarioProvisioningOverlay from '../Terminal/ScenarioProvisioningOverlay.vue'
import Button from '../UI/Button.vue'
import { useLabLaunch } from '../../composables/useLabLaunch'
import { useLoadedLabs } from '../../composables/useLoadedLabs'
import { labText, useMyLabs, type MyLab } from '../../composables/useMyLabs'
import { isRebuildRun, useRunStanding } from '../../composables/useScenarioRunLabel'
import { useTranslations } from '../../composables/useTranslations'

const { t } = useTranslations({
  en: {
    welcome: {
      promise: 'Learn Linux on real machines,',
      promiseAccent: 'at your own pace.',
      promiseSub: 'Pick up your labs where you left them, find your classes, and discover new labs.',
      retry: 'Retry',
      resumeTitle: 'Pick up where you left off',
      resumeKicker: 'Lab in progress',
      resume: 'Resume',
      rebuild: 'Rebuild and resume'
    }
  },
  fr: {
    welcome: {
      promise: 'Apprenez Linux sur de vraies machines,',
      promiseAccent: 'à votre rythme.',
      promiseSub: 'Reprenez vos labs là où vous les avez laissés, retrouvez vos classes et découvrez de nouveaux labs.',
      retry: 'Réessayer',
      resumeTitle: 'Reprendre là où vous en étiez',
      resumeKicker: 'Lab en cours',
      resume: 'Reprendre',
      rebuild: 'Reconstruire et reprendre'
    }
  }
})

const { scenarios, runs, isLoading, error, load, currentOrgId } = useLoadedLabs()
const { labs, current, currentCourse } = useMyLabs(scenarios, runs)
const { busyLabId, handleRebuild, isAskingLaunch, cancelLaunch, launchPreparation } = useLabLaunch(currentOrgId, load)
const runStanding = useRunStanding()

// --- The labs under way -----------------------------------------------------------------

const stepsOf = (lab: MyLab) => lab.scenario?.step_count || lab.run?.total_steps || 0
const runPage = (lab: MyLab) => lab.run?.terminal_session_id ? `/terminal-session/${lab.run.terminal_session_id}` : undefined
const othersUnderWay = computed(() => labs.value.filter(lab => lab.standing === 'going' && lab.id !== current.value?.id))
</script>

<style scoped>
.labinux-welcome-body {
  display: flex;
  flex-direction: column;
  gap: 40px;
}

.labinux-welcome-progress {
  max-width: 520px;
}

.labinux-welcome-skeleton {
  display: grid;
  gap: 16px;
}

.labinux-welcome-skeleton span {
  height: 220px;
  border-radius: 24px;
  background: var(--color-bg-tertiary);
}
</style>
