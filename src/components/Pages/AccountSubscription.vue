<!-- Mon abonnement (board 458, Main): the plan and its state, what needs doing,
     what the user runs now, the last invoices. -->
<template>
  <PageFrame>
    <PageHeader :title="t('accountSubscription.title')" :intro="t('accountSubscription.intro')" />

    <div v-if="error" class="labinux-notice is-danger" role="alert">
      <CircleAlert :size="20" aria-hidden="true" />
      <p>{{ error }}</p>
    </div>

    <div v-if="notice" class="labinux-notice" :class="notice.tone" role="status" data-testid="subscription-notice">
      <CircleAlert :size="20" aria-hidden="true" />
      <p>{{ notice.text }}</p>
      <button type="button" class="labinux-btn" :disabled="isBusy" data-testid="subscription-notice-action" @click="notice.act">
        {{ notice.action }}
      </button>
    </div>

    <template v-if="loaded">
      <SubscriptionPlanPanel
        v-if="state !== 'none'"
        :subscription="subscription"
        :state="state"
        :provider-name="providerName"
        :is-managing="isBusy"
        @manage="openPaymentPortal"
        @cancel="showCancel = true"
      />
      <NoSubscriptionCard v-else />
    </template>

    <TerminalUsagePanel :organization-id="currentOrgId || undefined" />

    <OrgTerminalUsagePanel v-if="showOrgUsage" :organization-id="currentOrgId" />

    <AllSubscriptions
      v-if="!paidElsewhere && subscriptionsStore.allSubscriptions.length > 1"
      :subscriptions="subscriptionsStore.allSubscriptions"
      :is-loading="false"
    />

    <RecentInvoices v-if="showInvoices" />

    <CancelSubscriptionModal
      :visible="showCancel"
      :plan-name="subscription?.subscription_plan?.name ?? ''"
      :period-end="periodEnd"
      :is-confirming="isBusy"
      @close="showCancel = false"
      @confirm="stopSubscription"
    />
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CircleAlert } from 'lucide-vue-next'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import SubscriptionPlanPanel from '../Subscription/Dashboard/SubscriptionPlanPanel.vue'
import NoSubscriptionCard from '../Subscription/Dashboard/NoSubscriptionCard.vue'
import AllSubscriptions from '../Subscription/Dashboard/AllSubscriptions.vue'
import RecentInvoices from '../Subscription/Dashboard/RecentInvoices.vue'
import CancelSubscriptionModal from '../Subscription/Modals/CancelSubscriptionModal.vue'
import TerminalUsagePanel from '../Terminal/TerminalUsagePanel.vue'
import OrgTerminalUsagePanel from '../Terminal/OrgTerminalUsagePanel.vue'
import { useSubscriptionsStore } from '../../stores/subscriptions'
import { useOrganizationsStore } from '../../stores/organizations'
import { usePermissionsStore } from '../../stores/permissions'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import { extractErrorMessage } from '../../utils/formatters'
import { billingPeriodEnd, isPaidElsewhere, subscriptionState } from '../../utils/subscriptionHelpers'

const { t } = useTranslations({
  en: {
    accountSubscription: {
      title: 'My subscription',
      intro: 'Your plan, what you use right now and your latest invoices.',
      notices: {
        trial: 'Your free trial ends on {date}. Choose a plan to carry on without a break.',
        cancelPending: 'Your subscription stops on {date}. You keep everything until then.',
        pastDue: 'Your last payment failed. Update your card, or your machines will soon no longer start.',
        unpaid: 'Your subscription is not paid. Update your card to start new machines.'
      },
      actions: {
        choosePlan: 'Choose a plan',
        resume: 'Resume the subscription',
        updateCard: 'Update the card'
      },
      errors: {
        portal: 'The payment page could not be opened.',
        cancel: 'The subscription could not be stopped.',
        reactivate: 'The subscription could not be resumed.'
      }
    }
  },
  fr: {
    accountSubscription: {
      title: 'Mon abonnement',
      intro: 'Votre plan, ce que vous utilisez en ce moment et vos dernières factures.',
      notices: {
        trial: 'Votre essai gratuit se termine le {date}. Choisissez un plan pour continuer sans interruption.',
        cancelPending: "Votre abonnement s'arrête le {date}. Vous gardez tout jusque-là.",
        pastDue: 'Le dernier paiement a échoué. Mettez à jour votre carte, sinon vos machines ne pourront bientôt plus démarrer.',
        unpaid: "Votre abonnement n'est pas payé. Mettez à jour votre carte pour lancer de nouvelles machines."
      },
      actions: {
        choosePlan: 'Choisir un plan',
        resume: "Reprendre l'abonnement",
        updateCard: 'Mettre à jour la carte'
      },
      errors: {
        portal: "La page de paiement n'a pas pu s'ouvrir.",
        cancel: "L'abonnement n'a pas pu être arrêté.",
        reactivate: "L'abonnement n'a pas pu reprendre."
      }
    }
  }
})

const router = useRouter()
const subscriptionsStore = useSubscriptionsStore()
const organizationsStore = useOrganizationsStore()
const permissionsStore = usePermissionsStore()
const { formatDate } = useFormatters()

const loaded = ref(false)
const isBusy = ref(false)
const error = ref('')
const showCancel = ref(false)

const subscription = computed(() => subscriptionsStore.currentSubscription)
const state = computed(() => subscriptionState(subscription.value))
const currentOrgId = computed(() => organizationsStore.currentOrganization?.id ?? null)
const showOrgUsage = computed(() => !!currentOrgId.value && permissionsStore.canManageOrganization(currentOrgId.value))
// A plan paid off the platform, or a trial, has no invoice of the user's.
const paidElsewhere = computed(() => isPaidElsewhere(state.value))
const showInvoices = computed(() => !paidElsewhere.value && state.value !== 'trial')

const periodEnd = computed(() => formatDate(billingPeriodEnd(subscription.value), ''))

const providerName = computed(() => {
  const sub = subscription.value
  if (!sub) return ''
  if (sub.subscription_type === 'organization') return organizationsStore.currentOrganization?.name ?? ''
  return sub.batch_owner_name ?? ''
})

const notice = computed(() => {
  const date = periodEnd.value
  switch (state.value) {
    case 'trial':
      return { tone: 'is-info', text: t('accountSubscription.notices.trial', { date }), action: t('accountSubscription.actions.choosePlan'), act: () => router.push('/account/plans') }
    case 'cancel-pending':
      return { tone: 'is-warning', text: t('accountSubscription.notices.cancelPending', { date }), action: t('accountSubscription.actions.resume'), act: resumeSubscription }
    case 'past-due':
      return { tone: 'is-danger', text: t('accountSubscription.notices.pastDue'), action: t('accountSubscription.actions.updateCard'), act: openPaymentPortal }
    case 'unpaid':
      return { tone: 'is-danger', text: t('accountSubscription.notices.unpaid'), action: t('accountSubscription.actions.updateCard'), act: openPaymentPortal }
    default:
      return null
  }
})

async function run(action: () => Promise<unknown>, errorKey: string) {
  isBusy.value = true
  error.value = ''
  try {
    await action()
  } catch (err) {
    error.value = extractErrorMessage(err, t(errorKey))
  } finally {
    isBusy.value = false
  }
}

function openPaymentPortal() {
  return run(() => subscriptionsStore.createPortalSession(`${window.location.origin}/account/subscription`), 'accountSubscription.errors.portal')
}

function resumeSubscription() {
  return run(() => subscriptionsStore.reactivateSubscription(subscription.value.id), 'accountSubscription.errors.reactivate')
}

async function stopSubscription(cancelImmediately: boolean) {
  await run(() => subscriptionsStore.cancelSubscription(subscription.value.id, cancelImmediately), 'accountSubscription.errors.cancel')
  showCancel.value = false
}

onMounted(async () => {
  // No subscription answers 404: the store sets it to null.
  await subscriptionsStore.getCurrentSubscription().catch(() => {})
  loaded.value = true
  if (state.value !== 'none') await subscriptionsStore.getAllSubscriptions().catch(() => {})
})
</script>
