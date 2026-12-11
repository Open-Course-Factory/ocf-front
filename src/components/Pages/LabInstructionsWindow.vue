<!--
  A lab's instructions, its equipment and its drawing in their own window,
  while its machines keep the page (useInstructionsWindow). It shows what the
  page says of the run, and asks the page for what happens on the machines.
-->
<template>
  <div class="labinux-instructions" :class="[`shows-${view}`, { 'has-network': network }]">
    <header class="labinux-instructions-bar">
      <!-- One place for the lab's name and for what its page says: nothing
           moves when the page reloads or closes. -->
      <p class="labinux-instructions-title" :class="{ 'is-notice': notice }" role="status" data-testid="instructions-window-status">{{ notice || state?.title }}</p>
      <button v-if="link === 'closed'" type="button" class="btn btn-sm btn-primary" :hidden="!state" data-testid="instructions-window-reopen" @click="reopen">
        {{ t('instructionsWindow.reopen') }}
      </button>
      <button v-else type="button" class="btn btn-sm btn-outline-secondary" data-testid="instructions-window-back" @click="putBack">
        <Minimize2 :size="16" aria-hidden="true" /> {{ t('instructionsWindow.putBack') }}
      </button>
    </header>

    <TabStrip v-if="network" v-model="view" class="labinux-instructions-tabs is-narrow" :tabs="[{ key: 'steps', label: t('instructionsWindow.steps') }, ...networkTabs]" :aria-label="t('instructionsWindow.lab')" />

    <div v-if="state" class="labinux-instructions-steps">
      <ScenarioPanel
        ref="panelRef"
        :key="`${state.run} ${state.page}`"
        class="labinux-instructions-panel"
        :scenario-session-id="state.run"
        :is-active="state.isActive && link === 'linked'"
        :session-status="state.status"
        :audience="state.audience"
        :clock-started-at="state.clockStartedAt"
        :collapsible="false"
        :machines="network?.lab.machines"
        v-on="relayed"
      >
        <template v-if="state.headline" #banner><RunHeadline :headline="state.headline" /></template>
      </ScenarioPanel>
      <!-- Hidden, not removed: the step above keeps its size. -->
      <i18n-t :style="{ visibility: canTypeCommands ? 'visible' : 'hidden' }" :keypath="typedKey" tag="p" scope="global" class="labinux-instructions-typed" data-testid="instructions-window-typed">
        <template #machine><b :style="{ color: state.machine?.color }">{{ state.machine?.name }}</b></template>
      </i18n-t>
    </div>

    <section v-if="network" class="labinux-instructions-network" :inert="link !== 'linked'">
      <TabStrip v-model="view" class="labinux-instructions-tabs is-wide" :tabs="networkTabs" :aria-label="t('instructionsWindow.lab')" />
      <LabRunNetwork view="list" class="labinux-instructions-list" :network="network" @open="name => ask('open-machine', name)" @toggle-cable="key => ask('toggle-cable', key)" />
      <LabRunNetwork view="drawing" class="labinux-instructions-drawing" :network="network" @open="name => ask('open-machine', name)" @toggle-cable="key => ask('toggle-cable', key)" />
      <!-- Reserved: what the last cable click did, or why it did not. -->
      <p class="labinux-instructions-cable" :class="state?.cableStatus?.tone" role="status">{{ state?.cableStatus?.text }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Minimize2 } from 'lucide-vue-next'
import TabStrip from '../Common/TabStrip.vue'
import LabRunNetwork from '../LabNetwork/LabRunNetwork.vue'
import RunHeadline from '../Run/RunHeadline.vue'
import ScenarioPanel from '../Terminal/ScenarioPanel.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { useLabPage } from '../../composables/useInstructionsWindow'
import { useTheme } from '../../composables/useTheme'
import { useTranslations } from '../../composables/useTranslations'
import { getSavedLocale } from '../../services/core/storage'

const { t } = useTranslations({
  en: {
    instructionsWindow: {
      title: 'Instructions · {lab}',
      lab: 'The lab',
      steps: 'Instructions',
      putBack: 'Put back in the page',
      reopen: 'Reopen the lab\'s page',
      typedOn: 'Click a command to type it in {machine}\'s terminal.',
      typedOnItsMachine: 'Click a command to type it in its machine\'s terminal.',
      typed: 'Click a command to type it in the terminal.',
      waiting: 'Waiting for the lab\'s page…',
      reloading: 'The lab\'s page is reloading.',
      closed: 'The lab\'s page is closed. Your progress is kept.',
      closedForGood: 'The lab\'s page is closed and its machine stopped. Reopen the page to start again.',
      noPage: 'Open this window from the lab\'s page.',
      paused: 'Lab paused. Resume it from the lab\'s page.',
      rebuild: 'The lab\'s machines are stopped. Resume the lab from its page.'
    }
  },
  fr: {
    instructionsWindow: {
      title: 'Consignes · {lab}',
      lab: 'Le lab',
      steps: 'Consignes',
      putBack: 'Remettre dans la page',
      reopen: 'Rouvrir la page du lab',
      typedOn: 'Cliquez sur une commande pour l\'écrire dans le terminal de {machine}.',
      typedOnItsMachine: 'Cliquez sur une commande pour l\'écrire dans le terminal de sa machine.',
      typed: 'Cliquez sur une commande pour l\'écrire dans le terminal.',
      waiting: 'En attente de la page du lab…',
      reloading: 'La page du lab se recharge.',
      closed: 'La page du lab est fermée. Votre progression est conservée.',
      closedForGood: 'La page du lab est fermée et sa machine s\'est arrêtée. Rouvrez la page pour recommencer.',
      noPage: 'Ouvrez cette fenêtre depuis la page du lab.',
      paused: 'Lab en pause. Reprenez-le depuis la page du lab.',
      rebuild: 'Les machines du lab sont arrêtées. Reprenez le lab depuis sa page.'
    }
  }
})
const { t: tNetwork } = useLabNetworkI18n()

const { state, link, ask, reopen } = useLabPage()
const network = computed(() => state.value?.network ?? null)

const notice = computed(() => {
  if (link.value === 'closed') {
    if (!state.value) return t('instructionsWindow.noPage')
    return t(state.value.endsWithPage ? 'instructionsWindow.closedForGood' : 'instructionsWindow.closed')
  }
  if (link.value === 'reloading') return t(state.value ? 'instructionsWindow.reloading' : 'instructionsWindow.waiting')
  return state.value?.pause ? t(`instructionsWindow.${state.value.pause}`) : ''
})

// Which part shows where they do not all fit; the steps count only then.
const view = ref('steps')
const networkTabs = computed(() => [
  { key: 'drawing', label: tNetwork('labEquipment.drawing') },
  { key: 'list', label: tNetwork('labEquipment.list') }
])

const panelRef = ref<InstanceType<typeof ScenarioPanel> | null>(null)
const canTypeCommands = computed(() => !!state.value?.isActive && link.value === 'linked' && !!panelRef.value?.hasCommands)

// Which terminal a click types in: each section has its own.
const typedKey = computed(() => {
  if (panelRef.value?.hasMachineSections) return 'instructionsWindow.typedOnItsMachine'
  return state.value?.machine ? 'instructionsWindow.typedOn' : 'instructionsWindow.typed'
})

// What the instructions say, for the page to do.
const relayed = Object.fromEntries(
  ['session-completed', 'paste-command', 'scenario-info-loaded', 'session-status', 'step-machine', 'flag-validated', 'hint-revealed']
    .map(name => [name, (...said: unknown[]) => ask(name, ...said)])
)

// The page sees its window gone, and takes the instructions back.
const putBack = () => window.close()

watch(() => state.value?.title, lab => {
  if (lab) document.title = t('instructionsWindow.title', { lab })
})

// The page's theme and language, changed while this window is open.
const { initTheme } = useTheme()
const { locale } = useI18n({ useScope: 'global' })
function followSettings() {
  initTheme()
  locale.value = getSavedLocale()
}
onMounted(() => window.addEventListener('storage', followSettings))
onBeforeUnmount(() => window.removeEventListener('storage', followSettings))
</script>

<style scoped>
.labinux-instructions {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  height: 100vh;
  padding: var(--spacing-sm);
  box-sizing: border-box;
  background: var(--color-bg-secondary);
}

.labinux-instructions-bar {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  min-height: 44px;
}

.labinux-instructions-bar > .btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.labinux-instructions-bar > .btn-outline-secondary {
  border: var(--border-width-thin) solid var(--color-border-medium);
  background: var(--color-bg-primary);
}

.labinux-instructions-bar > .btn[hidden] {
  display: none;
}

.labinux-instructions-title {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* A sentence, read whole: two lines fit the bar. */
.labinux-instructions-title.is-notice {
  white-space: normal;
  font-size: var(--font-size-sm);
  line-height: 1.3;
  color: var(--color-warning-text);
}

.labinux-instructions-steps {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  min-width: 0;
  min-height: 0;
}

.labinux-instructions-steps > .labinux-instructions-panel {
  position: static;
  flex: 1 1 0;
  width: 100%;
  max-width: none;
  min-height: 0;
}

.labinux-instructions-typed,
.labinux-instructions-cable {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.labinux-instructions-cable {
  min-height: 2.5em;
  padding: var(--spacing-xs) var(--spacing-sm);
}

.labinux-instructions-network {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
}

.labinux-instructions-list,
.labinux-instructions-drawing {
  flex: 1 1 0;
  min-height: 0;
  overflow: auto;
}

.labinux-instructions-tabs.is-narrow {
  display: none;
}

/* The instructions beside the drawing, or the equipment. */
@media (min-width: 680px) {
  .labinux-instructions.has-network {
    display: grid;
    grid-template-columns: minmax(0, 11fr) minmax(0, 9fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .labinux-instructions-bar {
    grid-column: 1 / -1;
  }
}

@media (max-width: 999px) {
  .shows-list .labinux-instructions-drawing,
  .labinux-instructions:not(.shows-list) .labinux-instructions-list {
    display: none;
  }
}

/* On a second screen there is room for the drawing and the equipment at once. */
@media (min-width: 1000px) {
  .labinux-instructions.has-network {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }

  .labinux-instructions-network {
    display: grid;
    grid-template-columns: 16rem minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
  }

  .labinux-instructions-tabs.is-wide {
    display: none;
  }

  .labinux-instructions-cable {
    grid-column: 1 / -1;
    min-height: 1.5em;
  }
}

/* Too narrow for two columns: one thing at a time. */
@media (max-width: 679px) {
  .labinux-instructions-tabs.is-narrow {
    display: flex;
  }

  .labinux-instructions-tabs.is-wide,
  .has-network:not(.shows-steps) .labinux-instructions-steps,
  .shows-steps .labinux-instructions-network {
    display: none;
  }

  .labinux-instructions-network {
    flex: 1 1 0;
  }
}
</style>
