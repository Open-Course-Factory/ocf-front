<!-- Mon abonnement without a subscription (board 458, Main "none"): the way to
     a plan. The board's "your Solo plan stopped on…" and "Reprendre le plan
     Solo" need the last canceled subscription, which ocf-core does not serve. -->
<template>
  <section class="labinux-panel labinux-no-subscription" aria-labelledby="no-subscription-title" data-testid="no-subscription">
    <div class="labinux-no-subscription-text">
      <h2 id="no-subscription-title" class="labinux-no-subscription-title">{{ t('noSubscription.title') }}</h2>
      <p class="labinux-panel-intro">{{ t('noSubscription.choose') }}</p>
    </div>
    <div class="labinux-no-subscription-actions">
      <router-link to="/account/plans" class="labinux-btn is-primary" data-testid="no-subscription-plans">
        {{ t('noSubscription.seePlans') }}
      </router-link>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useTranslations } from '../../../composables/useTranslations'

const { t } = useTranslations({
  en: {
    noSubscription: {
      title: 'You have no subscription',
      choose: 'Choose a plan to start machines.',
      seePlans: 'See the plans'
    }
  },
  fr: {
    noSubscription: {
      title: "Vous n'avez pas d'abonnement",
      choose: 'Choisissez une offre pour lancer des machines.',
      seePlans: 'Voir les offres'
    }
  }
})
</script>

<style scoped>
.labinux-no-subscription {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 24px;
  padding: 28px 24px;
}

.labinux-no-subscription-text {
  flex: 1 1 360px;
}

.labinux-no-subscription-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
}

.labinux-no-subscription .labinux-panel-intro {
  margin-top: 4px;
  font-size: var(--font-size-base);
}

.labinux-no-subscription-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.labinux-no-subscription-actions .labinux-btn {
  text-decoration: none;
}
</style>
