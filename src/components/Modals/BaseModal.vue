<!--
  The one modal shell (board 449): a header row with the title and the close
  button, a scrolling body, a footer with Cancel then the main action. An
  alertdialog (a confirmation) drops the borders and the close button.
-->
<template>
  <div v-if="visible" class="base-modal-overlay" @click="handleDismiss">
    <div
      ref="containerRef"
      class="base-modal-container"
      :class="[`base-modal-${size}`, { 'base-modal-no-padding': noPadding, 'is-alert': role === 'alertdialog' }]"
      :role="role"
      aria-modal="true"
      :aria-labelledby="title ? titleId : undefined"
      tabindex="-1"
      @click.stop
      @keydown.esc.stop="handleDismiss"
    >
      <div
        v-if="$slots.header || title || hasCloseButton"
        class="base-modal-header"
        :class="{ 'is-bare': !$slots.header && !title }"
      >
        <slot name="header">
          <h2 v-if="title" :id="titleId" class="base-modal-title">
            <component :is="titleIcon" v-if="titleIcon" :size="20" class="base-modal-title-icon" aria-hidden="true" />
            {{ title }}
          </h2>
        </slot>
        <button
          v-if="hasCloseButton"
          type="button"
          class="base-modal-close labinux-icon-btn"
          :aria-label="closeLabel || t('baseModal.close')"
          @click="closeModal"
        >
          <X :size="20" aria-hidden="true" />
        </button>
      </div>

      <div class="base-modal-content">
        <div v-if="isLoading" class="base-modal-loading">
          <Loader2 :size="20" class="ocf-spin" aria-hidden="true" />
          {{ loadingText || t('baseModal.loading') }}
        </div>

        <div v-else-if="successMessage" class="alert alert-success" role="status">
          <CheckCircle2 :size="18" aria-hidden="true" />
          {{ successMessage }}
        </div>

        <div v-else-if="errorMessage" class="alert alert-danger" role="alert">
          <AlertTriangle :size="18" aria-hidden="true" />
          {{ errorMessage }}
        </div>

        <slot v-else></slot>
      </div>

      <div v-if="$slots.footer || showDefaultFooter" class="base-modal-footer">
        <slot name="footer">
          <button
            v-if="showDefaultFooter && cancelText"
            type="button"
            class="labinux-btn btn btn-secondary"
            :data-testid="cancelTestId || undefined"
            :disabled="isLoading"
            @click="closeModal"
          >
            <component :is="cancelIcon" v-if="cancelIcon" :size="16" aria-hidden="true" />
            {{ cancelText }}
          </button>
          <button
            v-if="showDefaultFooter && confirmText"
            type="button"
            :class="['labinux-btn', 'base-modal-confirm', 'btn', confirmVariant === 'danger' ? 'is-danger btn-danger' : 'is-primary btn-primary']"
            :data-testid="confirmTestId || undefined"
            :disabled="confirmDisabled || isLoading"
            @click="handleConfirm"
          >
            <component :is="confirmIcon" v-if="confirmIcon" :size="16" aria-hidden="true" />
            {{ confirmText }}
          </button>
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch, type Component } from 'vue'
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'

interface Props {
  visible: boolean
  isLoading?: boolean
  loadingText?: string
  successMessage?: string
  errorMessage?: string
  title?: string
  titleIcon?: Component
  showClose?: boolean
  closeLabel?: string
  closeOnOverlayClick?: boolean
  size?: 'small' | 'medium' | 'large' | 'xlarge'
  noPadding?: boolean
  showDefaultFooter?: boolean
  confirmText?: string
  confirmIcon?: Component
  confirmDisabled?: boolean
  cancelText?: string
  cancelIcon?: Component
  /** `danger` for a confirm that disrupts or destroys something. */
  confirmVariant?: 'primary' | 'danger'
  confirmTestId?: string
  cancelTestId?: string
  /** `alertdialog` for a confirmation the person must answer. */
  role?: 'dialog' | 'alertdialog'
}

const props = withDefaults(defineProps<Props>(), {
  isLoading: false,
  loadingText: '',
  successMessage: '',
  errorMessage: '',
  title: '',
  showClose: true,
  closeLabel: '',
  closeOnOverlayClick: true,
  size: 'medium',
  noPadding: false,
  showDefaultFooter: false,
  confirmText: '',
  confirmDisabled: false,
  cancelText: '',
  confirmVariant: 'primary',
  confirmTestId: '',
  cancelTestId: '',
  role: 'dialog'
});

const emit = defineEmits<{
  close: []
  confirm: []
}>();

const hasCloseButton = computed(() => props.showClose && !props.isLoading && props.role !== 'alertdialog');

function closeModal() {
  emit('close');
}

function handleConfirm() {
  emit('confirm');
}

// Escape shares the overlay gate: closeOnOverlayClick=false protects unsaved edits from both.
function handleDismiss() {
  if (props.closeOnOverlayClick && !props.isLoading) {
    closeModal();
  }
}

const { t } = useTranslations({
  en: { baseModal: { close: 'Close', loading: 'Loading...' } },
  fr: { baseModal: { close: 'Fermer', loading: 'Chargement...' } }
});

const titleId = useId();
const containerRef = ref<HTMLElement | null>(null);
let opener: HTMLElement | null = null;

function restoreFocus() {
  if (opener?.isConnected) opener.focus();
  opener = null;
}

// The container exists exactly while the modal is open (v-if).
watch(containerRef, (el) => {
  if (!el) return restoreFocus();
  opener = document.activeElement as HTMLElement | null;
  if (!el.contains(document.activeElement)) {
    (el.querySelector<HTMLElement>('[autofocus]') ?? el).focus();
  }
}, { flush: 'post' });

onBeforeUnmount(restoreFocus);
</script>

<style scoped>
.base-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-index-modal);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  box-sizing: border-box;
  padding: 48px 16px;
  background-color: var(--overlay-bg);
  animation: fadeIn var(--transition-slow) ease-in-out;
}

.base-modal-container {
  position: relative;
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 96px);
  overflow: hidden;
  border-radius: var(--border-radius-xl);
  background-color: var(--color-bg-primary);
  box-shadow: var(--shadow-xl);
  outline: none;
  animation: slideIn var(--transition-slow) ease-in-out;
}

.base-modal-small {
  width: min(440px, 100%);
}

.base-modal-medium {
  width: min(640px, 100%);
}

.base-modal-large {
  width: min(800px, 100%);
}

.base-modal-xlarge {
  width: min(1200px, 100%);
}


.base-modal-container.is-alert {
  margin-top: 72px;
}

.base-modal-header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 12px;
  padding: 18px 24px;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

/* Only the close button: it floats over the body, with no empty ruled bar. */
.base-modal-header.is-bare {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
  padding: 0;
  border-bottom: 0;
}

.base-modal-title-icon {
  flex-shrink: 0;
}

.base-modal-title {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  line-height: 1.3;
}

.base-modal-close {
  margin-left: auto;
  color: var(--color-text-muted);
}

.base-modal-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
  scrollbar-width: thin;
  scrollbar-color: var(--color-border) transparent;
}

.base-modal-no-padding .base-modal-content {
  padding: 0;
}

.base-modal-footer {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding: 14px 24px;
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

/* ponytail: the default buttons keep the old `btn btn-*` classes only because
   about sixty unit and E2E selectors find them that way; their look is the
   board's (.labinux-btn), so the global .btn hover lift is cancelled here.
   Drop them once those selectors use data-testid. */
.base-modal-footer .labinux-btn.btn {
  padding: 0 16px;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  line-height: 1.2;
  transform: none;
  box-shadow: none;
}

.base-modal-footer .labinux-btn.is-primary.btn,
.base-modal-footer .labinux-btn.is-danger.btn {
  padding: 0 18px;
}

.base-modal-footer .labinux-btn.btn-secondary {
  border: var(--border-width-thin) solid var(--color-border-medium);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
}

.base-modal-footer .labinux-btn.btn-secondary:hover:not(:disabled) {
  background: var(--color-bg-tertiary);
  color: var(--color-text-primary);
}

.base-modal-footer .base-modal-confirm.is-primary {
  min-width: 140px;
}

/* A confirmation reads as one block: no rules between its parts. */
.is-alert .base-modal-header {
  padding: 22px 24px 8px;
  border-bottom: 0;
}

.is-alert .base-modal-content {
  padding: 0 24px;
}

.is-alert .base-modal-footer {
  padding: 16px 24px 20px;
  border-top: 0;
}

.base-modal-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-md);
  padding: var(--spacing-xl);
  color: var(--color-text-secondary);
  font-size: var(--font-size-lg);
}

.alert {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-base);
}

.alert-success {
  border: var(--border-width-thin) solid var(--color-success-border);
  background-color: var(--color-success-bg);
  color: var(--color-success-text);
}

.alert-danger {
  border: var(--border-width-thin) solid var(--color-danger-border);
  background-color: var(--color-danger-bg);
  color: var(--color-danger-text);
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideIn {
  from { transform: translateY(-20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

@media (max-width: 768px) {
  .base-modal-overlay {
    padding: 16px 8px;
  }

  .base-modal-container {
    max-height: calc(100vh - 32px);
  }
}
</style>
