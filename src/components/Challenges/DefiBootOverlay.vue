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
  <div class="ocf-defi-boot" role="status" data-testid="defi-preparing">
    <span class="ocf-defi-boot-title">{{ t('defiBoot.title') }}</span>
    <ol class="ocf-defi-boot-phases">
      <li v-for="p in phases" :key="p.key" class="ocf-defi-boot-phase" :class="`ocf-defi-boot-phase--${p.state}`">
        <span class="ocf-defi-boot-mark" aria-hidden="true">{{ p.state === 'done' ? '✓' : p.state === 'now' ? '…' : '' }}</span>
        {{ t(`defiBoot.${p.key}`) }}
      </li>
    </ol>
    <span class="ocf-defi-boot-note">{{ t('defiBoot.note') }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'

const props = defineProps<{ phase?: string }>()

const { t } = useTranslations({
  en: { defiBoot: { title: 'Your machine is starting in your browser', system: 'Starting the system', lab: 'Preparing the lab', note: 'The clock starts when your terminal opens.' } },
  fr: { defiBoot: { title: 'Votre machine démarre dans votre navigateur', system: 'Démarrage du système', lab: 'Préparation du lab', note: 'Le chrono part quand votre terminal s\'ouvre.' } }
})

const phases = computed(() => {
  const onLab = !!props.phase && props.phase !== 'terminal_creation'
  return [
    { key: 'system', state: onLab ? 'done' : 'now' },
    { key: 'lab', state: onLab ? 'now' : 'todo' }
  ]
})
</script>

<style scoped>
/* The board's boot overlay: dark slate over the console box. Its colours are
   the console's own, the same in both themes. */
.ocf-defi-boot {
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

.ocf-defi-boot-title {
  font-size: 22px;
  font-weight: var(--font-weight-bold);
}

.ocf-defi-boot-phases {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: min(340px, 100%);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ocf-defi-boot-phase {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: var(--font-size-base);
  color: #94a3b8;
}

.ocf-defi-boot-mark {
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

.ocf-defi-boot-phase--done { color: #e2e8f0; }
.ocf-defi-boot-phase--done .ocf-defi-boot-mark { background: var(--color-success-dot); color: #0f172a; }
.ocf-defi-boot-phase--now { color: #ffffff; }
.ocf-defi-boot-phase--now .ocf-defi-boot-mark { background: var(--color-primary); color: #ffffff; }

.ocf-defi-boot-note {
  font-size: var(--font-size-control);
  color: #94a3b8;
}
</style>
