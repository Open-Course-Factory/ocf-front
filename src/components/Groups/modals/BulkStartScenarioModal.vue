<template>
  <BaseModal
    :visible="visible"
    :title="t('bulkStartModal.bulkStartTitle')"
    size="medium"
    :show-default-footer="true"
    :confirm-text="t('bulkStartModal.bulkStart')"
    :cancel-text="t('bulkStartModal.cancel')"
    @confirm="$emit('confirm')"
    @close="$emit('close')"
  >
    <p class="instance-type-description">
      {{ t('bulkStartModal.bulkStartDescription') }}
    </p>
    <!-- How many first, the names on demand: a class of 30 reads the count. -->
    <!-- The check failed: the order is unknown, and said so where the count goes. -->
    <div v-if="lockCheckFailed" class="labinux-bulk-start-locked" data-testid="bulk-start-locked">
      <p>{{ t('bulkStartModal.lockUnknown') }}</p>
    </div>
    <div v-else-if="lockedLearners?.length" class="labinux-bulk-start-locked" data-testid="bulk-start-locked">
      <p>
        {{ learnerCount
          ? t('bulkStartModal.lockedCount', { n: lockedLearners.length, total: learnerCount }, lockedLearners.length)
          : t('bulkStartModal.lockedAlone', { n: lockedLearners.length }, lockedLearners.length) }}
        {{ t('bulkStartModal.lockedIgnored') }}
      </p>
      <Button variant="ghost" size="sm" :aria-expanded="showsNames" :aria-controls="namesId" data-testid="bulk-start-locked-show" @click="showsNames = !showsNames">
        {{ showsNames ? t('bulkStartModal.hideNames') : t('bulkStartModal.showNames') }}
      </Button>
      <ul v-if="showsNames" :id="namesId" data-testid="bulk-start-locked-names">
        <li v-for="learner in lockedLearners" :key="learner.id">{{ t('bulkStartModal.lockedLearner', { name: learner.name, lab: learner.previous }) }}</li>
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
import { ref, useId, watch } from 'vue'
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
  lockedLearners?: { id: string, name: string, previous: string }[]
  /** The class's learners, for "3 of 28"; unknown, the count stands alone. */
  learnerCount?: number
  /** The class's launch check failed: nobody knows who the path holds. */
  lockCheckFailed?: boolean
}>()

defineEmits<{
  confirm: []
  close: []
}>()

const backendsStore = useTerminalBackendsStore()

const { t } = useTranslations({
  en: {
    bulkStartModal: {
      bulkStartTitle: 'Start the lab for the class',
      bulkStartDescription: 'Every learner of the class gets a session, on the distribution the lab declares.',
      bulkStart: 'Start for All',
      cancel: 'Cancel',
      lockedCount: '{n} learner of {total} has not finished the lab before this one in the learning path. | {n} learners of {total} have not finished the lab before this one in the learning path.',
      lockedIgnored: 'If you start it, the order of the learning path does not apply.',
      lockUnknown: 'The order of the learning path could not be checked: some learners may not have finished the lab before this one.',
      showNames: 'See who',
      hideNames: 'Hide the names',
      lockedAlone: '{n} learner has not finished the lab before this one in the learning path. | {n} learners have not finished the lab before this one in the learning path.',
      lockedLearner: '{name} must finish "{lab}" first.'
    }
  },
  fr: {
    bulkStartModal: {
      bulkStartTitle: 'Démarrer le lab pour la classe',
      bulkStartDescription: 'Chaque apprenant de la classe reçoit une session, sur la distribution déclarée par le lab.',
      bulkStart: 'Démarrer pour tous',
      cancel: 'Annuler',
      lockedCount: '{n} apprenant sur {total} n\'a pas terminé le lab qui précède celui-ci dans le parcours. | {n} apprenants sur {total} n\'ont pas terminé le lab qui précède celui-ci dans le parcours.',
      lockedIgnored: 'Si vous le démarrez, l\'ordre du parcours ne s\'applique pas.',
      lockUnknown: 'L\'ordre du parcours n\'a pas pu être vérifié\u00a0: certains apprenants n\'ont peut-être pas terminé le lab précédent.',
      showNames: 'Voir qui',
      hideNames: 'Masquer les noms',
      lockedAlone: '{n} apprenant n\'a pas terminé le lab qui précède celui-ci dans le parcours. | {n} apprenants n\'ont pas terminé le lab qui précède celui-ci dans le parcours.',
      lockedLearner: '{name} doit d\'abord terminer "{lab}".'
    }
  }
})

const showsNames = ref(false)
const namesId = useId()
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
