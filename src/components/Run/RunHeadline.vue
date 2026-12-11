<!--
  What a page says above a run's steps: a challenge's headline, its time and
  its promise, and the whole alert folded under them.
-->
<template>
  <Billboard class="labinux-run-headline">
    <p class="ocf-billboard-title">{{ sentence }} <span class="ocf-billboard-accent">{{ t('runHeadline.minutes', { minutes: headline.minutes }) }}</span></p>
    <p class="ocf-billboard-text">{{ headline.hook }}</p>
  </Billboard>
  <details v-if="alert" class="labinux-run-alert" data-testid="challenge-alert">
    <summary>{{ t('runHeadline.readAlert') }}</summary>
    <div class="markdown-content" v-html="alert"></div>
  </details>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Billboard from '../UI/Billboard.vue'
import { useTranslations } from '../../composables/useTranslations'
import { renderKillercodaMarkdown } from '../../utils/killercodaMarkdown'
import type { RunHeadline } from '../../types/runRuntime'

const props = defineProps<{ headline: RunHeadline }>()

const { t } = useTranslations({
  en: { runHeadline: { minutes: '{minutes} minutes.', readAlert: 'Read the full alert' } },
  fr: { runHeadline: { minutes: '{minutes} minutes.', readAlert: 'Lire l\'alerte en entier' } }
})

// A sentence: the title, closed by a full stop.
const sentence = computed(() => /[.!?…]$/.test(props.headline.title) ? props.headline.title : `${props.headline.title}.`)
const alert = computed(() => renderKillercodaMarkdown(props.headline.alert ?? ''))
</script>

<style scoped>
.labinux-run-headline {
  padding: 22px 22px 20px;
  flex-shrink: 0;
}

.labinux-run-alert {
  flex-shrink: 0;
  padding: 10px 22px;
  border-bottom: 1px solid var(--color-border-light);
}

.labinux-run-alert summary {
  cursor: pointer;
  font-weight: 600;
  color: var(--color-primary);
}

/* The panel already shows the challenge's title. */
.labinux-run-alert :deep(h1) {
  display: none;
}
</style>
