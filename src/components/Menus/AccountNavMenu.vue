<!-- The "Mon compte" menu: it takes the side menu's place on every account page,
     as the administration's does (Layout.vue picks it from meta.isSettings). -->
<template>
  <NavMenuShell
    :isMenuCollapsed="isMenuCollapsed"
    :headerTitle="t('accountNav.back')"
    :showHeader="true"
    @back="goBackFromSettings"
  >
    <p v-if="!isMenuCollapsed" class="labinux-account-nav-title" data-testid="account-nav-title">{{ t('accountNav.title') }}</p>
    <template v-for="group in groups" :key="group.key">
      <p v-if="!isMenuCollapsed" class="labinux-account-nav-group" data-testid="account-nav-group">{{ group.label }}</p>
      <ul>
        <NavMenuItem
          v-for="item in group.items"
          :key="item.route"
          :to="item.route"
          :label="item.label"
          :icon="item.icon"
          :tooltip="isMenuCollapsed ? item.label : ''"
        />
      </ul>
    </template>
  </NavMenuShell>
</template>

<script setup lang="ts">
import { CreditCard, Gauge, KeyRound, MapPin, Receipt, Shield, SlidersHorizontal, Tags, Users } from 'lucide-vue-next'
import { computed } from 'vue'
import NavMenuShell from './NavMenuShell.vue'
import NavMenuItem from './NavMenuItem.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useSettingsNavigation } from '../../composables/useSettingsNavigation'
import { useSeatPurchaseEligibility } from '../../composables/useSeatPurchaseEligibility'

defineProps<{ isMenuCollapsed?: boolean }>()

const { t } = useTranslations({
  en: {
    accountNav: {
      back: 'Back to the application',
      title: 'My account',
      groups: { subscription: 'Subscription', billing: 'Billing', profile: 'Profile' },
      items: {
        subscription: 'My subscription',
        plans: 'Plans',
        places: 'Places for your learners',
        paymentMethods: 'Payment methods',
        billingAddresses: 'Billing addresses',
        invoices: 'Invoices',
        preferences: 'Preferences',
        security: 'Security',
        keys: 'Access keys'
      }
    }
  },
  fr: {
    accountNav: {
      back: "Retour à l'application",
      title: 'Mon compte',
      groups: { subscription: 'Abonnement', billing: 'Facturation', profile: 'Profil' },
      items: {
        subscription: 'Mon abonnement',
        plans: 'Plans',
        places: 'Places pour vos apprenants',
        paymentMethods: 'Moyens de paiement',
        billingAddresses: 'Adresses de facturation',
        invoices: 'Factures',
        preferences: 'Préférences',
        security: 'Sécurité',
        keys: "Clés d'accès"
      }
    }
  }
})

const { goBackFromSettings } = useSettingsNavigation()
const { canBuyPlaces } = useSeatPurchaseEligibility()

const groups = computed(() => [
  {
    key: 'subscription',
    label: t('accountNav.groups.subscription'),
    items: [
      { route: '/account/subscription', label: t('accountNav.items.subscription'), icon: Gauge },
      { route: '/account/plans', label: t('accountNav.items.plans'), icon: Tags },
      ...(canBuyPlaces.value ? [{ route: '/account/places', label: t('accountNav.items.places'), icon: Users }] : [])
    ]
  },
  {
    key: 'billing',
    label: t('accountNav.groups.billing'),
    items: [
      { route: '/account/payment-methods', label: t('accountNav.items.paymentMethods'), icon: CreditCard },
      { route: '/account/billing-addresses', label: t('accountNav.items.billingAddresses'), icon: MapPin },
      { route: '/account/invoices', label: t('accountNav.items.invoices'), icon: Receipt }
    ]
  },
  {
    key: 'profile',
    label: t('accountNav.groups.profile'),
    items: [
      { route: '/account/preferences', label: t('accountNav.items.preferences'), icon: SlidersHorizontal },
      { route: '/account/security', label: t('accountNav.items.security'), icon: Shield },
      { route: '/account/keys', label: t('accountNav.items.keys'), icon: KeyRound }
    ]
  }
])
</script>

<style scoped>
.labinux-account-nav-title {
  margin: 8px 12px 4px;
  color: var(--color-text-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

.labinux-account-nav-group {
  margin: 12px 12px 2px;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
</style>
