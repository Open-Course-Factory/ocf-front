<!--
  The right half of the template editor: a live session of the template in the
  existing terminal component, and what the template's setup script printed.
  An ocf-core that does not run the script at test boot yet sends no output:
  the panel then says the script did not run.
-->
<template>
  <section class="ocf-mt-test" data-testid="template-test-panel">
    <div class="ocf-mt-test-bar">
      <button type="button" class="btn btn-primary" :disabled="disabled || booting" data-testid="template-test-boot" @click="emit('boot')">
        <i :class="booting ? 'fas fa-spinner ocf-spin' : 'fas fa-play'" aria-hidden="true"></i>
        {{ booting ? t('machineTemplates.testBooting') : t('machineTemplates.testBoot') }}
      </button>
      <!-- Reserved: Stop appears beside Boot without moving the hint. -->
      <button
        type="button"
        class="btn btn-outline-danger"
        :class="{ 'ocf-mt-test-stop--hidden': !sessionId }"
        :disabled="!sessionId"
        data-testid="template-test-stop"
        @click="emit('stop')"
      >
        <i class="fas fa-stop" aria-hidden="true"></i> {{ t('machineTemplates.testStop') }}
      </button>
      <span class="form-text">{{ t('machineTemplates.testBootHint') }}</span>
    </div>
    <!-- Reserved: an error never moves the terminal below it. -->
    <p class="text-danger ocf-mt-test-error" role="alert">{{ error }}</p>

    <div class="ocf-mt-test-terminal">
      <TerminalViewer v-if="sessionId" :key="sessionId" :session-id="sessionId" />
    </div>

    <div v-if="setup" class="ocf-mt-test-setup">
      <p class="form-label" :class="setupStatus.tone" data-testid="template-setup-status">{{ setupStatus.text }}</p>
      <pre v-if="setup.output" class="ocf-mt-test-output" data-testid="template-setup-output">{{ setup.output }}</pre>
    </div>
    <p v-else class="form-text" data-testid="template-test-note">{{ t('machineTemplates.testBootNoSetup') }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import TerminalViewer from '../Terminal/TerminalViewer.vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import type { SetupResult } from '../../composables/useTemplateTestSession'

const props = defineProps<{
  sessionId: string
  setup: SetupResult | null
  booting: boolean
  disabled: boolean
  error: string
}>()
const emit = defineEmits<{ boot: [], stop: [] }>()
const { t } = useMachineTemplateI18n()

// ocf-core: null when the template has no setup script, -1 when it could not run.
const setupStatus = computed(() => {
  const code = props.setup?.exitCode
  if (code === null || code === undefined) return { tone: 'text-muted', text: t('machineTemplates.setupNone') }
  if (code === 0) return { tone: 'text-success', text: t('machineTemplates.setupSucceeded') }
  if (code === -1) return { tone: 'text-danger', text: t('machineTemplates.setupNotRun') }
  return { tone: 'text-danger', text: t('machineTemplates.setupFailed', { code }) }
})
</script>

<style scoped>
.ocf-mt-test {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  min-width: 0;
}

.ocf-mt-test-bar {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.ocf-mt-test-stop--hidden {
  visibility: hidden;
}

.ocf-mt-test-error {
  min-height: 1.5em;
  margin: 0;
}

.ocf-mt-test-output {
  max-height: 240px;
  margin: 0;
  padding: var(--spacing-sm);
  overflow: auto;
  border-radius: var(--border-radius-md);
  background: var(--color-bg-tertiary);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  white-space: pre-wrap;
}

/* Reserved height: the terminal appears without moving the output below it. */
.ocf-mt-test-terminal {
  height: 360px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-secondary);
  overflow: hidden;
}
</style>
