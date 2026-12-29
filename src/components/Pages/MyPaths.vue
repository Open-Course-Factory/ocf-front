<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The learning paths a learner may follow: each one its labs in order, how
 * many they finished, and Follow. A locked path they follow opens a lab once
 * they finished the one before it (learningPathProgress). The labs and runs
 * are those of "Mes labs" (useLoadedLabs), and launch the same way.
 */
-->

<template>
  <PageFrame class="labinux-my-paths">
    <PageHeader :title="t('myPaths.title')" :intro="t('myPaths.intro')">
      <!-- Once there are paths: the empty page offers the same way itself. -->
      <span v-if="managePage && paths.length" class="labinux-my-paths-manage">
        <router-link :to="managePage" data-testid="manage-paths-link">{{ t('myPaths.manage') }}</router-link>
        <AdminBadge v-if="adminOnly" icon-only data-testid="manage-paths-admin-badge" />
      </span>
    </PageHeader>

    <!-- Until both the paths and their labs are in: rows appearing late would push the page. -->
    <div v-if="isLoading && (!paths.length || !labs.length)" class="labinux-row-skeleton" aria-busy="true"><span v-for="n in 4" :key="n"></span></div>
    <EmptyState v-else-if="error" :icon="TriangleAlert" :title="error" description="" :action-text="t('myPaths.retry')" @action="load" />
    <EmptyState
      v-else-if="!paths.length"
      :icon="Route"
      :title="t('myPaths.emptyTitle')"
      description=""
      :action-text="managePage ? t('myPaths.manage') : undefined"
      @action="router.push(managePage)"
    />

    <FoldSection
      v-for="path in paths"
      v-else
      :key="path.id"
      :title="path.title"
      :meta="t('myPaths.progress', { done: path.progress.done, total: path.progress.total }, path.progress.total)"
      :folded="isFolded(path.id)"
      data-testid="learning-path"
      @toggle="toggleFold(path.id)"
    >
      <template #actions>
        <Button
          :variant="path.followed ? 'outline-secondary' : 'primary'"
          :loading="followingId === path.id"
          :disabled="!!followingId"
          data-testid="learning-path-follow"
          @click="toggleFollow(path.id)"
        >{{ path.followed ? t('myPaths.unfollow') : t('myPaths.follow') }}</Button>
        <small v-if="path.followed" class="labinux-my-paths-unfollow-note" data-testid="learning-path-unfollow-note">{{ t('myPaths.unfollowNote') }}</small>
      </template>
      <p v-if="path.description" class="labinux-my-paths-about">{{ path.description }}</p>
      <RowList>
        <LabRow
          v-for="{ lab, lockedBehind, position } in path.rows"
          :key="lab.id"
          :lab="lab"
          :position="position"
          :locked-behind="lockedBehind"
          describe
          :busy="!!busyLabId"
          :launching="busyLabId === lab.id"
          @launch="(locale, title) => handleLaunch(lab, locale, title)"
          @rebuild="handleRebuild(lab)"
          @start-over="(locale, title) => handleStartOver(lab, locale, title)"
        />
      </RowList>
    </FoldSection>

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
import { Route, TriangleAlert } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AdminBadge from '../Common/AdminBadge.vue'
import EmptyState from '../Common/EmptyState.vue'
import FoldSection from '../Common/FoldSection.vue'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import RowList from '../Common/RowList.vue'
import LabRow from '../Labs/LabRow.vue'
import ScenarioProvisioningOverlay from '../Terminal/ScenarioProvisioningOverlay.vue'
import Button from '../UI/Button.vue'
import { useFoldedSections } from '../../composables/useFoldedSections'
import { useLabLaunch } from '../../composables/useLabLaunch'
import { useManagePathsPage } from '../../composables/useManagePathsPage'
import { useLoadedLabs } from '../../composables/useLoadedLabs'
import { useMyLabs } from '../../composables/useMyLabs'
import { useNotification } from '../../composables/useNotification'
import { useTranslations } from '../../composables/useTranslations'
import { useLearningPathFollowsStore } from '../../stores/learningPathFollows'
import { useLearningPathsStore } from '../../stores/learningPaths'
import { completedLabIds, pathProgress } from '../../utils/learningPathProgress'

const { t } = useTranslations({
  en: {
    myPaths: {
      title: 'Learning paths',
      intro: 'A learning path is a series of labs, hands-on exercises in a real terminal. Follow a learning path to see how far you got. If the path sets the order, each lab opens once the one before is finished. You can stop following it at any time: your finished labs stay finished.',
      retry: 'Retry',
      emptyTitle: 'No learning path is available to you yet.',
      unfollowNote: 'Your finished labs stay finished.',
      loadError: 'The learning paths could not be loaded.',
      followError: 'The learning path could not be changed. Try again.',
      progress: '{done} of {total} lab finished | {done} of {total} labs finished',
      manage: 'Manage learning paths',
      follow: 'Follow',
      unfollow: 'Stop following'
    }
  },
  fr: {
    myPaths: {
      title: 'Parcours',
      intro: 'Un parcours est une suite de labs, des exercices pratiques dans un vrai terminal. Suivez un parcours pour voir votre avancement. Si le parcours impose l\'ordre, chaque lab s\'ouvre une fois le précédent terminé. Vous pouvez arrêter de le suivre à tout moment\u00a0: vos labs terminés restent terminés.',
      retry: 'Réessayer',
      emptyTitle: 'Aucun parcours n\'est encore disponible pour vous.',
      unfollowNote: 'Vos labs terminés restent terminés.',
      loadError: 'Impossible de charger les parcours.',
      followError: 'Impossible de modifier le parcours. Réessayez.',
      progress: '{done} sur {total} lab terminé | {done} sur {total} labs terminés',
      manage: 'Gérer les parcours',
      follow: 'Suivre',
      unfollow: 'Ne plus suivre'
    }
  }
})

const { showError } = useNotification()
const router = useRouter()
const { managePage, adminOnly } = useManagePathsPage()
const pathsStore = useLearningPathsStore()
const followsStore = useLearningPathFollowsStore()
const { scenarios, runs, isLoading: labsLoading, error: labsError, load: loadLabs, currentOrgId } = useLoadedLabs()
const { labs } = useMyLabs(scenarios, runs)

const pathsLoading = ref(true)
const pathsError = ref('')
async function loadPaths() {
  pathsLoading.value = true
  pathsError.value = ''
  try {
    await Promise.all([pathsStore.loadPaths(), followsStore.loadFollows()])
  } catch (err: any) {
    pathsError.value = err.response?.data?.error_message || t('myPaths.loadError')
  } finally {
    pathsLoading.value = false
  }
}
onMounted(loadPaths)

const isLoading = computed(() => pathsLoading.value || labsLoading.value)
const error = computed(() => pathsError.value || labsError.value)
const load = () => Promise.all([loadPaths(), loadLabs()])

const labsById = computed(() => new Map(labs.value.map(lab => [lab.id, lab])))
const completed = computed(() => completedLabIds(runs.value))

const paths = computed(() => pathsStore.orderedPaths.map(path => {
  const followed = followsStore.isFollowing(path.id)
  const progress = pathProgress(path, completed.value)
  // ponytail: a lab on the path that the lab list does not hold is left out of
  // the rows, though counted in the progress; a lab read per id would show it.
  // The lock is ocf-core's (PathLockOf, on each lab offered): the launch reads the same.
  const rows = progress.labs.flatMap(({ id }, rank) => {
    const lab = labsById.value.get(id)
    return lab ? [{ lab, lockedBehind: lab.scenario?.path_lock?.previous_scenario_title, position: rank + 1 }] : []
  })
  return { ...path, followed, progress, rows }
}))

const { isFolded, toggleFold } = useFoldedSections('paths')

const followingId = ref('')
async function toggleFollow(pathId: string) {
  followingId.value = pathId
  try {
    await (followsStore.isFollowing(pathId) ? followsStore.unfollow(pathId) : followsStore.follow(pathId))
    // A follow sets or lifts locks, which ocf-core says on the labs.
    await loadLabs()
  } catch {
    showError(t('myPaths.followError'))
  } finally {
    followingId.value = ''
  }
}

const { busyLabId, handleLaunch, handleRebuild, handleStartOver, isAskingLaunch, cancelLaunch, launchPreparation } = useLabLaunch(currentOrgId, loadLabs)
</script>

<style scoped>
.labinux-my-paths-unfollow-note {
  color: var(--color-text-muted);
}

.labinux-my-paths-manage {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.labinux-my-paths-about {
  margin: 0;
  padding: 0 var(--spacing-md) var(--spacing-sm);
  color: var(--color-text-secondary);
}
</style>
