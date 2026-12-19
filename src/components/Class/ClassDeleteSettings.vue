<!-- Supprimer la classe / le groupe (board 455, Settings; decision 13). Who may
     delete mirrors ocf-core's authorizeDelete: the creator, the organisation's
     managers, a platform administrator (ClassLayout's canDeleteClass). -->
<template>
  <section v-if="canDelete" class="labinux-panel is-danger" aria-labelledby="class-delete-title">
    <div class="labinux-panel-head">
      <div>
        <h2 id="class-delete-title" class="labinux-panel-title">{{ title }}</h2>
        <p class="labinux-panel-intro">{{ isGroup ? t('classDeleteSection.groupBody', { class: className }) : t('classDeleteSection.classBody') }}</p>
      </div>
      <button type="button" class="labinux-btn is-destructive" data-test="class-delete" @click="isDialogOpen = true">{{ title }}</button>
    </div>
    <ClassDeleteDialog
      :visible="isDialogOpen"
      :group="group"
      :group-count="groupCount"
      :class-name="className"
      @deleted="emit('deleted')"
      @close="isDialogOpen = false"
    />
  </section>
  <p v-else class="labinux-panel-intro">{{ whoCanDelete }}</p>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import ClassDeleteDialog from '../Organizations/ClassDeleteDialog.vue'
import { useTranslations } from '../../composables/useTranslations'
import type { ClassGroup } from '../../types'

const props = defineProps<{
  group: ClassGroup
  groupCount: number
  /** The class: this one, or a group's. */
  className: string
  ownerName: string
  canDelete: boolean
}>()
const emit = defineEmits<{ deleted: [] }>()

const { t } = useTranslations({
  en: {
    classDeleteSection: {
      deleteClass: 'Delete the class',
      deleteGroup: 'Delete the group',
      classBody: 'Labinux removes all its members and deletes the class for good. You cannot undo it.',
      groupBody: 'Its learners stay in the class {class}. You cannot undo it.',
      whoClass: "Only {owner}, who created the class, and the organisation's managers can delete it.",
      whoGroup: "Only {owner}, who created the group, and the organisation's managers can delete it.",
      whoClassUnnamed: "Only the organisation's managers and the person who created the class can delete it.",
      whoGroupUnnamed: "Only the organisation's managers and the person who created the group can delete it."
    }
  },
  fr: {
    classDeleteSection: {
      deleteClass: 'Supprimer la classe',
      deleteGroup: 'Supprimer le groupe',
      classBody: 'Labinux retire tous ses membres et supprime la classe pour de bon. Vous ne pourrez pas revenir en arrière.',
      groupBody: 'Ses apprenants restent dans la classe {class}. Vous ne pourrez pas revenir en arrière.',
      whoClass: "Seuls {owner}, qui a créé la classe, et les responsables de l'organisation peuvent la supprimer.",
      whoGroup: "Seuls {owner}, qui a créé le groupe, et les responsables de l'organisation peuvent le supprimer.",
      whoClassUnnamed: "Seuls les responsables de l'organisation et la personne qui a créé la classe peuvent la supprimer.",
      whoGroupUnnamed: "Seuls les responsables de l'organisation et la personne qui a créé le groupe peuvent le supprimer."
    }
  }
})

const isDialogOpen = ref(false)
const isGroup = computed(() => !!props.group.parent_group_id)
const whoCanDelete = computed(() => {
  if (!props.ownerName) return t(isGroup.value ? 'classDeleteSection.whoGroupUnnamed' : 'classDeleteSection.whoClassUnnamed')
  return t(isGroup.value ? 'classDeleteSection.whoGroup' : 'classDeleteSection.whoClass', { owner: props.ownerName })
})
const title = computed(() => (isGroup.value ? t('classDeleteSection.deleteGroup') : t('classDeleteSection.deleteClass')))
</script>
