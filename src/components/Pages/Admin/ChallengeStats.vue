<script setup lang="ts">
/**
 * How the public challenges do: per challenge, the funnel from visit to
 * finish on each kind of device, where the visits come from, why visitors
 * were turned away, what they shared and how often the trainer link drew a
 * click. All-time counts, nothing personal behind them.
 */
import { onMounted, ref } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import { usePageLoad } from '../../../composables/usePageLoad'
import { formatDate } from '../../../utils/formatters'
import { challengeText } from '../../../services/domain/challenges/publicChallengeService'
import {
  fetchChallengeStats, funnelByDevice, funnelByLevel, rate, refusalCounts, shareCounts, sourceCounts, type ChallengeStats
} from '../../../services/domain/challenges/challengeStatsService'
import SettingsCard from '../../UI/SettingsCard.vue'
import ErrorAlert from '../../UI/ErrorAlert.vue'
import EmptyState from '../../Common/EmptyState.vue'
import ChallengeLevelBadge from '../../Challenges/ChallengeLevelBadge.vue'

const FUNNEL_STEPS = ['view', 'refused', 'start', 'full', 'ready', 'finish'] as const
const LEVEL_STEPS = ['start', 'ready', 'finish'] as const

const { t, locale } = useTranslations({
  en: {
    challengeStats: {
      title: 'Challenges — statistics',
      subtitle: 'Every public challenge since it came out: visits, starts and finishes by device, and what visitors did around them.',
      loadError: 'Could not read the challenge statistics',
      empty: 'No challenge published yet',
      emptyHint: 'The counts appear here once a challenge is out.',
      publishedOn: 'Out on {date}',
      funnel: 'From visit to finish',
      device: 'Device',
      steps: { view: 'Visits', refused: 'Refused', start: 'Starts', full: 'Full', ready: 'Ready', finish: 'Finished' },
      readyRate: 'Ready / visits',
      finishRate: 'Finished / ready',
      byLevel: 'By level',
      level: 'Level',
      devices: { desktop: 'Computer', tablet: 'Tablet', phone: 'Phone', unknown: 'Unknown' },
      sources: 'Where visits come from',
      sourceNames: { linkedin: 'LinkedIn', x: 'X', facebook: 'Facebook', bluesky: 'Bluesky', instagram: 'Instagram', labinux: 'Labinux site', email: 'Weekly mail', direct: 'Direct', other: 'Other' },
      refusals: 'Why visitors were turned away',
      reasons: { device: 'Phone or tablet', browser: 'Browser', memory: 'Memory' },
      shares: 'Shares',
      channels: { linkedin: 'LinkedIn', x: 'X', facebook: 'Facebook', bluesky: 'Bluesky', instagram: 'Instagram', copy: 'Copied link', native: 'Device share sheet', email: 'Mail to friends' },
      count: 'Count',
      trainerCta: 'Clicks on the trainer link: {count}'
    }
  },
  fr: {
    challengeStats: {
      title: 'Défis — statistiques',
      subtitle: 'Chaque défi public depuis sa sortie : visites, lancements et réussites par appareil, et ce que les visiteurs ont fait autour.',
      loadError: 'Impossible de lire les statistiques des défis',
      empty: 'Aucun défi publié pour le moment',
      emptyHint: 'Les chiffres apparaissent ici dès qu\'un défi est sorti.',
      publishedOn: 'Sorti le {date}',
      funnel: 'De la visite à la réussite',
      device: 'Appareil',
      steps: { view: 'Visites', refused: 'Refusés', start: 'Lancements', full: 'Complet', ready: 'Prêts', finish: 'Réussis' },
      readyRate: 'Prêts / visites',
      finishRate: 'Réussis / prêts',
      byLevel: 'Par niveau',
      level: 'Niveau',
      devices: { desktop: 'Ordinateur', tablet: 'Tablette', phone: 'Téléphone', unknown: 'Inconnu' },
      sources: 'D\'où viennent les visites',
      sourceNames: { linkedin: 'LinkedIn', x: 'X', facebook: 'Facebook', bluesky: 'Bluesky', instagram: 'Instagram', labinux: 'Site Labinux', email: 'Mail de la semaine', direct: 'Accès direct', other: 'Autre' },
      refusals: 'Pourquoi des visiteurs ont été refusés',
      reasons: { device: 'Téléphone ou tablette', browser: 'Navigateur', memory: 'Mémoire' },
      shares: 'Partages',
      channels: { linkedin: 'LinkedIn', x: 'X', facebook: 'Facebook', bluesky: 'Bluesky', instagram: 'Instagram', copy: 'Lien copié', native: 'Partage de l\'appareil', email: 'Mail à des amis' },
      count: 'Nombre',
      trainerCta: 'Clics sur le lien formateur : {count}'
    }
  }
})

const { error, isLoading, withErrorHandling } = usePageLoad()
const challenges = ref<ChallengeStats[] | null>(null)

const breakdowns = (s: ChallengeStats) => [
  { key: 'source', title: 'sources', names: 'sourceNames', rows: sourceCounts(s) },
  { key: 'refusal', title: 'refusals', names: 'reasons', rows: refusalCounts(s) },
  { key: 'share', title: 'shares', names: 'channels', rows: shareCounts(s) }
]

onMounted(async () => {
  challenges.value = (await withErrorHandling(fetchChallengeStats, t('challengeStats.loadError'))) ?? null
})
</script>

<template>
  <div class="ocf-challenge-stats">
    <header class="ocf-challenge-stats-header">
      <h1>{{ t('challengeStats.title') }}</h1>
      <p class="ocf-challenge-stats-subtitle">{{ t('challengeStats.subtitle') }}</p>
    </header>

    <ErrorAlert v-if="error" :message="error" :dismissible="false" />

    <p v-else-if="isLoading" class="ocf-challenge-stats-loading"><i class="fas fa-circle-notch fa-spin" /></p>

    <EmptyState
      v-else-if="challenges && challenges.length === 0"
      icon-class="fas fa-chart-column"
      :title="t('challengeStats.empty')"
      :description="t('challengeStats.emptyHint')"
    />

    <SettingsCard
      v-for="stats in challenges ?? []"
      :key="stats.number"
      :title="`#${stats.number} · ${challengeText(stats, 'title', locale)}`"
      icon="fas fa-chart-column"
    >
      <p class="ocf-challenge-stats-meta">{{ t('challengeStats.publishedOn', { date: formatDate(stats.publish_at, locale) }) }}</p>

      <h3 class="ocf-challenge-stats-heading">{{ t('challengeStats.funnel') }}</h3>
      <div class="ocf-challenge-stats-scroll">
        <table class="ocf-data-table">
          <thead>
            <tr>
              <th>{{ t('challengeStats.device') }}</th>
              <th v-for="step in FUNNEL_STEPS" :key="step">{{ t(`challengeStats.steps.${step}`) }}</th>
              <th>{{ t('challengeStats.readyRate') }}</th>
              <th>{{ t('challengeStats.finishRate') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="funnel in funnelByDevice(stats)" :key="funnel.device" :data-testid="`stats-${stats.number}-${funnel.device}`">
              <td>{{ t(`challengeStats.devices.${funnel.device}`) }}</td>
              <td v-for="step in FUNNEL_STEPS" :key="step">{{ funnel[step] }}</td>
              <td>{{ rate(funnel.ready, funnel.view) }}</td>
              <td>{{ rate(funnel.finish, funnel.ready) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <template v-if="funnelByLevel(stats).length">
        <h3 class="ocf-challenge-stats-heading">{{ t('challengeStats.byLevel') }}</h3>
        <table class="ocf-data-table" :data-testid="`stats-${stats.number}-levels`">
          <thead>
            <tr>
              <th>{{ t('challengeStats.level') }}</th>
              <th v-for="step in LEVEL_STEPS" :key="step">{{ t(`challengeStats.steps.${step}`) }}</th>
              <th>{{ t('challengeStats.finishRate') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="funnel in funnelByLevel(stats)" :key="funnel.level" :data-testid="`stats-${stats.number}-level-${funnel.level}`">
              <td><ChallengeLevelBadge :level="funnel.level" /></td>
              <td v-for="step in LEVEL_STEPS" :key="step">{{ funnel[step] }}</td>
              <td>{{ rate(funnel.finish, funnel.ready) }}</td>
            </tr>
          </tbody>
        </table>
      </template>

      <div class="ocf-challenge-stats-breakdowns">
        <section v-for="part in breakdowns(stats)" :key="part.key">
          <h3 class="ocf-challenge-stats-heading">{{ t(`challengeStats.${part.title}`) }}</h3>
          <table class="ocf-data-table">
            <tbody>
              <tr v-for="[name, count] in part.rows" :key="name" :data-testid="`stats-${stats.number}-${part.key}-${name}`">
                <td>{{ t(`challengeStats.${part.names}.${name}`) }}</td>
                <td>{{ count }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      <p class="ocf-challenge-stats-meta" :data-testid="`stats-${stats.number}-cta`">{{ t('challengeStats.trainerCta', { count: stats.trainer_cta }) }}</p>
    </SettingsCard>
  </div>
</template>

<style scoped>
.ocf-challenge-stats {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  padding: var(--spacing-lg);
}

.ocf-challenge-stats-subtitle,
.ocf-challenge-stats-meta {
  margin: 0;
  color: var(--color-text-muted);
}

.ocf-challenge-stats-loading {
  text-align: center;
  color: var(--color-text-muted);
}

.ocf-challenge-stats-heading {
  margin: var(--spacing-md) 0 var(--spacing-sm);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* The funnel has nine columns: on a narrow screen it scrolls, the page does not. */
.ocf-challenge-stats-scroll {
  overflow-x: auto;
}

.ocf-challenge-stats-breakdowns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
  gap: var(--spacing-lg);
}
</style>
