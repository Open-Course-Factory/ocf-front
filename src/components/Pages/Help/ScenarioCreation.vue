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
    :title="t('help.scenarios.creation.title')"
    :intro="t('help.scenarios.creation.intro')"
    :next="[
      { route: 'labs/getting-started', title: t('help.scenarios.gettingStarted.title'), why: t('help.scenarios.creation.nextSteps.gettingStarted') },
      { route: 'groups/management', title: t('help.organizations.groups.title'), why: t('help.scenarios.creation.nextSteps.classes') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.access.title') }}</h2>
      <p>{{ t('help.scenarios.creation.access.description') }}</p>
      <router-link v-if="!isPublic" to="/lab-editor" class="btn btn-primary">
        <Workflow :size="16" aria-hidden="true" />
        {{ t('help.scenarios.creation.title') }}
      </router-link>
      <HelpScreenshot name="scenarios-catalogue" :caption="t('help.scenarios.creation.access.shot')" />
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.layout.title') }}</h2>
      <p>{{ editorText('layout', 'description') }}</p>
      <p>{{ t('help.scenarios.creation.layout.header') }}</p>
      <p>{{ t('help.scenarios.creation.layout.readOnly') }}</p>
      <HelpScreenshot :name="editorShot('scenario-editor')" :caption="editorText('layout', 'shot')" />
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.scenario.title') }}</h2>
      <p>{{ t('help.scenarios.creation.scenario.description') }}</p>
      <ul>
        <li v-for="key in ['general', 'content']" :key="key">{{ t(`help.scenarios.creation.scenario.${key}`) }}</li>
        <li v-if="!labsHaveMachines">{{ t('help.scenarios.creation.scenario.setup') }}</li>
        <li>{{ editorText('scenario', 'options') }}</li>
        <li v-for="key in ['languages', 'vocabulary', 'messages']" :key="key">{{ t(`help.scenarios.creation.scenario.${key}`) }}</li>
      </ul>
      <p v-if="labsHaveMachines">{{ t('help.scenarios.creation.scenario.machines.setup') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.ai.title') }}</h2>
      <p>{{ t('help.scenarios.creation.ai.description') }}</p>
      <ol>
        <li v-for="key in ['describe', 'prompt', 'answer']" :key="key">{{ t(`help.scenarios.creation.ai.${key}`) }}</li>
      </ol>
      <p>{{ t('help.scenarios.creation.ai.improve') }}</p>
      <HelpScreenshot name="scenario-ai-create" :caption="t('help.scenarios.creation.ai.shotDescribe')" />
      <HelpScreenshot name="scenario-ai-prompt" :caption="t('help.scenarios.creation.ai.shotPrompt')" />
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.steps.title') }}</h2>
      <p>{{ t('help.scenarios.creation.steps.description') }}</p>
      <div v-for="key in HELP_STEP_TYPES" :key="key" class="step-card">
        <div class="step-number"><component :is="TYPE_ICONS[key]" :size="20" aria-hidden="true" /></div>
        <div class="step-content"><p>{{ t(`help.scenarios.creation.steps.${key}`) }}</p></div>
      </div>
      <HelpScreenshot :name="editorShot('scenario-step-library')" :caption="t('help.scenarios.creation.steps.libraryShot')" />
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.stepDialog.title') }}</h2>
      <ul>
        <li v-for="key in ['content', 'hints', 'verify', 'background', 'foreground', 'flag', 'questions', 'effects']" :key="key">
          {{ t(`help.scenarios.creation.stepDialog.${key}`) }}
        </li>
      </ul>
      <HelpScreenshot :name="editorShot('scenario-verify-checks')" :caption="t('help.scenarios.creation.stepDialog.verifyShot')" />
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.setupScripts.title') }}</h2>
      <p>{{ t('help.scenarios.creation.setupScripts.description') }}</p>
      <template v-for="(snippet, key) in setupScriptExamples" :key="key">
        <h3>{{ t(`help.scenarios.creation.setupScripts.${key}.title`) }}</h3>
        <p>{{ t(`help.scenarios.creation.setupScripts.${key}.description`) }}</p>
        <pre class="code-example"><code>{{ snippet }}</code></pre>
      </template>
      <h3>{{ t('help.scenarios.creation.setupScripts.brokenOnPurpose.title') }}</h3>
      <p>{{ t('help.scenarios.creation.setupScripts.brokenOnPurpose.description') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.chaining.title') }}</h2>
      <p>{{ t('help.scenarios.creation.chaining.description') }}</p>
      <p>{{ t('help.scenarios.creation.chaining.reorder') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.preview.title') }}</h2>
      <p>{{ t('help.scenarios.creation.preview.description') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.importExport.title') }}</h2>
      <p>{{ t('help.scenarios.creation.importExport.description') }}</p>
      <ul>
        <li v-for="key in ['killercoda', 'json', 'export']" :key="key">
          {{ t(`help.scenarios.creation.importExport.${key}`) }}
        </li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.archive.title') }}</h2>
      <p>{{ t('help.scenarios.creation.archive.description') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.scenarios.creation.health.title') }}</h2>
      <p>{{ t('help.scenarios.creation.health.description') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HelpScreenshot from './HelpScreenshot.vue'
import { Workflow } from 'lucide-vue-next'
import { TYPE_ICONS } from '../../../utils/scenarioOutline'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'
import { useLabNetworkAccess } from '../../../composables/useLabNetworkAccess'

const { t } = useI18n()
const { isPublic } = useHelpAudience()

// The editor gains each machine's settings once labs may have several: the page
// describes, and shows, the one the reader has.
const { networkTabEnabled: labsHaveMachines } = useLabNetworkAccess()
const editorText = (section: 'layout' | 'scenario', key: string) =>
  t(`help.scenarios.creation.${section}.${labsHaveMachines.value ? 'machines.' : ''}${key}`)
const editorShot = (name: string) => labsHaveMachines.value ? `${name}-machines` : name

// The step types this page explains, drawn with the editor's own icons.
const HELP_STEP_TYPES = ['terminal', 'info', 'flag', 'quiz'] as const

// Shell is the same in every language, so the snippets stay out of the
// translations (vue-i18n would also read `|` and `{` as syntax).
const setupScriptExamples = {
  earlierFile: `mkdir -p /srv/app
[ -f /srv/app/app.conf ] || echo "port=8080" > /srv/app/app.conf`,
  validAnswer: `mkdir -p /srv/app
touch /srv/app/app.conf
grep -Eq '^[[:space:]]*port[[:space:]]*=[[:space:]]*[0-9]+' /srv/app/app.conf || echo "port=8080" >> /srv/app/app.conf`,
  service: `command -v nginx >/dev/null || { apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq nginx; }
systemctl is-active --quiet nginx || systemctl start nginx`
}
</script>
