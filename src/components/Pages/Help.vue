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

<!-- The help home (the help board): its job is finding a page. A search over
     the registry, then every page at once, grouped by section. -->
<template>
  <div class="ocf-help-home">
    <section class="ocf-help-home-intro">
      <h1 class="ocf-help-home-title">{{ t('helpHome.title') }}</h1>
      <p class="ocf-help-home-sub">{{ t('helpHome.sub') }}</p>
      <p v-if="isPublic" class="ocf-help-visitor-note">{{ t('helpHome.visitorNote') }}</p>
      <label for="ocf-help-search" class="ocf-help-search-label">{{ t('helpHome.searchLabel') }}</label>
      <div class="ocf-help-search">
        <Search :size="20" aria-hidden="true" class="ocf-help-search-icon" />
        <input id="ocf-help-search" v-model="query" type="search" :placeholder="t('helpHome.searchHint')" />
      </div>
      <p v-if="searching && pageCount > 0" role="status" class="ocf-help-result-line">{{ resultLine }}</p>
    </section>

    <section v-if="!searching" aria-labelledby="ocf-help-start-title" class="ocf-help-block">
      <h2 id="ocf-help-start-title" class="ocf-help-home-h2">{{ t('helpHome.startTitle') }}</h2>
      <div class="ocf-help-paths">
        <div v-for="path in paths" :key="path.id" class="ocf-help-path" data-testid="help-path">
          <div class="ocf-help-path-head">
            <span class="ocf-help-path-icon" aria-hidden="true"><component :is="path.icon" :size="20" /></span>
            <h3>{{ path.who }}</h3>
          </div>
          <ol class="ocf-help-rows">
            <li v-for="(page, index) in path.pages" :key="page.to">
              <router-link :to="page.to" class="ocf-help-row ocf-help-path-row">
                <span class="ocf-help-path-number" aria-hidden="true">{{ index + 1 }}</span>
                <span class="ocf-help-row-title">{{ page.title }}</span>
              </router-link>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <section aria-labelledby="ocf-help-all-title" class="ocf-help-block">
      <h2 v-if="!searching" id="ocf-help-all-title" class="ocf-help-home-h2">{{ t('helpHome.allTitle') }}</h2>
      <div class="ocf-help-sections">
        <div v-for="section in shownSections" :key="section.id" class="ocf-help-section">
          <div class="ocf-help-section-head">
            <component :is="section.icon" :size="20" aria-hidden="true" />
            <h3>{{ section.title }}</h3>
          </div>
          <p class="ocf-help-section-desc">{{ section.description }}</p>
          <ul class="ocf-help-rows">
            <li v-for="page in section.items" :key="page.to">
              <router-link :to="page.to" :title="page.description" class="ocf-help-row" data-testid="help-page-link">
                <span class="ocf-help-row-title">{{ page.title }}</span>
                <ChevronRight :size="16" aria-hidden="true" class="ocf-help-row-chevron" />
              </router-link>
              <p v-if="searching" class="ocf-help-row-desc">{{ page.description }}</p>
            </li>
          </ul>
        </div>
      </div>
      <div v-if="searching && pageCount === 0" class="ocf-help-empty">
        <p class="ocf-help-empty-title">{{ t('helpHome.emptyTitle', { query: query.trim() }) }}</p>
        <p class="ocf-help-empty-hint">{{ t('helpHome.emptyHint') }} <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>.</p>
        <button type="button" class="btn btn-neutral" @click="query = ''">{{ t('helpHome.clear') }}</button>
      </div>
    </section>

    <section class="ocf-help-contact">
      <Mail :size="20" aria-hidden="true" class="ocf-help-contact-icon" />
      <p>{{ t('helpHome.contact') }} <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>{{ isPublic ? '.' : t('helpHome.contactEnd') }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Building2, ChevronRight, FlaskConical, GraduationCap, Mail, Search } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { useLocale } from '../../composables/useLocale'
import { useHelpAudience } from '../../composables/useHelpAudience'
import { useHelpRegistryStore } from '../../stores/helpRegistry'
import { SUPPORT_EMAIL } from '../../config/contact'

const { t } = useTranslations({
  en: {
    helpHome: {
      title: 'Help',
      sub: 'How to use Labinux: terminals, labs, classes, organisations and your account.',
      searchLabel: 'Search the help',
      searchHint: 'For example: reset a step, add learners',
      startTitle: 'Where to start',
      learner: 'You take labs',
      trainer: 'You teach a class',
      manager: 'You run an organisation',
      allTitle: 'Every page',
      found: '1 page found | {count} pages found',
      emptyTitle: 'No page mentions "{query}"',
      emptyHint: 'Try another word. If the answer is nowhere, write to us at',
      clear: 'Clear the search',
      visitorNote: 'You can read these pages without an account. To launch a lab yourself, you need one.',
      contact: "Can't find the answer? Write to us at",
      contactEnd: ', or use the Feedback button at the bottom right.'
    }
  },
  fr: {
    helpHome: {
      title: 'Aide',
      sub: 'Comment utiliser Labinux : les terminaux, les labs, les classes, les organisations et votre compte.',
      searchLabel: "Chercher dans l'aide",
      searchHint: 'Par exemple : réinitialiser une étape, ajouter des apprenants',
      startTitle: 'Par où commencer',
      learner: 'Vous suivez des labs',
      trainer: 'Vous formez une classe',
      manager: 'Vous gérez une organisation',
      allTitle: 'Toutes les pages',
      found: '1 page trouvée | {count} pages trouvées',
      emptyTitle: 'Aucune page ne parle de "{query}"',
      emptyHint: "Essayez un autre mot. Si la réponse n'est nulle part, écrivez-nous à",
      clear: 'Effacer la recherche',
      visitorNote: 'Ces pages se lisent sans compte. Pour lancer un lab vous-même, il faut un compte.',
      contact: 'Vous ne trouvez pas la réponse ? Écrivez-nous à',
      contactEnd: ', ou utilisez le bouton Feedback en bas à droite.'
    }
  }
})

const { currentLocale } = useLocale()
const { isPublic, helpRoot } = useHelpAudience()
const helpStore = useHelpRegistryStore()

const loc = (text: { en: string; fr: string }) => text[currentLocale.value as 'en' | 'fr'] || text.en

const sections = computed(() => helpStore.filteredSections.map(section => ({
  id: section.id,
  title: loc(section.title),
  description: loc(section.description),
  icon: section.icon,
  items: section.items.map(item => ({
    to: `${helpRoot.value}/${item.route}`,
    title: loc(item.title),
    description: loc(item.description)
  }))
})))

// One reading order per role. A page switched off on this platform drops out
// of its path, as it drops out of the list below.
const READING_PATHS = [
  { id: 'learner', icon: FlaskConical, routes: ['labs/getting-started', 'terminals/getting-started', 'terminals/troubleshooting'] },
  { id: 'trainer', icon: GraduationCap, routes: ['classes/overview', 'classes/members', 'classes/labs', 'classes/live'] },
  { id: 'manager', icon: Building2, routes: ['organizations/overview', 'organizations/bulk-import', 'licenses/bulk-purchase', 'account/subscription'] }
]

const paths = computed(() => {
  const pageAt = new Map(sections.value.flatMap(section => section.items).map(page => [page.to, page]))
  return READING_PATHS
    .map(path => ({
      id: path.id,
      icon: path.icon,
      who: t(`helpHome.${path.id}`),
      pages: path.routes.flatMap(route => pageAt.get(`${helpRoot.value}/${route}`) ?? [])
    }))
    .filter(path => path.pages.length > 0)
})

// Accent-insensitive, as the board's search: "depannage" finds "Dépannage".
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const query = ref('')
const needle = computed(() => normalize(query.value.trim()))
const searching = computed(() => needle.value !== '')

const shownSections = computed(() => {
  if (!searching.value) return sections.value
  return sections.value
    .map(section => ({
      ...section,
      items: section.items.filter(page => normalize(`${page.title} ${page.description}`).includes(needle.value))
    }))
    .filter(section => section.items.length > 0)
})

const pageCount = computed(() => shownSections.value.reduce((count, section) => count + section.items.length, 0))
const resultLine = computed(() => t('helpHome.found', { count: pageCount.value }, pageCount.value))
</script>

<style scoped>
.ocf-help-home {
  max-width: 1120px;
  margin: 0 auto;
  padding: 40px 32px 64px;
  display: flex;
  flex-direction: column;
  gap: 40px;
  color: var(--color-text-secondary);
}

.ocf-help-home-intro {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 760px;
}

.ocf-help-home-title {
  margin: 0;
  font-size: var(--font-size-4xl);
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-text-primary);
}

.ocf-help-home-sub {
  margin: 0;
  font-size: 17px;
  line-height: 1.55;
  color: var(--color-text-muted);
}

.ocf-help-visitor-note {
  margin: 0;
  font-size: var(--font-size-base);
  line-height: 1.55;
}

.ocf-help-search-label {
  margin-top: 6px;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.ocf-help-search {
  position: relative;
}

.ocf-help-search-icon {
  position: absolute;
  left: 16px;
  top: 16px;
  color: var(--color-text-muted);
}

.ocf-help-search input {
  box-sizing: border-box;
  width: 100%;
  height: 52px;
  padding: 0 16px 0 48px;
  border-radius: var(--border-radius-lg);
  border: var(--border-width-thin) solid var(--color-border-medium);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font: inherit;
  font-size: var(--font-size-md);
}

.ocf-help-search input:focus-visible {
  outline: 2px solid var(--color-link);
  outline-offset: 2px;
}

.ocf-help-result-line {
  margin: 0;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.ocf-help-block {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.ocf-help-home-h2 {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-help-paths {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}

.ocf-help-path {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px 20px 12px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
}

.ocf-help-path-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ocf-help-path-head h3 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-help-path-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-lg);
  background: var(--color-primary-bg);
  color: var(--color-link);
}

.ocf-help-path-row {
  gap: 12px;
  min-height: 44px;
  padding: 4px 8px;
}

.ocf-help-path-number {
  flex: 0 0 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: var(--border-width-thin) solid var(--color-border-medium);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-muted);
}

.ocf-help-sections {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 32px 40px;
}

.ocf-help-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-top: 2px solid var(--color-text-primary);
  padding-top: 16px;
}

.ocf-help-section-head {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--color-text-primary);
}

.ocf-help-section-head h3 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

.ocf-help-section-desc {
  margin: 0 0 6px;
  font-size: var(--font-size-control);
  line-height: 1.5;
  color: var(--color-text-muted);
}

.ocf-help-rows {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
}

.ocf-help-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 2px 8px;
  margin: 0 -8px;
  border-radius: var(--border-radius-md);
  color: var(--color-text-primary);
  text-decoration: none;
}

.ocf-help-row:hover {
  background: var(--color-bg-tertiary);
}

.ocf-help-row:hover .ocf-help-row-title {
  color: var(--color-link);
}

.ocf-help-row:focus-visible {
  outline: 2px solid var(--color-link);
  outline-offset: 2px;
}

.ocf-help-row-title {
  flex: 1 1 auto;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
}

.ocf-help-row-chevron {
  flex: 0 0 16px;
  color: var(--color-text-muted);
}

.ocf-help-row-desc {
  margin: 0 0 8px;
  font-size: var(--font-size-sm);
  line-height: 1.5;
  color: var(--color-text-muted);
}
.ocf-help-empty {
  max-width: 640px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
}

.ocf-help-empty p {
  margin: 0;
}

.ocf-help-empty-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-help-empty-hint {
  font-size: var(--font-size-base);
  line-height: 1.55;
}

.ocf-help-empty .btn {
  margin-top: 6px;
}
.ocf-help-contact {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  padding-top: 24px;
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-help-contact p {
  margin: 0;
  font-size: var(--font-size-base);
}

.ocf-help-contact-icon {
  color: var(--color-text-muted);
}
</style>
