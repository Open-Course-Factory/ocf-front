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

<template>
  <HelpArticle
    :title="t('help.account.billing.title')"
    :intro="t('help.account.billing.intro')"
    :next="[
      { route: 'account/subscription', title: t('help.account.billing.nextSteps.subscription.title'), why: t('help.account.billing.nextSteps.subscription.description') },
      { route: 'licenses/bulk-purchase', title: t('help.account.billing.nextSteps.licenses.title'), why: t('help.account.billing.nextSteps.licenses.description') },
      { route: 'account/settings', title: t('help.account.billing.nextSteps.settings.title'), why: t('help.account.billing.nextSteps.settings.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.account.billing.whereToFind.title') }}</h2>
      <p>{{ t('help.account.billing.whereToFind.description') }}</p>
      <p>{{ t('help.account.billing.whereToFind.verified') }}</p>
      <p>{{ t('help.account.billing.whereToFind.assigned') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.billing.invoices.title') }}</h2>
      <p>{{ t('help.account.billing.invoices.description') }}</p>
      <ul>
        <li v-for="key in ['filter', 'refresh', 'details', 'download']" :key="key">
          {{ t(`help.account.billing.invoices.${key}`) }}
        </li>
      </ul>
      <HelpScreenshot name="invoices" :caption="t('help.account.billing.invoices.screenshot')" />
      <router-link v-if="!isPublic" to="/account/invoices" class="btn btn-outline">
        <Receipt :size="16" aria-hidden="true" />
        {{ t('help.account.billing.invoices.title') }}
      </router-link>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.billing.addresses.title') }}</h2>
      <p>{{ t('help.account.billing.addresses.description') }}</p>
      <ul>
        <li>{{ t('help.account.billing.addresses.fields') }}</li>
        <li>{{ t('help.account.billing.addresses.default') }}</li>
        <li>{{ t('help.account.billing.addresses.edit') }}</li>
      </ul>
      <router-link v-if="!isPublic" to="/account/billing-addresses" class="btn btn-outline">
        <MapPin :size="16" aria-hidden="true" />
        {{ t('help.account.billing.addresses.title') }}
      </router-link>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.billing.paymentMethods.title') }}</h2>
      <p>{{ t('help.account.billing.paymentMethods.description') }}</p>
      <ul>
        <li>{{ t('help.account.billing.paymentMethods.add') }}</li>
        <li>{{ t('help.account.billing.paymentMethods.default') }}</li>
      </ul>
      <router-link v-if="!isPublic" to="/account/payment-methods" class="btn btn-outline">
        <CreditCard :size="16" aria-hidden="true" />
        {{ t('help.account.billing.paymentMethods.title') }}
      </router-link>
    </section>

    <section class="help-section info">
      <h2>{{ t('help.account.billing.portal.title') }}</h2>
      <p>{{ t('help.account.billing.portal.description') }}</p>
      <ul>
        <li>{{ t('help.account.billing.portal.card') }}</li>
        <li>{{ t('help.account.billing.portal.history') }}</li>
        <li>{{ t('help.account.billing.portal.invoices') }}</li>
      </ul>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HelpScreenshot from './HelpScreenshot.vue'
import { CreditCard, MapPin, Receipt } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic } = useHelpAudience()
</script>
