<!--
  Why a session or a machine is over, in the tone of its end state
  (useEndStateConfig), with the ways on when the page offers them here.
-->
<template>
  <div class="session-end-banner" :class="`end-banner--${config.tone}`" role="status">
    <div class="end-banner-left">
      <i :class="config.icon" class="end-banner-icon" aria-hidden="true"></i>
      <div class="end-banner-text">
        <strong class="end-banner-title">{{ config.title }}</strong>
        <span class="end-banner-body">{{ config.body }}</span>
      </div>
    </div>
    <div v-if="actions || config.primary.kind === 'action' || config.secondary?.kind === 'action'" class="end-banner-actions">
      <button v-if="config.primary.kind === 'action'" type="button" class="end-banner-btn-primary" :class="`end-banner--${config.tone}`" :disabled="busy" @click="emit('action', config.primary.actionKey)">
        {{ config.primary.label }}
      </button>
      <router-link v-if="config.primary.kind === 'route'" :to="config.primary.route" class="end-banner-btn-primary" :class="`end-banner--${config.tone}`">
        {{ config.primary.label }}
      </router-link>
      <router-link v-if="config.secondary && config.secondary.kind === 'route'" :to="config.secondary.route" class="end-banner-btn-secondary">
        {{ config.secondary.label }}
      </router-link>
      <button v-if="config.secondary && config.secondary.kind === 'action'" type="button" class="end-banner-btn-secondary" :disabled="busy" data-testid="end-banner-secondary" @click="emit('action', config.secondary.actionKey)">
        {{ config.secondary.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { EndStateActionKey, EndStateConfig } from '../../composables/useEndStateConfig'

defineProps<{
  config: EndStateConfig
  /** Offers the pages to go on to; an action in place is always offered. */
  actions?: boolean
  /** Its action is under way. */
  busy?: boolean
}>()
const emit = defineEmits<{ action: [key: EndStateActionKey] }>()
</script>

<style scoped>
.session-end-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-md);
  padding: var(--spacing-md) var(--spacing-lg);
  margin-bottom: var(--spacing-md);
  border: var(--border-width-medium) solid var(--color-border);
  border-radius: var(--border-radius-md);
  background-color: var(--color-bg-secondary);
}

.session-end-banner.end-banner--success { border-color: var(--color-success); }
.session-end-banner.end-banner--info { border-color: var(--color-info); }
.session-end-banner.end-banner--warning { border-color: var(--color-warning); }
.session-end-banner.end-banner--danger { border-color: var(--color-danger); }

.end-banner-left {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  flex: 1;
  min-width: 0;
}

.end-banner-icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
}

.end-banner--success .end-banner-icon { color: var(--color-success); }
.end-banner--info .end-banner-icon { color: var(--color-info); }
.end-banner--warning .end-banner-icon { color: var(--color-warning); }
.end-banner--danger .end-banner-icon { color: var(--color-danger); }

.end-banner-text {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.end-banner-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.end-banner-body {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.end-banner-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  flex-shrink: 0;
}

.end-banner-btn-primary {
  display: inline-flex;
  align-items: center;
  padding: var(--spacing-xs) var(--spacing-md);
  border: 0;
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-decoration: none;
  color: var(--color-white);
  white-space: nowrap;
  transition: opacity var(--transition-fast);
}

.end-banner-btn-primary:hover { opacity: 0.9; }
.end-banner-btn-primary:disabled { opacity: 0.6; cursor: default; }

.end-banner-btn-primary.end-banner--success { background-color: var(--color-success); }
.end-banner-btn-primary.end-banner--info { background-color: var(--color-info); }
.end-banner-btn-primary.end-banner--warning { background-color: var(--color-warning); }
.end-banner-btn-primary.end-banner--danger { background-color: var(--color-danger); }

.end-banner-btn-secondary {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  text-decoration: underline;
  white-space: nowrap;
}

.end-banner-btn-secondary:hover {
  color: var(--color-text-primary);
}

@media (max-width: 768px) {
  .session-end-banner {
    flex-direction: column;
    align-items: flex-start;
  }

  .end-banner-actions {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
