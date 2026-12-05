<!--
  The right half of the template editor: a live session of the template in the
  existing terminal component, and the setup script's output beside it.
-->
<template>
  <section class="ocf-mt-test" data-testid="template-test-panel">
    <div class="ocf-mt-test-bar">
      <button type="button" class="btn btn-primary" :disabled="disabled || booting" data-testid="template-test-boot" @click="emit('boot')">
        <i :class="booting ? 'fas fa-spinner ocf-spin' : 'fas fa-play'" aria-hidden="true"></i>
        {{ booting ? t('machineTemplates.testBooting') : t('machineTemplates.testBoot') }}
      </button>
      <span class="form-hint">{{ t('machineTemplates.testBootHint') }}</span>
    </div>
    <p v-if="error" class="text-danger" role="alert">{{ error }}</p>

    <div class="ocf-mt-test-terminal">
      <TerminalViewer v-if="sessionId" :key="sessionId" :session-id="sessionId" :show-footer="false" />
    </div>

    <div class="form-group">
      <span class="form-label">{{ t('machineTemplates.setupOutput') }}</span>
      <pre class="ocf-mt-test-output" data-testid="template-setup-output">{{ setupOutput || t('machineTemplates.setupOutputEmpty') }}</pre>
    </div>
  </section>
</template>

<script setup lang="ts">
import TerminalViewer from '../Terminal/TerminalViewer.vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'

defineProps<{
  sessionId: string
  setupOutput: string
  booting: boolean
  disabled: boolean
  error: string
}>()
const emit = defineEmits<{ boot: [] }>()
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

/* Reserved height: the terminal appears without moving the output below it. */
.ocf-mt-test-terminal {
  height: 360px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-secondary);
  overflow: hidden;
}

.ocf-mt-test-output {
  max-height: 200px;
  margin: 0;
  padding: var(--spacing-sm);
  overflow: auto;
  border-radius: var(--border-radius-md);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  font-family: var(--font-family-code);
  font-size: var(--font-size-sm);
  white-space: pre-wrap;
}
</style>
