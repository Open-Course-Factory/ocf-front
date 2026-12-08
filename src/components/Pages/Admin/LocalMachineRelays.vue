<script setup lang="ts">
import axios from 'axios'
import { onMounted, ref } from 'vue'
import Entity from '../Entity.vue'
import BaseModal from '../../Modals/BaseModal.vue'
import { useLocalMachineRelaysStore } from '../../../stores/localMachineRelays'
import { useTranslations } from '../../../composables/useTranslations'
import { useNotification } from '../../../composables/useNotification'

const entityStore = useLocalMachineRelaysStore()

const { t } = useTranslations({
  en: {
    localMachineRelaysPage: {
      publicKeyTitle: 'Token key',
      publicKey: 'Key the relays check tokens with: set it as each relay\'s RELAY_CORE_PUBLIC_KEY.',
      publicKeyMissing: 'The platform has no LOCAL_MACHINE_RELAY_SIGNING_KEY: no machine gets a relay, and none reaches the internet.',
      createdKeyTitle: 'The relay\'s key',
      createdKeyWarning: 'This key is shown only once. Set it as the relay\'s RELAY_KEY now. To get another one, regenerate it.',
      regenerateKey: 'Regenerate key',
      regenerateKeyConfirm: 'The relay\'s current key stops working at once. You will have to reconfigure the relay with the new key, in its RELAY_KEY.',
      regenerateKeyError: 'The key could not be regenerated.',
      copy: 'Copy',
      close: 'I have saved it'
    }
  },
  fr: {
    localMachineRelaysPage: {
      publicKeyTitle: 'Clé des jetons',
      publicKey: 'Clé avec laquelle les relais vérifient les jetons. Donnez-la à chaque relais, dans RELAY_CORE_PUBLIC_KEY.',
      publicKeyMissing: 'La plateforme n\'a pas de LOCAL_MACHINE_RELAY_SIGNING_KEY. Aucune machine ne reçoit de relais, et aucune n\'accède à Internet.',
      createdKeyTitle: 'La clé du relais',
      createdKeyWarning: 'Cette clé ne s\'affiche qu\'une seule fois. Donnez-la maintenant au relais, dans RELAY_KEY. Pour en obtenir une autre, régénérez-la.',
      regenerateKey: 'Régénérer la clé',
      regenerateKeyConfirm: 'La clé actuelle du relais cesse aussitôt de fonctionner. Il faudra reconfigurer le relais avec la nouvelle clé, dans RELAY_KEY.',
      regenerateKeyError: 'La clé n\'a pas pu être régénérée.',
      copy: 'Copier',
      close: 'Je l\'ai enregistrée'
    }
  }
})

const publicKey = ref('')
const signingKeyMissing = ref(false)
const showPublicKey = ref(false)
onMounted(async () => {
  try {
    publicKey.value = (await axios.get('/local-machine-relays/public-key')).data.public_key
  } catch (err: any) {
    signingKeyMissing.value = err?.response?.status === 404
  }
})

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Clipboard denied: the field is still selectable.
  }
}

const { showConfirm, showError } = useNotification()
const regeneratingId = ref('')
async function regenerateKey(id: string) {
  if (!(await showConfirm(t('localMachineRelaysPage.regenerateKeyConfirm'), t('localMachineRelaysPage.regenerateKey'), { type: 'warning' }))) return
  regeneratingId.value = id
  try {
    await entityStore.regenerateKey(id)
  } catch (err: any) {
    showError(err?.response?.data?.error_message || t('localMachineRelaysPage.regenerateKeyError'))
  } finally {
    regeneratingId.value = ''
  }
}

function forgetCreatedKey() {
  entityStore.createdKey = ''
}
</script>

<template>
  <div class="wrapper">
    <Entity :entity-name="'local-machine-relays'" :entity-store="entityStore">
      <template #toolbar-extra>
        <button type="button" class="btn btn-secondary" data-testid="relay-public-key-open" @click="showPublicKey = true">
          <i class="fas fa-key"></i> {{ t('localMachineRelaysPage.publicKeyTitle') }}
        </button>
      </template>
      <template #actions="{ entity }">
        <button type="button" class="btn btn-secondary" data-testid="relay-regenerate-key" :disabled="regeneratingId === entity.id" @click="regenerateKey(entity.id)">
          <i :class="regeneratingId === entity.id ? 'fas fa-spinner fa-spin' : 'fas fa-rotate'"></i> {{ t('localMachineRelaysPage.regenerateKey') }}
        </button>
      </template>
    </Entity>

    <BaseModal :visible="showPublicKey" :title="t('localMachineRelaysPage.publicKeyTitle')" @close="showPublicKey = false">
      <template v-if="publicKey">
        <p>{{ t('localMachineRelaysPage.publicKey') }}</p>
        <div class="ocf-relay-key">
          <input class="form-control" readonly :value="publicKey" data-testid="relay-public-key" @focus="($event.target as HTMLInputElement).select()" />
          <button type="button" class="btn btn-secondary" data-testid="relay-public-key-copy" @click="copy(publicKey)">
            <i class="fas fa-copy"></i> {{ t('localMachineRelaysPage.copy') }}
          </button>
        </div>
      </template>
      <div v-else-if="signingKeyMissing" class="alert alert-warning" data-testid="relay-public-key-missing">
        {{ t('localMachineRelaysPage.publicKeyMissing') }}
      </div>
    </BaseModal>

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
