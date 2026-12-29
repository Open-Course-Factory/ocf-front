<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The learner the trainer is looking at: their screen, where they are stuck,
 * and what the trainer can do about it without leaving the class. Typing in
 * the learner's terminal is shared, never taken: both keyboards reach it.
 */
-->

<template>
  <aside class="labinux-learner-panel" :aria-label="t('learnerPanel.label')" :data-learner-id="row.userId">
    <div class="labinux-learner-panel-head">
      <div>
        <h2>{{ row.name }}</h2>
        <p :class="`is-${toneOf(row.state)}`" data-testid="learner-headline">{{ stateWord(row.state) }} · {{ reason(row, now) }}</p>
        <ParticipantStatusChips :participant="participant" />
      </div>
      <Button variant="outline-primary" data-testid="next-learner" @click="emit('next')">{{ t('learnerPanel.next') }}</Button>
    </div>

    <TabStrip v-if="machineTabs.length > 1" :model-value="shownTerminal" :tabs="machineTabs" :aria-label="t('learnerPanel.machines')" @update:model-value="pickedMachine = $event" />

    <SupervisionViewer v-if="shownTerminal && !screensRefused" :key="shownTerminal" bare class="labinux-learner-panel-screen" :session-id="shownTerminal" :learner-name="row.name">
      <template #controls="{ hasControl, canTakeHand, controlledByOther, toggleControl, maximize }">
        <div class="labinux-learner-panel-controls">
          <div class="labinux-learner-panel-main">
            <Button variant="primary" :disabled="!hasControl && !canTakeHand" data-testid="take-hand" @click="toggleControl">{{ hasControl ? t('learnerPanel.release') : t('learnerPanel.take') }}</Button>
            <Button variant="outline-primary" :disabled="!canValidate || moving" data-testid="validate-step" @click="validateStep">{{ t('learnerPanel.validate') }}</Button>
          </div>
          <div class="labinux-learner-panel-under">
            <p role="status" data-testid="learner-note">{{ hasControl ? t('learnerPanel.typing', { name: firstName }) : controlledByOther ? t('learnerPanel.otherTrainer') : note }}</p>
            <Button variant="ghost" @click="maximize">{{ t('learnerPanel.enlarge') }}</Button>
          </div>
        </div>
      </template>
    </SupervisionViewer>
    <template v-else>
      <div class="labinux-learner-panel-empty" data-testid="no-screen">{{ noScreen }}</div>
      <Button v-if="canValidate" variant="outline-primary" :disabled="moving" data-testid="validate-step" @click="validateStep">{{ t('learnerPanel.validate') }}</Button>
      <p v-if="note" role="status" data-testid="learner-note">{{ note }}</p>
    </template>

    <div v-if="row.lab || row.state === 'away'" class="labinux-learner-panel-step">
      <strong>{{ stepTitle }}</strong>
      <span v-if="row.lab">{{ row.lab.scenario_title }} · {{ t('learnerPanel.facts', { failed: t('learnerPanel.failed', { n: row.lab.failed_attempts }, row.lab.failed_attempts), hints: t('learnerPanel.hints', { n: row.lab.hints_used }, row.lab.hints_used) }) }}</span>
    </div>

    <div v-if="startable.length" class="labinux-learner-panel-start">
      <select v-if="startable.length > 1" v-model="labToStart" class="form-control" :aria-label="t('learnerPanel.labToStart')">
        <option v-for="lab in startable" :key="lab.scenario_id" :value="lab.scenario_id">{{ lab.scenario_title }}</option>
      </select>
      <Button variant="primary" :loading="booting" data-testid="start-machine" @click="startMachine">{{ t('learnerPanel.start') }}</Button>
      <!-- Always there, so the panel does not move when the answer comes. -->
      <p class="labinux-learner-panel-locked" role="status" data-testid="start-path-locked">{{ previousLab ? t('learnerPanel.pathLocked', { name: row.name, lab: previousLab }) : '' }}</p>
    </div>

    <ParticipantActionsMenu
      v-if="participant"
      :group-id="groupId"
      :organization-id="organizationId"
      :participant="participant"
      :participant-role="participant.role"
      :viewer="viewer"
      :busy="controls.pendingUserId.value === row.userId"
      context="live"
      @stop-sessions="controls.stopSessions"
      @set-network="controls.setNetwork"
      @set-class-block="controls.setClassBlock"
      @set-org-block="(userId, change) => organizationId && controls.setOrgBlock(organizationId, userId, change)"
    >
      <button v-if="row.lab?.session_id" type="button" class="ocf-dropdown-item" data-testid="open-steps" @click="emit('open-steps')">{{ t('learnerPanel.steps') }}</button>
      <router-link v-if="shownTerminal && !screensRefused" class="ocf-dropdown-item" data-testid="open-session-page" :to="{ name: 'TerminalSessionView', params: { sessionId: shownTerminal }, query: { group: groupId } }">{{ t('learnerPanel.openPage') }}</router-link>
    </ParticipantActionsMenu>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import { useNotification } from '../../../composables/useNotification'
import { useLearnerWords } from '../../../composables/useLearnerWords'
import { useLearnerPathLock } from '../../../composables/useLearnerPathLock'
import type { useParticipantControls } from '../../../composables/useParticipantControls'
import type { LiveRow } from '../../../composables/useClassLive'
import { teacherService } from '../../../services/domain/scenario'
import type { LiveSession } from '../../../services/domain/terminal/supervisionService'
import Button from '../../UI/Button.vue'
import TabStrip from '../../Common/TabStrip.vue'
import SupervisionViewer from '../../Terminal/SupervisionViewer.vue'
import ParticipantActionsMenu, { type ParticipantActionsViewer } from '../../Groups/ParticipantActionsMenu.vue'
import ParticipantStatusChips from '../../Groups/ParticipantStatusChips.vue'

const props = defineProps<{
  groupId: string
  organizationId?: string
  viewer: ParticipantActionsViewer
  row: LiveRow
  /** When the rows were read. */
  now: number
  /** The class's live machines, to find the others of a lab with several. */
  sessions: LiveSession[]
  /** The organisation's plan shows no screens. */
  screensRefused: boolean
  controls: ReturnType<typeof useParticipantControls>
}>()

const emit = defineEmits<{
  next: []
  'open-steps': []
  /** Something was done to the learner: the rows are out of date. */
  changed: []
}>()

const { t } = useTranslations({
  en: {
    learnerPanel: {
      label: 'Chosen learner',
      next: 'Next',
      machines: 'Machines of the lab',
      take: 'Take the keyboard',
      release: 'Give it back',
      validate: 'Pass the step',
      typing: 'You type in the same terminal as {name}.',
      otherTrainer: 'Another trainer is typing in this terminal.',
      enlarge: 'Enlarge',
      steps: 'Go to another step',
      openPage: 'Open their page',
      noStep: 'Not started yet',
      labDone: 'Lab finished',
      step: 'Step {n} of {total}',
      stepTitled: 'Step {n} of {total}: {title}',
      facts: '{failed} on the step, {hints}',
      failed: 'No failed check | 1 failed check | {n} failed checks',
      hints: 'no hint used | 1 hint used | {n} hints used',
      offNoLab: 'No lab open right now.',
      offLeft: 'The machine is off. The lab picks up at the same step when they open it again.',
      offNoMachine: 'This lab has no machine to look at.',
      offPlan: 'The organisation\'s plan does not include seeing the screens.',
      start: 'Start their machine',
      pathLocked: 'This lab is still locked for {name}, who has not finished "{lab}". If you start it, the order of the learning path does not apply.',
      labToStart: 'Lab to start',
      started: 'The machine is starting.',
      startLocal: 'This lab runs in the learner\'s browser: only they can start it.',
      startSeveral: 'A lab with several machines is started by the learner.',
      startFailed: 'The machine could not be started.',
      validateAsk: 'Pass the current step for {name}? It counts as done, and the learner moves on.',
      validated: 'Step {n} is passed.',
      validateFailed: 'This step could not be passed.'
    }
  },
  fr: {
    learnerPanel: {
      label: 'Apprenant choisi',
      next: 'Suivant',
      machines: 'Machines du lab',
      take: 'Prendre la main',
      release: 'Rendre la main',
      validate: 'Valider l\'étape',
      typing: 'Vous tapez dans le même terminal que {name}.',
      otherTrainer: 'Un autre formateur tape dans ce terminal.',
      enlarge: 'Agrandir',
      steps: 'Aller à une autre étape',
      openPage: 'Ouvrir sa page',
      noStep: 'Pas encore commencé',
      labDone: 'Lab terminé',
      step: 'Étape {n} sur {total}',
      stepTitled: 'Étape {n} sur {total} : {title}',
      facts: '{failed} sur l\'étape, {hints}',
      failed: 'Aucun essai raté | 1 essai raté | {n} essais ratés',
      hints: 'aucun indice utilisé | 1 indice utilisé | {n} indices utilisés',
      offNoLab: 'Aucun lab ouvert en ce moment.',
      offLeft: 'La machine est éteinte. Le lab reprendra à la même étape à sa réouverture.',
      offNoMachine: 'Ce lab n\'a pas de machine à regarder.',
      offPlan: 'Le forfait de l\'organisation ne permet pas de voir les écrans.',
      start: 'Démarrer sa machine',
      pathLocked: 'Ce lab est encore verrouillé pour {name}, qui n\'a pas terminé "{lab}". Si vous le démarrez, l\'ordre du parcours ne s\'applique pas.',
      labToStart: 'Lab à démarrer',
      started: 'La machine démarre.',
      startLocal: 'Ce lab tourne dans le navigateur de l\'apprenant : lui seul peut le démarrer.',
      startSeveral: 'Un lab à plusieurs machines se démarre depuis le compte de l\'apprenant.',
      startFailed: 'La machine n\'a pas pu démarrer.',
      validateAsk: 'Valider l\'étape en cours de {name} ? Elle compte comme réussie, et l\'apprenant passe à la suite.',
      validated: 'L\'étape {n} est validée.',
      validateFailed: 'Impossible de valider cette étape.'
    }
  }
})
const { stateWord, toneOf, reason } = useLearnerWords()
const { showConfirm } = useNotification()

const participant = computed(() => props.controls.participantFor(props.row.userId))
const firstName = computed(() => props.row.name.split(' ')[0])

/** What the last action came to; gone with the learner it was about. */
const note = ref('')
const pickedMachine = ref('')
watch(() => props.row.userId, () => {
  note.value = ''
  pickedMachine.value = ''
})

// --- The screen ---------------------------------------------------------------

const machineTabs = computed(() => {
  const shown = props.sessions.find(session => session.session_id === props.row.terminalId)
  if (!shown?.lab_run_id) return []
  return props.sessions
    .filter(session => session.lab_run_id === shown.lab_run_id)
    .map(session => ({ key: session.session_id, label: session.lab_machine ?? '' }))
})
const shownTerminal = computed(() =>
  machineTabs.value.some(tab => tab.key === pickedMachine.value) ? pickedMachine.value : props.row.terminalId ?? ''
)

/** Not on the lab the row is about: absent, or on something else. */
const offTheLab = computed(() => ['away', 'elsewhere'].includes(props.row.state))
const leftOpen = computed(() => offTheLab.value && props.row.lab?.status === 'in_progress' && props.row.lab.session_status !== 'abandoned')

const noScreen = computed(() => {
  if (props.row.terminalId) return t('learnerPanel.offPlan')
  if (props.row.lab?.present) return t('learnerPanel.offNoMachine')
  return t(leftOpen.value ? 'learnerPanel.offLeft' : 'learnerPanel.offNoLab')
})

const stepTitle = computed(() => {
  const lab = props.row.lab
  if (!lab) return t('learnerPanel.noStep')
  if (lab.status === 'completed') return t('learnerPanel.labDone')
  const place = { n: lab.current_step_number, total: lab.total_steps, title: lab.current_step_title }
  return t(lab.current_step_title ? 'learnerPanel.stepTitled' : 'learnerPanel.step', place)
})

// --- The step -------------------------------------------------------------------

const canValidate = computed(() => !!props.row.lab?.session_id && props.row.lab.present && ['help', 'working'].includes(props.row.state))
const moving = ref(false)

// ocf-core refuses a quiz or exam step, whose answers are the learner's: its
// answer is shown.
async function validateStep() {
  const lab = props.row.lab!
  if (!await showConfirm(t('learnerPanel.validateAsk', { name: props.row.name }), t('learnerPanel.validate'))) return
  moving.value = true
  try {
    await teacherService.validateStep(props.groupId, lab.session_id!)
    note.value = t('learnerPanel.validated', { n: lab.current_step_number })
    emit('changed')
  } catch (err: any) {
    note.value = err.response?.data?.error_message || err.response?.data?.error || t('learnerPanel.validateFailed')
  } finally {
    moving.value = false
  }
}

// --- Starting a lab for a learner who is on none ----------------------------------------

/** Never over a lab they left open: it picks up where it was. */
const startable = computed(() => offTheLab.value && !leftOpen.value ? props.row.unopened : [])
const labToStart = ref('')
// Asked once a lab is picked to start, before the trainer confirms.
const { previousLab } = useLearnerPathLock(labToStart, computed(() => props.row.userId))
watch(startable, labs => {
  if (!labs.some(lab => lab.scenario_id === labToStart.value)) labToStart.value = labs[0]?.scenario_id ?? ''
}, { immediate: true })
const booting = ref(false)

async function startMachine() {
  booting.value = true
  note.value = ''
  try {
    const result = await teacherService.bulkStartScenario(props.groupId, labToStart.value, { user_id: props.row.userId })
    const local = result.skipped_users?.some((user: { reason: string }) => user.reason === 'local_machine')
    if (result.created) note.value = t('learnerPanel.started')
    else if (local) note.value = t('learnerPanel.startLocal')
    else note.value = result.errors?.[0]?.error || t('learnerPanel.startFailed')
  } catch (err: any) {
    note.value = err.response?.data?.reason === 'lab_run_bulk_start'
      ? t('learnerPanel.startSeveral')
      : err.response?.data?.error_message || err.response?.data?.error || t('learnerPanel.startFailed')
  } finally {
    booting.value = false
    emit('changed')
  }
}
</script>

<style scoped>
.labinux-learner-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding: 18px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
}

.labinux-learner-panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.labinux-learner-panel h2 {
  margin: 0;
  font-size: var(--font-size-xl);
  line-height: 1.25;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-learner-panel-head p {
  margin: 4px 0 0;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.labinux-learner-panel-head p.is-danger {
  color: var(--color-danger-text);
}

.labinux-learner-panel-head p.is-warning {
  color: var(--color-warning-text);
}

.labinux-learner-panel-head p.is-success {
  color: var(--color-success-text);
}

/* The viewer holds the screen and, under it, the buttons that act on it. */
.labinux-learner-panel-screen:not(.supervision-viewer-maximized) {
  gap: 14px;
  border: 0;
  border-radius: 0;
  background: none;
  overflow: visible;
}

.labinux-learner-panel-screen:not(.supervision-viewer-maximized) :deep(.supervision-viewer-wrapper) {
  flex: none;
  height: 260px;
  padding: 8px;
  border-radius: var(--border-radius-lg);
  overflow: hidden;
}

.supervision-viewer-maximized .labinux-learner-panel-controls {
  display: none;
}

.labinux-learner-panel-main {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
}

.labinux-learner-panel-main > * {
  flex: 1 1 140px;
  min-height: 44px;
}

.labinux-learner-panel-under {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
  margin: 4px -12px -8px 0;
}

.labinux-learner-panel [role='status'] {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-learner-panel-empty {
  display: grid;
  place-items: center;
  min-height: 230px;
  padding: var(--spacing-md);
  border: var(--border-width-thin) dashed var(--color-border-medium);
  border-radius: var(--border-radius-lg);
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
  text-align: center;
}

.labinux-learner-panel-step strong,
.labinux-learner-panel-step span {
  display: block;
}

.labinux-learner-panel-step strong {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-learner-panel-step span {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-learner-panel-start {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
}

.labinux-learner-panel-start > * {
  flex: 1 1 180px;
  min-height: 44px;
}

.labinux-learner-panel-start > .labinux-learner-panel-locked {
  flex-basis: 100%;
  /* Room for the notice's three lines in a narrow panel, whether it says something or not. */
  min-height: calc(3 * 1.5 * var(--font-size-sm));
  line-height: 1.5;
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-warning-text);
}
</style>
