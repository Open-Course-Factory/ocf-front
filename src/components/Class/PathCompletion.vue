<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * How far each learner of the class got on each of its learning paths,
 * "X sur N labs terminés", the learners furthest behind first (pathCompletion).
 */
-->

<template>
  <section v-if="paths.length" class="labinux-path-completion" :aria-label="t('pathCompletion.title')">
    <h2>{{ t('pathCompletion.title') }}</h2>
    <FoldSection
      v-for="path in paths"
      :key="path.id"
      :title="path.title"
      :meta="t('pathCompletion.learners', { n: path.learners.length }, path.learners.length)"
      :folded="isFolded(path.id)"
      data-testid="path-completion"
      @toggle="toggleFold(path.id)"
    >
      <div class="labinux-table-box">
        <table class="labinux-table">
          <thead>
            <tr>
              <th scope="col">{{ t('pathCompletion.learner') }}</th>
              <th scope="col">{{ t('pathCompletion.done') }}</th>
              <th scope="col">{{ t('pathCompletion.next') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="learner in path.learners" :key="learner.id" data-testid="path-completion-row">
              <td>{{ learner.name }}</td>
              <td>{{ t('pathCompletion.count', { done: learner.done, total: path.labCount }) }}</td>
              <td>{{ learner.next || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </FoldSection>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import FoldSection from '../Common/FoldSection.vue'
import { useFoldedSections } from '../../composables/useFoldedSections'
import { useTranslations } from '../../composables/useTranslations'
import type { LearnerLiveProgress } from '../../services/domain/scenario/teacherService'
import { pathCompletion } from '../../utils/pathCompletion'

const props = defineProps<{ groupId: string, learners: LearnerLiveProgress[] }>()

const { t } = useTranslations({
  en: {
    pathCompletion: {
      title: 'Progress on the learning paths',
      learners: '1 learner | {n} learners',
      learner: 'Learner',
      done: 'Labs finished',
      next: 'Next lab',
      count: '{done} of {total}'
    }
  },
  fr: {
    pathCompletion: {
      title: 'Avancement dans les parcours',
      learners: '1 apprenant | {n} apprenants',
      learner: 'Apprenant',
      done: 'Labs terminés',
      next: 'Prochain lab',
      count: '{done} sur {total}'
    }
  }
})

const paths = computed(() => pathCompletion(props.learners))
const { isFolded, toggleFold } = useFoldedSections(`${props.groupId}-completion`)
</script>

<style scoped>
.labinux-path-completion {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.labinux-path-completion h2 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}
</style>
