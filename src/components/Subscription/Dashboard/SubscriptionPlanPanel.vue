<!-- The plan card of Mon abonnement (board 458, Main): its name and state, what
     it costs and when, what it gives, and for a plan the user pays, the ways to
     change or stop it. -->
<template>
  <section class="labinux-panel" aria-labelledby="subscription-plan-title" data-testid="subscription-plan">
    <div class="labinux-panel-head">
      <div>
        <div class="labinux-plan-heading">
          <h2 id="subscription-plan-title" class="labinux-plan-name">{{ t('subscriptionPlanPanel.plan', { name: plan.name }) }}</h2>
          <span class="labinux-pill" :class="stateTone" data-testid="subscription-state">{{ stateLabel }}</span>
        </div>
        <p class="labinux-plan-price" data-testid="subscription-price">{{ priceLine }}</p>
      </div>

      <div v-if="!paidElsewhere" class="labinux-plan-actions">
        <router-link to="/account/plans" class="labinux-btn" data-testid="subscription-change-plan">
          {{ t('subscriptionPlanPanel.changePlan') }}
        </router-link>
        <button
          v-if="isPaid"
          type="button"
          class="labinux-btn"
          :disabled="isManaging"
          data-testid="subscription-manage"
          @click="$emit('manage')"
        >
          {{ t('subscriptionPlanPanel.managePayment') }}
          <ExternalLink :size="16" aria-hidden="true" />
        </button>
        <DropdownMenu v-if="canStop" class="labinux-menu is-wide">
          <template #trigger="{ open }">
            <button
              type="button"
              class="labinux-icon-btn labinux-plan-more"
              aria-haspopup="menu"
              :aria-expanded="open"
              :aria-label="t('subscriptionPlanPanel.moreActions')"
              data-testid="subscription-more"
            >
              <EllipsisVertical :size="20" aria-hidden="true" />
            </button>
          </template>
          <button type="button" role="menuitem" class="labinux-menu-item is-danger" data-testid="subscription-stop" @click="$emit('cancel')">
            {{ t('subscriptionPlanPanel.stop') }}
          </button>
        </DropdownMenu>
      </div>
    </div>

    <ul class="labinux-checklist">
      <li v-for="bullet in bullets" :key="bullet">
        <Check :size="18" :stroke-width="2.25" aria-hidden="true" />{{ bullet }}
      </li>
    </ul>

    <p v-if="state === 'provided'" class="labinux-plan-provided" data-testid="subscription-provided">
      {{ providerName ? t('subscriptionPlanPanel.providedBy', { provider: providerName }) : t('subscriptionPlanPanel.providedByOrganization') }}
    </p>
    <p v-if="state === 'direct'" class="labinux-plan-provided" data-testid="subscription-direct">
      {{ t('subscriptionPlanPanel.direct') }}
      <a :href="contactHref" data-testid="subscription-direct-contact">{{ t('subscriptionPlanPanel.contactUs') }}</a>
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Check, EllipsisVertical, ExternalLink } from 'lucide-vue-next'
import DropdownMenu from '../../Common/DropdownMenu.vue'
import { useTranslations } from '../../../composables/useTranslations'
import { useFormatters } from '../../../composables/useFormatters'
import { usePlanFormatters, billingInterval } from '../../../composables/usePlanFormatters'
import { billingPeriodEnd, isPaidElsewhere, type SubscriptionState } from '../../../utils/subscriptionHelpers'
import { SUPPORT_EMAIL } from '../../../config/contact'

const props = defineProps<{
  subscription: any
  state: SubscriptionState
  /** Who pays for a provided plan: the organization or the person who bought the place. */
  providerName?: string
  isManaging?: boolean
}>()

defineEmits<{ manage: [], cancel: [] }>()

const { t, locale } = useTranslations({
  en: {
    subscriptionPlanPanel: {
      plan: '{name} plan',
      changePlan: 'Change plan',
      managePayment: 'Manage payment',
      moreActions: 'More actions on the subscription',
      stop: 'Stop the subscription',
      free: 'Free',
      states: {
        active: 'Active',
        trial: 'Free trial',
        cancelPending: 'Stops on {date}',
        pastDue: 'Payment overdue',
        unpaid: 'Unpaid',
        provided: 'Provided by your organization',
        direct: 'Paid directly'
      },
      price: {
        active: '{price} per {interval}, next payment on {date}',
        activeNoDate: '{price} per {interval}',
        trial: 'Free until {date}, then {price} per {interval} if you continue',
        cancelPending: '{price} per {interval}, no payment after {date}',
        overdue: '{price} per {interval}, payment to settle',
        provided: 'Paid by {provider}',
        providedByOrganization: 'Paid by your organization',
        direct: 'Paid directly to Labinux',
        directUntil: 'Paid directly to Labinux, until {date}'
      },
      providedBy: '{provider} provides this plan. To change it, contact them.',
      providedByOrganization: 'Your organization provides this plan. To change it, contact its manager.',
      direct: 'You pay for this plan directly to Labinux. To change it,',
      contactUs: 'contact us.'
    }
  },
  fr: {
    subscriptionPlanPanel: {
      plan: 'Plan {name}',
      changePlan: 'Changer de plan',
      managePayment: 'Gérer le paiement',
      moreActions: "Autres actions sur l'abonnement",
      stop: "Arrêter l'abonnement",
      free: 'Gratuit',
      states: {
        active: 'Actif',
        trial: 'Essai gratuit',
        cancelPending: "S'arrête le {date}",
        pastDue: 'Paiement en retard',
        unpaid: 'Impayé',
        provided: 'Fourni par votre organisation',
        direct: 'Payé en direct'
      },
      price: {
        active: '{price} par {interval}, prochain prélèvement le {date}',
        activeNoDate: '{price} par {interval}',
        trial: "Gratuit jusqu'au {date}, puis {price} par {interval} si vous continuez",
        cancelPending: '{price} par {interval}, plus de prélèvement après le {date}',
        overdue: '{price} par {interval}, paiement à régulariser',
        provided: 'Payé par {provider}',
        providedByOrganization: 'Payé par votre organisation',
        direct: 'Payé directement à Labinux',
        directUntil: "Payé directement à Labinux, jusqu'au {date}"
      },
      providedBy: '{provider} vous fournit ce plan. Pour en changer, contactez son responsable.',
      providedByOrganization: 'Votre organisation vous fournit ce plan. Pour en changer, contactez son responsable.',
      direct: 'Vous réglez ce plan directement auprès de Labinux. Pour le modifier,',
      contactUs: 'contactez-nous.'
    }
  }
})

const { formatDate, formatPrice } = useFormatters()
const { derivePlanBullets } = usePlanFormatters()

const plan = computed(() => props.subscription?.subscription_plan ?? {})
const isPaid = computed(() => (plan.value.price_amount ?? 0) > 0)
const canStop = computed(() => isPaid.value && props.state !== 'cancel-pending')
const bullets = computed(() => derivePlanBullets(plan.value))

const periodEnd = computed(() => formatDate(billingPeriodEnd(props.subscription), ''))

// The panel is never drawn without a plan, so 'none' has no pill.
const STATE_PILLS: Record<Exclude<SubscriptionState, 'none'>, { tone: string, key: string }> = {
  active: { tone: 'is-success', key: 'active' },
  trial: { tone: 'is-info', key: 'trial' },
  'cancel-pending': { tone: 'is-warning', key: 'cancelPending' },
  'past-due': { tone: 'is-danger', key: 'pastDue' },
  unpaid: { tone: 'is-danger', key: 'unpaid' },
  provided: { tone: '', key: 'provided' },
  direct: { tone: '', key: 'direct' }
}
const pill = computed(() => STATE_PILLS[props.state as Exclude<SubscriptionState, 'none'>] ?? STATE_PILLS.active)
const stateTone = computed(() => pill.value.tone)
const stateLabel = computed(() => t(`subscriptionPlanPanel.states.${pill.value.key}`, { date: periodEnd.value }))

const paidElsewhere = computed(() => isPaidElsewhere(props.state))
const contactHref = `mailto:${SUPPORT_EMAIL}`

const priceLine = computed(() => {
  if (props.state === 'direct') {
    return periodEnd.value
      ? t('subscriptionPlanPanel.price.directUntil', { date: periodEnd.value })
      : t('subscriptionPlanPanel.price.direct')
  }
  if (props.state === 'provided') {
    return props.providerName
      ? t('subscriptionPlanPanel.price.provided', { provider: props.providerName })
      : t('subscriptionPlanPanel.price.providedByOrganization')
  }
  if (!isPaid.value) return t('subscriptionPlanPanel.free')
  const values = {
    price: formatPrice(plan.value.price_amount, plan.value.currency || 'EUR'),
    interval: billingInterval(plan.value.billing_interval, locale.value),
    date: periodEnd.value
  }
  switch (props.state) {
    case 'trial': return t('subscriptionPlanPanel.price.trial', values)
    case 'cancel-pending': return t('subscriptionPlanPanel.price.cancelPending', values)
    case 'past-due':
    case 'unpaid': return t('subscriptionPlanPanel.price.overdue', values)
    default: return t(periodEnd.value ? 'subscriptionPlanPanel.price.active' : 'subscriptionPlanPanel.price.activeNoDate', values)
  }
})
</script>

<style scoped>
.labinux-plan-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.labinux-plan-name {
  margin: 0;
  color: var(--color-text-primary);
  font-size: 1.375rem;
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
}

.labinux-plan-price {
  margin: 4px 0 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-base);
}

.labinux-plan-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.labinux-plan-actions .labinux-btn {
  text-decoration: none;
}

.labinux-plan-more {
  width: 44px;
  height: 44px;
}

.labinux-plan-provided {
  margin: 0;
  padding: 12px 14px;
  border-radius: var(--border-radius-md);
  background: var(--color-bg-secondary);
  color: var(--color-text-secondary);
  font-size: var(--font-size-control);
}
</style>
