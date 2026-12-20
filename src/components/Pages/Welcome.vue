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
      <!-- The promise, and beside it on a wide page the lab under way, else this
           week's challenge once the labs are known. The promise keeps its width
           with or without them, so nothing moves when the labs come. -->
      <div class="labinux-welcome-top">
        <ShowcasePromise :title="t('welcome.promise')" :accent="t('welcome.promiseAccent')" :sub="t('welcome.promiseSub')" />
        <ShowcaseSection v-if="current" :title="t('welcome.resumeTitle')" data-testid="welcome-resume">
          <CurrentLabBillboard
            :lab="current"
            :course="currentCourse"
            :busy="!!busyLabId"
            :rebuilding="busyLabId === current.id"
            data-testid="welcome-resume-current"
            @rebuild="handleRebuild(current)"
          />
        </ShowcaseSection>
        <ShowcaseSection v-else-if="challengeOnTop" :title="t('welcome.challengesTitle')" :sub="t('welcome.challengesSub')" data-testid="welcome-challenges">
          <ChallengeBillboard :challenge="newestChallenge!" tag="router-link" :to="`/challenges/${newestChallenge!.number}?start=1`" size="compact" :terminal="false" />
          <router-link to="/challenges" class="labinux-welcome-more">{{ t('welcome.allChallenges') }} ›</router-link>
        </ShowcaseSection>
      </div>
      <!-- Under the band, not in its column: beside the promise they would make it
           far taller than the promise. -->
      <ShowcaseSection v-if="othersUnderWay.length" :title="t('welcome.othersTitle')" data-testid="welcome-others">
        <template #posters>
          <template v-for="other in othersUnderWay" :key="other.id">
            <ShowcasePoster
              v-if="isRebuildRun(other.run!)"
              :seed="other.id" :palette="labPalette(other)" :tag-line="tagLine(other)"
              :tag="runState(other)"
              :title="labText(other, other.run?.locale ?? '').title"
              :description="labText(other, other.run?.locale ?? '').description"
              size="compact"
              data-testid="welcome-resume-other"
            >
              <template #cta>
                <Button variant="outline-primary" size="sm" :loading="busyLabId === other.id" :disabled="!!busyLabId" @click="handleRebuild(other)">{{ t('welcome.rebuild') }}</Button>
              </template>
            </ShowcasePoster>
            <ShowcasePoster
              v-else
              :seed="other.id" :palette="labPalette(other)" :tag-line="tagLine(other)"
              :tag="runState(other)"
              :title="labText(other, other.run?.locale ?? '').title"
              :description="labText(other, other.run?.locale ?? '').description"
              :to="runPage(other)"
              :cta="runPage(other) ? t('welcome.resume') : ''"
              size="compact"
              data-testid="welcome-resume-other"
            />
          </template>
        </template>
      </ShowcaseSection>
      <ClassesElsewhereNotice />

      <div v-if="!classesSettled || (!labs.length && isLoading)" class="labinux-welcome-skeleton" aria-busy="true"><span></span><span></span></div>
      <EmptyState v-else-if="error" :icon="TriangleAlert" :title="error" description="" :action-text="t('welcome.retry')" @action="load" />
      <EmptyState v-else-if="hasNothingToShow" :icon="FlaskConical" :title="t(freeAccount ? 'welcome.emptyFreeTitle' : 'welcome.emptyTitle')" :description="t(freeAccount ? 'welcome.emptyFree' : 'welcome.empty')" :action-text="t('welcome.seeMyLabs')" data-testid="welcome-empty" @action="router.push('/labs')" />

      <template v-else>
        <ShowcaseSection v-if="learnedClasses.length || taughtClasses.length" :title="t('welcome.classesTitle')" data-testid="welcome-classes">
          <template #posters>
            <ShowcasePoster
              v-for="learned in learnedClasses"
              :key="learned.classId"
              :seed="learned.classId || currentOrgId"
              :tag="t('welcome.learner')"
              :title="learned.className || t('welcome.organizationLabs')"
              :to="learned.classId ? `/labs?class=${learned.classId}` : '/labs'"
              :cta="t('welcome.seeLabs')"
              size="compact"
              data-testid="welcome-class"
            >
              <template #foot>
                <span class="labinux-welcome-foot-note">{{ t('welcome.labsFinished', { done: learned.done, total: learned.total }, learned.done) }}</span>
              </template>
            </ShowcasePoster>
            <ShowcasePoster
              v-for="taught in taughtClasses"
              :key="taught.summary.group_id"
              :seed="taught.summary.group_id"
              :tag="t('welcome.trainer')"
              :title="taught.label"
              :to="`/classes/${taught.summary.group_id}/live`"
              :cta="t('welcome.openClass')"
              size="compact"
              data-testid="welcome-class"
            >
              <template #foot>
                <span class="labinux-welcome-foot-note">{{ t('welcome.learners', { n: classLearnerCount(taught.summary) }, classLearnerCount(taught.summary)) }}</span>
              </template>
            </ShowcasePoster>
          </template>
        </ShowcaseSection>

        <ShowcaseSection v-if="toDiscover.length" :title="t('welcome.discoverTitle')" :sub="t('welcome.discoverSub')" data-testid="welcome-discover">
          <template #posters>
            <ShowcasePoster
              v-for="fresh in toDiscover"
              :key="fresh.lab.id"
              :seed="fresh.lab.id" :palette="labPalette(fresh.lab)" :tag-line="tagLine(fresh.lab)"
              :tag="fresh.tag"
              :title="fresh.title"
              :description="fresh.description"
              size="compact"
              data-testid="welcome-discover-lab"
            >
              <template #foot>
                <span v-if="inOrganization" class="badge badge-soft-purple labinux-welcome-public" data-testid="welcome-public-lab">{{ t('welcome.publicLab') }}</span>
              </template>
              <template #cta>
                <LabRefusal v-if="fresh.refusal" :label="fresh.refusalLabel" :sentence="fresh.refusal" :action="fresh.action" />
                <Button v-else variant="outline-primary" size="sm" :loading="busyLabId === fresh.lab.id" :disabled="!!busyLabId" @click="handleLaunch(fresh.lab, fresh.locale, fresh.title)">{{ t('welcome.start') }}</Button>
              </template>
            </ShowcasePoster>
          </template>
        </ShowcaseSection>

        <ShowcaseSection v-if="toReplay.length" :title="t('welcome.replayTitle')" data-testid="welcome-replay">
          <template #posters>
            <ShowcasePoster
              v-for="played in toReplay"
              :key="played.lab.id"
              :seed="played.lab.id" :palette="labPalette(played.lab)" :tag-line="tagLine(played.lab)"
              :tag="played.tag"
              :title="played.title"
              :description="played.description"
              size="compact"
              data-testid="welcome-replay-lab"
            >
              <template #foot>
                <span v-if="inOrganization" class="badge badge-soft-purple labinux-welcome-public" data-testid="welcome-public-lab">{{ t('welcome.publicLab') }}</span>
                <span class="labinux-welcome-foot-note">{{ played.outcome }}</span>
              </template>
              <template v-if="played.refusal || !played.examLocked" #cta>
                <LabRefusal v-if="played.refusal" :label="played.refusalLabel" :sentence="played.refusal" :action="played.action" />
                <Button v-else variant="outline-primary" size="sm" :loading="busyLabId === played.lab.id" :disabled="!!busyLabId" @click="handleLaunch(played.lab, played.locale, played.title)">{{ t('welcome.playAgain') }}</Button>
              </template>
            </ShowcasePoster>
          </template>
        </ShowcaseSection>
      </template>

      <!-- Last on the page, so it moves nothing when it comes, or when it does not. -->
      <ShowcaseSection v-if="newestChallenge && !challengeOnTop" :title="t('welcome.challengesTitle')" :sub="t('welcome.challengesSub')" data-testid="welcome-challenges">
        <ChallengeBillboard :challenge="newestChallenge" tag="router-link" :to="`/challenges/${newestChallenge.number}?start=1`" />
        <router-link to="/challenges" class="labinux-welcome-more">{{ t('welcome.allChallenges') }} ›</router-link>
      </ShowcaseSection>

      <!-- A free account may be a trainer trying Labinux: the plans with classes are one link away. -->
      <ShowcaseSection v-if="freeAccount" :title="t('welcome.trainersTitle')" :sub="t('welcome.trainersSub')" data-testid="welcome-trainers">
        <router-link :to="plansFor('classes')" class="labinux-welcome-more">{{ t('welcome.trainersLink') }} ›</router-link>
      </ShowcaseSection>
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
import { FlaskConical, TriangleAlert } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import ChallengeBillboard from '../Challenges/ChallengeBillboard.vue'
import ClassesElsewhereNotice from '../Common/ClassesElsewhereNotice.vue'
import EmptyState from '../Common/EmptyState.vue'
import PageFrame from '../Common/PageFrame.vue'
import LabRefusal from '../Labs/LabRefusal.vue'
import { labPalette } from '../Showcase/posterPalette'
import ShowcasePoster from '../Showcase/ShowcasePoster.vue'
import ShowcasePromise from '../Showcase/ShowcasePromise.vue'
import ShowcaseSection from '../Showcase/ShowcaseSection.vue'
import CurrentLabBillboard from '../Labs/CurrentLabBillboard.vue'
import ScenarioProvisioningOverlay from '../Terminal/ScenarioProvisioningOverlay.vue'
import Button from '../UI/Button.vue'
import { useLabLaunch } from '../../composables/useLabLaunch'
import { useLoadedLabs } from '../../composables/useLoadedLabs'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { useLabDifficulty } from '../../composables/useLabDifficulty'
import { isBlocked, useLabAvailability } from '../../composables/useLabAvailability'
import { examHandedIn, labLocale, labText, useMyLabs, type MyLab } from '../../composables/useMyLabs'
import { useRunOutcome } from '../../composables/useRunOutcome'
import { isPausedRun, isRebuildRun } from '../../composables/useScenarioRunLabel'
import { useTranslations } from '../../composables/useTranslations'
import { publicChallengeService, type PublicChallenge } from '../../services/domain/challenges/publicChallengeService'
import { formatMinutes } from '../../utils/formatters'
import type { AvailableScenario } from '../../services/domain/scenario'
import { plansFor } from '../../router/accountRoutes'
import { useSubscriptionsStore } from '../../stores/subscriptions'
import { isAssignedSubscription, isBrowserOnlyPlan } from '../../utils/subscriptionHelpers'
import { classLearnerCount } from '../../services/domain/scenario/teacherService'
import { useTeacherGroupsStore } from '../../stores/teacherGroups'
import { classConsoleSections } from '../../utils/classConsoleSections'

const { t, locale } = useTranslations({
  en: {
    welcome: {
      promise: 'Learn Linux on real machines,',
      promiseAccent: 'at your own pace.',
      promiseSub: 'Pick up your labs where you left them, find your classes, and discover new labs.',
      retry: 'Retry',
      resumeTitle: 'Pick up where you left off',
      othersTitle: 'Your other labs in progress',
      resume: 'Resume',
      rebuild: 'Rebuild and resume',
      going: 'In progress',
      paused: 'Paused',
      lost: 'To rebuild',
      classesTitle: 'My classes',
      learner: 'Learner',
      trainer: 'Trainer',
      organizationLabs: 'Labs of your organization',
      seeLabs: 'See the labs',
      openClass: 'Open the class',
      labsFinished: 'none of {total} labs finished | 1 of {total} labs finished | {done} of {total} labs finished',
      learners: 'no learner | 1 learner | {n} learners',
      discoverTitle: 'Discover new labs',
      discoverSub: 'Open to all, and not started yet.',
      steps: '1 step | {n} steps',
      labTag: 'Lab',
      start: 'Start',
      publicLab: 'Public lab',
      replayTitle: 'Play again',
      playAgain: 'Start again',
      emptyTitle: 'Nothing new for now',
      empty: 'Your labs appear here as soon as your trainer gives you one, or a lab opens to all. The labs you already did are in My labs.',
      seeMyLabs: 'See my labs',
      emptyFreeTitle: 'No lab yet',
      emptyFree: 'The labs open to all appear here.',
      trainersTitle: 'Do you train learners?',
      trainersSub: 'Create a class, give it your labs and follow each learner live.',
      trainersLink: 'See the plans for trainers',
      challengesTitle: 'Fancy a challenge?',
      challengesSub: 'A new challenge comes out every week.',
      allChallenges: 'All the challenges'
    }
  },
  fr: {
    welcome: {
      promise: 'Apprenez Linux sur de vraies machines,',
      promiseAccent: 'à votre rythme.',
      promiseSub: 'Reprenez vos labs là où vous les avez laissés, retrouvez vos classes et découvrez de nouveaux labs.',
      retry: 'Réessayer',
      resumeTitle: 'Reprendre là où vous en étiez',
      othersTitle: 'Vos autres labs en cours',
      resume: 'Reprendre',
      rebuild: 'Reconstruire et reprendre',
      going: 'En cours',
      paused: 'En pause',
      lost: 'À reconstruire',
      classesTitle: 'Mes classes',
      learner: 'Apprenant',
      trainer: 'Formateur',
      organizationLabs: 'Labs de votre organisation',
      seeLabs: 'Voir les labs',
      openClass: 'Ouvrir la classe',
      labsFinished: 'aucun lab terminé sur {total} | 1 lab terminé sur {total} | {done} labs terminés sur {total}',
      learners: 'aucun apprenant | 1 apprenant | {n} apprenants',
      discoverTitle: 'Découvrir de nouveaux labs',
      discoverSub: 'Ouverts à tous, et pas encore commencés.',
      steps: '1 étape | {n} étapes',
      labTag: 'Lab',
      start: 'Commencer',
      publicLab: 'Lab public',
      replayTitle: 'Rejouer',
      playAgain: 'Refaire le lab',
      emptyTitle: 'Rien de nouveau pour le moment',
      empty: 'Vos labs apparaissent ici dès que votre formateur vous en donne un, ou qu\'un lab est ouvert à tous. Les labs que vous avez déjà faits sont dans Mes labs.',
      seeMyLabs: 'Voir mes labs',
      emptyFreeTitle: 'Aucun lab pour l\'instant',
      emptyFree: 'Les labs ouverts à tous apparaissent ici.',
      trainersTitle: 'Vous formez des apprenants\u00a0?',
      trainersSub: 'Créez une classe, donnez-lui vos labs et suivez chaque apprenant en direct.',
      trainersLink: 'Voir les offres pour les formateurs',
      challengesTitle: 'Envie d\'un défi\u00a0?',
      challengesSub: 'Un nouveau défi sort chaque semaine.',
      allChallenges: 'Tous les défis'
    }
  }
})

const router = useRouter()
const { scenarios, runs, isLoading, error, load, currentOrgId, inOrganization } = useLoadedLabs()
const { labs, current, currentCourse, sections } = useMyLabs(scenarios, runs)
const { busyLabId, handleLaunch, handleRebuild, isAskingLaunch, cancelLaunch, launchPreparation } = useLabLaunch(currentOrgId, load)

// --- The labs under way -----------------------------------------------------------------

const runPage = (lab: MyLab) => lab.run?.terminal_session_id ? `/terminal-session/${lab.run.terminal_session_id}` : undefined
/** A run's state in a word, as a lab row says it: the poster's tag is too small for the whole story. */
const runState = (lab: MyLab) => t(isRebuildRun(lab.run!) ? 'welcome.lost' : isPausedRun(lab.run!) ? 'welcome.paused' : 'welcome.going')
const othersUnderWay = computed(() => labs.value.filter(lab => lab.standing === 'going' && lab.id !== current.value?.id))

// --- The classes ------------------------------------------------------------------------

const teacherGroupsStore = useTeacherGroupsStore()
// Classes switched off, nothing is taught: the landing decision (resolveLandingPage) reads the same flag.
const classesOn = useFeatureFlags().isEnabled('class_groups')
// The page waits for them, so the section does not push the others down when they come.
const classesSettled = ref(!classesOn)
// The cache the teaching console and the landing decision read: one request for all three.
onMounted(async () => {
  if (!classesOn) return
  await teacherGroupsStore.ensureLoaded()
  classesSettled.value = true
})

/** The live classes of the active organization the person teaches, named as the console names them. */
const taughtClasses = computed(() => !classesOn ? [] :
  classConsoleSections(teacherGroupsStore.groupsInCurrentOrganization, [{ id: currentOrgId.value, name: '' }], false, locale.value)[0]?.rows ?? [])

/**
 * The classes the person learns in, with how many of their labs they finished; not those they teach.
 * The labs the organization gives outside any class count as one more, its own.
 */
const learnedClasses = computed(() => {
  const taught = new Set(teacherGroupsStore.groupsInCurrentOrganization.map(group => group.group_id))
  const byClass = new Map<string, { classId: string, className: string, labs: Map<string, MyLab> }>()
  for (const section of sections.value) {
    if (section.kind !== 'class' || taught.has(section.classId)) continue
    const learned = byClass.get(section.classId) ?? { classId: section.classId, className: section.className, labs: new Map() }
    for (const { lab } of section.labs) learned.labs.set(lab.id, lab)
    byClass.set(section.classId, learned)
  }
  return [...byClass.values()].map(({ classId, className, labs: classLabs }) => ({
    classId,
    className,
    total: classLabs.size,
    done: [...classLabs.values()].filter(lab => lab.standing === 'done').length
  }))
})

// --- The labs to discover ---------------------------------------------------------------

const { reasonOf, hintOf, labelOf, actionOf } = useLabAvailability()

const { finishedWords, unfinishedWords } = useRunOutcome()
const openLabs = computed(() => (sections.value.find(section => section.kind === 'open')?.labs ?? []).map(({ lab }) => lab))

// A lab without a duration goes last, not before the short ones.
const minutesOf = (lab: MyLab) => lab.scenario?.estimated_time_minutes || Number.MAX_SAFE_INTEGER
const beginnersThenShortest = (a: MyLab, b: MyLab) =>
  Number(a.scenario?.difficulty !== 'beginner') - Number(b.scenario?.difficulty !== 'beginner') || minutesOf(a) - minutesOf(b)
const difficultyWord = useLabDifficulty()
/** A lab's tags in words, first tag first: "Réseau · Linux et shell". */
const tagLine = (lab: MyLab) => (lab.scenario?.tags ?? []).map(tag => tag.name).join(' · ')
/** How hard and how long, "Débutant · 45 min"; else how many steps; else just "Lab". */
function aboutTag(scenario: AvailableScenario): string {
  const about = [difficultyWord(scenario.difficulty), formatMinutes(scenario.estimated_time_minutes, locale.value)].filter(Boolean).join(' · ')
  if (about) return about.charAt(0).toUpperCase() + about.slice(1)
  return scenario.step_count ? t('welcome.steps', { n: scenario.step_count }, scenario.step_count) : t('welcome.labTag')
}

/** A lab as a poster: in the language it would start in, with why it cannot start and what to do about it. */
function labPoster(lab: MyLab) {
  const startLocale = labLocale(lab.scenario, locale.value)
  const scenario = lab.scenario!
  return {
    lab,
    tag: aboutTag(scenario),
    locale: startLocale,
    title: labText(lab, startLocale).title,
    description: labText(lab, startLocale).description,
    refusal: isBlocked(scenario) ? `${reasonOf(scenario)} ${hintOf(scenario)}`.trim() : '',
    refusalLabel: isBlocked(scenario) ? labelOf(scenario) : '',
    /** What to do about the refusal, as a lab row offers it: the plans, for a free plan. */
    action: isBlocked(scenario) ? actionOf(scenario) : null
  }
}

/** The labs open to all the person has never run: the beginner ones first, then the shortest. */
const toDiscover = computed(() => openLabs.value
  .filter(lab => lab.standing === 'todo' && !lab.run)
  .sort(beginnersThenShortest)
  .map(labPoster))

/** The labs open to all the person played and is not playing: finished, or given up. Same rule as a lab row's "Refaire le lab". */
const toReplay = computed(() => openLabs.value.filter(lab => lab.standing !== 'going' && lab.run).map(lab => ({
  ...labPoster(lab),
  outcome: lab.run!.status === 'completed' ? finishedWords(lab.run!, lab.bestGrade).filter(Boolean).join(' · ') : unfinishedWords(lab.run!),
  examLocked: examHandedIn(lab)
})))

const hasNothingToShow = computed(() => !current.value && !learnedClasses.value.length && !taughtClasses.value.length && !toDiscover.value.length && !toReplay.value.length)

// --- A free account ---------------------------------------------------------------------

const subscriptionsStore = useSubscriptionsStore()
/** On the free plan, and its own: an organization's learner cannot buy a plan, and has a trainer. */
const freeAccount = computed(() => isBrowserOnlyPlan(subscriptionsStore.currentSubscription) && !isAssignedSubscription(subscriptionsStore.currentSubscription))
// Nothing on the way here loads the plan; a page that did keeps its answer. A failure leaves the card out.
onMounted(() => {
  if (!subscriptionsStore.currentSubscription) subscriptionsStore.getCurrentSubscription().catch(() => undefined)
})

// --- The challenges ---------------------------------------------------------------------

// A reminder that they exist: none, or none to be had, and the section is simply not there.
const newestChallenge = ref<PublicChallenge | null>(null)
onMounted(async () => {
  newestChallenge.value = (await publicChallengeService.list().catch(() => null))?.challenges[0] ?? null
})
// Beside the promise once the labs are known and none is under way: shown while they
// load, it would give way to the lab under way a moment later.
const challengeOnTop = computed(() => !!newestChallenge.value && !current.value && (!isLoading.value || labs.value.length > 0))
</script>

<style scoped>
.labinux-welcome-body {
  display: flex;
  flex-direction: column;
  gap: 40px;
  container-type: inline-size;
}

.labinux-welcome-top {
  display: grid;
  gap: 40px;
}

@container (min-width: 900px) {
  .labinux-welcome-top {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    /* One band: the shorter of the two sits in the middle of the taller. */
    align-items: center;
  }
}

/* Outside the organization's programme: the trainee and the trainer both see it. */
.labinux-welcome-public {
  align-self: flex-start;
}

.labinux-welcome-foot-note {
  color: var(--color-text-muted);
}


.labinux-welcome-more {
  align-self: flex-start;
  font-weight: var(--font-weight-bold);
  color: var(--color-link);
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
