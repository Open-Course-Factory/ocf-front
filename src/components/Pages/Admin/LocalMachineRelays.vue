<script setup lang="ts">
import Entity from '../Entity.vue'
import BaseModal from '../../Modals/BaseModal.vue'
import { useLocalMachineRelaysStore } from '../../../stores/localMachineRelays'
import { useTranslations } from '../../../composables/useTranslations'

const entityStore = useLocalMachineRelaysStore()

const { t } = useTranslations({
  en: {
    localMachineRelaysPage: {
      createdKeyTitle: 'The relay\'s key',
      createdKeyWarning: 'This key is shown only once. Set it as the relay\'s RELAY_KEY now: to get another one, delete the relay and add it again.',
      copy: 'Copy',
      close: 'I have saved it'
    }
  },
  fr: {
    localMachineRelaysPage: {
      createdKeyTitle: 'La clé du relais',
      createdKeyWarning: 'Cette clé ne s\'affiche qu\'une seule fois. Donnez-la maintenant au relais, dans RELAY_KEY. Pour en obtenir une autre, supprimez le relais et ajoutez-le de nouveau.',
      copy: 'Copier',
      close: 'Je l\'ai enregistrée'
    }
  }
})

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Clipboard denied: the field is still selectable.
  }
}

function forgetCreatedKey() {
  entityStore.createdKey = ''
}
</script>

<template>
  <div class="wrapper">
    <Entity :entity-name="'local-machine-relays'" :entity-store="entityStore" />

    <BaseModal
      :visible="!!entityStore.createdKey"
      :title="t('localMachineRelaysPage.createdKeyTitle')"
      :close-on-overlay-click="false"
      @close="forgetCreatedKey"
    >
      <div class="alert alert-warning">{{ t('localMachineRelaysPage.createdKeyWarning') }}</div>
      <div class="ocf-relay-key">
        <input class="form-control" readonly :value="entityStore.createdKey" data-testid="relay-created-key" @focus="($event.target as HTMLInputElement).select()" />
        <button type="button" class="btn btn-secondary" data-testid="relay-created-key-copy" @click="copy(entityStore.createdKey)">
          <i class="fas fa-copy"></i> {{ t('localMachineRelaysPage.copy') }}
        </button>
      </div>
      <template #footer>
        <button type="button" class="btn btn-primary" data-testid="relay-created-key-close" @click="forgetCreatedKey">
          {{ t('localMachineRelaysPage.close') }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.ocf-relay-key {
  display: flex;
  gap: var(--spacing-sm);
}

.ocf-relay-key input {
  font-family: var(--font-family-monospace);
}
</style>
