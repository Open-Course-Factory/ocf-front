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
    :title="t('help.terminals.sshKeys.title')"
    :intro="t('help.terminals.sshKeys.intro')"
    :next="[
      { route: 'terminals/getting-started', title: t('help.terminals.gettingStarted.title'), why: t('help.terminals.sshKeys.nextSteps.gettingStarted') },
      { route: 'account/settings', title: t('help.account.settings.title'), why: t('help.terminals.sshKeys.nextSteps.settings') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.terminals.sshKeys.terminalKey.title') }}</h2>
      <p>{{ t('help.terminals.sshKeys.terminalKey.description') }}</p>
      <p>{{ t('help.terminals.sshKeys.terminalKey.page') }}</p>
      <router-link v-if="!isPublic" to="/user-terminal-keys" class="btn btn-outline">
        <KeyRound :size="16" aria-hidden="true" />
        {{ t('help.terminals.sshKeys.terminalKey.title') }}
      </router-link>
    </section>

    <section class="help-section">
      <h2>{{ t('help.terminals.sshKeys.sshKeys.title') }}</h2>
      <p>{{ t('help.terminals.sshKeys.sshKeys.description') }}</p>
      <HelpScreenshot name="settings-ssh-keys" :caption="t('help.terminals.sshKeys.sshKeys.shot')" />
      <ul>
        <li v-for="key in ['add', 'edit', 'delete']" :key="key">
          {{ t(`help.terminals.sshKeys.sshKeys.${key}`) }}
        </li>
      </ul>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HelpScreenshot from './HelpScreenshot.vue'
import { KeyRound } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic } = useHelpAudience()
</script>
