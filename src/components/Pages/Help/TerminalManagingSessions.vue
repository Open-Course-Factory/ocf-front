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
    :title="t('help.terminals.managingSessions.title')"
    :intro="t('help.terminals.managingSessions.intro')"
    :next="[
      { route: 'terminals/getting-started', title: t('help.terminals.gettingStarted.title'), why: t('help.terminals.managingSessions.nextSteps.gettingStarted') },
      { route: 'terminals/troubleshooting', title: t('help.terminals.troubleshooting.title'), why: t('help.terminals.managingSessions.nextSteps.troubleshooting') },
      { route: 'labs/getting-started', title: t('help.scenarios.gettingStarted.title'), why: t('help.terminals.managingSessions.nextSteps.scenarios') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.terminals.managingSessions.list.title') }}</h2>
      <p>{{ t('help.terminals.managingSessions.list.description') }}</p>
      <router-link v-if="!isPublic" to="/terminal-sessions" class="btn btn-primary">
        <List :size="16" aria-hidden="true" />
        {{ t('help.terminals.managingSessions.list.title') }}
      </router-link>
      <HelpScreenshot name="terminal-sessions" :caption="t('help.terminals.managingSessions.list.shot')" />
      <ul>
        <li v-for="key in ['sync', 'newSession', 'hide', 'classView']" :key="key">
          {{ t(`help.terminals.managingSessions.list.${key}`) }}
        </li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.managingSessions.card.title') }}</h2>
      <p>{{ t('help.terminals.managingSessions.card.description') }}</p>
      <ul>
        <li v-for="key in ['name', 'meta', 'state']" :key="key">
          {{ t(`help.terminals.managingSessions.card.${key}`) }}
        </li>
      </ul>
      <h4>{{ t('help.terminals.managingSessions.card.actions.title') }}</h4>
      <ul>
        <li v-for="key in ['open', 'popup', 'resume', 'stop', 'destroy', 'more']" :key="key">
          {{ t(`help.terminals.managingSessions.card.actions.${key}`) }}
        </li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.managingSessions.lifecycle.title') }}</h2>
      <p>{{ t('help.terminals.managingSessions.lifecycle.description') }}</p>
      <div class="step-card">
        <div class="step-number"><Zap :size="20" aria-hidden="true" /></div>
        <div class="step-content"><p>{{ t('help.terminals.managingSessions.lifecycle.ephemeral') }}</p></div>
      </div>
      <div class="step-card">
        <div class="step-number"><Save :size="20" aria-hidden="true" /></div>
        <div class="step-content"><p>{{ t('help.terminals.managingSessions.lifecycle.persistent') }}</p></div>
      </div>
      <p>{{ t('help.terminals.managingSessions.lifecycle.expired') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.managingSessions.usage.title') }}</h2>
      <p>{{ t('help.terminals.managingSessions.usage.description') }}</p>
      <ul>
        <li v-for="key in ['plan', 'capacity', 'remaining', 'bars']" :key="key">
          {{ t(`help.terminals.managingSessions.usage.${key}`) }}
        </li>
      </ul>
      <p>{{ t('help.terminals.managingSessions.usage.composer') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.managingSessions.history.title') }}</h2>
      <p>{{ t('help.terminals.managingSessions.history.description') }}</p>
      <ul>
        <li v-for="key in ['filter', 'export', 'delete']" :key="key">
          {{ t(`help.terminals.managingSessions.history.${key}`) }}
        </li>
      </ul>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HelpScreenshot from './HelpScreenshot.vue'
import { List, Save, Zap } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic } = useHelpAudience()
</script>
