<!-- A group's name, to add a group to a class or to rename one (board 457, Classes). -->
<template>
  <BaseModal :visible="visible" :title="title" size="small" @close="$emit('close')">
    <form id="labinux-group-name" class="labinux-form" @submit.prevent="save">
      <div class="labinux-field">
        <label for="group-name" class="labinux-field-label">{{ t('groupName.label') }}</label>
        <input id="group-name" v-model="name" type="text" class="labinux-input" required autofocus data-testid="group-name" />
      </div>
    </form>
    <template #footer>
      <button type="button" class="labinux-btn" @click="$emit('close')">{{ t('groupName.cancel') }}</button>
      <button type="submit" form="labinux-group-name" class="labinux-btn is-primary" :disabled="!name.trim() || isSaving" data-testid="group-name-save">{{ t('groupName.save') }}</button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'

const props = defineProps<{ visible: boolean, title: string, initialName?: string, isSaving?: boolean }>()
const emit = defineEmits<{ close: [], save: [name: string] }>()

const { t } = useTranslations({
  en: { groupName: { label: 'Name of the group', cancel: 'Cancel', save: 'Save' } },
  fr: { groupName: { label: 'Nom du groupe', cancel: 'Annuler', save: 'Enregistrer' } },
})

const name = ref('')
watch(() => props.visible, open => { if (open) name.value = props.initialName ?? '' }, { immediate: true })

function save() {
  if (name.value.trim()) emit('save', name.value.trim())
}
</script>
