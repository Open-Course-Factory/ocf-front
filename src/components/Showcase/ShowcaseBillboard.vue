<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The big dark board of the showcase pages: a kicker, a title with its accent,
 * a hook, room for actions, and a drawn terminal window on the right. The
 * challenges and the welcome page put their own words and buttons in it.
 */
-->

<template>
  <component
    :is="tag"
    class="labinux-billboard"
    :class="{ 'labinux-billboard--backdrop': backdropUrl, 'labinux-billboard--compact': size === 'compact', 'labinux-billboard--side': size === 'compact' && !terminal }"
    :style="backdropUrl ? { '--billboard-backdrop': `url('${backdropUrl}')` } : undefined"
    :to="to"
  >
    <span class="labinux-billboard-disc" aria-hidden="true"></span>
    <div class="labinux-billboard-text">
      <div class="labinux-billboard-kicker-row">
        <span class="labinux-kicker labinux-billboard-kicker" :style="kickerPalette ? { '--kicker-bg': kickerPalette.bg, '--kicker-fg': kickerPalette.fg } : undefined">{{ kicker }}</span>
        <slot name="kicker" />
      </div>
      <component :is="headingTag" class="labinux-billboard-title">
        {{ title }}<template v-if="accent"><br><span class="labinux-billboard-accent">{{ accent }}</span></template>
      </component>
      <p v-if="hook" class="labinux-billboard-hook">{{ hook }}</p>
      <slot name="meta" />
      <slot name="status" />
      <div class="labinux-billboard-actions">
        <slot name="actions" />
      </div>
      <slot name="below" />
    </div>
    <!-- A terminal window, the frame of the landing's screenshots. -->
    <div v-if="terminal" class="labinux-billboard-window-wrap" aria-hidden="true">
      <div class="labinux-billboard-window">
        <div class="labinux-billboard-window-bar">
          <span class="labinux-billboard-light" style="background: #f87171"></span>
          <span class="labinux-billboard-light" style="background: #facc15"></span>
          <span class="labinux-billboard-light" style="background: #4ade80"></span>
          <span class="labinux-billboard-window-title">root@debian</span>
        </div>
        <pre class="labinux-billboard-console"><span class="labinux-billboard-user">root@debian</span>:<span class="labinux-billboard-path">~</span># <span class="labinux-billboard-cursor"> </span></pre>
      </div>
    </div>
  </component>
</template>

<script setup lang="ts">
import type { PosterPalette } from './posterPalette'

withDefaults(defineProps<{
  kicker: string
  title: string
  accent?: string
  hook?: string
  /** A picture behind the board: the disc and the drawn terminal step aside, keeping their room so nothing moves. */
  backdropUrl?: string | null
  tag?: string
  to?: string
  headingTag?: 'h1' | 'h2'
  /** Compact: less tall, for a page where it is one section among others. */
  size?: 'regular' | 'compact'
  /** The kicker's colours, given: a lab's, by its first tag (labPalette). */
  kickerPalette?: PosterPalette
  /** The drawn terminal; off for a board that sits beside other content. */
  terminal?: boolean
}>(), { accent: '', hook: '', backdropUrl: null, tag: 'section', to: undefined, headingTag: 'h2', size: 'regular', terminal: true })
</script>

<style scoped>
/* The board's billboard: slate, a 24 px radius, the gradient disc low left. */
.labinux-billboard {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  border-radius: 24px;
  background: var(--color-billboard-bg);
  color: var(--color-billboard-text);
  box-shadow: var(--shadow-billboard);
  text-decoration: none;
}

/* A picture, faded under a veil of the billboard's own colour: it sets
   the scene and stays behind the text and the buttons. */
.labinux-billboard--backdrop {
  --billboard-veil: color-mix(in srgb, var(--color-billboard-bg) 55%, transparent);
  background-image: linear-gradient(var(--billboard-veil), var(--billboard-veil)), var(--billboard-backdrop);
  background-size: cover;
  background-position: right center;
}

.labinux-billboard--backdrop .labinux-billboard-disc,
.labinux-billboard--backdrop .labinux-billboard-window {
  visibility: hidden;
}

.labinux-billboard:hover {
  color: var(--color-billboard-text);
  text-decoration: none;
}

.labinux-billboard:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 3px;
}

.labinux-billboard-disc {
  position: absolute;
  left: -120px;
  bottom: -200px;
  width: 460px;
  height: 460px;
  border-radius: var(--border-radius-full);
  background: var(--gradient-brand);
  opacity: 0.22;
}

.labinux-billboard-text {
  position: relative;
  flex: 1 1 480px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 44px 44px 36px;
}

.labinux-billboard-kicker-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}


.labinux-billboard-title {
  margin: 0;
  font-size: var(--font-size-display-sm);
  line-height: 1.02;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-billboard-text);
  text-wrap: balance;
}

.labinux-billboard-accent {
  color: var(--color-billboard-accent);
}

.labinux-billboard-hook {
  max-width: 520px;
  margin: 0;
  font-size: var(--font-size-lg);
  line-height: 1.55;
  color: var(--color-billboard-muted);
}

.labinux-billboard-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 20px;
}

.labinux-billboard-window-wrap {
  position: relative;
  flex: 1 1 460px;
  min-width: 0;
  display: flex;
  align-items: center;
  padding: 36px 36px 36px 0;
}

.labinux-billboard-window {
  width: 100%;
  overflow: hidden;
  border: var(--border-width-thin) solid #334155;
  border-radius: var(--border-radius-xl);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
}

.labinux-billboard-window-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: #f1f5f9;
  border-bottom: var(--border-width-thin) solid #e2e8f0;
}

.labinux-billboard-light {
  width: 12px;
  height: 12px;
  border-radius: var(--border-radius-full);
}

.labinux-billboard-window-title {
  margin-left: 10px;
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-xs);
  color: #64748b;
}

.labinux-billboard-console {
  margin: 0;
  min-height: 180px;
  padding: 18px 20px 22px;
  background: var(--terminal-bg);
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-sm);
  line-height: 1.7;
  color: #d4d4d4;
  white-space: pre-wrap;
}

.labinux-billboard-user { color: #4ade80; }
.labinux-billboard-path { color: #60a5fa; }
.labinux-billboard-cursor { background: #d4d4d4; color: #1e1e1e; }

.labinux-billboard--compact .labinux-billboard-text {
  gap: 12px;
}

.labinux-billboard--compact .labinux-billboard-title {
  font-size: var(--font-size-4xl);
}

/* A phone keeps its own sides, below. */
@media (min-width: 601px) {
  .labinux-billboard--compact .labinux-billboard-text {
    padding: 28px 36px 26px;
  }

  .labinux-billboard--compact .labinux-billboard-window-wrap {
    padding: 24px 28px 24px 0;
  }
}

/* Compact without its terminal: a board beside other content, about as tall as it. */
.labinux-billboard--side .labinux-billboard-text {
  gap: 10px;
  padding: 22px 28px;
}

.labinux-billboard--side .labinux-billboard-title {
  font-size: var(--font-size-3xl);
}

.labinux-billboard--side .labinux-billboard-hook {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: var(--font-size-base);
}

.labinux-billboard--compact .labinux-billboard-console {
  min-height: 120px;
}

/* A phone: the text and the window share the card's 20 px sides. */
@media (max-width: 600px) {
  .labinux-billboard-text {
    flex-basis: 100%;
    padding: 28px 20px 20px;
  }

  .labinux-billboard-window-wrap {
    flex-basis: 100%;
    padding: 0 20px 24px;
  }
}
</style>
