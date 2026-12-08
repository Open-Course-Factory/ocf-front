<script setup lang="ts">
import Entity from '../Entity.vue'
import { useLocalMachineRelayConnectionsStore } from '../../../stores/localMachineRelayConnections'
import { useTranslations } from '../../../composables/useTranslations'

const entityStore = useLocalMachineRelayConnectionsStore()

const { t } = useTranslations({
  en: {
    relayConnectionsPage: {
      startedAtAfter: 'From',
      startedAtBefore: 'To',
      terminalId: 'Terminal',
      userId: 'User'
    }
  },
  fr: {
    relayConnectionsPage: {
      startedAtAfter: 'Du',
      startedAtBefore: 'Au',
      terminalId: 'Terminal',
      userId: 'Utilisateur'
    }
  }
})
</script>

<template>
  <div class="wrapper">
    <!-- A new key reloads the list from its first page with the filters picked. -->
    <Entity :key="JSON.stringify(entityStore.filters)" :entity-name="'local-machine-relay-connections'" :entity-store="entityStore">
      <template #toolbar-extra>
        <label class="ocf-toolbar-filter">
          {{ t('relayConnectionsPage.startedAtAfter') }}
          <input v-model.lazy="entityStore.filters.startedAtAfter" type="datetime-local" class="form-control" :max="entityStore.filters.startedAtBefore || undefined" data-testid="relay-connections-from" />
        </label>
        <label class="ocf-toolbar-filter">
          {{ t('relayConnectionsPage.startedAtBefore') }}
          <input v-model.lazy="entityStore.filters.startedAtBefore" type="datetime-local" class="form-control" :min="entityStore.filters.startedAtAfter || undefined" data-testid="relay-connections-to" />
        </label>
        <label class="ocf-toolbar-filter">
          {{ t('relayConnectionsPage.terminalId') }}
          <input v-model.lazy="entityStore.filters.terminalId" type="search" class="form-control" data-testid="relay-connections-terminal" />
        </label>
        <label class="ocf-toolbar-filter">
          {{ t('relayConnectionsPage.userId') }}
          <input v-model.lazy="entityStore.filters.userId" type="search" class="form-control" data-testid="relay-connections-user" />
        </label>
      </template>
    </Entity>
  </div>
</template>
