<script setup lang="ts">
import Entity from '../Entity.vue'
import { useRouter } from 'vue-router'
import { useChallengesStore } from '../../../stores/challenges'
import { useTranslations } from '../../../composables/useTranslations'
import { useFeatureFlags } from '../../../composables/useFeatureFlags'

const router = useRouter()
const entityStore = useChallengesStore()
// The editor's route needs this feature: without it, the button would only bounce.
const scenarioConceptionEnabled = useFeatureFlags().createReactiveFlag('scenario_conception')

const { t } = useTranslations({
  en: {
    adminChallenges: {
      editScenario: 'Edit the lab',
      editExpertScenario: 'Edit the expert lab',
      publicPage: 'Public page'
    }
  },
  fr: {
    adminChallenges: {
      editScenario: 'Modifier le lab',
      editExpertScenario: 'Modifier le lab expert',
      publicPage: 'Page publique'
    }
  }
})

const publicPageHref = (number: number) => router.resolve({ name: 'PublicChallenge', params: { number } }).href
</script>

<template>
  <Entity :entity-name="'challenges'" :entity-store="entityStore">
    <template #actions="{ entity }">
      <button
        v-if="scenarioConceptionEnabled"
        class="btn btn-secondary"
        data-testid="challenge-edit-scenario"
        @click="router.push({ name: 'ScenarioEditor', query: { scenarioId: entity.scenario_id } })"
      >
        <i class="fas fa-pen"></i>
        {{ t('adminChallenges.editScenario') }}
      </button>
      <button
        v-if="scenarioConceptionEnabled && entity.expert_scenario_id"
        class="btn btn-secondary"
        data-testid="challenge-edit-expert-scenario"
        @click="router.push({ name: 'ScenarioEditor', query: { scenarioId: entity.expert_scenario_id } })"
      >
        <i class="fas fa-pen"></i>
        {{ t('adminChallenges.editExpertScenario') }}
      </button>
      <a
        class="btn btn-secondary"
        data-testid="challenge-public-page"
        :href="publicPageHref(entity.number)"
        target="_blank"
        rel="noopener"
      >
        <i class="fas fa-external-link-alt"></i>
        {{ t('adminChallenges.publicPage') }}
      </a>
    </template>
  </Entity>
</template>
