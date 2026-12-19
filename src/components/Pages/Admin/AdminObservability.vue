<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 *
 * The Surveillance layout (board 460): the header says when the figures were
 * last refreshed; a failed refresh keeps the figures already on screen.
 */
-->

<template>
  <PageFrame>
    <PageHeader :title="t('adminObservability.title')" :intro="t('adminObservability.subtitle')">
      <RefreshStatus :refreshed-at="refreshedAt" :failed="failed" :refreshing="refreshing" @refresh="refresh" />
    </PageHeader>

    <p v-if="!metrics && refreshing" class="labinux-observability-message">{{ t('adminObservability.loading') }}</p>
    <p v-else-if="!metrics && failed" class="labinux-observability-message is-error" role="alert">{{ t('adminObservability.fetchError') }}</p>

    <template v-if="metrics">
      <section class="labinux-panel" aria-labelledby="obs-stripe">
        <h2 id="obs-stripe" class="labinux-panel-title">{{ t('adminObservability.stripe.title') }}</h2>
        <table class="labinux-panel-table labinux-observability-sync">
          <thead>
            <tr>
              <th scope="col">{{ t('adminObservability.stripe.operation') }}</th>
              <th scope="col" class="is-number">{{ t('adminObservability.stripe.success') }}</th>
              <th scope="col" class="is-number">{{ t('adminObservability.stripe.failure') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="op in stripeOperations" :key="op.key">
              <td class="is-lead">{{ op.label }}</td>
              <td class="is-number">{{ op.success }}</td>
              <td class="is-number" :class="{ 'is-failure': op.failure > 0 }">{{ op.failure }}</td>
            </tr>
          </tbody>
        </table>
        <div class="labinux-figures">
          <FigureTile :label="t('adminObservability.stripe.panics')" :value="metrics.stripe.panics" alarm />
          <FigureTile :label="t('adminObservability.stripe.queue.pendingDepth')" :value="metrics.stripe.queue.pending_depth" />
          <FigureTile :label="t('adminObservability.stripe.queue.retry')" :value="metrics.stripe.queue.retry" />
          <FigureTile :label="t('adminObservability.stripe.queue.exhausted')" :value="metrics.stripe.queue.exhausted" alarm />
        </div>
      </section>

      <section class="labinux-panel" aria-labelledby="obs-labs">
        <h2 id="obs-labs" class="labinux-panel-title">{{ t('adminObservability.scenarios.title') }}</h2>
        <div class="labinux-figures">
          <FigureTile :label="t('adminObservability.scenarios.setupPanics')" :value="metrics.scenarios.setup_panics" alarm />
          <FigureTile :label="t('adminObservability.scenarios.setupFailedTransitions')" :value="metrics.scenarios.setup_failed_transitions" alarm />
          <FigureTile :label="t('adminObservability.scenarios.terminalStopFailures')" :value="metrics.scenarios.terminal_stop_failures" alarm />
        </div>
      </section>

      <section class="labinux-panel" aria-labelledby="obs-hooks">
        <h2 id="obs-hooks" class="labinux-panel-title">{{ t('adminObservability.hooks.title') }}</h2>
        <p v-if="metrics.hooks.recent_errors.length === 0" class="labinux-observability-calm">
          <CircleCheck :size="18" aria-hidden="true" />
          {{ t('adminObservability.hooks.noRecentErrors') }}
        </p>
        <div v-else class="labinux-table-scroll">
          <table class="labinux-panel-table labinux-observability-hooks">
            <thead>
              <tr>
                <th scope="col">{{ t('adminObservability.hooks.col.timestamp') }}</th>
                <th scope="col">{{ t('adminObservability.hooks.col.hookName') }}</th>
                <th scope="col">{{ t('adminObservability.hooks.col.entity') }}</th>
                <th scope="col">{{ t('adminObservability.hooks.col.hookType') }}</th>
                <th scope="col">{{ t('adminObservability.hooks.col.error') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(err, i) in metrics.hooks.recent_errors" :key="`${err.timestamp}-${i}`">
                <td class="labinux-observability-date">{{ formatWhen(err.timestamp) }}</td>
                <td><code>{{ err.hook_name }}</code></td>
                <td>{{ err.entity_name }}</td>
                <td><span class="labinux-pill">{{ err.hook_type }}</span></td>
                <td>{{ err.error }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </PageFrame>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { CircleCheck } from 'lucide-vue-next'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'
import FigureTile from '../../Common/FigureTile.vue'
import RefreshStatus from '../../Admin/RefreshStatus.vue'
import { useTranslations } from '../../../composables/useTranslations'
import { useLiveRefresh } from '../../../composables/useLiveRefresh'
import { currentUserTimezone } from '../../../composables/useFormatters'
import { formatDateTime, intlLocale } from '../../../utils/formatters'
import {
  observabilityService,
  type ObservabilityMetrics
} from '../../../services/domain/admin/observabilityService'

const { t, locale } = useTranslations({
  en: {
    adminObservability: {
      title: 'Observability',
      subtitle: 'This page counts the failures of the Stripe sync, of lab sessions and of hooks.',
      loading: 'Loading the figures…',
      fetchError: 'The figures could not be loaded. Check that the API answers, then click "Refresh".',
      stripe: {
        title: 'Sync with Stripe',
        operation: 'Operation',
        create: 'Creation',
        update: 'Update',
        archive: 'Archiving',
        success: 'Succeeded',
        failure: 'Failed',
        panics: 'Panics',
        queue: {
          pendingDepth: 'Operations waiting',
          retry: 'Operations to retry',
          exhausted: 'Operations given up'
        }
      },
      scenarios: {
        title: 'Lab sessions',
        setupPanics: 'Panics at start',
        setupFailedTransitions: 'Failed starts',
        terminalStopFailures: 'Failed machine stops'
      },
      hooks: {
        title: 'Recent hook errors',
        noRecentErrors: 'No hook has failed recently.',
        col: {
          timestamp: 'Date',
          hookName: 'Hook',
          entity: 'Entity',
          hookType: 'Type',
          error: 'Error'
        }
      }
    }
  },
  fr: {
    adminObservability: {
      title: 'Observabilité',
      subtitle: 'Cette page compte les échecs de la synchronisation Stripe, des sessions de lab et des hooks.',
      loading: 'Chargement des chiffres…',
      fetchError: 'Impossible de charger les chiffres. Vérifiez que l\'API répond, puis cliquez sur "Actualiser".',
      stripe: {
        title: 'Synchronisation avec Stripe',
        operation: 'Opération',
        create: 'Création',
        update: 'Mise à jour',
        archive: 'Archivage',
        success: 'Réussies',
        failure: 'Échouées',
        panics: 'Panics',
        queue: {
          pendingDepth: 'Opérations en attente',
          retry: 'Opérations à réessayer',
          exhausted: 'Opérations abandonnées'
        }
      },
      scenarios: {
        title: 'Sessions de lab',
        setupPanics: 'Panics au démarrage',
        setupFailedTransitions: 'Démarrages en échec',
        terminalStopFailures: 'Arrêts de machine en échec'
      },
      hooks: {
        title: 'Erreurs récentes des hooks',
        noRecentErrors: 'Aucun hook n\'a échoué récemment.',
        col: {
          timestamp: 'Date',
          hookName: 'Hook',
          entity: 'Entité',
          hookType: 'Type',
          error: 'Erreur'
        }
      }
    }
  }
})

const metrics = ref<ObservabilityMetrics | null>(null)

const { refreshedAt, failed, refreshing, refresh } = useLiveRefresh(async () => {
  metrics.value = await observabilityService.getMetrics()
}, 30_000)

const stripeOperations = computed(() => {
  if (!metrics.value) return []
  const stripe = metrics.value.stripe
  return (['create', 'update', 'archive'] as const).map(key => ({
    key,
    label: t(`adminObservability.stripe.${key}`),
    success: stripe[key].success,
    failure: stripe[key].failure
  }))
})

function formatWhen(timestamp: string) {
  return formatDateTime(timestamp, intlLocale(locale.value), timestamp, currentUserTimezone())
}
</script>

<style scoped>
.labinux-observability-message {
  margin: 0;
  color: var(--color-text-muted);
}

.labinux-observability-message.is-error {
  color: var(--color-danger-text);
}

.labinux-observability-sync {
  max-width: 520px;
}

.labinux-observability-sync .is-number {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.labinux-observability-sync td.is-failure {
  color: var(--color-danger-text);
}

.labinux-observability-hooks {
  min-width: 760px;
}

.labinux-observability-date {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.labinux-figures {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.labinux-observability-calm {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin: 0;
  color: var(--color-success-text);
}
</style>
