<!--
  One machine in a list: its state, its name, what tells it apart, and its
  actions. The page adds its own actions through the `more` slot.
-->
<template>
  <ListRow lead-on-top :title="title" :details="details" :data-testid="`machine-${sessionId}`">
    <template #lead><StateLabel :tone="TONES[state]" :over="state === 'ended'">{{ stateLabel }}</StateLabel></template>
    <template v-if="$slots.title" #title><slot name="title" /></template>
    <template #extra><slot name="extra" /></template>
    <template v-if="!readonly" #actions>
      <slot name="actions">
        <Button
          v-if="state === 'stopped'"
          variant="outline-primary"
          :loading="busy"
          :data-testid="`resume-${sessionId}`"
          @click="emit('resume')"
        >{{ t('machineRow.resume') }}</Button>
        <Button
          v-else
          :variant="state === 'ended' ? 'outline-secondary' : 'primary'"
          :disabled="state === 'preparing'"
          :data-testid="`open-${sessionId}`"
          @click="emit('open')"
        >{{ state === 'ended' ? t('machineRow.review') : t('machineRow.open') }}</Button>
        <Button
          v-if="state === 'running' && persistent"
          variant="ghost"
          :disabled="busy"
          :data-testid="`pause-${sessionId}`"
          @click="emit('pause')"
        >{{ t('machineRow.pause') }}</Button>
        <Button
          v-if="state !== 'ended'"
          variant="ghost-danger"
          :disabled="busy"
          :data-testid="`delete-${sessionId}`"
          @click="emit('delete')"
        >{{ t('machineRow.delete') }}</Button>
        <slot name="more" />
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
  /** Its disk is kept when it stops: it can be paused. */
  persistent?: boolean
  /** An action on it is under way. */
  busy?: boolean
  /** Someone else's machine: no action. */
  readonly?: boolean
  /** How long its setup has run, while it is prepared. */
  preparingSeconds?: number
}>()
const emit = defineEmits<{ open: [], resume: [], pause: [], delete: [] }>()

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
