<!-- The return from Stripe Checkout (board 458, Checkout): one card for a
     payment that is being activated, activated, slow to activate, or canceled.
     An ordinary page of the application: the buyer is signed in and goes on
     from here. -->
<template>
  <PageFrame>
    <section class="labinux-panel labinux-checkout-card" aria-labelledby="checkout-title" :data-state="state" data-testid="checkout-return">
      <div class="labinux-checkout-icon" :class="`is-${state}`" aria-hidden="true">
        <Loader2 v-if="state === 'activating' || state === 'slow'" :size="24" class="ocf-spin" />
        <Check v-else-if="state === 'activated'" :size="24" :stroke-width="2.25" />
        <X v-else :size="24" />
      </div>
      <div>
        <h1 id="checkout-title" class="labinux-checkout-title">{{ title }}</h1>
        <p class="labinux-checkout-text">{{ t(`checkoutReturn.${state}.text`) }}</p>
      </div>

      <template v-if="state === 'activated'">
        <dl v-if="planDetails" class="labinux-facts labinux-checkout-facts" data-test="subscription-details">
          <div><dt>{{ t('checkoutReturn.plan') }}</dt><dd>{{ planDetails.name }}</dd></div>
          <div v-if="planDetails.amount">
            <dt>{{ t('checkoutReturn.amount') }}</dt>
            <dd>{{ t('checkoutReturn.amountValue', { price: formatPrice(planDetails.amount, planDetails.currency), interval: formatBillingInterval(planDetails.interval) }) }}</dd>
          </div>
          <div v-if="planDetails.periodEnd"><dt>{{ t('checkoutReturn.nextPayment') }}</dt><dd>{{ formatDate(planDetails.periodEnd) }}</dd></div>
          <div><dt>{{ t('checkoutReturn.invoice') }}</dt><dd><router-link to="/account/invoices" data-test="invoice-link">{{ t('checkoutReturn.seeInvoice') }}</router-link></dd></div>
        </dl>
        <!-- The one next step follows the plan just bought: a plan that allows
             teaching leads to the organization its classes will live in; any
             other plan leads to a machine. -->
        <div class="labinux-checkout-next" data-test="next-step">
          <p>{{ t(`checkoutReturn.next.${nextStep.key}`) }}</p>
          <router-link :to="nextStep.to" class="labinux-btn is-primary" data-test="primary-next-step">{{ t(`checkoutReturn.next.${nextStep.key}Cta`) }}</router-link>
        </div>
      </template>

      <div class="labinux-checkout-links">
        <button v-if="state === 'canceled'" type="button" class="labinux-btn is-primary" data-testid="checkout-retry" @click="backToPlans">{{ t('checkoutReturn.backToPlans') }}</button>
        <button v-if="state === 'slow'" type="button" class="labinux-btn" data-testid="checkout-recheck" @click="pollForSubscription">{{ t('checkoutReturn.checkAgain') }}</button>
        <router-link to="/account/subscription" class="labinux-checkout-link" data-testid="checkout-subscription">{{ t('checkoutReturn.mySubscription') }}</router-link>
        <a :href="`mailto:${SUPPORT_EMAIL}`" class="labinux-checkout-link">{{ t('checkoutReturn.support') }}</a>
      </div>
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Check, Loader2, X } from 'lucide-vue-next'
import PageFrame from '../Common/PageFrame.vue'
import { useFormatters } from '../../composables/useFormatters'
import { usePlanFormatters } from '../../composables/usePlanFormatters'
import { useSubscriptionsStore } from '../../stores/subscriptions'
import { usePermissionsStore } from '../../stores/permissions'
import { useClassroomEntitlement } from '../../composables/useClassroomEntitlement'
import { useTranslations } from '../../composables/useTranslations'
import { SUPPORT_EMAIL } from '../../config/contact'

const { t } = useTranslations({
  en: {
    checkoutReturn: {
      activating: { title: 'Payment received', text: 'We are activating your plan. It usually takes less than a minute.' },
      activated: { title: 'Your {plan} plan is active', text: 'Thank you. Your plan is ready to use right now.' },
      slow: { title: 'Payment received, activation under way', text: 'Stripe has received your payment, but activation takes longer than usual. You have nothing to redo: your plan will appear in My subscription within a few minutes.' },
      canceled: { title: 'Payment canceled', text: 'You paid nothing and your plan has not changed. You can start again whenever you like.' },
      plan: 'Plan',
      amount: 'Amount',
      amountValue: '{price} incl. VAT per {interval}',
      nextPayment: 'Next payment',
      invoice: 'Invoice',
      seeInvoice: 'See the invoices',
      next: {
        organization: 'Next step: create your organization to open your classes in it',
        organizationCta: 'Create the organization',
        terminal: 'Next step: start your first machine',
        terminalCta: 'Start a machine'
      },
      backToPlans: 'Back to the plans',
      checkAgain: 'Check again',
      mySubscription: 'My subscription',
      support: 'Write to support'
    }
  },
  fr: {
    checkoutReturn: {
      activating: { title: 'Paiement reçu', text: "Nous activons votre offre. Cela prend en général moins d'une minute." },
      activated: { title: 'Votre offre {plan} est active', text: 'Merci. Vous pouvez vous en servir dès maintenant.' },
      slow: { title: 'Paiement reçu, activation en cours', text: "Stripe a bien reçu votre paiement, mais l'activation prend plus longtemps que d'habitude. Vous n'avez rien à refaire : votre offre apparaîtra dans Mon abonnement d'ici quelques minutes." },
      canceled: { title: 'Paiement annulé', text: "Vous n'avez rien payé et votre offre n'a pas changé. Vous pouvez reprendre quand vous voulez." },
      plan: 'Offre',
      amount: 'Montant',
      amountValue: '{price} TTC par {interval}',
      nextPayment: 'Prochain prélèvement',
      invoice: 'Facture',
      seeInvoice: 'Voir les factures',
      next: {
        organization: 'Prochaine étape : créez votre organisation pour y ouvrir vos classes',
        organizationCta: "Créer l'organisation",
        terminal: 'Prochaine étape : lancez votre première machine',
        terminalCta: 'Lancer une machine'
      },
      backToPlans: 'Revenir aux offres',
      checkAgain: 'Vérifier à nouveau',
      mySubscription: 'Mon abonnement',
      support: 'Écrire au support'
    }
  }
})

const route = useRoute()
const router = useRouter()
const subscriptionsStore = useSubscriptionsStore()
const { planAllowsClassrooms } = useClassroomEntitlement()
const { formatDate, formatPrice } = useFormatters()
const { formatBillingInterval } = usePlanFormatters()

const subscriptionDetails = ref<any>(null)
// 'activating' while the Stripe webhook syncs the subscription, 'activated'
// once it lands, 'slow' if the poll budget drains first: the payment is in and
// activation trails, never an error.
const progress = ref<'activating' | 'activated' | 'slow'>('activating')
const state = computed(() => route.params.result === 'canceled' ? 'canceled' : progress.value)

const planDetails = computed(() => {
  const sub = subscriptionDetails.value
  if (!sub) return null
  const plan = sub.subscription_plan || {}
  return {
    name: plan.name || sub.plan_name || '',
    amount: plan.price_amount ?? null,
    currency: plan.currency || 'EUR',
    interval: plan.billing_interval || '',
    periodEnd: sub.current_period_end,
  }
})

const title = computed(() => t(`checkoutReturn.${state.value}.title`, { plan: planDetails.value?.name ?? '' }))

// The backend's verdict on the plan just bought (can_create_organization,
// refreshed after activation), never the plan's feature list. Only an explicit
// "yes" leads to an organization; every plan covers a machine.
const nextStep = computed(() => planAllowsClassrooms.value === true
  ? { key: 'organization', to: '/organizations?create=1' }
  : { key: 'terminal', to: '/my-machines' })

// The plan bought is on the success URL (?planId): a new buyer already holds the
// free plan, which must not read as the purchase. Without it, any plan will do.
function isPlanBought(sub: any): boolean {
  const planId = route.query.planId
  if (!sub?.subscription_plan?.name) return false
  return !planId || (sub.subscription_plan_id ?? sub.subscription_plan?.id) === planId
}

async function pollForSubscription() {
  progress.value = 'activating'
  const maxAttempts = 10
  const delayMs = 1000
  try {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      await subscriptionsStore.getCurrentSubscription()
      if (isPlanBought(subscriptionsStore.currentSubscription)) {
        subscriptionDetails.value = subscriptionsStore.currentSubscription
        progress.value = 'activated'
        // The page booted before the webhook landed: the navigation and the
        // verdict the next step reads still hold the pre-purchase answer.
        await usePermissionsStore().refreshEntitlements()
        return
      }
      if (attempt < maxAttempts) await new Promise(resolve => setTimeout(resolve, delayMs))
    }
    progress.value = 'slow'
  } catch (error) {
    console.error('Error loading the subscription:', error)
    progress.value = 'slow'
  }
}

// The cancel URL carries the plan picked (?planId=…): the plans page opens it again.
function backToPlans() {
  const planId = route.query.planId
  router.push(planId ? { name: 'AccountPlans', query: { planId: String(planId) } } : { name: 'AccountPlans' })
}

onMounted(() => {
  if (route.params.result !== 'canceled') pollForSubscription()
})
</script>

<style scoped>
.labinux-checkout-card {
  width: 100%;
  max-width: 560px;
  box-sizing: border-box;
  margin: 40px auto 0;
  padding: 32px;
  gap: 18px;
  border-radius: var(--border-radius-xl);
}

.labinux-checkout-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
}

.labinux-checkout-icon.is-activating {
  background: var(--color-primary-bg);
  color: var(--color-link);
}

.labinux-checkout-icon.is-activated {
  background: var(--color-success-bg);
  color: var(--color-success-text);
}

.labinux-checkout-icon.is-slow {
  background: var(--color-warning-bg);
  color: var(--color-warning-text);
}

.labinux-checkout-icon.is-canceled {
  background: var(--color-bg-tertiary);
  color: var(--color-text-muted);
}

.labinux-checkout-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: 1.5rem;
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
}

.labinux-checkout-text {
  margin: 6px 0 0;
  color: var(--color-text-secondary);
}

.labinux-checkout-facts {
  padding: 16px;
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-secondary);
}

.labinux-checkout-next {
  padding: 16px;
  border: var(--border-width-thin) solid color-mix(in srgb, var(--color-primary) 30%, var(--color-bg-primary));
  border-radius: var(--border-radius-lg);
  background: var(--color-primary-bg);
}

.labinux-checkout-next p {
  margin: 0 0 10px;
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-checkout-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
}

.labinux-checkout-links .labinux-btn,
.labinux-checkout-next .labinux-btn {
  text-decoration: none;
}

.labinux-checkout-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--color-link);
}
</style>
