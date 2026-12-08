<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The frame of the public challenge pages (/challenges, /challenges/N): no account, so
 * no app menu. The brand, what the page is about (the heading slot), its own
 * tools (a running challenge's clock and way out), the theme and the language;
 * then an optional notice band, then the page.
 */
-->

<template>
  <div class="ocf-challenge-shell">
    <!-- A running challenge: the player's header, full width. Elsewhere the
         site's header, in the 1320 px column of the boards. -->
    <header class="ocf-challenge-shell-header" :class="{ 'ocf-challenge-shell-header--site': !$slots.heading }">
      <div class="ocf-challenge-shell-bar">
        <router-link to="/challenges" class="ocf-challenge-shell-brand"><InstanceBrand /></router-link>
        <div v-if="$slots.heading" class="ocf-challenge-shell-heading"><slot name="heading" /></div>
        <nav v-else-if="nav !== 'none'" class="ocf-challenge-shell-nav" :aria-label="t('challengeShell.nav')">
          <router-link to="/challenges" class="ocf-challenge-shell-link ocf-challenge-shell-link--current">{{ t('challengeShell.challenges') }}</router-link>
          <a v-if="nav === 'full'" href="#how" class="ocf-challenge-shell-link">{{ t('challengeShell.how') }}</a>
          <a :href="TRAINER_CTA_URL" class="ocf-challenge-shell-link" target="_blank" rel="noopener">{{ t('challengeShell.trainers') }}</a>
        </nav>
        <div class="ocf-challenge-shell-tools">
          <slot name="tools" />
          <ThemeToggle class="ocf-challenge-shell-theme" />
          <LanguageSelector variant="segmented" class="ocf-challenge-shell-lang" />
          <router-link v-if="nav === 'full'" to="/login" class="ocf-challenge-shell-platform">{{ t('challengeShell.platform') }}</router-link>
          <slot name="exit" />
        </div>
      </div>
    </header>
    <div v-if="$slots.notice" class="ocf-challenge-shell-notice" role="note"><slot name="notice" /></div>
    <main class="ocf-challenge-shell-main">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useTranslations } from '../../composables/useTranslations'
import InstanceBrand from '../Common/InstanceBrand.vue'
import LanguageSelector from '../UI/LanguageSelector.vue'
import ThemeToggle from '../UI/ThemeToggle.vue'
import { TRAINER_CTA_URL } from '../../services/domain/challenges/publicChallengeService'

// The site header's links: all of them on the home page, the challenges and
// the trainers' page elsewhere, none on the result (the boards).
withDefaults(defineProps<{ nav?: 'full' | 'short' | 'none' }>(), { nav: 'short' })

const { t } = useTranslations({
  en: { challengeShell: { nav: 'Navigation', challenges: 'Challenges', how: 'How it works', trainers: 'Labinux for trainers', platform: 'Go to the platform' } },
  fr: { challengeShell: { nav: 'Navigation', challenges: 'Les défis', how: 'Comment ça marche', trainers: 'Labinux pour les formateurs', platform: 'Accéder à la plateforme' } }
})
</script>

<style scoped>
/* One screen high: the header stays in view and the page scrolls under it,
   so a running challenge can fill exactly what is left. */
.ocf-challenge-shell {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.ocf-challenge-shell-header {
  background: var(--color-bg-primary);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-challenge-shell-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
  padding: 10px 24px;
}

.ocf-challenge-shell-header--site .ocf-challenge-shell-bar {
  max-width: 1320px;
  margin: 0 auto;
  gap: 12px 28px;
  padding: 16px 32px;
}

.ocf-challenge-shell-brand {
  display: flex;
  color: var(--color-text-primary);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
}

.ocf-challenge-shell-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.ocf-challenge-shell-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
}

.ocf-challenge-shell-link {
  color: var(--color-text-muted);
  text-decoration: none;
}

.ocf-challenge-shell-link--current {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-bold);
}

.ocf-challenge-shell-tools {
  flex: 1 1 200px;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
}

.ocf-challenge-shell-platform {
  padding: 11px 20px;
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-pill);
  background: var(--color-bg-primary);
  color: var(--color-text-secondary);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.ocf-challenge-shell-notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  padding: 9px 24px;
  background: var(--color-success-bg);
  border-bottom: var(--border-width-thin) solid var(--color-success-border);
  color: var(--color-success-text);
  font-size: var(--font-size-control);
}

.ocf-challenge-shell-main {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding: var(--spacing-md);
}
/* A phone: one row. The site's header keeps the brand and the language; a
   running challenge's keeps the brand, its number, its clock and the way out,
   so the console gets the screen. */
/* Mid widths: the in-page "how" link goes (the section is just below), so
   the tools stay on the header's one line. */
@media (max-width: 1180px) {
  .ocf-challenge-shell-link[href="#how"] { display: none; }
  .ocf-challenge-shell-tools { flex-wrap: nowrap; }
}

@media (max-width: 600px) {
  .ocf-challenge-shell-bar,
  .ocf-challenge-shell-header--site .ocf-challenge-shell-bar {
    flex-wrap: nowrap;
    gap: 8px;
    padding: 8px 12px;
  }

  .ocf-challenge-shell-tools {
    flex: 1 1 auto;
    flex-wrap: nowrap;
    gap: 8px;
  }

  .ocf-challenge-shell-nav,
  .ocf-challenge-shell-theme,
  .ocf-challenge-shell-platform {
    display: none;
  }

  .ocf-challenge-shell-header:not(.ocf-challenge-shell-header--site) .ocf-challenge-shell-lang {
    display: none;
  }

  .ocf-challenge-shell-header:not(.ocf-challenge-shell-header--site) .ocf-challenge-shell-brand :deep(img) {
    height: 24px;
  }

  .ocf-challenge-shell-notice {
    padding: 6px 12px;
  }

  .ocf-challenge-shell-main {
    padding: var(--spacing-sm);
  }
}
</style>
