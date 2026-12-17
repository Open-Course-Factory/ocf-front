<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A learner in the list of the "En direct" page: their state, why, and their
 * step. The whole row is the button that opens them in the panel.
 */
-->

<template>
  <button type="button" class="labinux-learner-row" :class="{ 'is-selected': selected }" :aria-pressed="selected" :data-learner-id="row.userId" :data-state="row.state">
    <StateLabel :tone="toneOf(row.state)" :over="isOver(row.state)">{{ stateWord(row.state) }}</StateLabel>
    <span class="labinux-learner-row-text">
      <strong>{{ row.name }}</strong>
      <small>{{ why }}</small>
    </span>
    <ParticipantStatusChips icon-only :participant="participant" />
    <span class="labinux-learner-row-step">
      {{ stepWord(row) }}
      <span class="labinux-learner-row-bar" :class="`is-${row.state}`" aria-hidden="true"><span :style="{ width: `${percent(row)}%` }"></span></span>
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { LiveRow } from '../../../composables/useClassLive'
import { useLearnerWords } from '../../../composables/useLearnerWords'
import type { ParticipantControls } from '../../../services/domain/terminal/participantControlsService'
import StateLabel from '../../Common/StateLabel.vue'
import ParticipantStatusChips from '../../Groups/ParticipantStatusChips.vue'

const props = defineProps<{
  row: LiveRow
  selected: boolean
  now: number
  /** With every lab on the page, the row says which one. */
  namesLab: boolean
  participant: ParticipantControls | null
}>()

const { stateWord, toneOf, isOver, reason, stepWord, percent } = useLearnerWords()

const why = computed(() => {
  const because = reason(props.row, props.now)
  return props.namesLab && props.row.lab ? `${props.row.lab.scenario_title} · ${because}` : because
})
</script>

<style scoped>
.labinux-learner-row {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 66px;
  padding: 10px 16px;
  border: 0;
  background: none;
  color: var(--color-text-secondary);
  text-align: left;
  cursor: pointer;
}

.labinux-learner-row + .labinux-learner-row {
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.labinux-learner-row:hover {
  background: var(--color-bg-secondary);
}

.labinux-learner-row.is-selected {
  background: var(--color-primary-bg);
  box-shadow: inset 3px 0 0 var(--color-primary);
}

.labinux-learner-row:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.labinux-learner-row .labinux-state {
  flex: none;
  width: 116px;
}

.labinux-learner-row-text {
  flex: 1;
  min-width: 0;
}

.labinux-learner-row-text strong,
.labinux-learner-row-text small {
  display: block;
}

.labinux-learner-row-text strong {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-learner-row-text small {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-learner-row-step {
  flex: none;
  width: 92px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  text-align: right;
}

.labinux-learner-row-bar {
  display: block;
  height: 6px;
  margin-top: 5px;
  border-radius: 6px;
  background: var(--color-border-light);
  overflow: hidden;
}

.labinux-learner-row-bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--color-primary);
}

.labinux-learner-row-bar.is-help span {
  background: var(--color-danger);
}

.labinux-learner-row-bar.is-waiting span {
  background: var(--color-warning);
}

.labinux-learner-row-bar.is-done span {
  background: var(--color-success);
}

.labinux-learner-row-bar.is-away span,
.labinux-learner-row-bar.is-elsewhere span {
  background: var(--color-text-disabled);
}

@media (max-width: 768px) {
  .labinux-learner-row {
    flex-wrap: wrap;
    gap: 0 12px;
    min-height: 72px;
  }

  .labinux-learner-row .labinux-state {
    width: 100%;
  }

  .labinux-learner-row-step {
    width: auto;
  }

  .labinux-learner-row-bar {
    display: none;
  }
}
</style>
