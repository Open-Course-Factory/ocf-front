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
    :title="t('help.account.subscription.title')"
    :intro="t('help.account.subscription.intro')"
    :next="[
      { route: 'account/billing', title: t('help.account.subscription.nextSteps.billing.title'), why: t('help.account.subscription.nextSteps.billing.description') },
      { route: 'organizations/overview', title: t('help.account.subscription.nextSteps.organizations.title'), why: t('help.account.subscription.nextSteps.organizations.description') },
      { route: 'terminals/getting-started', title: t('help.account.subscription.nextSteps.terminals.title'), why: t('help.account.subscription.nextSteps.terminals.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.account.subscription.catalogue.title') }}</h2>
      <p>{{ t('help.account.subscription.catalogue.description') }}</p>

      <div class="ocf-help-cards">
        <div v-for="plan in plans" :key="plan" class="ocf-help-card">
          <h4>{{ t(`help.account.subscription.catalogue.${plan}.title`) }}</h4>
          <div class="ocf-help-card-meta">{{ t(`help.account.subscription.catalogue.${plan}.price`) }}</div>
          <p>{{ t(`help.account.subscription.catalogue.${plan}.description`) }}</p>
        </div>
      </div>

      <p>{{ t('help.account.subscription.catalogue.ttc') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.subscription.whereToFind.title') }}</h2>
      <p>{{ t('help.account.subscription.whereToFind.description') }}</p>
      <ul>
        <li>{{ t('help.account.subscription.whereToFind.dashboard') }}</li>
        <li>{{ t('help.account.subscription.whereToFind.plans') }}</li>
        <li>{{ t('help.account.subscription.whereToFind.licenses') }}</li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.subscription.subscribe.title') }}</h2>
      <p>{{ t('help.account.subscription.subscribe.description') }}</p>
      <HelpScreenshot name="subscription-plans" :caption="t('help.account.subscription.catalogue.screenshot')" />

      <div class="step-card">
        <div class="step-number">1</div>
        <div class="step-content">
          <h4>{{ t('help.account.subscription.subscribe.free.title') }}</h4>
          <p>{{ t('help.account.subscription.subscribe.free.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">2</div>
        <div class="step-content">
          <h4>{{ t('help.account.subscription.subscribe.paid.title') }}</h4>
          <p>{{ t('help.account.subscription.subscribe.paid.description') }}</p>
          <p>{{ t('help.account.subscription.subscribe.emailVerified') }}</p>
          <router-link v-if="!isPublic" to="/subscription-plans" class="btn btn-primary">
            <Tags :size="16" aria-hidden="true" />
            {{ t('navigation.availablePlans') }}
          </router-link>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.subscription.changePlan.title') }}</h2>
      <p>{{ t('help.account.subscription.changePlan.description') }}</p>
      <div v-for="kind in ['upgrade', 'fromFree', 'toFree']" :key="kind" class="step-card">
        <div class="step-number"><ArrowRight :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t(`help.account.subscription.changePlan.${kind}.title`) }}</h4>
          <p>{{ t(`help.account.subscription.changePlan.${kind}.description`) }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.subscription.dashboard.title') }}</h2>
      <p>{{ t('help.account.subscription.dashboard.description') }}</p>
      <ul>
        <li v-for="key in ['plan', 'source', 'priority', 'features', 'billing', 'actions']" :key="key">
          {{ t(`help.account.subscription.dashboard.${key}`) }}
        </li>
      </ul>
      <HelpScreenshot name="subscription-dashboard" :caption="t('help.account.subscription.dashboard.screenshot')" />
      <router-link v-if="!isPublic" to="/subscription-dashboard" class="btn btn-outline">
        <Gauge :size="16" aria-hidden="true" />
        {{ t('navigation.mySubscription') }}
      </router-link>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.subscription.usage.title') }}</h2>
      <p>{{ t('help.account.subscription.usage.description') }}</p>
      <ul>
        <li v-for="key in ['plan', 'capacity', 'bars', 'sessions', 'refresh']" :key="key">
          {{ t(`help.account.subscription.usage.${key}`) }}
        </li>
      </ul>
      <p>{{ t('help.account.subscription.usage.orgPanel') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.subscription.sources.title') }}</h2>
      <p>{{ t('help.account.subscription.sources.description') }}</p>
      <div class="ocf-help-cards">
        <div v-for="(icon, source) in sourceIcons" :key="source" class="ocf-help-card">
          <component :is="icon" :size="20" aria-hidden="true" />
          <h4>{{ t(`help.account.subscription.sources.${source}.title`) }}</h4>
          <p>{{ t(`help.account.subscription.sources.${source}.description`) }}</p>
        </div>
      </div>
      <p>{{ t('help.account.subscription.sources.assignedNote') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.subscription.cancel.title') }}</h2>
      <p>{{ t('help.account.subscription.cancel.description') }}</p>
      <ul>
        <li>{{ t('help.account.subscription.cancel.atPeriodEnd') }}</li>
        <li>{{ t('help.account.subscription.cancel.immediately') }}</li>
      </ul>
      <p>{{ t('help.account.subscription.cancel.reactivate') }}</p>
      <p>{{ t('help.account.subscription.cancel.portal') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HelpScreenshot from './HelpScreenshot.vue'
import { ArrowRight, Building2, Gauge, Tags, User, Users } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic } = useHelpAudience()

const plans = ['discovery', 'solo', 'trainer', 'school']
const sourceIcons = {
  personal: User,
  organization: Building2,
  assigned: Users
}
</script>
