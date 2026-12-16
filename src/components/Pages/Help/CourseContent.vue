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
    :title="t('help.courses.content.title')"
    :intro="t('help.courses.content.intro')"
    :next="[{ route: 'courses/structure', title: t('help.courses.content.resources.structure.title'), why: t('help.courses.content.resources.structure.description') }]"
  >
    <section class="help-section">
      <h2>{{ t('help.courses.content.types.title') }}</h2>
      <p>{{ t('help.courses.content.types.description') }}</p>
      <div class="ocf-help-cards">
        <div v-for="(icon, key) in typeIcons" :key="key" class="ocf-help-card">
          <component :is="icon" :size="20" aria-hidden="true" />
          <h4>{{ t(`help.courses.content.types.${key}.title`) }}</h4>
          <p>{{ t(`help.courses.content.types.${key}.description`) }}</p>
          <p class="ocf-help-tags">
            <span v-for="n in 3" :key="n" class="badge badge-soft-neutral">{{ t(`help.courses.content.types.${key}.tag${n}`) }}</span>
          </p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.courses.content.tools.title') }}</h2>
      <p>{{ t('help.courses.content.tools.description') }}</p>
      <div v-for="(icon, key) in toolIcons" :key="key" class="step-card">
        <div class="step-number"><component :is="icon" :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t(`help.courses.content.tools.${key}.title`) }}</h4>
          <p>{{ t(`help.courses.content.tools.${key}.description`) }}</p>
          <ul>
            <li v-for="n in 4" :key="n">{{ t(`help.courses.content.tools.${key}.feature${n}`) }}</li>
          </ul>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number"><Puzzle :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t('help.courses.content.tools.interactiveModules.title') }}</h4>
          <p>{{ t('help.courses.content.tools.interactiveModules.description') }}</p>
          <p><span class="badge badge-soft-warning">{{ t('help.courses.content.tools.interactiveModules.badge') }}</span></p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.courses.content.principles.title') }}</h2>
      <p>{{ t('help.courses.content.principles.description') }}</p>
      <div v-for="(icon, key) in principleIcons" :key="key" class="step-card">
        <div class="step-number"><component :is="icon" :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t(`help.courses.content.principles.${key}.title`) }}</h4>
          <p>{{ t(`help.courses.content.principles.${key}.description`) }}</p>
          <p><strong>{{ t(`help.courses.content.principles.${key}.exampleLabel`) }}</strong> {{ t(`help.courses.content.principles.${key}.exampleText`) }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.courses.content.writingTips.title') }}</h2>
      <p>{{ t('help.courses.content.writingTips.description') }}</p>
      <template v-for="key in writingTips" :key="key">
        <h3>{{ t(`help.courses.content.writingTips.${key}.title`) }}</h3>
        <ul>
          <li v-for="n in 4" :key="n">{{ t(`help.courses.content.writingTips.${key}.tip${n}`) }}</li>
        </ul>
      </template>
    </section>

    <section class="help-section">
      <h2>{{ t('help.courses.content.workflow.title') }}</h2>
      <p>{{ t('help.courses.content.workflow.description') }}</p>
      <div v-for="n in 5" :key="n" class="step-card">
        <div class="step-number">{{ n }}</div>
        <div class="step-content">
          <h4>{{ t(`help.courses.content.workflow.step${n}.title`) }}</h4>
          <p>{{ t(`help.courses.content.workflow.step${n}.description`) }}</p>
        </div>
      </div>
    </section>

    <section class="help-section info">
      <h2>{{ t('help.courses.content.futureFeatures.title') }}</h2>
      <p>{{ t('help.courses.content.futureFeatures.description') }}</p>
      <template v-for="when in ['soon', 'future']" :key="when">
        <h3>{{ t(`help.courses.content.futureFeatures.${when}.title`) }}</h3>
        <ul>
          <li v-for="n in 3" :key="n">{{ t(`help.courses.content.futureFeatures.${when}.feature${n}`) }}</li>
        </ul>
      </template>
    </section>

    <section v-if="!isPublic" class="help-section">
      <h2>{{ t('help.courses.content.resources.pageManagement.title') }}</h2>
      <p>{{ t('help.courses.content.resources.pageManagement.description') }}</p>
      <router-link to="/pages" class="btn btn-outline">{{ t('help.courses.content.resources.pageManagement.title') }}</router-link>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { BookOpen, ClipboardCheck, Handshake, Laptop, Layers, Link, MessageSquare, PenLine, Puzzle, SquareTerminal, Target } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic } = useHelpAudience()

const typeIcons = { theoretical: BookOpen, practical: Laptop, assessments: ClipboardCheck, resources: Link }
const toolIcons = { richEditor: PenLine, terminalIntegration: SquareTerminal }
const principleIcons = { clearObjectives: Target, gradualProgression: Layers, activeLearning: Handshake, immediateFeedback: MessageSquare }
const writingTips = ['languageStyle', 'visualStructure', 'validationExamples', 'audienceAdaptation']
</script>
