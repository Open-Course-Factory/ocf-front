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
import { ref, computed, onMounted, watch } from 'vue';
import Entity from './Entity.vue';
import { useInvoicesStore } from '../../stores/invoices';

import { extractErrorMessage } from '../../utils/formatters';

import { useAdminViewMode } from '../../composables/useAdminViewMode';
import AdminBadge from '../Common/AdminBadge.vue';
import { useNotification } from '../../composables/useNotification';
import { useRoute } from 'vue-router';
import { useLoadingState } from '../../composables/useLoadingState';
import { useTranslations } from '../../composables/useTranslations';

const { t } = useTranslations({
  en: {
    invoices: {
      stats: '{total} invoices: {paid} paid, {unpaid} unpaid, {refunded} refunded. Revenue {revenue}.',
      filterByStatus: 'Filter by status:',
      allInvoices: 'All invoices',
      paidFilter: 'Paid',
      unpaidFilter: 'Unpaid',
      drafts: 'Drafts',
      voided: 'Voided',
      refundedFilter: 'Refunded',
      partiallyRefundedFilter: 'Partially refunded',
      download: 'Download',
      viewInStripe: 'View in Stripe',
      loadError: 'Error loading invoices',
      downloadError: 'Error downloading'
    }
  },
  fr: {
    invoices: {
      stats: '{total} factures : {paid} payées, {unpaid} non payées, {refunded} remboursées. Chiffre d\'affaires {revenue}.',
      filterByStatus: 'Filtrer par statut :',
      allInvoices: 'Toutes les factures',
      paidFilter: 'Payées',
      unpaidFilter: 'Non payées',
      drafts: 'Brouillons',
      voided: 'Annulées',
      refundedFilter: 'Remboursées',
      partiallyRefundedFilter: 'Partiellement remboursées',
      download: 'Télécharger',
      viewInStripe: 'Voir dans Stripe',
      loadError: 'Erreur lors du chargement des factures',
      downloadError: 'Erreur lors du téléchargement'
    }
  }
});

const entityStore = useInvoicesStore();
const { isAdmin, shouldFilterAsStandardUser } = useAdminViewMode();
// /admin/invoices lists everyone's invoices; /account/invoices the user's own.
const route = useRoute();
const shouldShowAllData = computed(() => route?.name === 'AdminInvoices' && isAdmin.value && !shouldFilterAsStandardUser.value);
const isDownloading = ref(false);
const filter = ref('all');
const { showError } = useNotification();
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

// Charger les factures selon le rôle de l'utilisateur
onMounted(async () => {
    await loadInvoices();
});

const loadInvoices = async () => {
    try {
        if (shouldShowAllData.value) {
            await entityStore.loadEntities('/invoices');
        } else {
            await entityStore.syncAndLoadInvoices();
        }
    } catch (err) {
        showError(extractErrorMessage(err, t('invoices.loadError')));
    }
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
            showError(extractErrorMessage(err, t('invoices.downloadError')));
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
    <Entity :entity-name='"invoices"' :entity-store="entityStoreWithFiltering">
        <template #toolbar-extra>
            <!-- Every user's figures, for an administrator viewing all invoices. -->
            <p v-if="shouldShowAllData" class="labinux-invoice-stats" data-testid="invoice-stats">
                <AdminBadge icon-only />
                {{ t('invoices.stats', { total: getInvoiceStats.total, paid: getInvoiceStats.paid, unpaid: getInvoiceStats.unpaid, refunded: getInvoiceStats.refunded, revenue: getInvoiceStats.totalAmount }) }}
            </p>
            <select id="statusFilter" v-model="filter" class="labinux-input labinux-invoice-filter" :aria-label="t('invoices.filterByStatus')">
                <option value="all">{{ t('invoices.allInvoices') }}</option>
                <option value="paid">{{ t('invoices.paidFilter') }}</option>
                <option value="unpaid">{{ t('invoices.unpaidFilter') }}</option>
                <option value="draft">{{ t('invoices.drafts') }}</option>
                <option value="void">{{ t('invoices.voided') }}</option>
                <option value="refunded">{{ t('invoices.refundedFilter') }}</option>
                <option value="partially_refunded">{{ t('invoices.partiallyRefundedFilter') }}</option>
            </select>
        </template>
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
</template>

<style scoped>
.labinux-invoice-stats {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    color: var(--color-text-muted);
    font-size: var(--font-size-control);
}

.labinux-invoice-filter {
    width: auto;
}
</style>
