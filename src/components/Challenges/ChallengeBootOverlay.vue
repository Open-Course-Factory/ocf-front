<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Laid over a challenge's console while its machine boots, so nothing moves
 * when it lifts: what the boot is doing, from ocf-core's provisioning phase
 * (the system comes up while the terminal is created, then the lab's setup).
 */
-->

<template>
  <div class="ocf-challenge-boot" role="status" data-testid="challenge-preparing">
    <span class="ocf-challenge-boot-title">{{ t('challengeBoot.title') }}</span>
    <ol class="ocf-challenge-boot-phases">
      <li v-for="p in phases" :key="p.key" class="ocf-challenge-boot-phase" :class="`ocf-challenge-boot-phase--${p.state}`">
        <span class="ocf-challenge-boot-mark" aria-hidden="true">{{ p.state === 'done' ? '✓' : '' }}</span>
        {{ t(`challengeBoot.${p.key}`) }}<template v-if="p.state === 'now'"> · {{ t('challengeBoot.seconds', { seconds: elapsed }) }}</template>
      </li>
    </ol>
    <span class="ocf-challenge-boot-note">{{ t('challengeBoot.note') }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { useTranslations } from '../../composables/useTranslations'

const props = defineProps<{ phase?: string }>()

const { t } = useTranslations({
  en: { challengeBoot: { title: 'Your machine is starting in your browser', system: 'Starting the system', lab: 'Preparing the lab', seconds: '{seconds}\u00a0s', note: 'The clock starts when your terminal opens.' } },
  fr: { challengeBoot: { title: 'Votre machine démarre dans votre navigateur', system: 'Démarrage du système', lab: 'Préparation du lab', seconds: '{seconds}\u00a0s', note: 'Le chrono part quand votre terminal s\'ouvre.' } }
})

// How long the running phase has run: a long setup must not look stalled.
const phaseStartedAt = ref(Date.now())
const now = ref(Date.now())
const ticker = setInterval(() => { now.value = Date.now() }, 1000)
onBeforeUnmount(() => clearInterval(ticker))
const elapsed = computed(() => Math.floor((now.value - phaseStartedAt.value) / 1000))

// Every phase after the terminal's creation is the lab's setup.
const onLab = computed(() => !!props.phase && props.phase !== 'terminal_creation')
watch(onLab, () => { phaseStartedAt.value = now.value = Date.now() })

const phases = computed(() => [
  { key: 'system', state: onLab.value ? 'done' : 'now' },
  { key: 'lab', state: onLab.value ? 'now' : 'todo' }
])
</script>

<style scoped>
/* The board's boot overlay: dark slate over the console box. Its colours are
   the console's own, the same in both themes. */
.ocf-challenge-boot {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 22px;
  padding: 20px;
  text-align: center;
  border-radius: var(--border-radius-md);
  background: rgba(15, 23, 42, 0.92);
  color: #ffffff;
}

.ocf-challenge-boot-title {
  font-size: 22px;
  font-weight: var(--font-weight-bold);
}

.ocf-challenge-boot-phases {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: min(340px, 100%);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ocf-challenge-boot-phase {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: var(--font-size-base);
  color: #94a3b8;
}

.ocf-challenge-boot-mark {
  flex: 0 0 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-full);
  background: rgba(255, 255, 255, 0.12);
  font-size: var(--font-size-sm);
  font-weight: 800;
}

.ocf-challenge-boot-phase--done { color: #e2e8f0; }
.ocf-challenge-boot-phase--done .ocf-challenge-boot-mark { background: var(--color-success-dot); color: #0f172a; }
.ocf-challenge-boot-phase--now { color: #ffffff; }
.ocf-challenge-boot-phase--now .ocf-challenge-boot-mark { background: var(--color-primary); color: #ffffff; animation: ocf-challenge-boot-pulse 1.4s ease-in-out infinite; }

@keyframes ocf-challenge-boot-pulse {
  50% { box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.25); }
}

@media (prefers-reduced-motion: reduce) {
  .ocf-challenge-boot-phase--now .ocf-challenge-boot-mark { animation: none; }
}

.ocf-challenge-boot-note {
  font-size: var(--font-size-control);
  color: #94a3b8;
}
</style>
