<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The header tools of a monitoring page (useLiveRefresh): when the figures
 * were last refreshed, or that a refresh failed, then "Actualiser". The
 * sentence grows leftwards, so the button never moves.
 */
-->
<template>
  <div class="labinux-refresh-status">
    <span role="status" class="labinux-refresh-status-text" :class="{ 'is-failed': failed }" data-testid="refresh-status">{{ sentence }}</span>
    <button type="button" class="labinux-btn" data-testid="refresh-button" :disabled="refreshing" @click="emit('refresh')">
      <RefreshCw :size="16" :class="{ 'ocf-spin': refreshing }" aria-hidden="true" />
      {{ t('refreshStatus.refresh') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { currentUserTimezone } from '../../composables/useFormatters'
import { intlLocale } from '../../utils/formatters'

const props = defineProps<{ refreshedAt: Date | null, failed: boolean, refreshing: boolean }>()
const emit = defineEmits<{ refresh: [] }>()

const { t, locale } = useTranslations({
  en: {
    refreshStatus: {
      refresh: 'Refresh',
      at: 'Refreshed at {time}',
      failed: 'The refresh failed: these figures are from {time}.',
      failedNever: 'The refresh failed.'
    }
  },
  fr: {
    refreshStatus: {
      refresh: 'Actualiser',
      at: 'Actualisé à {time}',
      failed: 'L\'actualisation a échoué\u00a0: les chiffres datent de {time}.',
      failedNever: 'L\'actualisation a échoué.'
    }
  }
})

const sentence = computed(() => {
  if (!props.refreshedAt) return props.failed ? t('refreshStatus.failedNever') : ''
  const time = props.refreshedAt.toLocaleTimeString(intlLocale(locale.value), {
    hour: '2-digit', minute: '2-digit', timeZone: currentUserTimezone()
  })
  return t(props.failed ? 'refreshStatus.failed' : 'refreshStatus.at', { time })
})
</script>

<style scoped>
.labinux-refresh-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px 12px;
}

.labinux-refresh-status-text {
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
  text-align: right;
}

.labinux-refresh-status-text.is-failed {
  color: var(--color-danger-text);
}
</style>
