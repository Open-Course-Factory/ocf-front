<!-- The foot of a settings page (board 460, Réglages): one "Enregistrer", then
     a status line that is always there, so "Enregistré" moves nothing. The
     default slot sits beside the button (a "Rétablir" link, say). -->
<template>
  <div class="labinux-save-row">
    <button
      type="button"
      class="labinux-btn is-primary"
      data-testid="save-button"
      :disabled="disabled || saving"
      @click="emit('save')"
    >{{ saving ? t('saveRow.saving') : t('saveRow.save') }}</button>
    <slot />
    <span role="status" class="labinux-save-row-status" data-testid="save-status">{{ saved }}</span>
  </div>
</template>

<script setup lang="ts">
import { useTranslations } from '../../composables/useTranslations'

withDefaults(defineProps<{ saving?: boolean, disabled?: boolean, saved?: string }>(), {
  saving: false,
  disabled: false,
  saved: ''
})
const emit = defineEmits<{ save: [] }>()

const { t } = useTranslations({
  en: { saveRow: { save: 'Save', saving: 'Saving…' } },
  fr: { saveRow: { save: 'Enregistrer', saving: 'Enregistrement…' } }
})
</script>

<style scoped>
.labinux-save-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.labinux-save-row-status {
  flex-basis: 100%;
  min-height: 22px;
  color: var(--color-success-text);
  font-size: var(--font-size-control);
}
</style>
