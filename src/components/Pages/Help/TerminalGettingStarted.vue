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
    :title="t('help.terminals.gettingStarted.title')"
    :intro="t('help.terminals.gettingStarted.intro')"
    :next="[
      { route: 'terminals/managing-sessions', title: t('help.terminals.managingSessions.title'), why: t('help.terminals.gettingStarted.nextSteps.managing') },
      { route: 'terminals/troubleshooting', title: t('help.terminals.troubleshooting.title'), why: t('help.terminals.gettingStarted.nextSteps.troubleshooting') },
      { route: 'labs/getting-started', title: t('help.scenarios.gettingStarted.title'), why: t('help.terminals.gettingStarted.nextSteps.scenarios') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.terminals.gettingStarted.what.title') }}</h2>
      <p>{{ t('help.terminals.gettingStarted.what.description') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.gettingStarted.open.title') }}</h2>
      <p>{{ t('help.terminals.gettingStarted.open.description') }}</p>
      <router-link v-if="!isPublic" to="/terminal-creation" class="btn btn-primary">
        <Plus :size="16" aria-hidden="true" />
        {{ t('help.terminals.gettingStarted.open.button') }}
      </router-link>
      <HelpScreenshot name="terminal-creation" :caption="t('help.terminals.gettingStarted.open.shot')" />
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.gettingStarted.environment.title') }}</h2>
      <p>{{ t('help.terminals.gettingStarted.environment.description') }}</p>
      <p>{{ t('help.terminals.gettingStarted.environment.dedicated') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.gettingStarted.size.title') }}</h2>
      <p>{{ t('help.terminals.gettingStarted.size.description') }}</p>
      <p>{{ t('help.terminals.gettingStarted.size.budget') }}</p>
      <p>{{ t('help.terminals.gettingStarted.size.locked') }}</p>
      <p>{{ t('help.terminals.gettingStarted.size.seat') }}</p>
      <h4>{{ t('help.terminals.gettingStarted.size.useCases.title') }}</h4>
      <ul>
        <li v-for="key in ['xs', 's', 'm', 'l', 'xl']" :key="key">
          {{ t(`help.terminals.gettingStarted.size.useCases.${key}`) }}
        </li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.gettingStarted.features.title') }}</h2>
      <p>{{ t('help.terminals.gettingStarted.features.description') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.gettingStarted.advanced.title') }}</h2>
      <p>{{ t('help.terminals.gettingStarted.advanced.description') }}</p>
      <ul>
        <li v-for="key in ['name', 'hostname', 'exerciseRef', 'packages', 'network', 'persistence']" :key="key">
          {{ t(`help.terminals.gettingStarted.advanced.${key}`) }}
        </li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.gettingStarted.create.title') }}</h2>
      <p>{{ t('help.terminals.gettingStarted.create.description') }}</p>
      <div class="ocf-help-callout">
        <Video :size="20" aria-hidden="true" />
        <p>{{ t('help.terminals.gettingStarted.create.recording') }}</p>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.gettingStarted.session.title') }}</h2>
      <p>{{ t('help.terminals.gettingStarted.session.description') }}</p>
      <HelpScreenshot name="terminal-session" :caption="t('help.terminals.gettingStarted.session.shot')" />
      <ul>
        <li v-for="key in ['header', 'banner', 'stop', 'destroy', 'history']" :key="key">
          {{ t(`help.terminals.gettingStarted.session.${key}`) }}
        </li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.gettingStarted.expiry.title') }}</h2>
      <p>{{ t('help.terminals.gettingStarted.expiry.description') }}</p>
      <ul>
        <li>{{ t('help.terminals.gettingStarted.expiry.tenMin') }}</li>
        <li>{{ t('help.terminals.gettingStarted.expiry.fiveMin') }}</li>
        <li>{{ t('help.terminals.gettingStarted.expiry.oneMin') }}</li>
      </ul>
      <p>{{ t('help.terminals.gettingStarted.expiry.ended') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HelpScreenshot from './HelpScreenshot.vue'
import { Plus, Video } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic } = useHelpAudience()
</script>
