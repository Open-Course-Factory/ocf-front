<!--
  "Check for a learner": the trainer picks one of their classes, then a
  learner in it, and reads whether the lab would start for that learner,
  judged by ocf-core as their launch would be (GET /scenarios/:id/launch-check),
  without starting anything.
-->
<template>
  <BaseModal
    :visible="visible"
    :title="t('launchCheckModal.title')"
    title-icon="fas fa-user-check"
    size="medium"
    :show-default-footer="true"
    :confirm-text="t('launchCheckModal.check')"
    confirm-icon="fas fa-user-check"
    :confirm-disabled="!userId || checking"
    confirm-test-id="launch-check-run"
    :cancel-text="t('launchCheckModal.close')"
    :error-message="problem"
    @confirm="check"
    @close="emit('close')"
  >
    <div class="form-group">
      <label for="launch-check-class">{{ t('launchCheckModal.class') }}</label>
      <select id="launch-check-class" v-model="groupId" class="form-control" data-testid="launch-check-class">
        <option value="" disabled>{{ t('launchCheckModal.pickClass') }}</option>
        <option v-for="group in classes" :key="group.group_id" :value="group.group_id">{{ group.display_name || group.name }}</option>
      </select>
    </div>
    <div class="form-group">
      <label for="launch-check-learner">{{ t('launchCheckModal.learner') }}</label>
      <select id="launch-check-learner" v-model="userId" class="form-control" :disabled="!groupId" data-testid="launch-check-learner">
        <option value="" disabled>{{ t('launchCheckModal.pickLearner') }}</option>
        <option v-for="[id, name] in learners" :key="id" :value="id">{{ name }}</option>
      </select>
    </div>

    <!-- Reserved: the verdict replaces the hint, never pushes the fields. -->
    <div class="ocf-launch-check-result" role="status" data-testid="launch-check-result">
      <template v-if="result">
        <p class="ocf-launch-check-verdict" :class="result.can_launch ? 'is-yes' : 'is-no'">
          <i :class="result.can_launch ? 'fas fa-circle-check' : 'fas fa-circle-xmark'" aria-hidden="true"></i>
          {{ t(result.can_launch ? 'launchCheckModal.yes' : 'launchCheckModal.no', { name: nameFor(result.user_id) }) }}
        </p>
        <p v-if="!result.can_launch">{{ reasonSentence(result.reason, result.message, result) }}</p>
        <p v-else-if="result.fits_now === false">
          {{ t('launchCheckModal.forNow', { why: reasonSentence(result.now_reason, result.now_message, result) }) }}
        </p>
        <p v-if="needsLine(result)" class="form-text">{{ needsLine(result) }}</p>
        <p v-if="planLine(result)" class="form-text">{{ planLine(result) }}</p>
      </template>
      <p v-else class="form-text">{{ t('launchCheckModal.hint') }}</p>
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useLaunchCheckReason } from '../../composables/useLaunchCheckReason'
import { useGroupMemberNames } from '../../composables/useGroupMemberNames'
import { isInactiveClass, teacherService, type TeacherGroupSummary } from '../../services/domain/scenario/teacherService'
import { scenarioSessionService, type LaunchCheckResult } from '../../services/domain/scenario/scenarioSessionService'

const props = defineProps<{ visible: boolean, scenarioId: string }>()
const emit = defineEmits<{ close: [] }>()

const { t } = useTranslations({
  en: {
    launchCheckModal: {
      title: 'Check for a learner',
      class: 'Class',
      pickClass: 'Choose a class',
      learner: 'Learner',
      pickLearner: 'Choose a learner',
      check: 'Check',
      close: 'Close',
      hint: 'See whether this lab would start for one of your learners, without starting it.',
      yes: '{name} can launch this lab.',
      no: '{name} cannot launch this lab.',
      forNow: 'For now: {why}',
      notTeaching: 'This learner is not in a class you manage.',
      notManaging: 'You do not manage this lab, so you cannot check it for a learner.',
      unavailable: 'The terminal service does not answer, so the check cannot tell yet. Try again in a moment.',
      failed: 'The check did not answer. Try again in a moment.',
      classesFailed: 'Your classes could not be loaded.'
    }
  },
  fr: {
    launchCheckModal: {
      title: 'Vérifier pour un apprenant',
      class: 'Classe',
      pickClass: 'Choisir une classe',
      learner: 'Apprenant',
      pickLearner: 'Choisir un apprenant',
      check: 'Vérifier',
      close: 'Fermer',
      hint: 'Voir si ce lab démarrerait pour un de vos apprenants, sans le démarrer.',
      yes: '{name} peut lancer ce lab.',
      no: '{name} ne peut pas lancer ce lab.',
      forNow: 'Pour l\'instant : {why}',
      notTeaching: 'Cet apprenant n\'est dans aucune classe que vous gérez.',
      notManaging: 'Vous ne gérez pas ce lab : vous ne pouvez pas le vérifier pour un apprenant.',
      unavailable: 'Le service des terminaux ne répond pas : la vérification ne peut pas conclure. Réessayez dans un instant.',
      failed: 'La vérification n\'a pas répondu. Réessayez dans un instant.',
      classesFailed: 'Vos classes n\'ont pas pu être chargées.'
    }
  }
})
const { reasonSentence, needsLine, planLine } = useLaunchCheckReason()
const { loadRoster, nameFor, roster } = useGroupMemberNames()

const classes = ref<TeacherGroupSummary[]>([])
const groupId = ref('')
const userId = ref('')
const learners = computed(() => [...roster.value.entries()])
const result = ref<LaunchCheckResult | null>(null)
const problem = ref('')
const checking = ref(false)

watch(() => props.visible, async open => {
  if (!open) return
  result.value = null
  problem.value = ''
  try {
    classes.value = (await teacherService.getManagedGroups()).filter(group => !isInactiveClass(group))
  } catch {
    problem.value = t('launchCheckModal.classesFailed')
  }
}, { immediate: true })

watch(groupId, async id => {
  userId.value = ''
  result.value = null
  await loadRoster(id || null)
})

async function check() {
  checking.value = true
  problem.value = ''
  result.value = null
  try {
    result.value = await scenarioSessionService.getLaunchCheck(props.scenarioId, userId.value)
  } catch (err: any) {
    problem.value = refusal(err)
  } finally {
    checking.value = false
  }
}

// ocf-core's 403s: rule 1 (the caller manages the lab) says "Access denied",
// rule 2 (the caller teaches the learner) says "You do not teach this learner".
function refusal(err: any): string {
  const status = err?.response?.status
  const said = String(err?.response?.data?.error ?? err?.response?.data?.error_message ?? '')
  if (status === 403) return t(/teach/i.test(said) ? 'launchCheckModal.notTeaching' : 'launchCheckModal.notManaging')
  if (status === 503) return t('launchCheckModal.unavailable')
  return t('launchCheckModal.failed')
}
</script>

<style scoped>
.ocf-launch-check-result {
  min-height: 4.5rem;
  margin-top: var(--spacing-md);
}

.ocf-launch-check-result p {
  margin: 0 0 var(--spacing-xs);
}

.ocf-launch-check-verdict {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-weight: var(--font-weight-semibold);
}

.ocf-launch-check-verdict.is-yes {
  color: var(--color-success);
}

.ocf-launch-check-verdict.is-no {
  color: var(--color-danger);
}
</style>
