<!-- "Retour à la connexion", closing the card of the password pages. -->
<template>
  <router-link to="/login" class="labinux-auth-back" data-testid="back-to-login">
    <ChevronLeft :size="16" aria-hidden="true" />{{ t('backToLogin.label') }}
  </router-link>
</template>

<script setup lang="ts">
import { ChevronLeft } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'

const { t } = useTranslations({
  en: { backToLogin: { label: 'Back to sign-in' } },
  fr: { backToLogin: { label: 'Retour à la connexion' } }
})
</script>
