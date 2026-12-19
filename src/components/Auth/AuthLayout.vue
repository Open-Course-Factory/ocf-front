<!-- The one frame of the sign-in and account pages (board 452, decision 1):
     the public help's bar (logo back to the site, theme, language), one card,
     and the way back to the website under it. The line under the title is a
     reserved box: a form's error takes its place, so the fields and the
     button never move (decision 3). A status page (verification, mail sent)
     puts its icon above the title instead. -->
<template>
  <HelpPublicLayout :sign-in-links="false">
    <div class="labinux-auth">
      <section class="labinux-auth-card" :class="{ 'labinux-auth-card--wide': wide }">
        <span v-if="icon" class="labinux-auth-tile" :class="`labinux-auth-tile--${tone}`" aria-hidden="true">
          <component :is="icon" :size="24" :class="{ 'ocf-spin': iconSpins }" />
        </span>
        <h1 class="labinux-auth-title">{{ title }}</h1>
        <div v-if="error" class="labinux-notice is-danger labinux-auth-lead" role="alert" data-testid="auth-error">
          <CircleAlert :size="18" aria-hidden="true" />
          <span><slot name="error">{{ error }}</slot></span>
        </div>
        <p v-else-if="lead" class="labinux-auth-lead labinux-auth-lead--text" data-testid="auth-lead">{{ lead }}</p>
        <slot />
      </section>
      <a :href="COMPANY.website" class="labinux-auth-site-link" data-testid="auth-site-link">
        <ChevronLeft :size="16" aria-hidden="true" />{{ t('authLayout.backToSite', { site: siteName }) }}
      </a>
    </div>
  </HelpPublicLayout>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { ChevronLeft, CircleAlert } from 'lucide-vue-next'
import { COMPANY } from '../../config/company'
import { useTranslations } from '../../composables/useTranslations'
import HelpPublicLayout from '../Pages/HelpPublicLayout.vue'

withDefaults(defineProps<{
  title: string
  /** The line under the title. Without it, an error still has its box. */
  lead?: string
  error?: string
  /** A status page's icon, in a 48 px disc above the title. */
  icon?: Component
  tone?: 'info' | 'success' | 'warning' | 'danger'
  iconSpins?: boolean
  /** The sign-up form's 640 px card; every other page is 440 px. */
  wide?: boolean
}>(), { lead: '', error: '', icon: undefined, tone: 'info' })

const siteName = new URL(COMPANY.website).hostname.replace(/^www\./, '')

const { t } = useTranslations({
  en: { authLayout: { backToSite: 'Back to {site}' } },
  fr: { authLayout: { backToSite: 'Retour au site {site}' } }
})
</script>

<style scoped>
.labinux-auth {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 56px 16px 40px;
}

.labinux-auth-card {
  display: flex;
  flex-direction: column;
  gap: 20px;
  box-sizing: border-box;
  width: min(440px, 100%);
  padding: 32px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-primary);
}

.labinux-auth-card--wide {
  width: min(640px, 100%);
}

.labinux-auth-tile {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
}

.labinux-auth-tile--info { background: var(--color-primary-bg); color: var(--color-link); }
.labinux-auth-tile--success { background: var(--color-success-bg); color: var(--color-success-text); }
.labinux-auth-tile--warning { background: var(--color-warning-bg); color: var(--color-warning-text); }
.labinux-auth-tile--danger { background: var(--color-danger-bg); color: var(--color-danger-text); }

.labinux-auth-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: 1.25;
}

/* One box for the line and the error: same height, same place. Three lines
   high, for the longest error shown there (the sign-in's, in French); the
   board's 68 px let that one push the fields down. */
.labinux-auth-lead {
  box-sizing: border-box;
  min-height: 89px;
  margin-top: -12px;
}

/* The error in that box: the shared notice, tightened to the box's three
   lines (board 452), the icon on the first line, links in its own colour. */
.labinux-notice.labinux-auth-lead {
  flex-wrap: nowrap;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  font-size: var(--font-size-control);
}

.labinux-notice.labinux-auth-lead > svg {
  margin-top: 2px;
}

.labinux-notice.labinux-auth-lead :deep(a) {
  color: inherit;
  font-weight: var(--font-weight-semibold);
}

.labinux-auth-lead--text {
  margin-bottom: 0;
  padding: 12px 0;
  border: var(--border-width-thin) solid transparent;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-auth-site-link {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.labinux-auth-site-link:hover {
  color: var(--color-text-primary);
}
</style>
