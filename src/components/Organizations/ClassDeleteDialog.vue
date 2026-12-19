<!-- Deleting a class or a group (#455 decision 13, #457 decision 9), from the
     Classes page and from the class settings. ocf-core !885 keeps a class that
     has groups, so the dialog says so instead of offering a delete that fails.
     The memberships go with the group (cascade); accounts, labs and results are
     not deleted, so the text claims nothing about them. -->
<template>
  <BaseModal :visible="visible" role="alertdialog" size="small" :title="t('classDelete.title', { name: group.display_name })" @close="emit('close')">
    <p class="labinux-panel-intro">{{ text }}</p>
    <template #footer>
      <button v-if="groupCount" type="button" class="labinux-btn is-primary" @click="emit('close')">{{ t('classDelete.close') }}</button>
      <template v-else>
        <button type="button" class="labinux-btn" @click="emit('close')">{{ t('classDelete.cancel') }}</button>
        <button type="button" class="labinux-btn is-danger" :disabled="isDeleting" data-testid="delete-confirm" @click="remove">{{ t('classDelete.delete') }}</button>
      </template>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import { useClassGroupsStore } from '../../stores/classGroups'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { extractErrorMessage } from '../../utils/formatters'
import type { ClassGroup } from '../../types'

const props = defineProps<{
  visible: boolean
  group: ClassGroup
  /** The class's groups: a class with any is not deleted. */
  groupCount: number
  /** A group's class, named in the text. */
  className?: string
}>()
const emit = defineEmits<{ close: [], deleted: [] }>()

const { t } = useTranslations({
  en: {
    classDelete: {
      title: 'Delete {name}?',
      deleteClass: 'Labinux removes all its members and deletes the class for good. They keep their account. Download the reports you need first.',
      deleteGroup: 'Its learners stay in the class {class}. You cannot undo it.',
      hasGroups: '{name} still has {n} group. Labinux does not delete a class that has groups: delete its group first. | {name} still has {n} groups. Labinux does not delete a class that has groups: delete its groups first.',
      cancel: 'Cancel',
      close: 'Close',
      delete: 'Delete',
      error: 'Labinux could not delete it.'
    }
  },
  fr: {
    classDelete: {
      title: 'Supprimer {name} ?',
      deleteClass: "Labinux retire tous ses membres et supprime la classe pour de bon. Ils gardent leur compte. Téléchargez d'abord les rapports dont vous avez besoin.",
      deleteGroup: 'Ses apprenants restent dans la classe {class}. Vous ne pourrez pas revenir en arrière.',
      hasGroups: "{name} a encore {n} groupe. Labinux ne supprime pas une classe qui a des groupes : supprimez d'abord son groupe. | {name} a encore {n} groupes. Labinux ne supprime pas une classe qui a des groupes : supprimez d'abord ses groupes.",
      cancel: 'Annuler',
      close: 'Fermer',
      delete: 'Supprimer',
      error: "Labinux n'a pas pu le supprimer."
    }
  }
})

const groupStore = useClassGroupsStore()
const toast = useToast()
const isDeleting = ref(false)

const text = computed(() => {
  if (props.groupCount) return t('classDelete.hasGroups', { name: props.group.display_name, n: props.groupCount }, props.groupCount)
  return props.group.parent_group_id ? t('classDelete.deleteGroup', { class: props.className ?? '' }) : t('classDelete.deleteClass')
})

async function remove() {
  isDeleting.value = true
  try {
    await groupStore.deleteEntity('/class-groups', props.group.id)
    emit('deleted')
  } catch (err) {
    toast.error(extractErrorMessage(err, t('classDelete.error')))
  } finally {
    isDeleting.value = false
  }
}
</script>
