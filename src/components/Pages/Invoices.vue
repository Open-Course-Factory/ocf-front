<!-- 
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.

 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.

 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */ 
-->

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import Entity from './Entity.vue';
import ErrorAlert from '../UI/ErrorAlert.vue';
import { useInvoicesStore } from '../../stores/invoices';

import { extractErrorMessage } from '../../utils/formatters';

import { useAdminViewMode } from '../../composables/useAdminViewMode';
import AdminBadge from '../Common/AdminBadge.vue';
import { usePageLoad } from '../../composables/usePageLoad';
import { useLoadingState } from '../../composables/useLoadingState';
import { useTranslations } from '../../composables/useTranslations';

const { t } = useTranslations({
  en: {
    invoices: {
      statsTitle: 'Invoice Statistics',
      total: 'Total',
      paidCount: 'Paid',
      unpaidCount: 'Unpaid',
      refundedCount: 'Refunded',
      totalRevenue: 'Total Revenue',
      filterByStatus: 'Filter by status:',
      allInvoices: 'All invoices',
      paidFilter: 'Paid',
      unpaidFilter: 'Unpaid',
      drafts: 'Drafts',
      voided: 'Voided',
      refundedFilter: 'Refunded',
      partiallyRefundedFilter: 'Partially refunded',
      refundedAmount: 'refunded:',
      refreshInvoices: 'Refresh invoices',
      refresh: 'Refresh',
      noInvoices: 'No invoices',
      noInvoicesUser: 'Your invoices will appear here once you have made purchases.',
      noInvoicesAdmin: 'No invoices have been generated in the system yet.',
      date: 'Date:',
      dueDate: 'Due date:',
      paidAt: 'Paid at:',
      overdue: 'Overdue invoice',
      download: 'Download',
      viewInStripe: 'View in Stripe',
      loadError: 'Error loading invoices',
      downloadError: 'Error downloading'
    }
  },
  fr: {
    invoices: {
      statsTitle: 'Statistiques des Factures',
      total: 'Total',
      paidCount: 'Payées',
      unpaidCount: 'Non payées',
      refundedCount: 'Remboursées',
      totalRevenue: 'CA Total',
      filterByStatus: 'Filtrer par statut :',
      allInvoices: 'Toutes les factures',
      paidFilter: 'Payées',
      unpaidFilter: 'Non payées',
      drafts: 'Brouillons',
      voided: 'Annulées',
      refundedFilter: 'Remboursées',
      partiallyRefundedFilter: 'Partiellement remboursées',
      refundedAmount: 'dont remboursé :',
      refreshInvoices: 'Actualiser les factures',
      refresh: 'Actualiser',
      noInvoices: 'Aucune facture',
      noInvoicesUser: 'Vos factures apparaîtront ici une fois que vous aurez effectué des achats.',
      noInvoicesAdmin: 'Aucune facture n\'a encore été générée dans le système.',
      date: 'Date :',
      dueDate: 'Échéance :',
      paidAt: 'Payée le :',
      overdue: 'Facture en retard',
      download: 'Télécharger',
      viewInStripe: 'Voir dans Stripe',
      loadError: 'Erreur lors du chargement des factures',
      downloadError: 'Erreur lors du téléchargement'
    }
  }
});

const entityStore = useInvoicesStore();
const { shouldFilterAsStandardUser, shouldShowAllData } = useAdminViewMode();
const isDownloading = ref(false);
const filter = ref('all');
const { error, withErrorHandling } = usePageLoad();
const { withLoading } = useLoadingState();

// Filtrer les factures selon le statut
const filteredInvoices = computed(() => {
    if (filter.value === 'all') return entityStore.entities;
    return entityStore.entities.filter((invoice: any) => 
        invoice.status?.toLowerCase() === filter.value
    );
});

// Store avec filtrage pour l'affichage
const entityStoreWithFiltering = computed(() => ({
    ...entityStore,
    entities: filteredInvoices.value
}));

// The list reads the user's own invoices; an administrator's view, everyone's.
watch(shouldShowAllData, everyone => { entityStore.listsEveryone = everyone }, { immediate: true });

// Fonction pour charger les factures (utilise le nouveau composable usePageLoad)
const loadInvoices = async () => {
    await withErrorHandling(
        async () => {
            if (shouldShowAllData.value) {
                // Admin: charger toutes les factures
                await entityStore.loadEntities('/invoices');
            } else {
                // Utilisateur normal: synchroniser et charger ses factures
                await entityStore.syncAndLoadInvoices();
            }
        },
        t('invoices.loadError')
    );
};

// Recharger les factures quand le mode de vue change
watch(shouldFilterAsStandardUser, async () => {
    await loadInvoices();
});

// Action pour télécharger une facture
const downloadInvoice = async (invoiceId: string) => {
    await withLoading(async () => {
        try {
            await entityStore.downloadInvoice(invoiceId);
        } catch (err: any) {
            console.error('Error downloading invoice:', err);
            error.value = extractErrorMessage(err, t('invoices.downloadError'));
        }
    });
};

// The pill's tone follows the status colour the store already gives (text-success → is-success).
const statusTone = (status: string) => entityStore.getStatusClass(status).replace('text-', 'is-');

// Ouvrir la facture dans Stripe
const openInStripe = (invoice: any) => {
    if (invoice.stripe_hosted_url) {
        window.open(invoice.stripe_hosted_url, '_blank');
    }
};

// Statistiques pour l'admin
const getInvoiceStats = computed(() => {
    const invoices = entityStore.entities;
    const totalCount = invoices.length;
    const paidCount = invoices.filter((inv: any) => inv.status === 'paid').length;
    const unpaidCount = invoices.filter((inv: any) => inv.status === 'unpaid').length;
    // A refunded invoice is not 'paid', so it already falls out of every existing
    // bucket — surface it explicitly (full + partial refunds counted together).
    const refundedCount = invoices.filter(
        (inv: any) => inv.status === 'refunded' || inv.status === 'partially_refunded'
    ).length;
    const totalAmount = invoices
        .filter((inv: any) => inv.status === 'paid')
        .reduce((sum: number, inv: any) => sum + (inv.amount || 0), 0);

    return {
        total: totalCount,
        paid: paidCount,
        unpaid: unpaidCount,
        refunded: refundedCount,
        totalAmount: entityStore.formatAmount(totalAmount, 'EUR')
    };
});
</script>

<template>
    <div class="wrapper">
        <div class="invoices-page">
            <!-- Message d'erreur global (utilise le nouveau composant ErrorAlert) -->
            <ErrorAlert
                :message="error"
                @dismiss="error = ''"
            />

            <!-- Statistiques pour les admins (en mode admin complet seulement) -->
            <div v-if="shouldShowAllData" class="stats-panel">
                <h4><i class="fas fa-chart-bar"></i> {{ t('invoices.statsTitle') }} <AdminBadge icon-only /></h4>
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-value">{{ getInvoiceStats.total }}</div>
                        <div class="stat-label">{{ t('invoices.total') }}</div>
                    </div>
                    <div class="stat-card success">
                        <div class="stat-value">{{ getInvoiceStats.paid }}</div>
                        <div class="stat-label">{{ t('invoices.paidCount') }}</div>
                    </div>
                    <div class="stat-card warning">
                        <div class="stat-value">{{ getInvoiceStats.unpaid }}</div>
                        <div class="stat-label">{{ t('invoices.unpaidCount') }}</div>
                    </div>
                    <div class="stat-card refunded">
                        <div class="stat-value">{{ getInvoiceStats.refunded }}</div>
                        <div class="stat-label">{{ t('invoices.refundedCount') }}</div>
                    </div>
                    <div class="stat-card info">
                        <div class="stat-value">{{ getInvoiceStats.totalAmount }}</div>
                        <div class="stat-label">{{ t('invoices.totalRevenue') }}</div>
                    </div>
                </div>
            </div>

            <!-- Filtres et actions -->
            <div class="filter-section">
                <div class="filter-controls">
                    <div class="filter-group">
                        <label for="statusFilter">{{ t('invoices.filterByStatus') }}</label>
                        <select id="statusFilter" v-model="filter" class="filter-select">
                            <option value="all">{{ t('invoices.allInvoices') }}</option>
                            <option value="paid">{{ t('invoices.paidFilter') }}</option>
                            <option value="unpaid">{{ t('invoices.unpaidFilter') }}</option>
                            <option value="draft">{{ t('invoices.drafts') }}</option>
                            <option value="void">{{ t('invoices.voided') }}</option>
                            <option value="refunded">{{ t('invoices.refundedFilter') }}</option>
                            <option value="partially_refunded">{{ t('invoices.partiallyRefundedFilter') }}</option>
                        </select>
                    </div>
                    <button
                        class="btn btn-outline-primary refresh-btn"
                        @click="loadInvoices"
                        :disabled="entityStore.isLoading"
                        :title="t('invoices.refreshInvoices')"
                    >
                        <i :class="entityStore.isLoading ? 'fas fa-spinner fa-spin' : 'fas fa-sync-alt'"></i>
                        <span v-if="!entityStore.isLoading">{{ t('invoices.refresh') }}</span>
                    </button>
                </div>
            </div>

            <!-- Vue générique utilisant le composant Entity -->
            <Entity
                :entity-name='"invoices"'
                :entity-store="entityStoreWithFiltering"
            >
                <template #cell-status="{ row }">
                    <span class="labinux-pill" :class="statusTone(row.status)">{{ entityStore.getStatusLabel(row.status) }}</span>
                </template>
                <template #actions="{ entity }">
                    <!-- One button whose place is kept on every row, so the column never reflows. -->
                    <button
                        v-if="entity.download_url || !entity.stripe_hosted_url"
                        type="button"
                        class="labinux-btn is-small"
                        :class="{ 'is-placeholder': !entity.download_url }"
                        :disabled="!entity.download_url || isDownloading"
                        :aria-hidden="entity.download_url ? undefined : 'true'"
                        data-testid="invoice-download"
                        @click="downloadInvoice(entity.id)"
                    >
                        {{ t('invoices.download') }}
                    </button>
                    <button
                        v-else
                        type="button"
                        class="labinux-btn is-small"
                        data-testid="invoice-open-stripe"
                        @click="openInStripe(entity)"
                    >
                        {{ t('invoices.viewInStripe') }}
                    </button>
                </template>
            </Entity>
        </div>
    </div>
</template>

<style scoped>
.invoices-page {
    width: 100%;
}

.alert {
    padding: 12px 15px;
    border-radius: 4px;
    margin: 15px 0;
    display: flex;
    align-items: center;
    gap: 10px;
    justify-content: space-between;
}

.alert-danger {
    background-color: var(--color-danger-bg);
    color: var(--color-danger-text);
    border: 1px solid var(--color-danger-border);
}

.stats-panel {
    background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-hover) 100%);
    color: white;
    border-radius: 8px;
    padding: 20px;
    margin-bottom: 30px;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.stats-panel h4 {
    margin: 0 0 20px 0;
    display: flex;
    align-items: center;
    gap: 10px;
}

.stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 15px;
}

.stat-card {
    background: rgba(255, 255, 255, 0.15);
    border-radius: 6px;
    padding: 15px;
    text-align: center;
    backdrop-filter: blur(10px);
}

.stat-value {
    font-size: 2rem;
    font-weight: bold;
    margin-bottom: 5px;
}

.stat-label {
    font-size: 0.9rem;
    opacity: 0.9;
}

.filter-section {
    margin-bottom: 20px;
}

.filter-controls {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 15px;
    flex-wrap: wrap;
}

.filter-group {
    display: flex;
    align-items: center;
    gap: 10px;
}

.filter-select {
    padding: 8px 12px;
    border: 1px solid var(--color-border-medium);
    border-radius: 4px;
    background: white;
}

.refresh-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    font-size: 0.9rem;
    white-space: nowrap;
}

.label {
    color: var(--color-gray-600);
    font-weight: 500;
}

.value {
    color: var(--color-gray-700);
}

.badge {
    padding: 0.35em 0.6em;
    font-size: 0.75em;
    border-radius: 0.25rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 5px;
}

.text-success { color: var(--color-success) !important; background-color: var(--color-success-bg); }
.text-warning { color: var(--color-warning-text) !important; background-color: var(--color-warning-bg); }
.text-danger { color: var(--color-danger-text) !important; background-color: var(--color-danger-bg); }
.text-muted { color: var(--color-gray-600) !important; background-color: var(--color-gray-50); }
.text-secondary { color: var(--color-gray-600) !important; background-color: var(--color-gray-200); }
.text-info { color: var(--color-info-text) !important; background-color: var(--color-info-bg); }

.btn {
    padding: 6px 12px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: all 0.3s ease;
    font-size: 0.875rem;
}

.btn-primary {
    background-color: var(--color-primary);
    color: white;
}

.btn-outline-secondary {
    color: var(--color-gray-600);
    border: 1px solid var(--color-gray-600);
    background-color: transparent;
}

.btn-outline-secondary:hover:not(:disabled) {
    color: white;
    background-color: var(--color-gray-600);
}

.btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.btn:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}
</style>