<!--
  A lab run in a list of machines. Its actions act on the whole lab: its
  machines go together, so none of them is stopped or deleted alone.
-->

<template>
  <MachineRow
    :session-id="terminals[0].session_id"
    :state="state"
    :title="title"
    :details="details"
    :readonly="readonly"
    opens-paused
    :to="`/terminal-session/${mainTerminalId}`"
  >
    <template #extra><slot name="extra" /></template>
    <template #menu>
      <button type="button" class="ocf-dropdown-item ocf-dropdown-item--danger" data-testid="lab-run-stop" @click="askStop">
        {{ labRunStop.actionLabel.value }}
      </button>
    </template>
  </MachineRow>

  <BaseModal
    :visible="confirming"
    :title="labRunStop.title.value"
    :title-icon="Square"
    :error-message="stopError"
    size="small"
    @close="cancelStop"
  >
    <p>{{ labRunStop.body.value }}</p>
    <template #footer>
      <button class="btn btn-danger" data-testid="lab-run-stop-confirm" :disabled="stopping" @click="stop">
        <component :is="stopping ? Loader2 : Square" :size="16" :class="{ 'ocf-spin': stopping }" aria-hidden="true" />
        {{ t('labRunRow.stopCta') }}
      </button>
      <button class="btn btn-secondary" :disabled="stopping" @click="cancelStop">
        <X :size="16" aria-hidden="true" />
        {{ t('labRunRow.cancelCta') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { Loader2, Square, X } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useLabRunStop } from '../../composables/useLabRunStop'
import type { MyScenarioSession } from '../../services/domain/scenario'
import BaseModal from '../Modals/BaseModal.vue'
import MachineRow, { type MachineRowState } from './MachineRow.vue'

const props = defineProps<{
  /** The run's terminals, one per machine. */
  terminals: { session_id: string, lab_machine?: string }[]
  /** The learner's run of the lab, when the list could join it. */
  run?: MyScenarioSession
  state: MachineRowState
  title: string
  details: string
  /** Someone else's lab: no action. */
  readonly?: boolean
}>()

const emit = defineEmits<{ stopped: [] }>()

const { t } = useTranslations({
  en: { labRunRow: { stopCta: 'Stop', cancelCta: 'Cancel', stopError: 'Failed to stop the lab.' } },
  fr: { labRunRow: { stopCta: 'Arrêter', cancelCta: 'Annuler', stopError: 'Impossible d\'arrêter le lab.' } }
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
  // ocf-core says whether stopping ends the run; before it did, only a preview was known to.
  endsHere: props.run?.ends_on_stop ?? !!props.run?.is_preview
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
    stopError.value = err.response?.data?.error_message || t('labRunRow.stopError')
  } finally {
    stopping.value = false
  }
}
</script>
