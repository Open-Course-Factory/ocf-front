<!--
  The right half of the template editor: a live session of the template in the
  existing terminal component, and what the template's setup script printed,
  or what the prepared build printed when the machine was copied from it.
  The terminal shows once the setup is over; until then, how long it has run.
-->
<template>
  <section class="labinux-mt-test" data-testid="template-test-panel">
    <div class="labinux-mt-test-bar">
      <button type="button" class="btn btn-primary" :disabled="disabled || booting" data-testid="template-test-boot" @click="emit('boot')">
        <component :is="booting ? Loader2 : Play" :size="16" :class="{ 'ocf-spin': booting }" aria-hidden="true" />
        {{ booting ? t('machineTemplates.testBooting') : t('machineTemplates.testBoot') }}
      </button>
      <!-- Reserved: Stop appears beside Boot without moving the hint. -->
      <button
        type="button"
        class="btn btn-outline-danger"
        :class="{ 'labinux-mt-test-stop--hidden': !sessionId }"
        :disabled="!sessionId"
        data-testid="template-test-stop"
        @click="emit('stop')"
      >
        <Square :size="16" aria-hidden="true" /> {{ t('machineTemplates.testStop') }}
      </button>
      <span class="form-text">{{ t('machineTemplates.testBootHint') }}</span>
    </div>
    <!-- Reserved: an error never moves the terminal below it. -->
    <p class="text-danger labinux-mt-test-error" role="alert">{{ error }}</p>

    <div class="labinux-mt-test-terminal">
      <TerminalViewer v-if="sessionId" :key="sessionId" :session-id="sessionId" />
      <p v-else-if="booting" class="labinux-mt-test-preparing" data-testid="template-test-preparing">
        <Loader2 :size="16" class="ocf-spin" aria-hidden="true" /> {{ t('machineTemplates.testPreparing', { clock: formatClock(elapsedSeconds * 1000) }) }}
      </p>
    </div>

    <div v-if="setup" class="labinux-mt-test-setup">
      <p class="form-label" :class="setupStatus.tone" data-testid="template-setup-status">{{ setupStatus.text }}</p>
      <pre v-if="setup.output" class="labinux-mt-test-output" :class="{ 'labinux-mt-test-output--failed': setupFailed }" data-testid="template-setup-output">{{ setup.output }}</pre>
    </div>
    <!-- What the editor shows under the test terminal: the template's builds. -->
    <slot />
  </section>
</template>

<script setup lang="ts">
import { Loader2, Play, Square } from 'lucide-vue-next'
import { computed } from 'vue'
import TerminalViewer from '../Terminal/TerminalViewer.vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { formatClock } from '../../utils/formatClock'
import type { SetupResult } from '../../composables/useTemplateTestSession'

const props = defineProps<{
  sessionId: string
  setup: SetupResult | null
  booting: boolean
  elapsedSeconds: number
  disabled: boolean
  error: string
}>()
const emit = defineEmits<{ boot: [], stop: [] }>()
const { t } = useMachineTemplateI18n()

const setupFailed = computed(() => {
  const code = props.setup?.exitCode
  return code !== null && code !== undefined && code !== 0
})

// ocf-core: null when the template has no setup script or the machine came
// from a prepared build, -1 when the script could not run.
const setupStatus = computed(() => {
  const code = props.setup?.exitCode
  if (props.setup?.fromBuild) return { tone: 'text-muted', text: t('machineTemplates.setupFromBuild') }
  if (code === null || code === undefined) return { tone: 'text-muted', text: t('machineTemplates.setupNone') }
  if (code === 0) return { tone: 'text-success', text: t('machineTemplates.setupSucceeded') }
  if (code === -1) return { tone: 'text-danger', text: t('machineTemplates.setupNotRun') }
  return { tone: 'text-danger', text: t('machineTemplates.setupFailed', { code }) }
})
</script>

<style scoped>
.labinux-mt-test {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  min-width: 0;
}

.labinux-mt-test-bar {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.labinux-mt-test-stop--hidden {
  visibility: hidden;
}

.labinux-mt-test-error {
  min-height: 1.5em;
  margin: 0;
}

.labinux-mt-test-preparing {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  height: 100%;
  margin: 0;
  color: var(--color-text-secondary);
}

.labinux-mt-test-output--failed {
  border-left: 3px solid var(--color-danger);
}

.labinux-mt-test-output {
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
.labinux-mt-test-terminal {
  height: 360px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-secondary);
  overflow: hidden;
}
</style>
