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

<!-- The frame of every help page (HelpArticle.dc.html): the breadcrumb is the
     only way back; one 720 px column; "On this page" and the rest of the
     section beside it, folded into a <details> on a phone. A page brings its
     title, its intro and its <section>s; the outline is read off their h2s. -->
<template>
  <div class="ocf-help-article">
    <nav :aria-label="t('helpArticle.crumbLabel')">
      <ol class="ocf-help-crumbs">
        <li><router-link :to="helpRoot">{{ t('helpArticle.help') }}</router-link></li>
        <template v-if="section">
          <li aria-hidden="true" class="ocf-help-crumb-sep"><ChevronRight :size="14" /></li>
          <li><router-link :to="helpRoot">{{ section.title }}</router-link></li>
        </template>
        <li aria-hidden="true" class="ocf-help-crumb-sep ocf-help-crumb-current"><ChevronRight :size="14" /></li>
        <li aria-current="page" class="ocf-help-crumb-current">{{ title }}</li>
      </ol>
    </nav>

    <div class="ocf-help-article-columns">
      <article class="ocf-help-article-main">
        <header class="ocf-help-article-header">
          <h1>{{ title }}</h1>
          <p class="ocf-help-article-intro"><slot name="intro">{{ intro }}</slot></p>
        </header>

        <details v-if="outline.length" class="ocf-help-toc-folded">
          <summary>
            {{ t('helpArticle.toc') }}
            <ChevronDown :size="18" aria-hidden="true" class="ocf-help-toc-caret" />
          </summary>
          <ul>
            <li v-for="heading in outline" :key="heading.id">
              <a :href="`#${heading.id}`" @click.prevent="scrollTo(heading.id)">{{ heading.text }}</a>
            </li>
          </ul>
        </details>

        <div ref="body" class="ocf-help-article-body">
          <slot />
        </div>

        <section v-if="next?.length" aria-labelledby="ocf-help-next-title" class="ocf-help-next">
          <h2 id="ocf-help-next-title">{{ t('helpArticle.next') }}</h2>
          <ul>
            <li v-for="page in next" :key="page.route">
              <router-link :to="`${helpRoot}/${page.route}`">{{ page.title }}</router-link><span class="ocf-help-next-why">{{ t('helpArticle.nextSep') }}{{ page.why }}</span>
            </li>
          </ul>
        </section>
      </article>

      <aside :aria-label="t('helpArticle.asideLabel')" class="ocf-help-aside">
        <nav v-if="outline.length" aria-labelledby="ocf-help-toc-title" data-testid="help-toc">
          <h2 id="ocf-help-toc-title">{{ t('helpArticle.toc') }}</h2>
          <ul class="ocf-help-toc">
            <li v-for="heading in outline" :key="heading.id">
              <a :href="`#${heading.id}`" @click.prevent="scrollTo(heading.id)">{{ heading.text }}</a>
            </li>
          </ul>
        </nav>
        <nav v-if="siblings.length" aria-labelledby="ocf-help-same-title" data-testid="help-siblings">
          <h2 id="ocf-help-same-title">{{ t('helpArticle.same', { section: section?.title ?? '' }) }}</h2>
          <ul class="ocf-help-siblings">
            <li v-for="page in siblings" :key="page.to"><router-link :to="page.to">{{ page.title }}</router-link></li>
          </ul>
        </nav>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronDown, ChevronRight } from 'lucide-vue-next'
import { useTranslations } from '../../../composables/useTranslations'
import { useLocale } from '../../../composables/useLocale'
import { useHelpAudience } from '../../../composables/useHelpAudience'
import { useHelpRegistryStore } from '../../../stores/helpRegistry'

export interface HelpNextPage {
  /** The registry route, without /help: 'terminals/getting-started'. */
  route: string
  title: string
  why: string
}

defineProps<{ title: string; intro?: string; next?: HelpNextPage[] }>()

const { t } = useTranslations({
  en: {
    helpArticle: {
      crumbLabel: 'Breadcrumb',
      help: 'Help',
      toc: 'On this page',
      asideLabel: 'Page navigation',
      same: 'Also in {section}',
      next: 'Going further',
      nextSep: ': '
    }
  },
  fr: {
    helpArticle: {
      crumbLabel: "Fil d'Ariane",
      help: 'Aide',
      toc: 'Sur cette page',
      asideLabel: 'Navigation dans la page',
      same: 'Dans la rubrique {section}',
      next: 'Pour aller plus loin',
      nextSep: ' : '
    }
  }
})

const route = useRoute()
const { currentLocale } = useLocale()
const { helpRoot } = useHelpAudience()
const helpStore = useHelpRegistryStore()
const loc = (text: { en: string; fr: string }) => text[currentLocale.value as 'en' | 'fr'] || text.en

const currentRoute = computed(() => route.path.slice(helpRoot.value.length + 1))
const registrySection = computed(() =>
  helpStore.filteredSections.find(candidate => candidate.items.some(item => item.route === currentRoute.value))
)
const section = computed(() => registrySection.value && { title: loc(registrySection.value.title) })
const siblings = computed(() => (registrySection.value?.items ?? [])
  .filter(item => item.route !== currentRoute.value)
  .map(item => ({ to: `${helpRoot.value}/${item.route}`, title: loc(item.title) })))

// The outline is read off the page's own h2s, so a page never keeps a second
// list of its sections that could drift from what it shows.
const body = ref<HTMLElement>()
const outline = ref<{ id: string; text: string }[]>([])

function readOutline() {
  const headings = Array.from(body.value?.querySelectorAll('h2') ?? [])
  outline.value = headings.map((heading, index) => {
    heading.id ||= `ocf-help-section-${index + 1}`
    return { id: heading.id, text: heading.textContent?.trim() ?? '' }
  })
}

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

onMounted(readOutline)
watch(currentLocale, () => nextTick(readOutline))
</script>
