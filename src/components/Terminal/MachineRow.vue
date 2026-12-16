<!--
  One machine in a list: its state, its name, what tells it apart, and its
  actions. The page adds its own actions through the `more` slot.
-->
<template>
  <div class="labinux-machine-row" :data-testid="`machine-${sessionId}`">
    <span class="labinux-machine-row-state" :class="`is-${state}`">{{ stateLabel }}</span>
    <span class="labinux-machine-row-text">
      <slot name="title"><strong>{{ title }}</strong></slot>
      <small>{{ details }}</small>
      <slot name="extra" />
    </span>
    <span v-if="!readonly" class="labinux-machine-row-actions">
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
        <button
          v-if="state === 'running' && persistent"
          type="button"
          class="labinux-text-action"
          :disabled="busy"
          :data-testid="`pause-${sessionId}`"
          @click="emit('pause')"
        >{{ t('machineRow.pause') }}</button>
        <button
          v-if="state !== 'ended'"
          type="button"
          class="labinux-text-action is-danger"
          :disabled="busy"
          :data-testid="`delete-${sessionId}`"
          @click="emit('delete')"
        >{{ t('machineRow.delete') }}</button>
        <slot name="more" />
      </slot>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Button from '../UI/Button.vue'
import { useTranslations } from '../../composables/useTranslations'
import { formatClock } from '../../utils/formatClock'

export type MachineRowState = 'running' | 'stopped' | 'preparing' | 'ended'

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

<style scoped>
.labinux-machine-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm) var(--spacing-md);
  min-height: 68px;
  padding: 12px var(--spacing-md);
}

.labinux-machine-row + .labinux-machine-row {
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.labinux-machine-row-state {
  flex: 0 0 160px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.labinux-machine-row-state::before {
  content: '';
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: var(--spacing-sm);
  border-radius: 50%;
  background: currentcolor;
}

.labinux-machine-row-state.is-running {
  color: var(--color-success-text);
}

.labinux-machine-row-state.is-preparing {
  color: var(--color-warning-text);
}

/* A hollow dot: told apart from a paused machine without the colour. */
.labinux-machine-row-state.is-ended::before {
  background: none;
  box-shadow: inset 0 0 0 2px currentcolor;
}

.labinux-machine-row-text {
  flex: 1 1 220px;
  min-width: 0;
}

.labinux-machine-row-text strong {
  display: block;
  overflow-wrap: anywhere;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-machine-row-text small {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-machine-row-actions {
  display: flex;
  align-items: center;
  margin-left: auto;
  gap: var(--spacing-sm);
}

/* On a small screen each machine is a card, its main action the widest. */
@media (max-width: 768px) {
  .labinux-machine-row,
  .labinux-machine-row + .labinux-machine-row {
    flex-flow: column nowrap;
    align-items: stretch;
    background: var(--color-bg-primary);
    border: var(--border-width-thin) solid var(--color-border-light);
    border-radius: var(--border-radius-lg);
  }

  .labinux-machine-row-state,
  .labinux-machine-row-text {
    flex: none;
  }

  .labinux-machine-row-actions {
    flex-wrap: wrap;
    margin-left: 0;
  }

  .labinux-machine-row-actions :deep(.btn) {
    flex: 1;
    justify-content: center;
    min-height: 44px;
  }
}
</style>
