<template>
  <BaseModal
    :visible="visible"
    :title="t('groupScenarios.bulkStartTitle')"
    size="medium"
    :show-default-footer="true"
    :confirm-text="t('groupScenarios.bulkStart')"
    :cancel-text="t('groupScenarios.cancel')"
    @confirm="$emit('confirm')"
    @close="$emit('close')"
  >
    <p class="instance-type-description">
      {{ t('groupScenarios.bulkStartDescription') }}
    </p>
    <!-- How many first, the names on demand: a class of 30 reads the count. -->
    <div v-if="lockedLearners?.length" class="labinux-bulk-start-locked" data-testid="bulk-start-locked">
      <p>
        {{ t('groupScenarios.lockedCount', { n: lockedLearners.length, total: learnerCount ?? lockedLearners.length }, lockedLearners.length) }}
        {{ t('groupScenarios.lockedIgnored') }}
      </p>
      <Button variant="ghost" size="sm" :aria-expanded="showsNames" data-testid="bulk-start-locked-show" @click="showsNames = !showsNames">
        {{ showsNames ? t('groupScenarios.hideNames') : t('groupScenarios.showNames') }}
      </Button>
      <ul v-if="showsNames" data-testid="bulk-start-locked-names">
        <li v-for="learner in lockedLearners" :key="learner.name">{{ t('groupScenarios.lockedLearner', { name: learner.name, lab: learner.previous }) }}</li>
      </ul>
    </div>
    <!-- The distribution is the scenario's own; only the host is the teacher's call. -->
    <BackendSelector
      v-if="backendsStore.backends.length > 0"
      :model-value="backendsStore.selectedBackendId || ''"
      :backends="backendsStore.backends"
      :disabled="backendsStore.isLoading"
      @update:model-value="backendsStore.selectBackend($event)"
    />
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import Button from '../../UI/Button.vue'
import { useTerminalBackendsStore } from '../../../stores/terminalBackends'
import BaseModal from '../../Modals/BaseModal.vue'
import BackendSelector from '../../Terminal/BackendSelector.vue'
import type { ScenarioAssignment } from '../../../types/groupScenarios'

const props = defineProps<{
  visible: boolean
  assignment: ScenarioAssignment | null
  /** The learners a locked learning path still holds, and the lab each has to finish first. */
  lockedLearners?: { name: string, previous: string }[]
  /** The class's learners, for "3 of 28". */
  learnerCount?: number
}>()

defineEmits<{
  confirm: []
  close: []
}>()

const backendsStore = useTerminalBackendsStore()

const { t } = useTranslations({
  en: {
    groupScenarios: {
      bulkStartTitle: 'Start for all learners',
      bulkStartDescription: 'A session is started for every learner in this group, on the distribution the lab declares.',
      bulkStart: 'Start for All',
      cancel: 'Cancel',
      lockedCount: '{n} learner of {total} has not finished the lab before this one in the learning path. | {n} learners of {total} have not finished the lab before this one in the learning path.',
      lockedIgnored: 'Starting it for them ignores the order of the learning path.',
      showNames: 'See who',
      hideNames: 'Hide the names',
      lockedLearner: '{name}: {lab} to finish first'
    }
  },
  fr: {
    groupScenarios: {
      bulkStartTitle: 'Démarrer pour tous les apprenants',
      bulkStartDescription: 'Une session est démarrée pour chaque apprenant de ce groupe, sur la distribution déclarée par le lab.',
      bulkStart: 'Démarrer pour tous',
      cancel: 'Annuler',
      lockedCount: '{n} apprenant sur {total} n\'a pas terminé le lab qui précède celui-ci dans le parcours. | {n} apprenants sur {total} n\'ont pas terminé le lab qui précède celui-ci dans le parcours.',
      lockedIgnored: 'Le démarrer pour eux ignore l\'ordre du parcours.',
      showNames: 'Voir qui',
      hideNames: 'Masquer les noms',
      lockedLearner: '{name}\u00a0: {lab} à terminer d\'abord'
    }
  }
})

const showsNames = ref(false)
watch(() => props.visible, () => { showsNames.value = false })
</script>

<style scoped>
.labinux-bulk-start-locked {
  margin-bottom: var(--spacing-md);
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-md);
  background: var(--color-warning-bg);
  color: var(--color-warning-text);
  font-size: var(--font-size-sm);
}

.labinux-bulk-start-locked p,
.labinux-bulk-start-locked ul {
  margin: 0 0 var(--spacing-xs);
}

.instance-type-description {
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  margin-bottom: var(--spacing-md);
}
</style>
