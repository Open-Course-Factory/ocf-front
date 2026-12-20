<!--
  One machine in a list: its state, its name, what tells it apart, and its
  actions. A page adds its own to the menu with `more`, or gives a whole menu
  with `menu`.
-->
<template>
  <ListRow lead-on-top :accent="state === 'running' ? 'var(--gradient-brand)' : undefined" :title="title" :details="details" :data-testid="`machine-${sessionId}`" :menu-testid="`more-${sessionId}`">
    <template #lead><StateLabel :tone="TONES[state]" :over="state === 'ended'">{{ stateLabel }}</StateLabel></template>
    <template v-if="$slots.title" #title><slot name="title" /></template>
    <template #extra><slot name="extra" /></template>
    <template v-if="!readonly" #action>
      <Button
        v-if="state === 'stopped' && !opensPaused"
        variant="outline-primary"
        :loading="busy"
        :data-testid="`resume-${sessionId}`"
        @click="emit('resume')"
      >{{ t('machineRow.resume') }}</Button>
      <Button v-else-if="state === 'preparing'" variant="primary" disabled :data-testid="`open-${sessionId}`">{{ t('machineRow.open') }}</Button>
      <Button v-else :variant="state === 'ended' ? 'outline-secondary' : 'primary'" :to="to" :data-testid="`open-${sessionId}`">
        {{ state === 'ended' ? t('machineRow.review') : t('machineRow.open') }}
      </Button>
    </template>
    <template v-if="!readonly && (state !== 'ended' || $slots.more)" #menu>
      <slot name="menu">
        <button
          v-if="state === 'running' && persistent"
          type="button"
          class="ocf-dropdown-item"
          :disabled="busy"
          :data-testid="`pause-${sessionId}`"
          @click="emit('pause')"
        >{{ t('machineRow.pause') }}</button>
        <slot name="more" />
        <button
          v-if="state !== 'ended'"
          type="button"
          class="ocf-dropdown-item ocf-dropdown-item--danger"
          :disabled="busy"
          :data-testid="`delete-${sessionId}`"
          @click="emit('delete')"
        >{{ t('machineRow.delete') }}</button>
      </slot>
    </template>
  </ListRow>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ListRow from '../Common/ListRow.vue'
import StateLabel from '../Common/StateLabel.vue'
import Button from '../UI/Button.vue'
import { useTranslations } from '../../composables/useTranslations'
import { formatClock } from '../../utils/formatClock'

export type MachineRowState = 'running' | 'stopped' | 'preparing' | 'ended'

const TONES = { running: 'success', stopped: 'muted', preparing: 'warning', ended: 'muted' } as const

const props = defineProps<{
  sessionId: string
  state: MachineRowState
  title: string
  details: string
  /** The page the machine opens. */
  to?: string
  /** A paused lab resumes from its own page: its row opens it. */
  opensPaused?: boolean
  /** Its disk is kept when it stops: it can be paused. */
  persistent?: boolean
  /** An action on it is under way. */
  busy?: boolean
  /** Someone else's machine: no action. */
  readonly?: boolean
  /** How long its setup has run, while it is prepared. */
  preparingSeconds?: number
}>()
const emit = defineEmits<{ resume: [], pause: [], delete: [] }>()

const { t } = useTranslations({
  en: {
    machineRow: {
      running: 'Running',
      stopped: 'Paused',
      ended: 'Ended',
      preparing: 'Preparing',
      open: 'Open',
      review: 'See the commands',
      resume: 'Resume',
      pause: 'Pause',
      delete: 'Delete'
    }
  },
  fr: {
    machineRow: {
      running: 'En cours',
      stopped: 'En pause',
      ended: 'Terminée',
      preparing: 'Préparation',
      open: 'Ouvrir',
      review: 'Voir les commandes',
      resume: 'Reprendre',
      pause: 'Mettre en pause',
      delete: 'Supprimer'
    }
  }
})

const stateLabel = computed(() => {
  const label = t(`machineRow.${props.state}`)
  return props.preparingSeconds === undefined ? label : `${label} (${formatClock(props.preparingSeconds * 1000)})`
})
</script>
