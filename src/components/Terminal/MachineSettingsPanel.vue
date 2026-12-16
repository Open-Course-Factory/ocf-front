<!--
  The panel beside the list of machines: the chosen machine, its settings, and
  the button that starts it. On a small screen the panel is the whole page and
  the button stays at the bottom.
-->
<template>
  <div class="labinux-machine-panel">
    <div class="labinux-machine-panel-head">
      <button type="button" class="labinux-machine-panel-back" :aria-label="t('machineSettingsPanel.back')" @click="emit('back')">
        <ChevronLeft :size="22" aria-hidden="true" />
      </button>
      <h3>{{ title }}</h3>
    </div>
    <p v-if="description" class="labinux-machine-panel-text">{{ description }}</p>

    <slot />

    <div class="launch-section">
      <Button class="launch-button" variant="primary" size="lg" :disabled="disabled" :loading="loading" @click="emit('start')">
        {{ t('machineSettingsPanel.start') }}
      </Button>
      <!-- Reserved: the line is always there, so a message never moves the panel. -->
      <p class="labinux-machine-panel-status" :class="{ 'is-warning': message }" role="status">{{ message || remainingText }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft } from 'lucide-vue-next'
import Button from '../UI/Button.vue'
import { useTranslations } from '../../composables/useTranslations'

const props = defineProps<{
  title?: string
  description?: string
  loading?: boolean
  disabled?: boolean
  /** How many more machines of this size the budget holds; unknown when absent. */
  remaining?: number
  /** Why this machine cannot start, or may not. */
  message?: string
}>()
const emit = defineEmits<{ start: [], back: [] }>()

const { t } = useTranslations({
  en: {
    machineSettingsPanel: {
      start: 'Start',
      back: 'Back to the list of machines',
      remaining: 'You can still start {n} of this size.'
    }
  },
  fr: {
    machineSettingsPanel: {
      start: 'Démarrer',
      back: 'Revenir à la liste des machines',
      remaining: 'Vous pouvez encore en démarrer {n} de cette taille.'
    }
  }
})

const remainingText = computed(() => props.remaining ? t('machineSettingsPanel.remaining', { n: props.remaining }) : '')
</script>

<style scoped>
.labinux-machine-panel {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.labinux-machine-panel-head h3 {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  line-height: 1.25;
  color: var(--color-text-primary);
}

.labinux-machine-panel-back {
  display: none;
}

.labinux-machine-panel-text {
  margin: calc(-1 * var(--spacing-sm)) 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* Always in view, however long the settings or short the screen. */
.launch-section {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  padding-top: var(--spacing-sm);
  background: var(--color-bg-primary);
}

.launch-button {
  width: 100%;
  min-height: 50px;
}

.labinux-machine-panel-status {
  min-height: calc(2em * var(--line-height-normal));
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-machine-panel-status.is-warning {
  color: var(--color-warning-text);
}

@media (max-width: 1100px) {
  /* As tall as the screen under the top bar, so the button is at its bottom. */
  .labinux-machine-panel {
    min-height: calc(100dvh - 110px);
  }

  .labinux-machine-panel-head {
    display: flex;
    align-items: center;
    gap: var(--spacing-xs);
  }

  .labinux-machine-panel-back {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-left: -10px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--color-text-secondary);
  }

  .labinux-machine-panel-status {
    min-height: 0;
  }

  .launch-section {
    flex-direction: column-reverse;
    margin-top: auto;
    /* The feedback button floats over the right end. */
    padding: var(--spacing-sm) 124px var(--spacing-sm) 0;
    background: var(--color-bg-secondary);
    border-top: var(--border-width-thin) solid var(--color-border-light);
  }
}

/* There the feedback button is its icon alone. */
@media (max-width: 768px) {
  .launch-section {
    padding-right: 44px;
  }
}
</style>
