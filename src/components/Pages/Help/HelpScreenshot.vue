<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */
-->

<!--
  A screenshot in a help article.

  `name` is a file in public/help/screenshots/<locale>/, produced by
  `npm run docs:screenshots` (e2e/docs-screenshots.spec.ts) — never hand-made.
  The locale folder follows the UI language, so the picture matches the text
  around it. Clicking opens the full-size image in a new tab.
-->

<template>
  <figure class="ocf-help-shot">
    <a :href="src" target="_blank" rel="noopener" :aria-label="t('helpShot.zoom')">
      <img :src="src" :alt="caption || name" loading="lazy" />
    </a>
    <figcaption v-if="caption">{{ caption }}</figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'

const props = defineProps<{ name: string; caption?: string }>()
const { t, locale } = useTranslations({
  en: { helpShot: { zoom: 'Enlarge the screenshot' } },
  fr: { helpShot: { zoom: "Agrandir la capture d'écran" } }
})
const src = computed(() => `/help/screenshots/${locale.value}/${props.name}.png`)
</script>

<style scoped>
.ocf-help-shot {
  margin: 8px 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ocf-help-shot a {
  display: block;
}

.ocf-help-shot img {
  display: block;
  width: 100%;
  height: auto;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-figure);
}

.ocf-help-shot figcaption {
  font-size: var(--font-size-control);
  line-height: 1.55;
  color: var(--color-text-muted);
}

/* On a phone the picture runs edge to edge (HelpMobile.dc.html). */
@media (max-width: 768px) {
  .ocf-help-shot {
    margin: 0 -20px;
    gap: 8px;
  }

  .ocf-help-shot img {
    border-width: var(--border-width-thin) 0;
    border-radius: 0;
    box-shadow: none;
  }

  .ocf-help-shot figcaption {
    padding: 0 20px;
  }
}
</style>
