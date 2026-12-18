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

<!-- Adresses de facturation (board 458, under Facturation): the generic list,
     with the default address marked and the way to make another one default. -->
<script setup lang="ts">
import { ref } from 'vue';
import Entity from './Entity.vue';
import { useBillingAddressesStore } from '../../stores/billingAddresses';
import { useLoadingState } from '../../composables/useLoadingState';
import { useTranslations } from '../../composables/useTranslations';
import { extractErrorMessage } from '../../utils/formatters';

const { t } = useTranslations({
  en: {
    billingAddresses: {
      default: 'Default',
      setDefault: 'Set as default',
      updating: 'Updating…',
      updateError: 'The billing address could not be updated.',
    },
  },
  fr: {
    billingAddresses: {
      default: 'Par défaut',
      setDefault: 'Définir par défaut',
      updating: 'Mise à jour…',
      updateError: "L'adresse de facturation n'a pas pu être mise à jour.",
    },
  },
});

const entityStore = useBillingAddressesStore();
const { isLoading: isSettingDefault, withLoading } = useLoadingState();
// The failure is said on the row it happened on.
const failed = ref<{ id: string, message: string } | null>(null);

const setAsDefault = async (addressId: string) => {
    await withLoading(async () => {
        try {
            failed.value = null;
            await entityStore.setAsDefault(addressId);
        } catch (err: any) {
            failed.value = { id: addressId, message: extractErrorMessage(err, t('billingAddresses.updateError')) };
        }
    });
};
</script>

<template>
    <Entity :entity-name='"billing-addresses"' :entity-store="entityStore">
        <template #actions="{ entity }">
            <span v-if="entity.is_default" class="labinux-pill is-success" data-testid="address-default">{{ t('billingAddresses.default') }}</span>
            <button
                v-else
                type="button"
                class="labinux-btn is-small"
                data-testid="address-set-default"
                :disabled="isSettingDefault"
                @click="setAsDefault(entity.id)"
            >
                {{ isSettingDefault ? t('billingAddresses.updating') : t('billingAddresses.setDefault') }}
            </button>
            <p v-if="failed?.id === entity.id" class="labinux-field-help is-error" role="alert">{{ failed.message }}</p>
        </template>
    </Entity>
</template>
