<!-- SSH keys on Clés d'accès (board 458, Settings "keys"): the private keys
     Labinux uses to fetch courses from a private Git repository. A key's value
     is never shown again; only its name can be changed. -->
<template>
  <section class="labinux-panel labinux-ssh-panel" aria-labelledby="ssh-keys-title" data-testid="ssh-keys">
    <div class="labinux-panel-head">
      <div>
        <h2 id="ssh-keys-title" class="labinux-panel-title">{{ t('sshKeysPanel.title') }} <AdminBadge v-if="adminOnly" icon-only /></h2>
        <p class="labinux-panel-intro">{{ t('sshKeysPanel.intro') }}</p>
      </div>
      <button type="button" class="labinux-btn" data-testid="ssh-key-add" @click="openAddModal">{{ t('sshKeysPanel.add') }}</button>
    </div>

    <p v-if="sshKeysStore.isLoading && sshKeysStore.entities.length === 0" class="labinux-panel-intro">{{ t('sshKeysPanel.loading') }}</p>
    <p v-else-if="sshKeysStore.entities.length === 0" class="labinux-panel-intro">{{ t('sshKeysPanel.none') }}</p>
    <table v-else class="labinux-ssh-table">
      <thead>
        <tr>
          <th scope="col">{{ t('sshKeysPanel.name') }}</th>
          <th scope="col">{{ t('sshKeysPanel.addedOn') }}</th>
          <th scope="col"><span class="ocf-sr-only">{{ t('sshKeysPanel.actions') }}</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="key in sshKeysStore.entities" :key="key.id" data-testid="ssh-key-row">
          <td class="is-lead">{{ key.name }}</td>
          <td>{{ formatDate(key.created_at) }}</td>
          <td class="is-action">
            <button type="button" class="labinux-btn is-small" @click="openEditModal(key)">{{ t('sshKeysPanel.rename') }}</button>
            <button
              type="button"
              class="labinux-btn is-small labinux-ssh-delete"
              :disabled="sshKeysStore.preventLastObjectDeletion && sshKeysStore.entities.length <= 1"
              @click="deleteKey(key.id)"
            >
              {{ t('sshKeysPanel.delete') }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <BaseModal
      :visible="showModal"
      :title="editingKey ? t('sshKeysPanel.renameTitle') : t('sshKeysPanel.add')"
      size="medium"
      :show-default-footer="true"
      :confirm-text="t('sshKeysPanel.save')"
      :confirm-disabled="sshKeysStore.isLoading || !keyForm.name.trim() || (!editingKey && !keyForm.private_key.trim())"
      :cancel-text="t('sshKeysPanel.cancel')"
      @close="closeModal"
      @confirm="saveKey"
    >
      <div class="labinux-form">
        <div class="labinux-field">
          <label for="ssh-key-name" class="labinux-field-label">{{ t('sshKeysPanel.name') }}<span class="labinux-required"> *</span></label>
          <input id="ssh-key-name" v-model="keyForm.name" type="text" class="labinux-input" required />
        </div>
        <div v-if="!editingKey" class="labinux-field">
          <label for="ssh-key-value" class="labinux-field-label">{{ t('sshKeysPanel.value') }}<span class="labinux-required"> *</span></label>
          <textarea id="ssh-key-value" v-model="keyForm.private_key" class="labinux-input labinux-ssh-value" rows="8" required placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"></textarea>
        </div>
      </div>
    </BaseModal>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import { useSshKeysStore } from '../../stores/sshKeys'
import { useFormatters } from '../../composables/useFormatters'
import { useNotification } from '../../composables/useNotification'
import { useTranslations } from '../../composables/useTranslations'

const { t } = useTranslations({
  en: {
    sshKeysPanel: {
      title: 'SSH keys',
      intro: 'Labinux uses them to fetch your courses from a private Git repository.',
      add: 'Add an SSH key',
      loading: 'Loading the keys…',
      none: 'No SSH key yet.',
      name: 'Name',
      addedOn: 'Added on',
      actions: 'Actions',
      rename: 'Rename',
      renameTitle: 'Rename the SSH key',
      delete: 'Delete',
      confirmDelete: 'Delete this SSH key?',
      value: 'Private key',
      save: 'Save',
      cancel: 'Cancel'
    }
  },
  fr: {
    sshKeysPanel: {
      title: 'Clés SSH',
      intro: "Labinux s'en sert pour récupérer vos cours dans un dépôt Git privé.",
      add: 'Ajouter une clé SSH',
      loading: 'Chargement des clés…',
      none: 'Pas encore de clé SSH.',
      name: 'Nom',
      addedOn: 'Ajoutée le',
      actions: 'Actions',
      rename: 'Renommer',
      renameTitle: 'Renommer la clé SSH',
      delete: 'Supprimer',
      confirmDelete: 'Supprimer cette clé SSH ?',
      value: 'Clé privée',
      save: 'Enregistrer',
      cancel: 'Annuler'
    }
  }
})

// Shown only because the reader is an administrator: say so (AdminBadge pattern).
defineProps<{ adminOnly?: boolean }>()

const sshKeysStore = useSshKeysStore()
const { showConfirm } = useNotification()
const { formatDate } = useFormatters()

const showModal = ref(false)
const editingKey = ref<any>(null)
const keyForm = ref({ name: '', private_key: '' })

function openAddModal() {
  editingKey.value = null
  keyForm.value = { name: '', private_key: '' }
  showModal.value = true
}

function openEditModal(key: any) {
  editingKey.value = key
  // The private key is never sent back: only the name can change.
  keyForm.value = { name: key.name, private_key: '' }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingKey.value = null
  keyForm.value = { name: '', private_key: '' }
}

async function saveKey() {
  try {
    if (editingKey.value) {
      await sshKeysStore.updateEntity('/ssh-keys', editingKey.value.id, { name: keyForm.value.name })
    } else {
      await sshKeysStore.createEntity('/ssh-keys', keyForm.value)
    }
    await sshKeysStore.loadEntities()
    closeModal()
  } catch (error) {
    console.error('Error saving SSH key:', error)
  }
}

async function deleteKey(id: string) {
  if (!(await showConfirm(t('sshKeysPanel.confirmDelete'), t('sshKeysPanel.delete')))) return
  try {
    await sshKeysStore.deleteEntity('/ssh-keys', id)
    await sshKeysStore.loadEntities()
  } catch (error) {
    console.error('Error deleting SSH key:', error)
  }
}

onMounted(() => sshKeysStore.loadEntities())
</script>

<style scoped>
.labinux-ssh-panel {
  gap: 12px;
}

.labinux-ssh-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--font-size-control);
}

.labinux-ssh-table th {
  padding: 8px 12px;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  text-align: left;
}

.labinux-ssh-table td {
  padding: 10px 12px;
  border-bottom: var(--border-width-thin) solid var(--color-bg-tertiary);
  color: var(--color-text-secondary);
}

.labinux-ssh-table th:first-child,
.labinux-ssh-table td:first-child {
  padding-left: 0;
}

.labinux-ssh-table td.is-lead {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-ssh-table td.is-action {
  padding: 6px 0 6px 12px;
  text-align: right;
  white-space: nowrap;
}

.labinux-ssh-table td.is-action .labinux-btn + .labinux-btn {
  margin-left: 4px;
}

.labinux-ssh-delete {
  color: var(--color-danger-text);
}

.labinux-ssh-value {
  height: auto;
  padding: 10px 14px;
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-sm);
}
</style>
