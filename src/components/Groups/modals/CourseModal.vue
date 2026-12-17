<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Names the course of a class's labs: a new course with the labs to put in it,
 * one lab to move, or a course to rename.
 */
-->

<template>
  <BaseModal
    :visible="visible"
    :title="title"
    size="small"
    show-default-footer
    :confirm-text="t('courseModal.save')"
    :cancel-text="t('courseModal.cancel')"
    :confirm-disabled="!canSave"
    confirm-test-id="save-course"
    @confirm="emit('save', name.trim(), labs ? picked : [])"
    @close="emit('close')"
  >
    <div class="form-group">
      <label for="labinux-course-name">{{ t('courseModal.name') }}</label>
      <input id="labinux-course-name" v-model="name" class="form-control" maxlength="100" list="labinux-course-names" autocomplete="off" />
      <datalist id="labinux-course-names"><option v-for="course in courses" :key="course" :value="course"></option></datalist>
      <small v-if="optional" class="form-text">{{ t('courseModal.none') }}</small>
    </div>
    <fieldset v-if="labs" class="form-group">
      <legend>{{ t('courseModal.labs') }}</legend>
      <label v-for="lab in labs" :key="lab.id" class="labinux-course-lab">
        <input v-model="picked" type="checkbox" :value="lab.id" />
        <span>{{ lab.title }}<small v-if="lab.course">{{ t('courseModal.leaves', { course: lab.course }) }}</small></span>
      </label>
    </fieldset>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import BaseModal from '../../Modals/BaseModal.vue'

const props = defineProps<{
  visible: boolean
  title: string
  /** The name to start from. */
  current: string
  /** The class's courses, offered while typing. */
  courses: string[]
  /** An empty name is an answer: the lab goes in no course. */
  optional?: boolean
  /** The labs to choose from; without it, the page knows which ones it names. */
  labs?: { id: string, title: string, course: string }[]
}>()
const emit = defineEmits<{ close: [], save: [name: string, labIds: string[]] }>()

const { t } = useTranslations({
  en: {
    courseModal: {
      name: 'Name of the course',
      none: 'Leave it empty to put the lab in no course.',
      labs: 'Labs of this course',
      leaves: 'Now in "{course}"',
      save: 'Save',
      cancel: 'Cancel'
    }
  },
  fr: {
    courseModal: {
      name: 'Nom du cours',
      none: 'Laissez ce champ vide pour ne ranger le lab dans aucun cours.',
      labs: 'Labs de ce cours',
      leaves: 'Aujourd\'hui dans «\u00a0{course}\u00a0»',
      save: 'Enregistrer',
      cancel: 'Annuler'
    }
  }
})

const name = ref('')
const picked = ref<string[]>([])
watch(() => props.visible, visible => {
  if (!visible) return
  name.value = props.current
  picked.value = []
}, { immediate: true })

const canSave = computed(() => (props.optional || name.value.trim() !== '') && (!props.labs || picked.value.length > 0))
</script>

<style scoped>
legend {
  font-size: var(--font-size-base);
}

.labinux-course-lab {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  min-height: 44px;
  cursor: pointer;
}

.labinux-course-lab small {
  display: block;
  color: var(--color-text-muted);
}
</style>
