<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * "Où en est la classe": the lab the page follows (or all of them), what it
 * lets the class do, and a line per lab. The gate (issue #310) holds the class
 * before a step until the trainer opens it.
 */
-->

<template>
  <section class="labinux-pace" :aria-label="t('labPace.title')">
    <div class="labinux-pace-head">
      <label class="labinux-pace-lab">
        {{ t('labPace.lab') }}
        <select class="form-control" :value="chosenLab?.id ?? ALL_LABS" data-testid="live-lab" @change="emit('update:lab', ($event.target as HTMLSelectElement).value)">
          <option :value="ALL_LABS">{{ t('labPace.allLabs', { n: atWork }) }}</option>
          <option v-for="lab in labs" :key="lab.id" :value="lab.id">{{ lab.title }} ({{ lab.present }})</option>
        </select>
      </label>
      <span class="labinux-pace-line" data-testid="pace-line">{{ line }}</span>
      <span class="labinux-pace-actions">
        <template v-if="chosenLab">
          <span class="labinux-pace-gate">{{ gate ? t('labPace.openUntil', { n: gate - 1 }) : t('labPace.allOpen') }}</span>
          <Button v-if="gate" variant="ghost" class="labinux-pace-open" :disabled="busy" data-testid="open-next-step" @click="openNext">{{ t('labPace.openStep', { n: gate }) }}</Button>
        </template>
        <DropdownMenu data-testid="class-actions">
          <template #trigger><Button variant="ghost" aria-haspopup="menu">{{ t('labPace.forAll') }}</Button></template>
          <template v-if="chosenLab">
            <button v-if="chosenLab.totalSteps > 1" type="button" class="ocf-dropdown-item" :disabled="busy" data-testid="hold-class" @click="askHold">{{ t('labPace.hold') }}</button>
            <button v-if="gate" type="button" class="ocf-dropdown-item" :disabled="busy" data-testid="open-all-steps" @click="emit('set-gate', null)">{{ t('labPace.openAll') }}</button>
            <div class="labinux-pace-ports" @click.stop><ClassPortExposureToggle :scenario-id="chosenLab.scenarioId" /></div>
          </template>
          <router-link class="ocf-dropdown-item" :to="{ name: CLASS_PAGE_NAMES.scenarios, params: { id: groupId } }">{{ t('labPace.startForAll') }}</router-link>
        </DropdownMenu>
      </span>
    </div>

    <LabTrack v-for="track in tracks" :key="track.lab.id" :track="track" :pickable="!chosenLab" @pick="emit('update:lab', track.lab.id)" />

    <BaseModal
      :visible="holding"
      size="small"
      :title="t('labPace.hold')"
      show-default-footer
      :confirm-text="t('labPace.holdConfirm')"
      :cancel-text="t('labPace.cancel')"
      confirm-test-id="confirm-hold"
      @confirm="hold"
      @close="holding = false"
    >
      <div class="form-group">
        <label for="labinux-hold-step">{{ t('labPace.holdBefore') }}</label>
        <select id="labinux-hold-step" v-model.number="holdStep" class="form-control">
          <option v-for="n in holdable" :key="n" :value="n">{{ t('labPace.step', { n }) }}</option>
        </select>
        <small class="form-text">{{ t('labPace.holdHint') }}</small>
      </div>
    </BaseModal>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import { ALL_LABS, type LabTrack as Track, type LiveLab } from '../../../composables/useClassLive'
import { spokenMinutes } from '../../../composables/useLearnerWords'
import { CLASS_PAGE_NAMES } from '../../../router/classPages'
import Button from '../../UI/Button.vue'
import DropdownMenu from '../../Common/DropdownMenu.vue'
import BaseModal from '../../Modals/BaseModal.vue'
import ClassPortExposureToggle from '../../Groups/ClassPortExposureToggle.vue'
import LabTrack from './LabTrack.vue'

const props = defineProps<{
  groupId: string
  labs: LiveLab[]
  chosenLab: LiveLab | null
  tracks: Track[]
  /** Learners of the class, and how many the page lists for the chosen lab. */
  learnerCount: number
  openedCount: number
  /** Learners on a lab now, each counted once. */
  atWork: number
  /** When the rows were read: the deadline counts down with them. */
  now: number
  /** A change of gate is on its way. */
  busy: boolean
}>()

const emit = defineEmits<{ 'update:lab': [id: string], 'set-gate': [step: number | null] }>()

const { t } = useTranslations({
  en: {
    labPace: {
      title: 'Where the class is',
      lab: 'Lab',
      allLabs: 'All labs under way ({n})',
      noLab: 'This class has no lab yet.',
      nobody: 'Nobody is on a lab right now.',
      atWorkOneLab: '{n} of {total} learners at work.',
      atWork: '{n} of {total} learners at work, on {labs} labs.',
      opened: 'No learner has opened this lab | 1 learner has opened this lab | {n} learners have opened this lab',
      endsIn: 'ends in {time}',
      ended: 'deadline passed',
      allOpen: 'All the steps are open',
      openUntil: 'Open up to step {n}',
      openStep: 'Open step {n}',
      openAll: 'Open all the steps',
      forAll: 'For everyone',
      startForAll: 'Start a lab for everyone',
      hold: 'Hold the class before a step',
      holdBefore: 'Hold before',
      holdHint: 'Learners who finish the step before it wait until you open it.',
      holdConfirm: 'Hold the class',
      cancel: 'Cancel',
      step: 'Step {n}'
    }
  },
  fr: {
    labPace: {
      title: 'Où en est la classe',
      lab: 'Lab',
      allLabs: 'Tous les labs en cours ({n})',
      noLab: 'Cette classe n\'a pas encore de lab.',
      nobody: 'Personne n\'est sur un lab en ce moment.',
      atWorkOneLab: '{n} apprenants sur {total} au travail.',
      atWork: '{n} apprenants sur {total} au travail, sur {labs} labs.',
      opened: 'Aucun apprenant n\'a ouvert ce lab | 1 apprenant a ouvert ce lab | {n} apprenants ont ouvert ce lab',
      endsIn: 'fin dans {time}',
      ended: 'date limite dépassée',
      allOpen: 'Toutes les étapes sont ouvertes',
      openUntil: 'Ouvert jusqu\'à l\'étape {n}',
      openStep: 'Ouvrir l\'étape {n}',
      openAll: 'Ouvrir toutes les étapes',
      forAll: 'Actions pour tous',
      startForAll: 'Démarrer un lab pour tous',
      hold: 'Bloquer la classe avant une étape',
      holdBefore: 'Bloquer avant',
      holdHint: 'Les apprenants qui finissent l\'étape d\'avant attendent que vous l\'ouvriez.',
      holdConfirm: 'Bloquer la classe',
      cancel: 'Annuler',
      step: 'Étape {n}'
    }
  }
})

const gate = computed(() => props.chosenLab?.stepGate ?? null)

const deadline = computed(() => {
  const left = (Date.parse(props.chosenLab?.deadline ?? '') - props.now) / 1000
  if (!Number.isFinite(left)) return ''
  return left > 0 ? t('labPace.endsIn', { time: spokenMinutes(left) }) : t('labPace.ended')
})

const line = computed(() => {
  if (!props.labs.length) return t('labPace.noLab')
  if (props.chosenLab) {
    const opened = t('labPace.opened', { n: props.openedCount }, props.openedCount)
    return `${[opened, deadline.value].filter(Boolean).join(', ')}.`
  }
  if (!props.atWork) return t('labPace.nobody')
  const counts = { n: props.atWork, total: props.learnerCount, labs: props.tracks.length }
  return t(props.tracks.length > 1 ? 'labPace.atWork' : 'labPace.atWorkOneLab', counts)
})

// Opening the last held step leaves nothing to hold.
function openNext() {
  const next = gate.value! + 1
  emit('set-gate', next > props.chosenLab!.totalSteps ? null : next)
}

const holding = ref(false)
const holdStep = ref(2)
const holdable = computed(() => Array.from({ length: Math.max((props.chosenLab?.totalSteps ?? 0) - 1, 0) }, (_, i) => i + 2))

function askHold() {
  holdStep.value = gate.value ?? 2
  holding.value = true
}

function hold() {
  holding.value = false
  emit('set-gate', holdStep.value)
}
</script>

<style scoped>
.labinux-pace {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 18px 16px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
}

.labinux-pace-head,
.labinux-pace-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}

.labinux-pace-actions {
  margin-left: auto;
  gap: 4px;
}

.labinux-pace-lab {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 0 1 460px;
  margin: 0;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.labinux-pace-lab select {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  font-weight: var(--font-weight-semibold);
}

.labinux-pace-line {
  font-size: var(--font-size-control);
  color: var(--color-text-secondary);
}

.labinux-pace-gate {
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.labinux-pace-open {
  color: var(--color-link);
  font-weight: var(--font-weight-semibold);
}

.labinux-pace-ports {
  padding: var(--spacing-sm) var(--spacing-md);
}

/* A phone shows one learner after the other: the lines have no room there. */
@media (max-width: 768px) {
  .labinux-pace-lab {
    flex: 1 1 100%;
  }

  .labinux-pace-actions {
    margin-left: 0;
  }

  .labinux-lab-track {
    display: none;
  }
}
</style>
