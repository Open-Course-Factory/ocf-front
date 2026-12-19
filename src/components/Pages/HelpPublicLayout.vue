<!-- The public help's frame (HelpPublic*.dc.html): a visitor from the website
     reads the same pages without the app menu. The logo leads back to the
     site, and two ways in replace the avatar. The sign-in and account pages
     (AuthLayout) use the same bar, without the two ways in. -->
<template>
  <div class="ocf-help-public">
    <header class="ocf-help-public-bar">
      <a :href="COMPANY.website" :aria-label="t('helpPublic.siteLink')" class="ocf-help-public-brand">
        <InstanceBrand />
      </a>
      <div class="ocf-help-public-tools">
        <ThemeToggle />
        <LanguageSelector />
        <template v-if="signInLinks">
          <router-link to="/login" class="btn btn-neutral">{{ t('helpPublic.login') }}</router-link>
          <router-link to="/register" class="btn btn-primary">{{ t('helpPublic.signup') }}</router-link>
        </template>
      </div>
    </header>
    <main>
      <slot><router-view /></slot>
    </main>
  </div>
</template>

<script setup lang="ts">
import { COMPANY } from '../../config/company'
import { useTranslations } from '../../composables/useTranslations'
import InstanceBrand from '../Common/InstanceBrand.vue'
import ThemeToggle from '../UI/ThemeToggle.vue'
import LanguageSelector from '../UI/LanguageSelector.vue'

withDefaults(defineProps<{ signInLinks?: boolean }>(), { signInLinks: true })

const { t } = useTranslations({
  en: { helpPublic: { siteLink: 'Labinux, back to the website', login: 'Log in', signup: 'Create an account' } },
  fr: { helpPublic: { siteLink: 'Labinux, retour au site', login: 'Se connecter', signup: 'Créer un compte' } }
})
</script>

<style scoped>
.ocf-help-public {
  min-height: 100vh;
  background: var(--color-bg-secondary);
}

.ocf-help-public-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
  padding: 10px 24px;
  background: var(--color-bg-primary);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-help-public-brand {
  display: flex;
}

.ocf-help-public-tools {
  flex: 1 1 200px;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
}
</style>
