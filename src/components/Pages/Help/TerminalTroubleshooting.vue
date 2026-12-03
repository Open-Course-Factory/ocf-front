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
    :title="t('help.terminals.troubleshooting.title')"
    :intro="t('help.terminals.troubleshooting.intro')"
    :next="[
      { route: 'terminals/getting-started', title: t('help.terminals.gettingStarted.title'), why: t('help.terminals.troubleshooting.nextSteps.gettingStarted') },
      { route: 'terminals/managing-sessions', title: t('help.terminals.managingSessions.title'), why: t('help.terminals.troubleshooting.nextSteps.managing') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.terminals.troubleshooting.cannotCreate.title') }}</h2>
      <div v-for="key in ['budget', 'locked', 'capacity', 'offline', 'persistence']" :key="key" class="step-card">
        <div class="step-number"><CircleAlert :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t(`help.terminals.troubleshooting.cannotCreate.${key}.title`) }}</h4>
          <p>{{ t(`help.terminals.troubleshooting.cannotCreate.${key}.description`) }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.troubleshooting.blackScreen.title') }}</h2>
      <p>{{ t('help.terminals.troubleshooting.blackScreen.description') }}</p>
      <div v-for="(key, index) in ['reconnect', 'blockers', 'reload', 'expired']" :key="key" class="step-card">
        <div class="step-number">{{ index + 1 }}</div>
        <div class="step-content"><p>{{ t(`help.terminals.troubleshooting.blackScreen.steps.${key}`) }}</p></div>
      </div>
    </section>

    <section v-for="key in ['keyboard', 'shell', 'stopGreyed', 'packages', 'wrongState']" :key="key" class="help-section">
      <h2>{{ t(`help.terminals.troubleshooting.${key}.title`) }}</h2>
      <p>{{ t(`help.terminals.troubleshooting.${key}.description`) }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.troubleshooting.support.title') }}</h2>
      <p>{{ t('help.terminals.troubleshooting.support.description') }}</p>
      <ul>
        <li v-for="key in ['session', 'when', 'browser']" :key="key">
          {{ t(`help.terminals.troubleshooting.support.items.${key}`) }}
        </li>
      </ul>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { CircleAlert } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>
