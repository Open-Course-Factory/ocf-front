<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The time a run has taken, as a clock. Inline: "Elapsed 12:48" at the foot of
 * a class lab's panel. Pill: the one clock of a challenge's header, which
 * waits at 00:00, dimmed, until the run's time starts.
 */
-->

<template>
  <span
    v-if="variant === 'pill' || startedAt"
    class="elapsed-timer"
    :class="{ 'ocf-elapsed-pill': variant === 'pill', 'ocf-elapsed-waiting': !startedAt }"
    role="timer"
    :aria-label="t('scenarioPanel.elapsed')"
  >
    <Timer v-if="variant === 'pill'" :size="16" aria-hidden="true" />
    <template v-else>{{ t('scenarioPanel.elapsed') }}</template>
    <span class="elapsed-value">{{ label }}</span>
  </span>
</template>

<script setup lang="ts">
import { Timer } from 'lucide-vue-next'
import { ref, watch, onBeforeUnmount } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { formatClock } from '../../utils/formatClock'

const { t } = useTranslations({
  en: { scenarioPanel: { elapsed: 'Elapsed' } },
  fr: { scenarioPanel: { elapsed: 'Temps écoulé' } }
})

// stoppedAt: the run was solved then, and the clock stays there; for a
// challenge, ocf-core's time already counts the hints' penalty in it.
// penaltySeconds: what a challenge's hints have added so far, while it runs.
const props = withDefaults(defineProps<{ startedAt?: string | null; stoppedAt?: string | null; variant?: 'inline' | 'pill'; penaltySeconds?: number }>(), {
  startedAt: null,
  stoppedAt: null,
  variant: 'inline',
  penaltySeconds: 0
})

const label = ref('00:00')
let timer: ReturnType<typeof setInterval> | null = null

function tick() {
  const now = props.stoppedAt ? new Date(props.stoppedAt).getTime() : Date.now() + props.penaltySeconds * 1000
  label.value = props.startedAt ? formatClock(now - new Date(props.startedAt).getTime()) : '00:00'
}

function stop() {
  if (timer) clearInterval(timer)
  timer = null
}

watch(() => [props.startedAt, props.stoppedAt, props.penaltySeconds], () => {
  stop()
  tick()
  if (props.startedAt && !props.stoppedAt) timer = setInterval(tick, 1000)
}, { immediate: true })

onBeforeUnmount(stop)
</script>

<style scoped>
.elapsed-timer {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.elapsed-value {
  font-family: var(--font-family-monospace);
  font-variant-numeric: tabular-nums;
  color: var(--color-text-primary);
}

.ocf-elapsed-pill {
  gap: var(--spacing-sm);
  padding: 7px 16px;
  border-radius: var(--border-radius-pill);
  background: var(--color-primary-bg);
  color: var(--color-link);
}

.ocf-elapsed-pill svg {
  font-size: 18px;
}

.ocf-elapsed-pill .elapsed-value {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: inherit;
}

/* Before the run's time starts: in place, dimmed. */
.ocf-elapsed-waiting {
  opacity: 0.55;
}
</style>
