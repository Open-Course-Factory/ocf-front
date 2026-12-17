<template>
  <div>
    <button
      type="button"
      class="labinux-feedback-button"
      :title="t('feedback.tooltip')"
      :aria-label="t('feedback.tooltip')"
      data-testid="feedback-open"
      @click="showModal = true"
    >
      <MessageSquare :size="18" aria-hidden="true" />
      <span class="labinux-feedback-label">{{ t('feedback.label') }}</span>
    </button>

    <!-- Out of the app bar, whose stacking order would hold it. -->
    <Teleport to="body">
      <FeedbackModal
        :visible="showModal"
        @close="showModal = false"
      />
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { MessageSquare } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import FeedbackModal from './FeedbackModal.vue'

const showModal = ref(false)

const { t } = useTranslations({
  en: {
    feedback: {
      label: 'Feedback',
      tooltip: 'Send feedback'
    }
  },
  fr: {
    feedback: {
      label: 'Feedback',
      tooltip: 'Envoyer un retour'
    }
  }
})
</script>

<style scoped>
.labinux-feedback-button {
  min-width: 40px;
  height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  padding: 0 10px;
  border: 0;
  border-radius: var(--border-radius-lg);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.labinux-feedback-button:hover {
  background: var(--color-bg-tertiary);
  color: var(--color-text-primary);
}

@media (max-width: 768px) {
  .labinux-feedback-label {
    display: none;
  }
}
</style>
