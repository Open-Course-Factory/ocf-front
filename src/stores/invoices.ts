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

import { defineStore } from "pinia"
import { ref } from "vue"
import { useBaseStore } from "./baseStore"
import { formatCurrency, formatDate as formatDateUtil, intlLocale } from '../utils/formatters'
import { createSyncAndLoadWrapper } from '../utils/asyncWrapper'
import { ownListLoader } from '../utils/ownListLoader'
import { buildFieldList, field, systemFields } from '../utils/fieldBuilder'
import { buildSelectData } from '../utils'
import { useStoreTranslations } from '../composables/useTranslations'
import { useStatusFormatters } from '../composables/useStatusFormatters'
import { currentUserTimezone } from '../composables/useFormatters'

export const useInvoicesStore = defineStore('invoices', () => {

    const base = useBaseStore();
    const { t, locale } = useStoreTranslations({
        en: {
            invoices: {
                pageTitle: 'Invoices',
                // The generic list's phrases, worded for invoices (see Entity.vue `phrase`).
                list: {
                    count: 'No invoice | {count} invoice | {count} invoices',
                    titleColumn: 'Invoice',
                    search: 'Search an invoice',
                    searchNote: 'The search covers the invoices of this page.',
                    searchNotePaged: 'The search covers the {count} invoices of this page, not all {total}.',
                    noMatch: 'No invoice matches "{query}".',
                    range: 'Invoices {from} to {to} of {total}'
                },
                amountWithRefund: '{amount} ({refunded} refunded)',
                invoice_number: 'Invoice Number',
                amount: 'Amount',
                currency: 'Currency',
                status: 'Status',
                invoice_date: 'Date',
                due_date: 'Due Date',
                paid_at: 'Paid Date',
                download_url: 'Download URL',
                stripe_hosted_url: 'Stripe URL',
                stripe_invoice_id: 'Stripe Invoice ID',
                user_subscription: 'Subscription',
                download: 'Download PDF',
                view: 'View Invoice',
                view_all: 'View all invoices',
                no_invoice_yet: 'No invoice yet',
                paid: 'Paid',
                recent: 'Recent Invoices',
                unpaid: 'Unpaid',
                draft: 'Draft',
                void: 'Void',
                uncollectible: 'Uncollectible',
                refunded: 'Refunded',
                partiallyRefunded: 'Partially refunded',
                viewInStripe: 'View in Stripe',
                modify: 'View invoice details',
                add: 'Create invoice',
                syncError: 'Error syncing invoices',
                loadError: 'Error loading invoices',
                downloadUnavailable: 'Invoice download is not available.',
            }
        },
        fr: {
            invoices: {
                pageTitle: 'Factures',
                list: {
                    count: 'Aucune facture | {count} facture | {count} factures',
                    titleColumn: 'Facture',
                    search: 'Rechercher une facture',
                    searchNote: 'La recherche porte sur les factures de cette page.',
                    searchNotePaged: 'La recherche porte sur les {count} factures de cette page, pas sur les {total}.',
                    noMatch: `Aucune facture ne correspond${'\u00a0'}: "{query}".`,
                    range: 'Factures {from} à {to} sur {total}'
                },
                amountWithRefund: '{amount} ({refunded} remboursés)',
                invoice_number: 'Numéro de Facture',
                amount: 'Montant',
                currency: 'Devise',
                status: 'État',
                invoice_date: 'Date',
                due_date: 'Date d\'Échéance',
                paid_at: 'Date de Paiement',
                download_url: 'URL de Téléchargement',
                stripe_hosted_url: 'URL Stripe',
                stripe_invoice_id: 'ID Facture Stripe',
                user_subscription: 'Abonnement',
                download: 'Télécharger PDF',
                view: 'Voir la Facture',
                view_all: 'Toutes les factures',
                no_invoice_yet: 'Pas encore de facture',
                paid: 'Payée',
                recent: 'Factures récentes',
                unpaid: 'Non Payée',
                draft: 'Brouillon',
                void: 'Annulée',
                uncollectible: 'Irrécouvrable',
                refunded: 'Remboursée',
                partiallyRefunded: 'Partiellement remboursée',
                viewInStripe: 'Voir dans Stripe',
                modify: 'Voir les détails de la facture',
                add: 'Créer une facture',
                syncError: 'Erreur lors de la synchronisation des factures',
                loadError: 'Erreur lors du chargement des factures',
                downloadUnavailable: 'Le téléchargement de la facture n\'est pas disponible.',
            }
        }
    })

    // Invoices come from Stripe: the list only reads them.
    base.allowCreation.value = false
    base.allowDeletion.value = false

    const fieldList = buildFieldList([
        ...systemFields(['id', 'user_id']),
        // The first displayed field titles each row of the list.
        field('invoice_number', t('invoices.invoice_number')).readonly(),
        field('invoice_date', t('invoices.invoice_date')).readonly().listColumn()
            .withDisplayFormatter((date: any) => formatDate(date)),
        field('amount', t('invoices.amount')).readonly().listColumn().numeric()
            .withDisplayFormatter((amount: any, invoice: any) => {
                const total = formatAmount(Number(amount), invoice?.currency)
                const refunded = Number(invoice?.amount_refunded) || 0
                return refunded > 0
                    ? t('invoices.amountWithRefund', { amount: total, refunded: formatAmount(refunded, invoice?.currency) })
                    : total
            }),
        field('currency', t('invoices.currency')).readonly(),
        field('status', t('invoices.status')).readonly().listColumn()
            .withDisplayFormatter((status: any) => getStatusLabel(status)),
        field('due_date', t('invoices.due_date')).readonly(),
        field('paid_at', t('invoices.paid_at')).readonly(),
        field('download_url', t('invoices.download_url')).hidden(),
        field('stripe_hosted_url', t('invoices.stripe_hosted_url')).hidden(),
        field('stripe_invoice_id', t('invoices.stripe_invoice_id')).hidden(),
        field('user_subscription', t('invoices.user_subscription')).hidden(),
        ...systemFields(['created_at'], { created_at: t('created_at') }),
    ])

    // Formatage du montant avec devise
    const formatAmount = (amount: number, currency: string = 'EUR') => {
        return formatCurrency(amount, currency, intlLocale(locale.value))
    }

    // Use shared status formatters (utilise le composable réutilisable)
    const { getStatusClass, getStatusIcon } = useStatusFormatters('invoice')

    // Libellé traduit du statut de la facture. Mappe les statuts Stripe
    // (paid / open / void / uncollectible / draft) vers les clés i18n existantes.
    const statusLabelKeys: Record<string, string> = {
        paid: 'invoices.paid',
        open: 'invoices.unpaid',
        unpaid: 'invoices.unpaid',
        void: 'invoices.void',
        uncollectible: 'invoices.uncollectible',
        draft: 'invoices.draft',
        refunded: 'invoices.refunded',
        partially_refunded: 'invoices.partiallyRefunded',
    }
    const getStatusLabel = (status: string | undefined): string => {
        const key = statusLabelKeys[String(status).toLowerCase()]
        return key ? t(key) : String(status ?? '').toUpperCase()
    }

    // Vérifier si la facture est en retard
    const isOverdue = (invoice: any) => {
        if (invoice.status === 'paid' || !invoice.due_date) return false;
        
        const dueDate = new Date(invoice.due_date);
        const now = new Date();
        return now > dueDate;
    }

    // Formater la date
    const formatDate = (dateString: string) => {
        return formatDateUtil(dateString, intlLocale(locale.value), '-', currentUserTimezone())
    }

    // Synchroniser et charger les factures (utilise le wrapper réutilisable)
    const { sync: syncInvoices, load: loadUserInvoices, syncAndLoad: syncAndLoadInvoices } = createSyncAndLoadWrapper(
        { isLoading: base.isLoading, error: base.error },
        { entities: base.entities, lastLoaded: base.lastLoaded },
        '/invoices/sync',
        '/invoices/user',
        'invoices.syncError',
        'invoices.loadError'
    )

    // A member reads only their own invoices (GET /invoices/user, after a sync
    // from Stripe): ocf-core gives them no GET on /invoices. The administration's
    // page sets listsEveryone to read every user's.
    const listsEveryone = ref(false)
    const loadOwnInvoices = ownListLoader(syncAndLoadInvoices, base.entities)
    const loadEntitiesWithCursor = (endpoint: string, cursor?: string, limit?: number, filters?: Record<string, string>) =>
        listsEveryone.value
            ? base.loadEntitiesWithCursor(endpoint, cursor, limit, filters)
            : loadOwnInvoices(endpoint, cursor, limit)

    // Ouvre l'URL Stripe pré-signée de la facture (PDF, ou page hébergée en repli).
    // Ces URLs sont publiques : window.open contourne l'intercepteur axios, donc la
    // route backend protégée par JWT n'est pas atteignable de cette manière.
    const downloadInvoice = (invoiceId: string) => {
        const invoice = base.entities.find((e: any) => e.id === invoiceId)
        const url = invoice?.download_url || invoice?.stripe_hosted_url

        if (!url) {
            base.error.value = t('invoices.downloadUnavailable')
            return false
        }

        window.open(url, '_blank', 'noopener,noreferrer')
        return true
    }

    // Fonction personnalisée pour les données de sélection (utilise l'utilitaire réutilisable)
    const getSelectDatas = (inputEntities: any[]) => {
        return buildSelectData(inputEntities, (invoice) => {
            const amount = formatAmount(invoice.amount, invoice.currency);
            const date = formatDate(invoice.invoice_date);
            return `${invoice.invoice_number} - ${amount} (${date})`;
        })
    }

    return {
        ...base,
        fieldList,
        listsEveryone,
        loadEntitiesWithCursor,
        formatAmount,
        getStatusClass,
        getStatusIcon,
        getStatusLabel,
        isOverdue,
        formatDate,
        syncInvoices,
        loadUserInvoices,
        syncAndLoadInvoices,
        downloadInvoice,
        getSelectDatas
    }
})