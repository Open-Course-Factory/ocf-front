<template>
  <div class="empty-state-page">
    <div class="empty-state-page-content">
      <div class="empty-state-page-icon">
        <component :is="icon" :size="28" aria-hidden="true" />
      </div>

      <h3 class="empty-state-page-title">{{ title }}</h3>

      <p class="empty-state-page-description">{{ description }}</p>

      <button
        v-if="actionText"
        class="btn btn-primary empty-state-page-action"
        @click="handleAction"
      >
        <component :is="actionIcon" v-if="actionIcon" :size="16" aria-hidden="true" />
        {{ actionText }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { Inbox } from 'lucide-vue-next'

interface Props {
  icon?: Component
  title: string
  description: string
  actionText?: string
  actionIcon?: Component
}

interface Emits {
  (e: 'action'): void
}

withDefaults(defineProps<Props>(), {
  icon: () => Inbox
})

const emit = defineEmits<Emits>()

const handleAction = () => {
  emit('action')
}
</script>

<style scoped>
@keyframes empty-state-fade-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.empty-state-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 300px;
  padding: var(--spacing-xl);
}

.empty-state-page-content {
  max-width: 420px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-md);
  animation: empty-state-fade-in 0.4s ease-out both;
}

.empty-state-page-icon {
  width: 80px;
  height: 80px;
  border-radius: var(--border-radius-full);
  background: var(--color-bg-tertiary);
  border: 1.5px dashed var(--color-border-light);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: var(--spacing-xs);
  color: var(--color-text-muted);
}

.empty-state-page-icon svg {
  opacity: 0.7;
}

.empty-state-page-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-medium);
  letter-spacing: -0.01em;
}

.empty-state-page-description {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-base);
  line-height: 1.6;
  max-width: 360px;
}

.empty-state-page-action {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin-top: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-lg);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
}

/* Responsive Design */
@media (max-width: 768px) {
  .empty-state-page {
    min-height: 240px;
    padding: var(--spacing-lg);
  }

  .empty-state-page-icon {
    width: 64px;
    height: 64px;
  }

  .empty-state-page-title {
    font-size: var(--font-size-lg);
  }

  .empty-state-page-description {
    font-size: var(--font-size-sm);
  }

  .empty-state-page-action {
    width: 100%;
    padding: var(--spacing-sm) var(--spacing-md);
  }
}
</style>
