<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A learning path for a class: which one, from when, until when. Giving one
 * picks the path; editing one changes its dates, once for all its labs.
 * The dates are whole days on the trainer's clock: the first day from its
 * start, the deadline through its end.
 */
-->

<template>
  <BaseModal
    :visible="visible"
    :title="path ? t('classPath.datesTitle', { title: path.title }) : t('classPath.addTitle')"
    size="medium"
    show-default-footer
    :confirm-text="path ? t('classPath.save') : t('classPath.add')"
    :cancel-text="t('classPath.cancel')"
    :confirm-disabled="(!path && !chosenId) || datesInverted"
    confirm-test-id="class-path-save"
    @confirm="save"
    @close="emit('close')"
  >
    <form class="labinux-form" novalidate @submit.prevent="save">
      <div v-if="!path" class="labinux-field">
        <label for="class-path-choice" class="labinux-field-label">{{ t('classPath.path') }}</label>
        <select id="class-path-choice" v-model="chosenId" class="labinux-input">
          <option value="">{{ t('classPath.choose') }}</option>
          <option v-for="offered in paths" :key="offered.id" :value="offered.id">{{ offered.title }}</option>
        </select>
        <span v-if="!paths.length" class="labinux-field-help">{{ t('classPath.none') }}</span>
      </div>
      <div class="labinux-field">
        <label for="class-path-start" class="labinux-field-label">{{ t('classPath.start') }}</label>
        <input id="class-path-start" v-model="start" type="date" class="labinux-input" aria-describedby="class-path-dates-help" />
      </div>
      <div class="labinux-field">
        <label for="class-path-deadline" class="labinux-field-label">{{ t('classPath.deadline') }}</label>
        <input id="class-path-deadline" v-model="deadline" type="date" class="labinux-input" :aria-invalid="datesInverted ? 'true' : undefined" aria-describedby="class-path-dates-help class-path-dates-error" />
        <span id="class-path-dates-help" class="labinux-field-help">{{ t('classPath.datesHelp') }}</span>
        <span id="class-path-dates-error" class="labinux-field-help is-error" data-testid="class-path-dates-error">{{ datesInverted ? t('classPath.inverted') : '' }}</span>
      </div>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseModal from '../../Modals/BaseModal.vue'
import { useTranslations } from '../../../composables/useTranslations'

export interface ClassPathDates {
  start_date: string | null
  deadline: string | null
}

const props = defineProps<{
  visible: boolean
  /** The path whose dates change; none to give the class one. */
  path?: { id: string, title: string, start_date?: string, deadline?: string } | null
  /** The paths the class may be given. */
  paths: { id: string, title: string }[]
}>()
const emit = defineEmits<{ save: [pathId: string, dates: ClassPathDates], close: [] }>()

const { t } = useTranslations({
  en: {
    classPath: {
      addTitle: 'Give the class a learning path',
      datesTitle: 'Dates of the learning path "{title}"',
      path: 'Learning path',
      choose: 'Choose a learning path',
      none: 'Every learning path you can give is already in this class.',
      start: 'Opens on',
      deadline: 'Due on',
      inverted: 'The due date comes before the opening date.',
      datesHelp: 'Every lab of the path takes these dates.',
      add: 'Add',
      save: 'Save',
      cancel: 'Cancel'
    }
  },
  fr: {
    classPath: {
      addTitle: 'Donner un parcours à la classe',
      datesTitle: 'Dates du parcours "{title}"',
      path: 'Parcours',
      choose: 'Choisir un parcours',
      none: 'Tous les parcours que vous pouvez donner sont déjà dans cette classe.',
      start: 'Ouvre le',
      deadline: 'À rendre le',
      inverted: 'La date à rendre vient avant la date d\'ouverture.',
      datesHelp: 'Tous les labs du parcours prennent ces dates.',
      add: 'Ajouter',
      save: 'Enregistrer',
      cancel: 'Annuler'
    }
  }
})

const chosenId = ref('')
const start = ref('')
const deadline = ref('')
// Two "YYYY-MM-DD" days compare as text.
const datesInverted = computed(() => !!start.value && !!deadline.value && deadline.value < start.value)

// A date input reads "YYYY-MM-DD" on the trainer's clock; sv-SE writes a day that way.
const dayOf = (iso?: string) => iso ? new Date(iso).toLocaleDateString('sv-SE') : ''
// ocf-core reads RFC3339: a bare day made it answer 500 (#464).
const startOf = (day: string) => day ? new Date(`${day}T00:00:00`).toISOString() : null
const endOf = (day: string) => day ? new Date(`${day}T23:59:59`).toISOString() : null

watch(() => props.visible, visible => {
  if (!visible) return
  chosenId.value = ''
  start.value = dayOf(props.path?.start_date)
  deadline.value = dayOf(props.path?.deadline)
})

function save() {
  if (datesInverted.value) return
  const pathId = props.path?.id ?? chosenId.value
  if (pathId) emit('save', pathId, { start_date: startOf(start.value), deadline: endOf(deadline.value) })
}
</script>
