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

<!-- Moyens de paiement (board 458, under Facturation): the generic list, with
     the default card and expiring cards marked. Cards are added in Stripe's
     customer portal: Labinux never sees the card number. -->
<script setup lang="ts">
import { onMounted } from 'vue';
import Entity from './Entity.vue';
import { usePaymentMethodsStore } from '../../stores/paymentMethods';
import { useSubscriptionsStore } from '../../stores/subscriptions';
import { useLoadingState } from '../../composables/useLoadingState';
import { useNotification } from '../../composables/useNotification';
import { extractErrorMessage } from '../../utils/formatters';
import { useTranslations } from '../../composables/useTranslations';

const { t } = useTranslations({
  en: {
    paymentMethods: {
      expiringSoon: 'Expires soon',
      addCard: 'Add a card',
      default: 'Default',
      inactive: 'Inactive',
      setDefault: 'Set as default',
      loadError: 'Your payment methods could not be loaded.',
      updateError: 'The payment method could not be updated.',
      portalError: 'The payment page could not be opened.'
    }
  },
  fr: {
    paymentMethods: {
      expiringSoon: 'Expire bientôt',
      addCard: 'Ajouter une carte',
      default: 'Par défaut',
      inactive: 'Inactive',
      setDefault: 'Définir par défaut',
      loadError: "Vos moyens de paiement n'ont pas pu être chargés.",
      updateError: "Le moyen de paiement n'a pas pu être mis à jour.",
      portalError: "La page de paiement n'a pas pu s'ouvrir."
    }
  }
});

const entityStore = usePaymentMethodsStore();
const subscriptionsStore = useSubscriptionsStore();
const { isLoading: isSettingDefault, withLoading } = useLoadingState();
const { showError } = useNotification();

// Stripe holds the cards: bring the list up to date before showing it.
onMounted(async () => {
    try {
        await entityStore.syncAndLoadPaymentMethods();
    } catch (err) {
        showError(extractErrorMessage(err, t('paymentMethods.loadError')));
    }
});

const setAsDefault = async (paymentMethodId: string) => {
    await withLoading(async () => {
        try {
            await entityStore.setAsDefault(paymentMethodId);
        } catch (err) {
            showError(extractErrorMessage(err, t('paymentMethods.updateError')));
        }
    });
};

// A card is added in Stripe's portal; coming back reloads the page, which syncs the list.
const addPaymentMethod = async () => {
    try {
        await subscriptionsStore.createPortalSession(`${window.location.origin}/account/payment-methods`);
    } catch (err) {
        showError(extractErrorMessage(err, t('paymentMethods.portalError')));
    }
};
</script>

<template>
    <Entity :entity-name='"payment-methods"' :entity-store="entityStore">
        <template #toolbar-extra>
            <button type="button" class="labinux-btn is-primary" data-testid="payment-method-add" @click="addPaymentMethod">
                {{ t('paymentMethods.addCard') }}
            </button>
        </template>
        <template #card="{ entity }">
            <strong class="labinux-lead-name" data-testid="entity-title">{{ entityStore.formatPaymentMethod(entity) }}</strong>
        </template>
        <template #actions="{ entity }">
            <span v-if="entityStore.isExpiringSoon(entity)" class="labinux-pill is-warning">{{ t('paymentMethods.expiringSoon') }}</span>
            <span v-if="!entity.is_active" class="labinux-pill is-tag">{{ t('paymentMethods.inactive') }}</span>
            <span v-if="entity.is_default" class="labinux-pill is-success">{{ t('paymentMethods.default') }}</span>
            <button
                v-else-if="entity.is_active"
                type="button"
                class="labinux-btn is-small"
                :disabled="isSettingDefault"
                @click="setAsDefault(entity.id)"
            >
                {{ t('paymentMethods.setDefault') }}
            </button>
        </template>
    </Entity>
</template>
