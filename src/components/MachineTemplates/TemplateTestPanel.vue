<!--
  The right half of the template editor: a live session of the template in the
  existing terminal component. A test boot starts the bare distribution with the
  template's features; it does not run the setup script yet, and says so.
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

    <p class="form-text" data-testid="template-test-note">{{ t('machineTemplates.testBootNoSetup') }}</p>
  </section>
</template>

<script setup lang="ts">
import TerminalViewer from '../Terminal/TerminalViewer.vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'

defineProps<{
  sessionId: string
  booting: boolean
  disabled: boolean
  error: string
}>()
const emit = defineEmits<{ boot: [], stop: [] }>()
const { t } = useMachineTemplateI18n()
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

/* Reserved height: the terminal appears without moving the output below it. */
.ocf-mt-test-terminal {
  height: 360px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-secondary);
  overflow: hidden;
}
</style>
