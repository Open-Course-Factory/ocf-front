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
    :title="t('help.organizations.overview.title')"
    :intro="t('help.organizations.overview.intro')"
    :next="[
      { route: 'classes/overview', title: t('help.organizations.overview.nextSteps.classes.title'), why: t('help.organizations.overview.nextSteps.classes.description') },
      { route: 'organizations/bulk-import', title: t('help.organizations.overview.nextSteps.bulkImport.title'), why: t('help.organizations.overview.nextSteps.bulkImport.description') },
      { route: 'account/roles-and-permissions', title: t('help.organizations.overview.nextSteps.roles.title'), why: t('help.organizations.overview.nextSteps.roles.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.organizations.overview.types.title') }}</h2>
      <p>{{ t('help.organizations.overview.types.description') }}</p>
      <div class="ocf-help-cards">
        <div class="ocf-help-card">
          <User :size="16" aria-hidden="true" />
          <h4>{{ t('help.organizations.overview.types.personal.title') }}</h4>
          <p>{{ t('help.organizations.overview.types.personal.description') }}</p>
        </div>
        <div class="ocf-help-card">
          <Building2 :size="16" aria-hidden="true" />
          <h4>{{ t('help.organizations.overview.types.team.title') }}</h4>
          <p>{{ t('help.organizations.overview.types.team.description') }}</p>
        </div>
      </div>
      <HelpScreenshot name="organizations" :caption="t('help.organizations.overview.types.caption')" />
    </section>

    <section class="help-section info">
      <h2>{{ t('help.organizations.overview.switcher.title') }}</h2>
      <p>{{ t('help.organizations.overview.switcher.description') }}</p>
      <p>{{ t('help.organizations.overview.switcher.how') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.organizations.overview.creating.title') }}</h2>
      <p>{{ t('help.organizations.overview.creating.description') }}</p>
      <div class="step-card">
        <div class="step-number">1</div>
        <div class="step-content">
          <h4>{{ t('help.organizations.overview.creating.step1.title') }}</h4>
          <p>{{ t('help.organizations.overview.creating.step1.description') }}</p>
          <router-link v-if="!isPublic" to="/organizations" class="btn btn-outline">
            <Building2 :size="16" aria-hidden="true" />
            {{ t('help.organizations.overview.creating.button') }}
          </router-link>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">2</div>
        <div class="step-content">
          <h4>{{ t('help.organizations.overview.creating.step2.title') }}</h4>
          <p>{{ t('help.organizations.overview.creating.step2.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">3</div>
        <div class="step-content">
          <h4>{{ t('help.organizations.overview.creating.step3.title') }}</h4>
          <p>{{ t('help.organizations.overview.creating.step3.description') }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.organizations.overview.page.title') }}</h2>
      <p>{{ t('help.organizations.overview.page.description') }}</p>
      <HelpScreenshot name="organization-detail" :caption="t('help.organizations.overview.page.caption')" />
      <ul>
        <li v-html="t('help.organizations.overview.page.overview')"></li>
        <li v-html="t('help.organizations.overview.page.members')"></li>
        <li v-html="t('help.organizations.overview.page.classes')"></li>
        <li v-html="t('help.organizations.overview.page.scenarios')"></li>
        <li v-html="t('help.organizations.overview.page.proofs')"></li>
        <li v-html="t('help.organizations.overview.page.plan')"></li>
        <li v-html="t('help.organizations.overview.page.settings')"></li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.organizations.overview.members.title') }}</h2>
      <p>{{ t('help.organizations.overview.members.description') }}</p>
      <ul>
        <li v-html="t('help.organizations.overview.members.member')"></li>
        <li v-html="t('help.organizations.overview.members.teacher')"></li>
        <li v-html="t('help.organizations.overview.members.manager')"></li>
        <li v-html="t('help.organizations.overview.members.owner')"></li>
      </ul>
      <p>{{ t('help.organizations.overview.members.actions') }}</p>
      <p>{{ t('help.organizations.overview.members.import') }}</p>
      <p>{{ t('help.organizations.overview.members.offboarding') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.organizations.overview.plans.title') }}</h2>
      <p>{{ t('help.organizations.overview.plans.intro') }}</p>
      <p v-html="t('help.organizations.overview.plans.owner')"></p>
      <p v-html="t('help.organizations.overview.plans.direct')"></p>
      <p>{{ t('help.organizations.overview.plans.roles') }}</p>
      <p>{{ t('help.organizations.overview.plans.seats') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HelpScreenshot from './HelpScreenshot.vue'
import { Building2, User } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic } = useHelpAudience()
</script>
