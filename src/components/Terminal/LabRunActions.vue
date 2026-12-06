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
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import type { MyScenarioSession } from '../../services/domain/scenario'

const props = defineProps<{
  /** The run's terminals, one per machine. */
  terminals: { session_id: string, lab_machine?: string }[]
  /** The learner's run of the lab, when the list could join it. */
  run?: MyScenarioSession
}>()

const { t } = useTranslations({
  en: { labRunActions: { open: 'Open the lab' } },
  fr: { labRunActions: { open: 'Ouvrir le lab' } }
})

// The run page opens on the run's main terminal; without the run, any machine opens it.
const mainTerminalId = computed(() => props.run?.terminal_session_id ?? props.terminals[0].session_id)
</script>
