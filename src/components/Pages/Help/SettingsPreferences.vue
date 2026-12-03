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
    :title="t('help.account.settings.title')"
    :intro="t('help.account.settings.intro')"
    :next="[
      { route: 'account/themes', title: t('help.account.settings.nextSteps.themes.title'), why: t('help.account.settings.nextSteps.themes.description') },
      { route: 'terminals/ssh-keys', title: t('help.account.settings.nextSteps.sshKeys.title'), why: t('help.account.settings.nextSteps.sshKeys.description') },
      { route: 'account/roles-and-permissions', title: t('help.account.settings.nextSteps.roles.title'), why: t('help.account.settings.nextSteps.roles.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.account.settings.overview.title') }}</h2>
      <p>{{ t('help.account.settings.overview.description') }}</p>
      <p>{{ t('help.account.settings.overview.autosave') }}</p>
      <router-link v-if="!isPublic" to="/settings/navigation" class="btn btn-primary">
        <Settings :size="16" aria-hidden="true" />
        {{ t('help.account.settings.title') }}
      </router-link>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.settings.navigation.title') }}</h2>
      <p>{{ t('help.account.settings.navigation.description') }}</p>
      <div class="step-card">
        <div class="step-number"><House :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t('help.account.settings.navigation.defaultPage.title') }}</h4>
          <p>{{ t('help.account.settings.navigation.defaultPage.description') }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.settings.localization.title') }}</h2>
      <p>{{ t('help.account.settings.localization.description') }}</p>
      <div v-for="key in ['language', 'timezone']" :key="key" class="step-card">
        <div class="step-number"><component :is="key === 'language' ? Languages : Clock" :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t(`help.account.settings.localization.${key}.title`) }}</h4>
          <p>{{ t(`help.account.settings.localization.${key}.description`) }}</p>
        </div>
      </div>
      <HelpScreenshot name="settings-localization" :caption="t('help.account.settings.localization.screenshot')" />
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.settings.ui.title') }}</h2>
      <p>{{ t('help.account.settings.ui.description') }}</p>
      <div v-for="key in ['theme', 'compact']" :key="key" class="step-card">
        <div class="step-number"><component :is="key === 'theme' ? SunMoon : Minimize2" :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t(`help.account.settings.ui.${key}.title`) }}</h4>
          <p>{{ t(`help.account.settings.ui.${key}.description`) }}</p>
        </div>
      </div>
      <HelpScreenshot name="settings-ui" :caption="t('help.account.settings.ui.screenshot')" />
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.settings.notifications.title') }}</h2>
      <p>{{ t('help.account.settings.notifications.description') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.settings.security.title') }}</h2>
      <p>{{ t('help.account.settings.security.description') }}</p>
      <div class="step-card">
        <div class="step-number"><KeyRound :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t('help.account.settings.security.password.title') }}</h4>
          <p>{{ t('help.account.settings.security.password.description') }}</p>
        </div>
      </div>
      <div class="step-card ocf-help-danger">
        <div class="step-number"><TriangleAlert :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t('help.account.settings.security.deleteAccount.title') }}</h4>
          <p>{{ t('help.account.settings.security.deleteAccount.description') }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.settings.sshKeys.title') }}</h2>
      <p>{{ t('help.account.settings.sshKeys.description') }}</p>
      <p>{{ t('help.account.settings.sshKeys.linkText') }}</p>
      <router-link :to="`${helpRoot}/terminals/ssh-keys`" class="btn btn-outline">
        <KeyRound :size="16" aria-hidden="true" />
        {{ t('help.account.settings.sshKeys.button') }}
      </router-link>
    </section>

    <section class="help-section info">
      <h2>{{ t('help.account.settings.version.title') }}</h2>
      <p>{{ t('help.account.settings.version.description') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HelpScreenshot from './HelpScreenshot.vue'
import { Clock, House, KeyRound, Languages, Minimize2, Settings, SunMoon, TriangleAlert } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic, helpRoot } = useHelpAudience()
</script>
