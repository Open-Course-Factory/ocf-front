<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * One lab of the class as a line from its first step to its end, with how many
 * learners are on each step: a glance says whether the class keeps together.
 */
-->

<template>
  <div class="labinux-lab-track">
    <button v-if="pickable" type="button" class="labinux-lab-track-title is-link" @click="emit('pick')">{{ track.lab.title }}<small v-if="track.lab.course">{{ track.lab.course }}</small></button>
    <strong v-else class="labinux-lab-track-title">{{ track.lab.title }}<small v-if="track.lab.course">{{ track.lab.course }}</small></strong>
    <div class="labinux-lab-track-line" role="img" :aria-label="spoken">
      <span class="labinux-lab-track-rail"></span>
      <span v-if="track.lab.stepGate" class="labinux-lab-track-gate" :style="{ left: gateAt }"></span>
      <span v-for="circle in circles" :key="circle.from" class="labinux-lab-track-stop" :class="{ 'is-help': circle.needsHelp }" :style="{ left: at((circle.from + circle.to) / 2) }">
        <b>{{ circle.count }}</b>
        <small><span>{{ t('labTrack.word') }}</span> {{ circle.from === circle.to ? circle.from : `${circle.from}-${circle.to}` }}</small>
      </span>
      <span class="labinux-lab-track-stop is-end" :class="{ 'is-done': track.done > 0 }" style="left: 100%">
        <b>{{ track.done }}</b>
        <small>{{ t('labTrack.done') }}</small>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import type { LabTrack } from '../../../composables/useClassLive'

const props = defineProps<{
  track: LabTrack
  /** Its title is a button: choosing it narrows the page to that lab. */
  pickable?: boolean
}>()
const emit = defineEmits<{ pick: [] }>()

const { t } = useTranslations({
  en: { labTrack: { word: 'Step', step: 'Step {n}', done: 'Finished', gate: 'held before step {n}' } },
  fr: { labTrack: { word: 'Étape', step: 'Étape {n}', done: 'Terminé', gate: 'la classe attend avant l\'étape {n}' } }
})

/** Share of the line under which two circles, or their words, would touch on a laptop. */
const ROOM = 0.07

// On a long lab, steps too close to each other share a circle: "Étape 4-5".
const circles = computed(() => {
  const merged: { from: number, to: number, count: number, needsHelp: boolean }[] = []
  for (const { step, count, needsHelp } of props.track.stops) {
    const last = merged[merged.length - 1]
    if (last && (step - last.from) / props.track.lab.totalSteps < ROOM) {
      last.to = step
      last.count += count
      last.needsHelp ||= needsHelp
    } else {
      merged.push({ from: step, to: step, count, needsHelp })
    }
  }
  return merged
})

const at = (step: number) => `${100 * (step - 1) / Math.max(props.track.lab.totalSteps, 1)}%`
/** Between the last open step and the one that is held. */
const gateAt = computed(() => at((props.track.lab.stepGate ?? 1) - 0.5))

const spoken = computed(() => [
  ...props.track.stops.map(stop => `${t('labTrack.step', { n: stop.step })}, ${stop.count}`),
  `${t('labTrack.done')}, ${props.track.done}`,
  ...(props.track.lab.stepGate ? [t('labTrack.gate', { n: props.track.lab.stepGate })] : [])
].join(' · '))
</script>

<style scoped>
.labinux-lab-track {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 18px;
}

.labinux-lab-track-title {
  flex: 0 0 200px;
  padding: 8px 0;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  text-align: left;
}

.labinux-lab-track-title small {
  display: block;
  font-weight: var(--font-weight-normal);
  color: var(--color-text-muted);
}

.labinux-lab-track-title.is-link {
  border: 0;
  background: none;
  cursor: pointer;
}

.labinux-lab-track-title.is-link:hover {
  text-decoration: underline;
}

.labinux-lab-track-title.is-link:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.labinux-lab-track-line {
  position: relative;
  flex: 1 1 300px;
  height: 50px;
  margin: 0 22px;
  container-type: inline-size;
}

/* Neighbouring steps are too close for the word: the number is enough. */
@container (max-width: 640px) {
  .labinux-lab-track-stop small span {
    display: none;
  }
}

.labinux-lab-track-rail {
  position: absolute;
  inset: 13px 0 auto;
  height: 4px;
  border-radius: 4px;
  background: var(--color-border-light);
}

.labinux-lab-track-gate {
  position: absolute;
  top: 0;
  width: 2px;
  height: 30px;
  background: var(--color-warning-text);
}

.labinux-lab-track-stop {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  text-align: center;
}

.labinux-lab-track-stop b {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  margin: 0 auto;
  border-radius: 50%;
  background: var(--color-primary);
  color: var(--color-white);
  font-size: var(--font-size-sm);
}

.labinux-lab-track-stop small {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  white-space: nowrap;
}

.labinux-lab-track-stop.is-help b {
  background: var(--color-danger-dark);
}

.labinux-lab-track-stop.is-end b {
  background: var(--color-border-light);
  color: var(--color-text-muted);
}

.labinux-lab-track-stop.is-done b {
  background: var(--color-success-hover);
  color: var(--color-white);
}
</style>
