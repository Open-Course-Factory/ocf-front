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
import { computed } from "vue"
import { useBaseStore } from "./baseStore"
import axios from 'axios'
import { formatCurrency, formatMcpuAsVcpu, intlLocale } from '../utils/formatters'
import { createAsyncWrapper } from '../utils/asyncWrapper'
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'
import { formatMemoryMb } from '../utils/quotaFormatters'
import { buildSelectData } from '../utils'
import { billingInterval } from '../composables/usePlanFormatters'

export const useSubscriptionPlansStore = defineStore('subscriptionPlans', () => {

    const base = useBaseStore();

    const { t, locale } = useStoreTranslations({
        en: { 
        subscriptionPlans: {
            pageTitle: 'Subscription Plans',
            // The generic list's phrases, worded for plans (see Entity.vue `phrase`).
            list: {
                add: 'Add a plan',
                count: 'No plan | {count} plan | {count} plans',
                titleColumn: 'Plan',
                search: 'Search a plan',
                searchNote: 'The search covers the plans of this page.',
                searchNotePaged: 'The search covers the {count} plans of this page, not all {total}.',
                noMatch: 'No plan on this page matches "{query}".',
                range: 'Plans {from} to {to} of {total}',
                addTitle: 'Add a plan',
                editTitle: 'Edit the plan {name}',
                saveNew: 'Add the plan'
            },
            free: 'Free',
            name: 'Plan Name',
            description: 'Description',
            price_amount: 'Price',
            billing_interval: 'Billing interval',
            currency: 'Currency',
            features: 'Features',
            max_courses: 'Maximum courses',
            max_cpu: 'CPU budget',
            max_memory_mb: 'RAM budget',
            created_at: 'Created at',
            updated_at: 'Updated at',
            required_role: 'Required role',
            is_active: 'Active',
            is_catalog: 'In catalogue',
            catalogPlan: 'Catalog',
            unlistedPlan: 'Unlisted',
            catalogPlanDescription: 'Offered to users on the subscription plans page',
            unlistedPlanDescription: 'Custom plan, assigned by administrator',
            stripe_product_id: 'Stripe product ID',
            stripe_price_id: 'Stripe price ID',
            modify: 'Modify the plan',
            add: 'Add a plan',
            current_subscription_plan: 'Current plan',
            no_active_subscription: 'No active subscription',
            subscribe_to_start : 'Subscribe to start',
            view_plans: 'View plans',
            reactivate_subscription: 'Reactivate subscription',
            manageSubscription: 'Manage Subscription',
            changePlan: 'Change Plan',
            cancelSubscription: 'Cancel Subscription',
            nextBilling: 'Next Billing',
            subscriptionWillCancel: 'Subscription will cancel',
            accessUntil: 'Access until',
            bulkLicenseAssigned: 'Bulk License - Assigned to You',
            personalFallback: 'Using your personal subscription',
            personalFallbackDescription: 'This organization does not have its own subscription. Your personal subscription is being used instead.',
            providedBy: 'Provided by',
            assignedOn: 'Assigned on',
            bulkLicenseReadOnly: 'This subscription was assigned to you and is managed by the license owner. You cannot modify or cancel it.',
            canStartPersonalSubscription: 'Want your own subscription? You can still purchase a personal plan or start a free trial.',
            subscriptionType_personal: 'Personal',
            subscriptionType_assigned: 'Access provided by your organization',
            subscriptionType_organization: 'Organization',
            allSubscriptionsTitle: 'All Your Subscriptions',
            loadingSubscriptions: 'Loading subscriptions...',
            noSubscriptions: 'No subscriptions found',
            stackedSubscriptionsInfo: 'You have multiple active subscriptions. The highest priority plan (⭐ starred) is currently being used for your terminal sessions.',
            advancedDetails: 'Advanced Details',
            showDetails: 'Show all subscriptions',
            hideDetails: 'Hide details',
            stackedSubscriptionsExplanation: 'You have multiple subscriptions. The highest-tier determines your features.',
            activePlan: 'Active Plan',
            fallbackPlan: 'Fallback',
            priorityLevel: 'Priority',
            terminals: 'terminals',
            unknownPlan: 'Unknown Plan',
            cannotDowngradeFromAssigned: 'You cannot downgrade from an assigned subscription. Your subscription was provided by an organization and can only be upgraded with a personal subscription.',
            upgradeFromAssignedConfirm: 'You currently have an assigned subscription. Starting a personal subscription will give you access to {newPlan} features. Your assigned subscription will remain as a fallback. Continue?',
            active: 'Active',
            trialing: 'Trial',
            canceled: 'Canceled',
            past_due: 'Past Due',
            unpaid: 'Unpaid',
            incomplete: 'Incomplete',
            sessionDuration: 'session duration',
            storage: 'storage',
            networkAccess: 'Network Access',
            currentPlan: 'Current Plan',
            choosePlan: 'Choose Plan',
            upgrade: 'Upgrade',
            downgrade: 'Downgrade',
            syncing: 'Syncing...',
            comingSoon: 'Coming Soon',
            max_session_duration_minutes: 'Session length',
            network_access_enabled: 'Network access',
            data_persistence_enabled: 'Data persistence',
            data_persistence_gb: 'Storage size',
            session_supervision_enabled: 'Session supervision',
            port_exposure_enabled: 'Public port exposure',
            port_exposure_ttl_minutes: 'Exposed URL lifetime',
            local_machines: 'Machines in the browser',
            allowed_backends: 'Allowed backends',
            default_backend: 'Default backend',
            syncError: 'Error syncing subscription plans',
            mirrorError: 'Error mirroring subscription plans to Stripe',
            importError: 'Error importing subscription plans from Stripe',
            activating: 'Activating...',
            startFreeTrial: 'Start Free Trial',
            maxCourses: 'courses max',
            statusActive: 'Active',
            statusInactive: 'Inactive',
            syncSuccess: 'Sync successful!',
            syncTotalPlans: 'Total plans:',
            syncSynced: 'Synced:',
            syncSkipped: 'Skipped:',
            syncFailed: 'Failed:',
            syncSyncedPlans: 'Synced plans:',
            syncSkippedPlans: 'Skipped plans:',
            syncFailedPlans: 'Failed plans:',
            syncErrorTitle: 'Sync error',
            subscriptionErrorTitle: 'Subscription error',
            assignToUser: 'Assign to User',
            capacityLabel: 'Capacity',
            capacityOr: 'OR',
            noSizeFits: 'No machine size fits this capacity'
        }
        },
        fr: {
            subscriptionPlans: {
            pageTitle: 'Plans d\'abonnement',
            list: {
                add: 'Ajouter un plan',
                count: 'Aucun plan | {count} plan | {count} plans',
                titleColumn: 'Plan',
                search: 'Rechercher un plan',
                searchNote: 'La recherche porte sur les plans de cette page.',
                searchNotePaged: 'La recherche porte sur les {count} plans de cette page, pas sur les {total}.',
                noMatch: `Aucun plan de cette page ne correspond${'\u00a0'}: "{query}".`,
                range: 'Plans {from} à {to} sur {total}',
                addTitle: 'Ajouter un plan',
                editTitle: 'Modifier le plan {name}',
                saveNew: 'Ajouter le plan'
            },
            free: 'Gratuit',
            name: 'Nom du plan',
            description: 'Description',
            price_amount: 'Prix',
            billing_interval: 'Période de facturation',
            currency: 'Devise',
            features: 'Fonctionnalités',
            max_courses: 'Nombre maximum de cours',
            max_cpu: 'Budget CPU',
            max_memory_mb: 'Budget RAM',
            created_at: 'Créé le',
            updated_at: 'Modifié le',
            required_role: 'Rôle requis',
            is_active: 'Actif',
            is_catalog: 'Au catalogue',
            catalogPlan: 'Catalogue',
            unlistedPlan: 'Non listé',
            catalogPlanDescription: 'Proposé aux utilisateurs sur la page des abonnements',
            unlistedPlanDescription: 'Plan personnalisé, assigné par un administrateur',
            stripe_product_id: 'ID produit Stripe',
            stripe_price_id: 'ID prix Stripe',
            modify: 'Modifier le plan',
            add: 'Ajouter un plan',
            current_subscription_plan: 'Plan actuel',
            no_active_subscription: 'Pas d\'abonnement actif',
            subscribe_to_start: 'Abonnez-vous pour plus de sessions !',
            view_plans: 'Voir les abonnements',
            reactivate_subscription: 'Réactiver l\'abonnement',
            manageSubscription: 'Gérer l\'Abonnement',
            changePlan: 'Changer de Plan',
            cancelSubscription: 'Annuler l\'Abonnement',
            nextBilling: 'Prochaine Facturation',
            subscriptionWillCancel: 'L\'abonnement sera annulé',
            accessUntil: 'Accès jusqu\'au',
            bulkLicenseAssigned: 'Licence groupée - Attribuée à vous',
            personalFallback: 'Utilisation de votre abonnement personnel',
            personalFallbackDescription: 'Cette organisation ne dispose pas de son propre abonnement. Votre abonnement personnel est utilisé à la place.',
            providedBy: 'Fourni par',
            assignedOn: 'Attribué le',
            bulkLicenseReadOnly: 'Cet abonnement vous a été attribué et est géré par le propriétaire de la licence. Vous ne pouvez pas le modifier ou l\'annuler.',
            canStartPersonalSubscription: 'Vous voulez votre propre abonnement ? Vous pouvez toujours acheter un plan personnel ou commencer un essai gratuit.',
            subscriptionType_personal: 'Personnel',
            subscriptionType_assigned: 'Accès fourni par votre organisation',
            subscriptionType_organization: 'Organisation',
            allSubscriptionsTitle: 'Tous vos Abonnements',
            loadingSubscriptions: 'Chargement des abonnements...',
            noSubscriptions: 'Aucun abonnement trouvé',
            stackedSubscriptionsInfo: 'Vous avez plusieurs abonnements actifs. Le plan avec la priorité la plus élevée (⭐ étoilé) est actuellement utilisé pour vos sessions terminal.',
            advancedDetails: 'Détails Avancés',
            showDetails: 'Afficher tous les abonnements',
            hideDetails: 'Masquer les détails',
            stackedSubscriptionsExplanation: 'Vous avez plusieurs abonnements. Le plus élevé détermine vos fonctionnalités.',
            activePlan: 'Plan Actif',
            fallbackPlan: 'Plan de secours',
            priorityLevel: 'Priorité',
            terminals: 'terminaux',
            unknownPlan: 'Plan Inconnu',
            cannotDowngradeFromAssigned: 'Vous ne pouvez pas rétrograder depuis un abonnement attribué. Votre abonnement a été fourni par une organisation et ne peut être que amélioré avec un abonnement personnel.',
            upgradeFromAssignedConfirm: 'Vous avez actuellement un abonnement attribué. Commencer un abonnement personnel vous donnera accès aux fonctionnalités de {newPlan}. Votre abonnement attribué restera comme plan de secours. Continuer ?',
            active: 'Actif',
            trialing: 'Essai',
            canceled: 'Annulé',
            past_due: 'En Retard',
            unpaid: 'Non Payé',
            incomplete: 'Incomplet',
            sessionDuration: 'durée de session',
            storage: 'stockage',
            networkAccess: 'Accès Réseau',
            currentPlan: 'Plan Actuel',
            choosePlan: 'Choisir ce Plan',
            upgrade: 'Améliorer',
            downgrade: 'Rétrograder',
            syncing: 'Synchronisation...',
            comingSoon: 'Bientôt disponible',
            max_session_duration_minutes: 'Durée d\'une session',
            network_access_enabled: 'Accès réseau',
            data_persistence_enabled: 'Persistance des données',
            data_persistence_gb: 'Taille du stockage',
            session_supervision_enabled: 'Supervision des sessions',
            port_exposure_enabled: 'Exposition publique de ports',
            port_exposure_ttl_minutes: "Durée de vie d'une URL exposée",
            local_machines: 'Machines dans le navigateur',
            allowed_backends: 'Backends autorisés',
            default_backend: 'Backend par défaut',
            syncError: 'Erreur lors de la synchronisation des plans',
            mirrorError: 'Erreur lors de la réplication des plans vers Stripe',
            importError: 'Erreur lors de l\'importation des plans depuis Stripe',
            activating: 'Activation...',
            startFreeTrial: 'Démarrer l\'essai gratuit',
            maxCourses: 'cours max',
            statusActive: 'Actif',
            statusInactive: 'Inactif',
            syncSuccess: 'Synchronisation réussie !',
            syncTotalPlans: 'Total des plans :',
            syncSynced: 'Synchronisés :',
            syncSkipped: 'Ignorés :',
            syncFailed: 'Échecs :',
            syncSyncedPlans: 'Plans synchronisés :',
            syncSkippedPlans: 'Plans ignorés :',
            syncFailedPlans: 'Plans en échec :',
            syncErrorTitle: 'Erreur de synchronisation',
            subscriptionErrorTitle: 'Erreur d\'abonnement',
            assignToUser: 'Attribuer à un utilisateur',
            capacityLabel: 'Capacité',
            capacityOr: 'OU',
            noSizeFits: 'Aucune taille de machine ne tient dans cette capacité'
        }
        }
    })

    // Create async wrapper with base store state
    const baseAsync = createAsyncWrapper({ isLoading: base.isLoading, error: base.error })

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('name', t('subscriptionPlans.name')).input().visible().creatable().updatable().required(),
        field('description', t('subscriptionPlans.description')).textarea().visible().creatable().updatable(),
        field('price_amount', t('subscriptionPlans.price_amount')).input().visible().creatable().required().listColumn()
            .withDisplayFormatter((amount: any, plan: any) => Number(amount) > 0
                ? `${formatPrice(Number(amount), plan?.currency)} / ${billingInterval(plan?.billing_interval, locale.value)}`
                : t('subscriptionPlans.free')),
        field('billing_interval', t('subscriptionPlans.billing_interval')).input().hidden().creatable().required(),
        field('currency', t('subscriptionPlans.currency')).input().hidden().creatable(),
        field('features', t('subscriptionPlans.features')).type('advanced-textarea').visible().creatable().updatable(),
        field('max_courses', t('subscriptionPlans.max_courses')).input().hidden().creatable().updatable(),
        field('max_cpu', t('subscriptionPlans.max_cpu')).input().visible().readonly()
            .withDisplayFormatter((value: any) => {
                // Backend stores CPU as integer millicores; users read in vCPU.
                return `${formatMcpuAsVcpu(Number(value))} vCPU`
            }),
        field('max_memory_mb', t('subscriptionPlans.max_memory_mb')).input().visible().readonly()
            .withDisplayFormatter((value: any) => {
                return formatMemoryMb(Number(value))
            }),
        // Not stored: the admin list adds it to each row (SubscriptionPlans.vue).
        field('capacity_summary', t('subscriptionPlans.capacityLabel')).readonly(),
        field('required_role', t('subscriptionPlans.required_role')).input().visible().creatable().updatable(),
        field('max_session_duration_minutes', t('subscriptionPlans.max_session_duration_minutes')).input().visible().creatable().updatable().listColumn(),
        field('network_access_enabled', t('subscriptionPlans.network_access_enabled')).checkbox().visible().creatable().updatable(),
        field('data_persistence_enabled', t('subscriptionPlans.data_persistence_enabled')).checkbox().visible().creatable().updatable(),
        field('data_persistence_gb', t('subscriptionPlans.data_persistence_gb')).input().visible().creatable().updatable(),
        field('session_supervision_enabled', t('subscriptionPlans.session_supervision_enabled')).input().visible().readonly(),
        field('port_exposure_enabled', t('subscriptionPlans.port_exposure_enabled')).input().visible().readonly(),
        field('port_exposure_ttl_minutes', t('subscriptionPlans.port_exposure_ttl_minutes')).input().visible().readonly(),
        field('local_machines', t('subscriptionPlans.local_machines')).input().visible().readonly(),
        // Hidden from the list: the price column already gives the period and
        // currency, course generation is off, and backend routing and dates are
        // operator details edited in PlanConfigModal. The form still shows the
        // creatable ones.
        field('allowed_backends', t('subscriptionPlans.allowed_backends')).type('advanced-textarea').hidden().readonly(),
        field('default_backend', t('subscriptionPlans.default_backend')).input().hidden().readonly(),
        field('is_active', t('subscriptionPlans.is_active')).input().visible().readonly(),
        field('is_catalog', t('subscriptionPlans.is_catalog')).checkbox().visible().creatable().updatable().listColumn(),
        field('stripe_product_id', t('subscriptionPlans.stripe_product_id')).input().hidden().readonly(),
        field('stripe_price_id', t('subscriptionPlans.stripe_price_id')).input().hidden().readonly(),
        field('created_at', t('subscriptionPlans.created_at')).input().hidden().readonly(),
        field('updated_at', t('subscriptionPlans.updated_at')).input().hidden().readonly()
    ]))

    // Formatage du prix pour affichage
    const formatPrice = (amount: number, currency: string = 'EUR') => {
        return formatCurrency(amount, currency, intlLocale(locale.value))
    }

    // Fonction personnalisée pour les données de sélection (utilise l'utilitaire réutilisable)
    const getSelectDatas = (inputEntities: any[]) => {
        return buildSelectData(inputEntities, (plan) => {
            const price = formatPrice(plan.price_amount, plan.currency)
            return `${plan.name} - ${price}/${billingInterval(plan.billing_interval, locale.value)}`
        })
    }

    // Load subscription plans on store initialization
    const loadPlans = async () => {
        return await base.loadEntities('/subscription-plans')
    }

    // Refresh subscription plans
    const refreshPlans = async () => {
        return await base.refreshEntities('/subscription-plans')
    }

    // Custom action for plan selection (for subscription flow)
    const selectPlan = async (planId: string) => {
        const plan = base.entities.find((p: any) => p.id === planId)
        if (!plan) {
            throw new Error('Plan not found')
        }

        // This will be handled by the checkout flow
        return plan
    }

    // Hook for subscription-specific rendering
    const getSubscriptionActionButton = (plan: any) => {
        if (!plan.is_active) {
            return null // Don't show subscribe button for inactive plans
        }

        return {
            text: 'Subscribe',
            class: 'btn btn-success',
            icon: 'fas fa-shopping-cart',
            action: 'subscribe'
        }
    }

    // The plans page shows the catalogue to everyone: a plan outside it (a
    // contract plan) is managed in the admin list. Admins also preview the
    // catalogue plans not yet active.
    const canViewPlan = (plan: any, isAdmin: boolean) => {
        return !!plan.is_catalog && (!!plan.is_active || isAdmin)
    }

    // Backend may serialize empty slices as null — treat any non-array as [].
    const asArray = (value: any): any[] => (Array.isArray(value) ? value : [])

    // Adapt the ocf-core StripeSyncResult ({ created, updated, price_migrated,
    // archived, skipped, failed } — string[] each) to the shape the UI reads.
    // Shared by both the one-way sync and the mirror (two-way) endpoints.
    const adaptStripeSyncResult = (data: any) => {
        const created = asArray(data?.created)
        const updated = asArray(data?.updated)
        const priceMigrated = asArray(data?.price_migrated)
        const archived = asArray(data?.archived)
        const skipped = asArray(data?.skipped)
        const failed = asArray(data?.failed)

        return {
            success: true,
            synced_count: created.length + updated.length,
            skipped_count: skipped.length,
            failed_count: failed.length,
            archived_count: archived.length,
            // price_migrated and archived do NOT count toward total_plans.
            total_plans: created.length + updated.length + skipped.length + failed.length,
            details: {
                synced: [...created, ...updated],
                skipped,
                failed,
                price_migrated: priceMigrated,
                archived
            }
        }
    }

    // Synchroniser les plans avec Stripe (one-way: DB → Stripe, no archival)
    const syncPlansWithStripe = async () => {
        return await baseAsync(
            async () => {
                const response = await axios.post('/subscription-plans/sync-stripe')
                return adaptStripeSyncResult(response.data)
            },
            'subscriptionPlans.syncError'
        );
    }

    // Répliquer les plans vers Stripe (two-way: archive les produits Stripe absents
    // de la base). dryRun=true prévisualise ce qui serait archivé sans écrire.
    const mirrorPlansToStripe = async (dryRun: boolean) => {
        return await baseAsync(
            async () => {
                const response = await axios.post(
                    '/subscription-plans/sync-stripe/mirror',
                    undefined,
                    { params: { dry_run: dryRun } }
                )
                return adaptStripeSyncResult(response.data)
            },
            'subscriptionPlans.mirrorError'
        );
    }

    // Importer les plans depuis Stripe (Stripe → DB) puis rafraîchir la liste locale.
    const importPlansFromStripe = async () => {
        return await baseAsync(
            async () => {
                const response = await axios.post('/subscription-plans/import-stripe')
                const data = response.data || {}
                const failed = asArray(data.failed_plans).map((f: any) =>
                    `${f?.stripe_product_id ?? ''} / ${f?.stripe_price_id ?? ''}: ${f?.error ?? ''}`
                )

                const adapted = {
                    success: true,
                    created_count: data.created_plans || 0,
                    updated_count: data.updated_plans || 0,
                    skipped_count: data.skipped_plans || 0,
                    failed_count: asArray(data.failed_plans).length,
                    details: {
                        created: asArray(data.created_details),
                        updated: asArray(data.updated_details),
                        skipped: asArray(data.skipped_details),
                        failed
                    }
                }

                // Refresh the local plan list to reflect the imported plans.
                await loadPlans()

                return adapted
            },
            'subscriptionPlans.importError'
        );
    }

    // Synchroniser puis charger les plans (méthode recommandée)
    const syncAndLoadPlans = async () => {
        try {
            // D'abord synchroniser avec Stripe
            const syncResult = await syncPlansWithStripe()
            // Puis rafraîchir la liste des plans
            await loadPlans()
            // Retourner le résultat de synchronisation (lu par le composant)
            return syncResult
        } catch (error) {
            console.error('Erreur lors de la synchronisation et du chargement:', error)
            throw error
        }
    }

    // Price a bracket ladder that has NOT been saved, so the plan editor can show
    // what the admin's brackets actually produce before they commit them.
    //
    // Deliberately a backend call rather than local arithmetic: graduated pricing
    // is computed in exactly one place (ocf-core GraduatedCost) and every surface
    // that displays a price reads it from there. A TypeScript reimplementation
    // would recreate the preview-vs-invoice divergence that ocf-core#442 exists
    // to fix.
    const previewProspectivePricing = async (input: {
        tiers: Array<{ min_quantity: number; max_quantity: number; unit_amount: number }>
        flat_amount?: number
        currency?: string
        quantities: number[]
    }) => {
        return await baseAsync(
            async () => {
                const response = await axios.post('/subscription-plans/pricing-preview', input)
                return response.data
            },
            'subscriptionPlans.pricingPreviewError'
        );
    }

    // Check the monthly seat ladder and the day-pack ladder against the invariants
    // that belong to the PAIR — a working week must stay cheaper than a month, a
    // seat must undercut the individual plan, and no bracket may be unreachable.
    // Neither plan can validate itself, which is why this takes both.
    const checkSeatPricingCoherence = async (input: Record<string, unknown>) => {
        return await baseAsync(
            async () => {
                const response = await axios.post('/subscription-plans/seat-pricing-check', input)
                return response.data
            },
            'subscriptionPlans.coherenceCheckError'
        );
    }

    // Auto-load plans when store is first used
    let plansLoaded = false
    const ensurePlansLoaded = async () => {
        if (!plansLoaded && base.entities.length === 0) {
            await loadPlans()
            plansLoaded = true
        }
    }

    return {
        ...base,
        fieldList,
        formatPrice,
        getSelectDatas,

        // New subscription-specific methods
        loadPlans,
        refreshPlans,
        selectPlan,
        getSubscriptionActionButton,
        canViewPlan,
        ensurePlansLoaded,
        syncPlansWithStripe,
        syncAndLoadPlans,
        mirrorPlansToStripe,
        importPlansFromStripe,
        previewProspectivePricing,
        checkSeatPricingCoherence
    }
})