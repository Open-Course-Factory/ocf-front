<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Infrastructure (board 460, decision 18): the Incus interface of one backend,
 * in a full-bleed frame (route meta fullBleed). Administrators open it from the
 * admin menu, organisation managers from the main menu. A failed load or a
 * failed identification with the interface is said, with "Réessayer".
 */
-->

<template>
  <div class="labinux-infrastructure">
    <div class="labinux-infrastructure-bar">
      <h1>{{ t('infrastructure.title') }}</h1>
      <div v-if="availableBackends.length > 0" class="labinux-infrastructure-pick">
        <label for="backend-select">{{ t('infrastructure.backend') }}</label>
        <select id="backend-select" v-model="selectedBackendId" class="labinux-input">
          <option v-for="backend in availableBackends" :key="backend.id" :value="backend.id">
            {{ backend.name || backend.id }}{{ backend.connected ? '' : ` (${t('infrastructure.offlineLower')})` }}
          </option>
        </select>
        <StateLabel v-if="selectedBackend" :tone="selectedBackend.connected ? 'success' : 'muted'">
          {{ selectedBackend.connected ? t('infrastructure.online') : t('infrastructure.offline') }}
        </StateLabel>
      </div>
    </div>

    <iframe
      v-if="state === 'ready' && iframeSrc"
      class="labinux-infrastructure-frame"
      :src="iframeSrc"
      :title="t('infrastructure.iframeTitle')"
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
      allow="clipboard-read; clipboard-write"
    ></iframe>

    <div v-else class="labinux-infrastructure-message" data-testid="infrastructure-message">
      <p class="labinux-infrastructure-message-title" :class="{ 'is-error': canRetry }" :role="canRetry ? 'alert' : 'status'">{{ message.title }}</p>
      <p v-if="message.hint">{{ message.hint }}</p>
      <button v-if="canRetry" type="button" class="labinux-btn" data-testid="infrastructure-retry" @click="open">{{ t('infrastructure.retry') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import StateLabel from '../../Common/StateLabel.vue'
import { useTranslations } from '../../../composables/useTranslations'
import { useTerminalBackendsStore } from '../../../stores/terminalBackends'
import { useCurrentUserStore } from '../../../stores/currentUser'
import { useOrganizationsStore } from '../../../stores/organizations'
import { tokenService } from '../../../services/auth'
import { terminalService } from '../../../services/domain/terminal'
import type { Backend } from '../../../types/entities'

type State = 'loading' | 'ready' | 'error' | 'authError'

const { t } = useTranslations({
  en: {
    infrastructure: {
      title: 'Infrastructure',
      backend: 'Backend',
      online: 'Connected',
      offline: 'Offline',
      offlineLower: 'offline',
      iframeTitle: 'Incus management interface',
      retry: 'Try again',
      loading: 'Loading the backends…',
      empty: 'No backend is available.',
      emptyAdminHint: 'An administrator adds the backends in tt-backend. For an organisation, "Open the Incus interface" must also be ticked in its backends.',
      emptyMemberHint: 'No backend is open to your organisation. Ask an administrator to open the Incus interface for it.',
      error: 'The backends could not be loaded.',
      errorHint: 'Check that the API answers, then try again.',
      authError: 'The Incus interface could not be opened.',
      authErrorHint: 'Labinux could not identify you to it. Try again; if the error comes back, sign in again.'
    }
  },
  fr: {
    infrastructure: {
      title: 'Infrastructure',
      backend: 'Backend',
      online: 'Connecté',
      offline: 'Hors ligne',
      offlineLower: 'hors ligne',
      iframeTitle: 'Interface de gestion Incus',
      retry: 'Réessayer',
      loading: 'Chargement des backends…',
      empty: 'Aucun backend disponible.',
      emptyAdminHint: 'Un administrateur ajoute les backends dans tt-backend. Pour une organisation, il faut aussi cocher "Ouvrir l\'interface Incus" dans ses backends.',
      emptyMemberHint: 'Aucun backend n\'est ouvert à votre organisation. Demandez à un administrateur d\'y ouvrir l\'interface Incus.',
      error: 'Impossible de charger les backends.',
      errorHint: 'Vérifiez que l\'API répond, puis réessayez.',
      authError: 'Impossible d\'ouvrir l\'interface Incus.',
      authErrorHint: 'Labinux n\'a pas pu vous identifier auprès d\'elle. Réessayez\u00a0; si l\'erreur revient, reconnectez-vous.'
    }
  }
})

const route = useRoute()
const backendsStore = useTerminalBackendsStore()
const currentUserStore = useCurrentUserStore()
const organizationsStore = useOrganizationsStore()

const state = ref<State>('loading')
const selectedBackendId = ref<string | null>(null)

const isAdmin = computed(() => currentUserStore.userRoles?.includes('administrator') ?? false)

/** An administrator sees every backend; a manager only those their organisations chose. */
const availableBackends = computed(() => {
  if (isAdmin.value) return backendsStore.backends
  const allowed = new Set(organizationsStore.userOrganizations.flatMap(org => org.allowed_backends ?? []))
  // No chosen backend: show none rather than leak every backend's name.
  return backendsStore.backends.filter(b => allowed.has(b.id))
})

const selectedBackend = computed(() => availableBackends.value.find(b => b.id === selectedBackendId.value) ?? null)

// A same-origin path, so the cookie set by the _auth endpoint goes with the
// iframe's request: Vite proxies it in development, the reverse proxy in production.
const iframeSrc = computed(() => selectedBackendId.value ? `/api/v1/incus-ui/${selectedBackendId.value}/ui/` : null)

const canRetry = computed(() => state.value === 'error' || state.value === 'authError')

const message = computed(() => {
  if (state.value === 'loading') return { title: t('infrastructure.loading'), hint: '' }
  if (state.value === 'error') return { title: t('infrastructure.error'), hint: t('infrastructure.errorHint') }
  if (state.value === 'authError') return { title: t('infrastructure.authError'), hint: t('infrastructure.authErrorHint') }
  return { title: t('infrastructure.empty'), hint: t(isAdmin.value ? 'infrastructure.emptyAdminHint' : 'infrastructure.emptyMemberHint') }
})

async function loadBackends() {
  if (isAdmin.value) {
    await backendsStore.fetchBackends()
    return
  }
  await organizationsStore.loadOrganizations()
  const enabledOrgs = organizationsStore.userOrganizations.filter(org => org.incus_ui_enabled)
  // ponytail: one call per organisation with the interface open; a manager has
  // few. A member may only list their own organisations' backends.
  const perOrg = await Promise.all(enabledOrgs.map(org => terminalService.getBackends(org.id)))
  const byId = new Map<string, Backend>()
  for (const backend of perOrg.flat()) byId.set(backend.id, backend)
  backendsStore.backends = [...byId.values()]
}

/** The Incus interface reads a cookie this call sets; without it the iframe opens on an error. */
async function identify(): Promise<boolean> {
  try {
    const response = await fetch('/api/v1/incus-ui/_auth/cookie', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenService.getAccessToken()}` }
    })
    return response.ok
  } catch {
    return false
  }
}

function pickBackend() {
  const asked = availableBackends.value.find(b => b.id === route.query.backend)
  const connected = availableBackends.value.find(b => b.connected)
  selectedBackendId.value = (asked ?? connected ?? availableBackends.value[0])?.id ?? null
}

async function open() {
  state.value = 'loading'
  try {
    await loadBackends()
  } catch {
    state.value = 'error'
    return
  }
  pickBackend()
  if (!availableBackends.value.length) {
    state.value = 'ready'
    return
  }
  state.value = (await identify()) ? 'ready' : 'authError'
}

onMounted(open)
</script>

<style scoped>
.labinux-infrastructure {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 60px - var(--impersonation-banner-height, 0px));
  overflow: hidden;
}

.labinux-infrastructure-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  padding: 12px 24px;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
  background: var(--color-bg-primary);
}

.labinux-infrastructure-bar h1 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: 1.25rem;
  font-weight: var(--font-weight-bold);
}

.labinux-infrastructure-pick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}

.labinux-infrastructure-pick label {
  color: var(--color-text-primary);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
}

.labinux-infrastructure-pick select {
  width: auto;
  min-width: 220px;
}

.labinux-infrastructure-pick .labinux-state {
  width: auto;
}

.labinux-infrastructure-frame {
  flex: 1 1 auto;
  width: 100%;
  border: 0;
}

.labinux-infrastructure-message {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 48px;
  text-align: center;
}

.labinux-infrastructure-message p {
  max-width: 520px;
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-infrastructure-message .labinux-infrastructure-message-title {
  color: var(--color-text-primary);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
}

.labinux-infrastructure-message-title.is-error {
  color: var(--color-danger-text);
}
</style>
