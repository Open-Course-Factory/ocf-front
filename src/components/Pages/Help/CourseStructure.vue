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
    :title="t('help.courses.structure.title')"
    :intro="t('help.courses.structure.intro')"
    :next="[{ route: 'courses/content', title: t('help.courses.structure.nextSteps.content.title'), why: t('help.courses.structure.nextSteps.content.description') }]"
  >
    <section class="help-section">
      <h2>{{ t('help.courses.structure.hierarchy.title') }}</h2>
      <p>{{ t('help.courses.structure.hierarchy.description') }}</p>
      <div v-for="level in levels" :key="level.key" class="step-card">
        <div class="step-number"><component :is="level.icon" :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t(`help.courses.structure.hierarchy.levels.${level.key}.title`) }}</h4>
          <p>{{ t(`help.courses.structure.hierarchy.levels.${level.key}.description`) }}</p>
          <p class="ocf-help-tags">
            <span v-for="n in 3" :key="n" class="badge badge-soft-neutral">{{ t(`help.courses.structure.hierarchy.levels.${level.key}.example${n}`) }}</span>
          </p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.courses.structure.creation.title') }}</h2>
      <p>{{ t('help.courses.structure.creation.description') }}</p>
      <div v-for="(page, index) in creationPages" :key="page" class="step-card">
        <div class="step-number">{{ index + 1 }}</div>
        <div class="step-content">
          <h4>{{ t(`help.courses.structure.creation.step${index + 1}.title`) }}</h4>
          <p>{{ t(`help.courses.structure.creation.step${index + 1}.description`) }}</p>
          <router-link v-if="!isPublic" :to="page" class="btn btn-outline">
            {{ t(`help.courses.structure.creation.step${index + 1}.button`) }}
          </router-link>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.courses.structure.organization.title') }}</h2>
      <p>{{ t('help.courses.structure.organization.description') }}</p>
      <div class="ocf-help-cards">
        <div v-for="(icon, index) in practiceIcons" :key="index" class="ocf-help-card">
          <component :is="icon" :size="20" aria-hidden="true" />
          <h4>{{ t(`help.courses.structure.organization.tips.tip${index + 1}.title`) }}</h4>
          <p>{{ t(`help.courses.structure.organization.tips.tip${index + 1}.description`) }}</p>
        </div>
      </div>

      <h3>{{ t('help.courses.structure.organization.structuring.title') }}</h3>
      <div v-for="(icon, index) in structuringIcons" :key="index" class="step-card">
        <div class="step-number"><component :is="icon" :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t(`help.courses.structure.organization.structuring.tip${index + 1}.title`) }}</h4>
          <p>{{ t(`help.courses.structure.organization.structuring.tip${index + 1}.description`) }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.courses.structure.relationships.title') }}</h2>
      <p>{{ t('help.courses.structure.relationships.description') }}</p>
      <div class="ocf-help-cards">
        <div v-for="(icon, key) in relationshipIcons" :key="key" class="ocf-help-card">
          <component :is="icon" :size="20" aria-hidden="true" />
          <h4>{{ t(`help.courses.structure.relationships.${key}.title`) }}</h4>
          <p>{{ t(`help.courses.structure.relationships.${key}.description`) }}</p>
        </div>
      </div>
    </section>

    <section class="help-section info">
      <h2>{{ t('help.courses.structure.evolution.title') }}</h2>
      <p v-html="t('help.courses.structure.evolution.notice')"></p>
      <p>{{ t('help.courses.structure.evolution.documentation') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ArrowUpWideNarrow, Book, BookOpen, Copy, FileText, Lightbulb, Network, Puzzle, Route, Rows3, Scale, Share2, Tags, Target } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { t } = useI18n()
const { isPublic } = useHelpAudience()

const levels = [
  { key: 'course', icon: Book },
  { key: 'chapter', icon: BookOpen },
  { key: 'section', icon: Rows3 },
  { key: 'page', icon: FileText }
]
const creationPages = ['/courses', '/chapters', '/sections', '/pages']
const practiceIcons = [Target, ArrowUpWideNarrow, Scale, Tags]
const structuringIcons = [Lightbulb, Puzzle, Route]
const relationshipIcons = { strict: Network, reuse: Copy, sharing: Share2 }
</script>
