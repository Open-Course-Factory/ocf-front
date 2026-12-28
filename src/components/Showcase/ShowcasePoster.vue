<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A poster of the showcase pages: coloured art with a tag and a title, then a
 * foot that says what a click does. With a destination the whole poster is the
 * link; without one, its foot holds the button, never a button inside a link.
 */
-->

<template>
  <component :is="to ? 'router-link' : 'article'" :to="to" class="labinux-poster" :class="{ 'labinux-poster--link': to, 'labinux-poster--compact': size === 'compact', 'labinux-poster--tag-line': tagLine !== undefined }">
    <span class="labinux-poster-art" :style="artStyle">
      <Terminal :size="16" class="labinux-poster-motif" aria-hidden="true" />
      <span class="labinux-poster-tag">{{ tag }}</span>
      <span class="labinux-poster-title">{{ title }}</span>
      <span v-if="tagLine !== undefined" ref="tagLineEl" class="labinux-poster-tags" :title="tagLineCut ? tagLine : undefined">{{ tagLine }}</span>
    </span>
    <!-- Two lines, always: the posters of a row keep one size, and the whole
         text opens over the poster's lower part, so nothing beside it moves. -->
    <span v-if="description" class="labinux-poster-about">
      <span ref="clamped" class="labinux-poster-description" :title="to ? description : undefined">{{ description }}</span>
      <button v-if="overflows && !to" type="button" class="labinux-poster-more" :aria-expanded="open" data-testid="poster-more" @click="open = true">{{ t('showcasePoster.more') }}</button>
    </span>
    <span v-if="open" class="labinux-poster-full">
      <span>{{ description }}</span>
      <button type="button" class="labinux-poster-more" data-testid="poster-less" @click="open = false">{{ t('showcasePoster.less') }}</button>
    </span>
    <span class="labinux-poster-foot">
      <slot name="foot" />
      <span v-if="$slots.cta || cta" class="labinux-poster-action">
        <slot name="cta"><span class="labinux-poster-cta">{{ cta }} ›</span></slot>
      </span>
    </span>
  </component>
</template>

<script setup lang="ts">
import { Terminal } from 'lucide-vue-next'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { posterPalette, type PosterPalette } from './posterPalette'

const props = withDefaults(defineProps<{
  /** What picks its colours: a challenge's number, a class's id. */
  seed: number | string
  /** Its colours, given: a lab's, by its first tag (labPalette). */
  palette?: PosterPalette
  /** A lab's tags, on their own line under the title; '' keeps the line empty, so lab posters keep one size. */
  tagLine?: string
  tag: string
  title: string
  to?: string
  cta?: string
  /** Compact: about half the room, for a page that lists many. */
  size?: 'regular' | 'compact'
  /** What it is about, in two lines; the rest opens in place on demand. */
  description?: string
}>(), { palette: undefined, tagLine: undefined, to: undefined, cta: '', size: 'regular', description: '' })

const { t } = useTranslations({
  en: { showcasePoster: { more: 'See more', less: 'See less' } },
  fr: { showcasePoster: { more: 'Voir plus', less: 'Voir moins' } }
})

const clamped = ref<HTMLElement | null>(null)
const overflows = ref(false)
const open = ref(false)
// Only the laid-out text knows whether its two lines hold all of it.
async function measure() {
  await nextTick()
  overflows.value = !!clamped.value && clamped.value.scrollHeight > clamped.value.clientHeight + 1
}
onMounted(measure)
watch(() => props.description, () => { open.value = false; measure() })

const tagLineEl = ref<HTMLElement | null>(null)
const tagLineCut = ref(false)
// The tooltip only when the line ends in an ellipsis.
async function measureTagLine() {
  await nextTick()
  tagLineCut.value = !!tagLineEl.value && tagLineEl.value.scrollWidth > tagLineEl.value.clientWidth + 1
}
onMounted(measureTagLine)
watch(() => props.tagLine, measureTagLine)

const artStyle = computed(() => {
  const palette = props.palette ?? posterPalette(props.seed)
  return { '--poster-bg': palette.bg, '--poster-motif': palette.motif, '--poster-fg': palette.fg }
})
</script>

<style scoped>
.labinux-poster {
  position: relative;
  flex: 0 0 280px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
  text-decoration: none;
}

.labinux-poster--link:hover { text-decoration: none; border-color: var(--color-border-medium); }

.labinux-poster-art {
  position: relative;
  height: 170px;
  overflow: hidden;
  background: var(--poster-bg);
}

.labinux-poster-motif {
  position: absolute;
  right: -20px;
  top: -10px;
  /* A lucide icon takes its size from the box's font-size. */
  width: 1em;
  height: 1em;
  font-size: 150px;
  color: var(--poster-motif);
  opacity: 0.6;
}

.labinux-poster-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  border-radius: var(--border-radius-pill);
  background: #ffffff;
  color: #0f172a;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

/* The title grows upward from the bottom: clamped, so a long one never
   reaches the tag in the top corner. */
.labinux-poster-title {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 14px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  overflow: hidden;
  font-size: 22px;
  line-height: 1.15;
  font-weight: 800;
  text-wrap: balance;
  letter-spacing: -0.01em;
  color: var(--poster-fg);
}

.labinux-poster-tags {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  color: var(--poster-fg);
  opacity: 0.85;
}

/* The tags' line takes its own room under the title, so no title meets the tag. */
.labinux-poster--tag-line .labinux-poster-art {
  height: 188px;
}

.labinux-poster--tag-line .labinux-poster-title {
  bottom: 32px;
}

.labinux-poster-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  font-size: var(--font-size-control);
}

.labinux-poster-about {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 10px 16px 0;
  /* Two lines and the "more" line, kept whether or not the text needs them. */
  min-height: calc(2 * 1.45em + 1.6em + 10px);
  font-size: var(--font-size-control);
  line-height: 1.45;
  color: var(--color-text-secondary);
}

.labinux-poster-description {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
}

.labinux-poster-more {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-link);
  font-size: inherit;
  font-weight: var(--font-weight-semibold);
}

/* The whole text, over the poster below its art: the poster keeps its size. */
.labinux-poster-full {
  position: absolute;
  inset: 170px 0 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 10px 16px;
  overflow-y: auto;
  background: var(--color-bg-primary);
  font-size: var(--font-size-control);
  line-height: 1.45;
  color: var(--color-text-primary);
}

.labinux-poster-cta { font-weight: var(--font-weight-bold); color: var(--color-link); white-space: nowrap; }

.labinux-poster--compact {
  flex-basis: 200px;
}

.labinux-poster--compact .labinux-poster-art {
  height: 104px;
}

.labinux-poster--compact .labinux-poster-about {
  padding: 8px 12px 0;
  font-size: var(--font-size-sm);
}

.labinux-poster--compact .labinux-poster-full {
  inset: 104px 0 0;
  padding: 8px 12px;
  font-size: var(--font-size-sm);
}

.labinux-poster--compact .labinux-poster-motif {
  right: -14px;
  top: -6px;
  font-size: 96px;
}

.labinux-poster--compact .labinux-poster-tag {
  top: 8px;
  left: 8px;
  padding: 2px 8px;
}

.labinux-poster--compact .labinux-poster-title {
  left: 12px;
  right: 12px;
  bottom: 10px;
  font-size: var(--font-size-lg);
}

/* Too narrow for a note and its call to action side by side: one under the
   other, the foot filling the poster and the action at its bottom, so the
   actions of a row line up whatever the notes above them say. */
.labinux-poster--compact .labinux-poster-foot {
  flex: 1;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  padding: 8px 12px 10px;
  font-size: var(--font-size-sm);
}

.labinux-poster--compact .labinux-poster-action {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  /* A small button's height (35.5 px), so a one-line action in another
     poster sits on the same middle. */
  min-height: 36px;
  margin-top: auto;
}
.labinux-poster--compact.labinux-poster--tag-line .labinux-poster-art {
  height: 122px;
}

.labinux-poster--compact.labinux-poster--tag-line .labinux-poster-title {
  bottom: 28px;
}

.labinux-poster--compact .labinux-poster-tags {
  left: 12px;
  right: 12px;
  bottom: 8px;
}

/* A compact poster is narrow: its button takes the whole width, so a long
   label wraps inside the poster instead of spilling out of it. */
.labinux-poster--compact .labinux-poster-action :slotted(.btn) {
  flex: 1;
  white-space: normal;
}
</style>
