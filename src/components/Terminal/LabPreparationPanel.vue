<!--
  What the platform is doing while a lab is prepared, and why the learner
  waits: one line per part (the network, the system a browser downloads, each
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
      <h3 class="labinux-prep__title">{{ t('labPreparation.title', { title: preparation.labTitle }) }}</h3>
      <span class="labinux-prep__clock" aria-hidden="true">{{ formatClock(preparation.elapsedSeconds) }}</span>
    </header>

    <ul class="labinux-prep__parts">
      <li
        v-for="row in rows"
        :key="row.key"
        class="labinux-prep__part"
        :class="`is-${row.tone}`"
        :style="row.color ? { '--machine-color': row.color } : undefined"
        data-testid="lab-preparation-part"
      >
        <i class="fas labinux-prep__icon" :class="row.icon" aria-hidden="true"></i>
        <span class="labinux-prep__name" :title="row.label">{{ row.label }}</span>
        <span class="labinux-prep__text">
          <span data-testid="lab-preparation-text">{{ row.sentence }}</span>
          <!-- The system's line keeps its bar's room once the download is done. -->
          <span v-if="row.part.kind === 'system'" class="labinux-prep__bar" :class="{ 'is-hidden': !row.download }">
            <ProgressBar :value="row.download?.done ?? 0" :max="row.download?.total ?? 0" :aria-label="t('labPreparation.download')" />
          </span>
        </span>
        <span class="labinux-prep__status">
          <button
            v-if="row.tone === 'failed'"
            type="button"
            class="btn btn-sm btn-primary"
            data-testid="lab-preparation-retry"
            :aria-label="`${t('labPreparation.retry')} (${row.label})`"
            @click="emit('retry', row.part)"
          >{{ t('labPreparation.retry') }}</button>
          <template v-else-if="row.tone === 'running'">
            <span v-if="row.part.elapsedSeconds !== undefined" class="labinux-prep__elapsed" aria-hidden="true">{{ formatClock(row.part.elapsedSeconds) }}</span>
            <i class="fas fa-spinner fa-spin" aria-hidden="true"></i>
          </template>
          <i v-else-if="row.tone === 'done'" class="fas fa-check" aria-hidden="true"></i>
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
import { computed, ref, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import ProgressBar from '../Common/ProgressBar.vue'
import {
  estimateKind, formatClock, formatEstimate, partTone, preparationOutcome,
  type LabPreparation, type LabPreparationPart, type MachinePart, type NetworkPart, type SystemPart
} from '../../utils/labPreparation'

const props = defineProps<{ preparation: LabPreparation }>()
const emit = defineEmits<{ (e: 'retry', part: LabPreparationPart): void }>()

const { t, locale } = useTranslations({
  en: {
    labPreparation: {
      title: 'Preparing the lab "{title}"',
      network: 'Network',
      system: 'System',
      download: 'System download',
      retry: 'Retry',
      and: 'and',
      whyTitle: 'Why the wait?',
      why: {
        one: 'The lab\'s machine is a real Linux system. We set it up for you before the first step.',
        many: 'Each machine is a real Linux system. We set them up for you before the first step.'
      },
      usual: 'This lab usually takes about {duration} to prepare.',
      longer: 'It is taking longer than usual, but the preparation is still going.',
      ready: 'The lab is ready. You can start the first step.',
      failed: 'Click "Retry". You keep everything that is already prepared.',
      announce: '{name}: {sentence}',
      networkState: {
        waiting: 'We will create the switches that link the machines.',
        starting: 'We are creating the switches that link the machines: {switches}.',
        ready: 'The switches that link the machines are created: {switches}.',
        failed: 'We could not create the switches that link the machines.'
      },
      networkStateOne: {
        waiting: 'We will create the switch that links the machines.',
        starting: 'We are creating the switch that links the machines: {switches}.',
        ready: 'The switch that links the machines is created: {switches}.',
        failed: 'We could not create the switch that links the machines.'
      },
      systemState: {
        waiting: 'Your browser will download the Linux system.',
        downloading: 'Your browser is downloading the Linux system: {done}\u00A0MB of {total}\u00A0MB.',
        ready: 'The Linux system is downloaded. Your browser keeps it for next time.',
        failed: 'The Linux system download stopped.'
      },
      machineState: {
        waiting: 'The machine is waiting for its turn.',
        starting: 'The machine is starting.',
        layers: 'Your browser is adding the machine\'s tools ({done} of {total}).',
        plugging: 'We are plugging the machine into {switches}.',
        copied: 'We copied the machine from its prepared template.',
        copiedWith: 'We copied the machine from its prepared template. {preinstalled} is already installed.',
        setup: 'The machine has started. It\u00A0is installing the lab\'s tools.',
        setupWith: 'The machine has started. It\u00A0is installing the lab\'s tools with {installer}.',
        ready: 'The machine is ready.'
      },
      failure: {
        setup_failed: 'An error stopped the installation of the lab\'s tools.',
        timeout: 'The machine did not answer in time.',
        download_failed: 'The download of the machine\'s tools stopped.',
        unknown: 'The machine could not start.'
      }
    }
  },
  fr: {
    labPreparation: {
      title: 'Préparation du lab "{title}"',
      network: 'Réseau',
      system: 'Système',
      download: 'Téléchargement du système',
      retry: 'Réessayer',
      and: 'et',
      whyTitle: 'Pourquoi attendre\u00A0?',
      why: {
        one: 'La machine du lab est un vrai Linux. On l\'installe pour vous avant la première étape.',
        many: 'Chaque machine est un vrai Linux. On l\'installe pour vous avant la première étape.'
      },
      usual: 'La préparation de ce lab dure en général environ {duration}.',
      longer: 'C\'est plus long que d\'habitude, mais la préparation continue.',
      ready: 'Le lab est prêt. Vous pouvez commencer la première étape.',
      failed: 'Cliquez sur "Réessayer". Vous gardez tout ce qui est déjà préparé.',
      announce: '{name}\u00A0: {sentence}',
      networkState: {
        waiting: 'On va créer les switchs qui relient les machines.',
        starting: 'On crée les switchs qui relient les machines\u00A0: {switches}.',
        ready: 'Les switchs qui relient les machines sont créés\u00A0: {switches}.',
        failed: 'On n\'a pas réussi à créer les switchs qui relient les machines.'
      },
      networkStateOne: {
        waiting: 'On va créer le switch qui relie les machines.',
        starting: 'On crée le switch qui relie les machines\u00A0: {switches}.',
        ready: 'Le switch qui relie les machines est créé\u00A0: {switches}.',
        failed: 'On n\'a pas réussi à créer le switch qui relie les machines.'
      },
      systemState: {
        waiting: 'Votre navigateur va télécharger le système Linux.',
        downloading: 'Votre navigateur télécharge le système Linux\u00A0: {done}\u00A0Mo sur {total}\u00A0Mo.',
        ready: 'Le système Linux est téléchargé. Votre navigateur le garde pour la prochaine fois.',
        failed: 'Le téléchargement du système Linux s\'est interrompu.'
      },
      machineState: {
        waiting: 'La machine attend son tour.',
        starting: 'La machine démarre.',
        layers: 'Votre navigateur ajoute les outils de la machine ({done} sur {total}).',
        plugging: 'On branche la machine sur {switches}.',
        copied: 'On a copié la machine depuis son modèle préparé.',
        copiedWith: 'On a copié la machine depuis son modèle préparé. {preinstalled} y est déjà installé.',
        setup: 'La machine a démarré. Elle\u00A0installe les outils du lab.',
        setupWith: 'La machine a démarré. Elle\u00A0installe les outils du lab avec {installer}.',
        ready: 'La machine est prête.'
      },
      failure: {
        setup_failed: 'Une erreur a arrêté l\'installation des outils du lab.',
        timeout: 'La machine n\'a pas répondu à temps.',
        download_failed: 'Le téléchargement des outils de la machine s\'est interrompu.',
        unknown: 'La machine n\'a pas pu démarrer.'
      }
    }
  }
})

const KIND_ICON = { network: 'fa-network-wired', system: 'fa-download', machine: 'fa-desktop' }

const outcome = computed(() => preparationOutcome(props.preparation.parts))

// "lan-a", "lan-a et lan-b", "lan-a, lan-b et lan-c" (Intl.ListFormat is past our ES2020 lib).
function list(names: string[]): string {
  if (names.length < 2) return names.join('')
  return `${names.slice(0, -1).join(', ')} ${t('labPreparation.and')} ${names[names.length - 1]}`
}

function networkSentence(part: NetworkPart): string {
  const group = part.switches.length === 1 ? 'networkStateOne' : 'networkState'
  return t(`labPreparation.${group}.${part.state}`, { switches: list(part.switches) })
}

function systemSentence(part: SystemPart): string {
  return t(`labPreparation.systemState.${part.state}`, part.state === 'downloading' ? part.progress : {})
}

function machineSentence(part: MachinePart): string {
  const say = (key: string, values = {}) => t(`labPreparation.machineState.${key}`, values)
  switch (part.state) {
    case 'failed': return t(`labPreparation.failure.${part.failure}`)
    case 'layers': return say('layers', part.progress)
    case 'plugging': return say('plugging', { switches: list(part.switches) })
    case 'copied': return part.preinstalled ? say('copiedWith', { preinstalled: part.preinstalled }) : say('copied')
    case 'setup': return part.installer ? say('setupWith', { installer: part.installer }) : say('setup')
    default: return say(part.state)
  }
}

function sentence(part: LabPreparationPart): string {
  if (part.kind === 'network') return networkSentence(part)
  if (part.kind === 'system') return systemSentence(part)
  return machineSentence(part)
}

const rows = computed(() => props.preparation.parts.map(part => ({
  part,
  key: part.kind === 'machine' ? `machine-${part.name}` : part.kind,
  tone: partTone(part.state),
  icon: KIND_ICON[part.kind],
  color: part.kind === 'machine' ? part.color : undefined,
  label: part.kind === 'machine' ? part.name : t(`labPreparation.${part.kind}`),
  sentence: sentence(part),
  download: part.state === 'downloading' ? part.progress : undefined
})))

const why = computed(() => {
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
  const lines = changed.map(r => t('labPreparation.announce', { name: r.label, sentence: r.sentence }))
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

.labinux-prep__parts {
  display: grid;
  gap: var(--spacing-xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Same row as the equipment list (LabEquipmentList), with a fixed status
   column so a clock, a check or Retry takes the same room. */
.labinux-prep__part {
  display: grid;
  grid-template-columns: 1.5rem 6.5rem minmax(0, 1fr) 6.5rem;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) var(--spacing-sm);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
}

.labinux-prep__part.is-failed {
  border-color: var(--color-danger);
}

.labinux-prep__icon {
  text-align: center;
  font-size: 1.1rem;
  color: var(--machine-color, var(--color-text-secondary));
}

.labinux-prep__name {
  font-weight: var(--font-weight-bold);
  color: var(--machine-color, var(--color-text-primary));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Two lines reserved: the longest sentence fits, and a shorter one does not
   shrink the row when its state changes. */
.labinux-prep__text {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--spacing-xs);
  min-height: calc(2 * 1.45em);
  text-wrap: balance;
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

.labinux-prep__bar.is-hidden {
  visibility: hidden;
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

/* Two lines reserved, for the same reason as a part's text. */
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
  .labinux-prep .fa-spin {
    animation: none;
  }
}
</style>
