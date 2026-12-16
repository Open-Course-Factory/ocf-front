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
    :title="t('help.organizations.groups.title')"
    :intro="t('help.organizations.groups.intro')"
    :next="[
      { route: 'classes/overview', title: t('help.organizations.groups.nextSteps.overview.title'), why: t('help.organizations.groups.nextSteps.overview.description') },
      { route: 'classes/settings', title: t('help.organizations.groups.nextSteps.settings.title'), why: t('help.organizations.groups.nextSteps.settings.description') }
    ]"
  >
    <section class="help-section info">
      <h2>{{ t('help.organizations.groups.classes.title') }}</h2>
      <p>{{ t('help.organizations.groups.classes.description') }}</p>
      <router-link :to="`${helpRoot}/classes/overview`" class="btn btn-primary">
        <Presentation :size="16" aria-hidden="true" />
        {{ t('help.organizations.groups.classes.button') }}
      </router-link>
    </section>

    <section class="help-section">
      <h2>{{ t('help.organizations.groups.list.title') }}</h2>
      <p>{{ t('help.organizations.groups.list.description') }}</p>
      <ul>
        <li>{{ t('help.organizations.groups.list.card') }}</li>
        <li>{{ t('help.organizations.groups.list.open') }}</li>
        <li>{{ t('help.organizations.groups.list.scope') }}</li>
        <li>{{ t('help.organizations.groups.list.access') }}</li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.organizations.groups.hierarchy.title') }}</h2>
      <p>{{ t('help.organizations.groups.hierarchy.description') }}</p>
      <ul>
        <li>{{ t('help.organizations.groups.hierarchy.tree') }}</li>
        <li>{{ t('help.organizations.groups.hierarchy.counts') }}</li>
        <li>{{ t('help.organizations.groups.hierarchy.move') }}</li>
        <li>{{ t('help.organizations.groups.hierarchy.details') }}</li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.organizations.groups.subgroups.title') }}</h2>
      <p>{{ t('help.organizations.groups.subgroups.description') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { Presentation } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { helpRoot } = useHelpAudience()
</script>
