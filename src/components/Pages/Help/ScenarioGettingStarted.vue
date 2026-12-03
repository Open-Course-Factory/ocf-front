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
    :title="t('help.scenarios.gettingStarted.title')"
    :next="[
      { route: 'terminals/getting-started', title: t('help.terminals.gettingStarted.title'), why: t(`${k}.nextSteps.terminals`) },
      { route: 'terminals/managing-sessions', title: t('help.terminals.managingSessions.title'), why: t(`${k}.nextSteps.managing`) },
      { route: 'labs/creation', title: t('help.scenarios.creation.title'), why: t(`${k}.nextSteps.creation`) }
    ]"
  >
    <template #intro><Marked :text="t(`${k}.intro`)" /></template>

    <section class="help-section">
      <h2>{{ t(`${k}.catalogue.title`) }}</h2>
      <p>{{ t(`${k}.catalogue.description`) }}</p>
      <router-link v-if="!isPublic" to="/labs" class="btn btn-primary">
        <FlaskConical :size="18" aria-hidden="true" />
        {{ t(`${k}.open`) }}
      </router-link>
      <HelpScreenshot name="learner-scenarios" :caption="t(`${k}.catalogue.shot`)" />
      <ul>
        <li v-for="key in ['card', 'language', 'unavailable']" :key="key"><Marked :text="t(`${k}.catalogue.${key}`)" /></li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t(`${k}.launch.title`) }}</h2>
      <p v-for="key in ['description', 'budget', 'existing']" :key="key"><Marked :text="t(`${k}.launch.${key}`)" /></p>
    </section>

    <section class="help-section">
      <h2>{{ t(`${k}.player.title`) }}</h2>
      <p>{{ t(`${k}.player.description`) }}</p>
      <HelpScreenshot name="learner-scenario-player" :caption="t(`${k}.player.shot`)" />
      <ul>
        <li v-for="key in ['briefing', 'terminal', 'panel']" :key="key"><Marked :text="t(`${k}.player.${key}`)" /></li>
      </ul>
      <!-- The one irreversible action on the page: the only warning box. -->
      <div class="ocf-help-callout" role="note">
        <TriangleAlert :size="20" aria-hidden="true" />
        <p><Marked :text="t(`${k}.player.abandon`)" strong /></p>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t(`${k}.stepTypes.title`) }}</h2>
      <div v-for="row in stepTypes" :key="row.key" class="step-card">
        <div class="step-number" :class="`ocf-help-chip-${row.tone}`"><component :is="row.icon" :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h3>{{ t(`${k}.stepTypes.${row.key}.name`) }}</h3>
          <p><Marked :text="t(`${k}.stepTypes.${row.key}.text`)" /></p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t(`${k}.stuck.title`) }}</h2>
      <div v-for="row in stuckRows" :key="row.key" class="step-card">
        <div class="step-number" :class="`ocf-help-chip-${row.tone}`"><component :is="row.icon" :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h3>{{ t(`${k}.stuck.${row.key}.name`) }}</h3>
          <p><Marked :text="t(`${k}.stuck.${row.key}.text`)" /></p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t(`${k}.endings.title`) }}</h2>
      <div v-for="ending in endings" :key="ending.key" class="step-card">
        <div class="step-content">
          <span class="badge" :class="ending.badge">{{ t(`${k}.endings.${ending.key}.name`) }}</span>
          <p><Marked :text="t(`${k}.endings.${ending.key}.text`)" /></p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t(`${k}.history.title`) }}</h2>
      <p>{{ t(`${k}.history.description`) }}</p>
      <ul>
        <li v-for="key in ['resume', 'review']" :key="key"><Marked :text="t(`${k}.history.${key}`)" /></li>
      </ul>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { h, type FunctionalComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { BookOpen, CircleX, Flag, FlaskConical, History, Lightbulb, ListChecks, SquareTerminal, TriangleAlert } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import HelpScreenshot from './HelpScreenshot.vue'
import UiLabel from '../../UI/UiLabel.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic } = useHelpAudience()
const k = 'help.scenarios.gettingStarted'

// [[Name]] in a translation marks a name the reader will look for on screen: a
// label, or bold inside the warning box, as on the board.
const Marked: FunctionalComponent<{ text: string; strong?: boolean }> = ({ text, strong }) =>
  text.split(/(\[\[[^\]]+\]\])/).filter(Boolean).map(part => {
    if (!part.startsWith('[[')) return part
    const name = part.slice(2, -2)
    return strong ? h('strong', name) : h(UiLabel, () => name)
  })
Marked.props = { text: { type: String, required: true }, strong: Boolean }

const stepTypes = [
  { key: 'terminal', icon: SquareTerminal, tone: 'step' },
  { key: 'info', icon: BookOpen, tone: 'neutral' },
  { key: 'flag', icon: Flag, tone: 'neutral' },
  { key: 'quiz', icon: ListChecks, tone: 'info' }
]
const stuckRows = [
  { key: 'hints', icon: Lightbulb, tone: 'warning' },
  { key: 'reset', icon: History, tone: 'neutral' },
  { key: 'preparing', icon: CircleX, tone: 'neutral' }
]
const endings = [
  { key: 'completed', badge: 'badge-soft-success' },
  { key: 'abandoned', badge: 'badge-soft-neutral' },
  { key: 'expired', badge: 'badge-soft-warning' }
]
</script>
