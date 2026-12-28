<!--
  What the platform is doing while a lab is prepared, and why the learner
  waits: one line per part (the network, the system a browser loads, each
  machine in its colour), each saying what happens now, then the reason for
  the wait with the lab's usual time. Props only: the page owns the clock.
  Every part has its line from the start, and each line keeps its size from
  one state to the next, so nothing moves while the lab is prepared.
-->
<template>
  <section class="labinux-prep" data-testid="lab-preparation">
    <!-- One title for every state: a longer one would wrap and move the lines.
         The sentence under the lines says how the preparation ends. -->
    <header class="labinux-prep__head">
      <h3 class="labinux-prep__title">{{ title ?? t('labPreparation.title', { title: preparation.labTitle }) }}</h3>
      <span class="labinux-prep__clock" :class="{ 'is-over': outcome === 'failed' }" aria-hidden="true">{{ formatClock(preparation.elapsedSeconds) }}</span>
    </header>

    <ul class="labinux-prep__parts">
      <li
        v-for="row in rows"
        :key="row.key"
        class="labinux-prep__part"
        :class="`is-${row.tone}`"
        :style="row.color ? { '--machine-color': row.color, '--machine-text-color': row.textColor } : undefined"
        data-testid="lab-preparation-part"
      >
        <component :is="row.icon" class="labinux-prep__icon" :size="18" aria-hidden="true" />
        <span class="labinux-prep__name" :title="row.label">{{ row.label }}</span>
        <span class="labinux-prep__text" data-testid="lab-preparation-text">{{ row.text }}</span>
        <span class="labinux-prep__status">
          <button
            v-if="row === firstFailed"
            type="button"
            class="btn btn-sm btn-primary"
            data-testid="lab-preparation-retry"
            @click="emit('retry')"
          >{{ t('labPreparation.retry') }}</button>
          <template v-else-if="row.tone === 'running'">
            <span v-if="row.part.elapsedSeconds !== undefined" class="labinux-prep__elapsed" aria-hidden="true">{{ formatClock(row.part.elapsedSeconds) }}</span>
            <Loader2 :size="16" class="ocf-spin" aria-hidden="true" />
          </template>
          <Check v-else-if="row.tone === 'done'" :size="16" aria-hidden="true" />
          <X v-else-if="row.tone === 'failed'" :size="16" aria-hidden="true" />
        </span>
      </li>
    </ul>

    <p class="labinux-prep__why" data-testid="lab-preparation-why">
      <strong v-if="outcome === 'preparing'">{{ t('labPreparation.whyTitle') }}</strong> {{ why }}
    </p>
    <!-- State changes only: the ticking clocks stay out of it. -->
    <p class="ocf-sr-only" role="status" aria-live="polite">{{ announcement }}</p>
  </section>
</template>

<script setup lang="ts">
import { useNameList } from '../../composables/useNameList'
import { computed, ref, watch } from 'vue'
import { Check, Download, Loader2, Monitor, Network, X } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import {
  estimateKind, formatClock, formatEstimate, partTone, preparationOutcome,
  type LabPreparation, type LabPreparationPart, type MachinePart, type NetworkPart, type SystemPart
} from '../../utils/labPreparation'

const props = defineProps<{
  preparation: LabPreparation
  /** The page's own words for what is prepared; without them, the lab by its title. */
  title?: string
}>()
// Retry prepares the whole lab again: ocf-core stops every machine of a run whose preparation failed.
const emit = defineEmits<{ (e: 'retry'): void }>()

const { t, locale } = useTranslations({
  en: {
    labPreparation: {
      title: 'Preparing the lab "{title}"',
      network: 'Network',
      system: 'System',
      machine: 'Machine',
      retry: 'Retry',
      whyTitle: 'Why the wait?',
      why: {
        one: 'We are preparing a real Linux machine, just for you.',
        many: 'We are preparing real Linux machines, just for you.'
      },
      usual: 'This lab usually takes about {duration} to prepare.',
      longer: 'The preparation is taking longer than usual, but is still going.',
      ready: 'The lab is ready.',
      failed: 'Click "Retry" to prepare the whole lab again.',
      moreMemory: 'If the error comes back, open the lab on a computer with more memory.',
      announce: '{name}: {state}.',
      networkState: {
        one: { starting: 'Creating the switch {switches}', ready: 'Switch {switches} created' },
        many: { starting: 'Creating the switches {switches}', ready: 'Switches {switches} created' }
      },
      systemState: {
        loading: 'Loading Linux into your browser: {loadedMB}\u00A0MB',
        loadingStarted: 'Loading Linux into your browser',
        ready: 'Linux loaded into your browser',
        failed: 'Linux could not be loaded into your browser'
      },
      machineState: {
        waiting: 'Waiting for Linux to load',
        starting: 'Starting the machine',
        plugging: 'Plugging into {switches}',
        copied: 'Machine already prepared',
        setup: 'Installing the lab\'s tools',
        ready: 'Machine ready',
        failed: 'The installation stopped on an error',
        stopped: 'Preparation stopped'
      }
    }
  },
  fr: {
    labPreparation: {
      title: 'Préparation du lab "{title}"',
      network: 'Réseau',
      system: 'Système',
      machine: 'Machine',
      retry: 'Réessayer',
      whyTitle: 'Pourquoi cette attente\u00A0?',
      why: {
        one: 'Nous préparons une vraie machine Linux, rien que pour vous.',
        many: 'Nous préparons de vraies machines Linux, rien que pour vous.'
      },
      usual: 'La préparation de ce lab dure en général environ {duration}.',
      longer: 'La préparation dure plus longtemps que d\'habitude, mais continue.',
      ready: 'Le lab est prêt.',
      failed: 'Cliquez sur "Réessayer" pour relancer la préparation de tout le lab.',
      moreMemory: 'Si l\'erreur revient, ouvrez le lab sur un ordinateur qui a plus de mémoire.',
      announce: '{name}\u00A0: {state}.',
      networkState: {
        one: { starting: 'Création du switch {switches}', ready: 'Switch {switches} créé' },
        many: { starting: 'Création des switchs {switches}', ready: 'Switchs {switches} créés' }
      },
      systemState: {
        loading: 'Chargement de Linux dans votre navigateur\u00A0: {loadedMB}\u00A0Mo',
        loadingStarted: 'Chargement de Linux dans votre navigateur',
        ready: 'Linux chargé dans votre navigateur',
        failed: 'Le chargement de Linux s\'est arrêté sur une erreur'
      },
      machineState: {
        waiting: 'En attente du chargement de Linux',
        starting: 'Démarrage de la machine',
        plugging: 'Branchement sur {switches}',
        copied: 'Machine déjà préparée',
        setup: 'Installation des outils du lab',
        ready: 'Machine prête',
        failed: 'L\'installation s\'est arrêtée sur une erreur',
        stopped: 'Préparation arrêtée'
      }
    }
  }
})

const KIND_ICON = { network: Network, system: Download, machine: Monitor }

const outcome = computed(() => preparationOutcome(props.preparation.parts))

const { nameList: list } = useNameList()

function networkText(part: NetworkPart): string {
  const count = part.switches.length === 1 ? 'one' : 'many'
  return t(`labPreparation.networkState.${count}.${part.state}`, { switches: list(part.switches) })
}

// The download is compressed, so there is no total to show: no amount until some is read.
function systemText(part: SystemPart): string {
  if (part.state !== 'loading') return t(`labPreparation.systemState.${part.state}`)
  return part.loadedMB ? t('labPreparation.systemState.loading', { loadedMB: part.loadedMB }) : t('labPreparation.systemState.loadingStarted')
}

function machineText(part: MachinePart): string {
  return t(`labPreparation.machineState.${part.state}`, part.state === 'plugging' ? { switches: list(part.switches) } : {})
}

function partText(part: LabPreparationPart): string {
  if (part.kind === 'network') return networkText(part)
  if (part.kind === 'system') return systemText(part)
  return machineText(part)
}

const rows = computed(() => props.preparation.parts.map(part => ({
  part,
  key: part.kind === 'machine' ? `machine-${part.name}` : part.kind,
  tone: partTone(part.state),
  icon: KIND_ICON[part.kind],
  color: part.kind === 'machine' ? part.color : undefined,
  textColor: part.kind === 'machine' ? part.textColor : undefined,
  label: (part.kind === 'machine' && part.name) || t(`labPreparation.${part.kind}`),
  text: partText(part)
})))

const firstFailed = computed(() => rows.value.find(row => row.tone === 'failed'))

// A lab whose Linux loads into the browser (a system part) failed: Retry alone
// fails the same way on a computer short of memory, so the learner is told of
// the other way out. preparationParts never marks the system part failed: a
// machine carries the failure.
const browserFailed = computed(() => outcome.value === 'failed' && props.preparation.parts.some(p => p.kind === 'system'))

const why = computed(() => {
  if (browserFailed.value) return `${t('labPreparation.failed')} ${t('labPreparation.moreMemory')}`
  if (outcome.value !== 'preparing') return t(`labPreparation.${outcome.value}`)
  const machines = props.preparation.parts.filter(p => p.kind === 'machine').length
  const reason = t(`labPreparation.why.${machines === 1 ? 'one' : 'many'}`)
  const { estimateSeconds, elapsedSeconds } = props.preparation
  const kind = estimateKind(estimateSeconds, elapsedSeconds)
  if (kind === 'none') return reason
  const time = kind === 'usual'
    ? t('labPreparation.usual', { duration: formatEstimate(estimateSeconds!, locale.value).replace(/ /g, '\u00A0') })
    : t('labPreparation.longer')
  return `${reason} ${time}`
})

// Says the lines whose state just changed, then how it ends.
const announcement = ref('')
watch(() => new Map(rows.value.map(r => [r.key, r.part.state])), (now, before) => {
  const changed = rows.value.filter(r => now.get(r.key) !== before.get(r.key))
  if (!changed.length) return
  const lines = changed.map(r => t('labPreparation.announce', { name: r.label, state: r.text }))
  if (outcome.value !== 'preparing') lines.push(why.value)
  announcement.value = lines.join(' ')
})
</script>

<style scoped>
.labinux-prep {
  display: grid;
  gap: var(--spacing-md);
  text-align: left;
}

.labinux-prep__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--spacing-md);
}

.labinux-prep__title {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-prep__clock,
.labinux-prep__elapsed {
  font-variant-numeric: tabular-nums;
  color: var(--color-text-muted);
}

.labinux-prep__clock {
  font-size: var(--font-size-sm);
}

/* Nothing is being timed any more; its room stays, so the title does not move. */
.labinux-prep__clock.is-over {
  visibility: hidden;
}

.labinux-prep__parts {
  display: grid;
  gap: var(--spacing-xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Same row as the equipment list (LabEquipmentList). The height is reserved
   for Retry and for a text of two lines, so a change of state moves nothing. */
.labinux-prep__part {
  display: grid;
  grid-template-columns: 1.5rem 6.5rem minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--spacing-sm);
  min-height: 3rem;
  padding: var(--spacing-xs) var(--spacing-sm);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
}

.labinux-prep__part.is-failed {
  border-color: var(--color-danger);
}

.labinux-prep__icon {
  justify-self: center;
  color: var(--machine-color, var(--color-text-secondary));
}

.labinux-prep__name {
  font-weight: var(--font-weight-bold);
  color: var(--machine-text-color, var(--color-text-primary));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.labinux-prep__text {
  font-size: var(--font-size-sm);
  line-height: 1.45;
  color: var(--color-text-secondary);
}

.labinux-prep__part.is-waiting .labinux-prep__text {
  color: var(--color-text-muted);
}

.labinux-prep__part.is-running .labinux-prep__text {
  color: var(--color-text-primary);
}

.labinux-prep__part.is-failed .labinux-prep__text {
  color: var(--color-danger-text);
}

.labinux-prep__status {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--spacing-xs);
  font-size: var(--font-size-sm);
  color: var(--color-primary);
}

/* Retry fits in the line, so a failure does not make it taller. */
.labinux-prep__status .btn.btn-sm {
  padding: var(--btn-padding-sm);
  font-size: var(--font-size-sm);
}

.labinux-prep__part.is-done .labinux-prep__status {
  color: var(--color-success);
}

/* Two lines reserved, for the same reason as a part's line. */
.labinux-prep__why {
  margin: 0;
  min-height: calc(2 * 1.5em);
  font-size: var(--font-size-sm);
  line-height: 1.5;
  color: var(--color-text-muted);
}

.labinux-prep__why strong {
  color: var(--color-text-primary);
}

@media (prefers-reduced-motion: reduce) {
  .labinux-prep .ocf-spin {
    animation: none;
  }
}
</style>
