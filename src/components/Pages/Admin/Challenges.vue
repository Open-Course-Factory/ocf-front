<script setup lang="ts">
import Entity from '../Entity.vue'
import { useRouter } from 'vue-router'
import { useChallengesStore } from '../../../stores/challenges'
import { useTranslations } from '../../../composables/useTranslations'

const router = useRouter()
const entityStore = useChallengesStore()

const { t } = useTranslations({
  en: {
    adminChallenges: {
      editScenario: 'Edit the lab',
      publicPage: 'Public page'
    }
  },
  fr: {
    adminChallenges: {
      editScenario: 'Modifier le lab',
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
        class="btn btn-secondary"
        data-testid="challenge-edit-scenario"
        @click="router.push({ name: 'ScenarioEditor', query: { scenarioId: entity.scenario_id } })"
      >
        <i class="fas fa-pen"></i>
        {{ t('adminChallenges.editScenario') }}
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
