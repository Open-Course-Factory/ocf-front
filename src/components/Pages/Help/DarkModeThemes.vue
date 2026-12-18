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
    :title="t('help.account.themes.title')"
    :intro="t('help.account.themes.intro')"
    :next="[
      { route: 'account/settings', title: t('help.account.themes.nextSteps.settings.title'), why: t('help.account.themes.nextSteps.settings.description') },
      { route: 'terminals/getting-started', title: t('help.account.themes.nextSteps.gettingStarted.title'), why: t('help.account.themes.nextSteps.gettingStarted.description') },
      { route: 'account/subscription', title: t('help.account.themes.nextSteps.subscription.title'), why: t('help.account.themes.nextSteps.subscription.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.account.themes.selection.title') }}</h2>
      <div class="ocf-help-cards">
        <div v-for="(icon, mode) in modeIcons" :key="mode" class="ocf-help-card">
          <component :is="icon" :size="20" aria-hidden="true" />
          <h4>{{ t(`help.account.themes.selection.${mode}.title`) }}</h4>
          <p>{{ t(`help.account.themes.selection.${mode}.description`) }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.themes.whereToChange.title') }}</h2>
      <p>{{ t('help.account.themes.whereToChange.description') }}</p>
      <p>{{ t('help.account.themes.whereToChange.compact') }}</p>
      <HelpScreenshot name="settings-ui" :caption="t('help.account.themes.whereToChange.screenshot')" />
      <router-link v-if="!isPublic" to="/account/preferences" class="btn btn-primary">
        <Palette :size="16" aria-hidden="true" />
        {{ t('help.account.settings.ui.title') }}
      </router-link>
      <router-link :to="`${helpRoot}/account/settings`" class="btn btn-outline">
        <Book :size="16" aria-hidden="true" />
        {{ t('help.account.themes.whereToChange.button') }}
      </router-link>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HelpScreenshot from './HelpScreenshot.vue'
import { Book, Moon, Palette, Sun, SunMoon } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic, helpRoot } = useHelpAudience()

const modeIcons = { light: Sun, dark: Moon, auto: SunMoon }
</script>
