<!--
  A lab run's actions on the session list, acting on the whole lab: its
  machines go together, so none of them is stopped or deleted alone.
-->

<template>
  <router-link
    class="btn-icon btn-view"
    data-testid="lab-run-open"
    :to="{ name: 'TerminalSessionView', params: { sessionId: mainTerminalId } }"
    :title="t('labRunActions.open')"
  >
    <i class="fas fa-desktop"></i>
  </router-link>
  <button
    type="button"
    class="btn-icon btn-trash"
    data-testid="lab-run-stop"
    :title="labRunStop.actionLabel.value"
    :aria-label="labRunStop.actionLabel.value"
    @click="askStop"
  >
    <i class="fas fa-stop"></i>
  </button>

  <BaseModal
    :visible="confirming"
    :title="labRunStop.title.value"
    title-icon="fas fa-stop"
    :error-message="stopError"
    size="small"
    @close="cancelStop"
  >
    <p>{{ labRunStop.body.value }}</p>
    <template #footer>
      <button class="btn btn-danger" data-testid="lab-run-stop-confirm" :disabled="stopping" @click="stop">
        <i :class="stopping ? 'fas fa-spinner fa-spin' : 'fas fa-stop'" aria-hidden="true"></i>
        {{ t('labRunActions.stopCta') }}
      </button>
      <button class="btn btn-secondary" :disabled="stopping" @click="cancelStop">
        <i class="fas fa-times" aria-hidden="true"></i>
        {{ t('labRunActions.cancelCta') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useLabRunStop } from '../../composables/useLabRunStop'
import type { MyScenarioSession } from '../../services/domain/scenario'
import BaseModal from '../Modals/BaseModal.vue'

const props = defineProps<{
  /** The run's terminals, one per machine. */
  terminals: { session_id: string, lab_machine?: string }[]
  /** The learner's run of the lab, when the list could join it. */
  run?: MyScenarioSession
}>()

const emit = defineEmits<{ stopped: [] }>()

const { t } = useTranslations({
  en: { labRunActions: { open: 'Open the lab', stopCta: 'Stop', cancelCta: 'Cancel', stopError: 'Failed to stop the lab.' } },
  fr: { labRunActions: { open: 'Ouvrir le lab', stopCta: 'Arrêter', cancelCta: 'Annuler', stopError: 'Impossible d\'arrêter le lab.' } }
})

// The run page opens on the run's main terminal; without the run, any machine opens it.
const mainTerminalId = computed(() => props.run?.terminal_session_id ?? props.terminals[0].session_id)

// The machines' names as the run page gives them: the main one first.
const machineNames = computed(() => {
  const main = props.terminals.find(terminal => terminal.session_id === mainTerminalId.value)
  return [main, ...props.terminals.filter(terminal => terminal !== main)].map(terminal => terminal?.lab_machine ?? '')
})

const labRunStop = useLabRunStop(() => ({
  runId: props.run?.id ?? '',
  terminalSessionId: mainTerminalId.value,
  machines: machineNames.value,
  completed: props.run?.status === 'completed',
  // ponytail: is_preview only; the run page also ends a crash-traps lab here,
  // which /scenario-sessions/my does not say yet (a list stop then rebuilds it).
  endsHere: !!props.run?.is_preview
}))

const confirming = ref(false)
const stopping = ref(false)
const stopError = ref('')

function askStop() {
  stopError.value = ''
  confirming.value = true
}

function cancelStop() {
  if (!stopping.value) confirming.value = false
}

async function stop() {
  stopping.value = true
  try {
    await labRunStop.stop()
    confirming.value = false
    emit('stopped')
  } catch (err: any) {
    // Said in the dialog, which stays open, as on the run page.
    stopError.value = err.response?.data?.error_message || t('labRunActions.stopError')
  } finally {
    stopping.value = false
  }
}
</script>
