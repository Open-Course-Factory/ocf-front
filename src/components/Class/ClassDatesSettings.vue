<!-- Dates (board 455, Settings; decision 10): the class settings own the course
     days; the participation report only reads them. -->
<template>
  <section class="labinux-panel labinux-settings" aria-labelledby="class-dates-title">
    <div>
      <h2 id="class-dates-title" class="labinux-panel-title">{{ t('classDates.title') }}</h2>
      <p class="labinux-panel-intro">{{ t('classDates.intro') }}</p>
    </div>
    <div class="labinux-field">
      <span class="labinux-field-label">{{ t('classDates.days') }}</span>
      <ul v-if="days.length" class="labinux-chip-list" :aria-label="t('classDates.days')">
        <li v-for="day in days" :key="day" class="labinux-chip">
          <span data-test="course-day">{{ dayLabel(day) }}</span>
          <button type="button" class="labinux-icon-btn" :aria-label="t('classDates.remove', { day: dayLabel(day) })" data-test="course-day-remove" @click="removeDay(day)">
            <X :size="16" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <p v-else class="labinux-field-help">{{ t('classDates.none') }}</p>
    </div>
    <div class="labinux-field-row">
      <div class="labinux-field">
        <label for="class-day" class="labinux-field-label">{{ t('classDates.addLabel') }}</label>
        <input id="class-day" v-model="dayToAdd" type="date" class="labinux-input" data-test="course-day-add-input" />
      </div>
      <button type="button" class="labinux-btn" :disabled="!dayToAdd" data-test="course-day-add" @click="addDay">{{ t('classDates.add') }}</button>
    </div>
    <div class="labinux-field">
      <label for="class-expiry" class="labinux-field-label">{{ t('classDates.expiry') }}</label>
      <input id="class-expiry" v-model="expiry" type="date" class="labinux-input" aria-describedby="class-expiry-help" data-test="class-expiry" />
      <span id="class-expiry-help" class="labinux-field-help">{{ group.expires_at ? t('classDates.expirySet') : t('classDates.expiryHelp') }}</span>
    </div>
    <button type="button" class="labinux-btn is-primary labinux-settings-save" :disabled="isSaving" data-test="class-dates-save" @click="save">
      {{ t('classDates.save') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { X } from 'lucide-vue-next'
import { useClassGroupsStore } from '../../stores/classGroups'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { extractErrorMessage, intlLocale } from '../../utils/formatters'
import type { ClassGroup } from '../../types'

const props = defineProps<{ group: ClassGroup }>()
const emit = defineEmits<{ updated: [] }>()

const { t } = useTranslations({
  en: {
    classDates: {
      title: 'Dates',
      intro: 'The course days appear on the Classes page and in the participation report.',
      days: 'Course days',
      none: 'The class has no course day yet.',
      remove: 'Remove {day}',
      addLabel: 'Add a day',
      add: 'Add',
      expiry: 'Archive the class automatically on',
      expiryHelp: 'Leave it empty if you archive the class yourself.',
      expirySet: 'Labinux archives the class on that day.',
      save: 'Save',
      saved: 'The dates are saved.',
      error: 'Labinux could not save the dates.'
    }
  },
  fr: {
    classDates: {
      title: 'Dates',
      intro: 'Les jours de formation figurent sur la page Classes et dans le rapport de présence.',
      days: 'Jours de formation',
      none: "La classe n'a pas encore de jour de formation.",
      remove: 'Retirer le {day}',
      addLabel: 'Ajouter un jour',
      add: 'Ajouter',
      expiry: 'Archiver la classe automatiquement le',
      expiryHelp: 'Laissez vide si vous archivez la classe vous-même.',
      expirySet: 'Labinux archive la classe ce jour-là.',
      save: 'Enregistrer',
      saved: 'Les dates sont enregistrées.',
      error: "Labinux n'a pas pu enregistrer les dates."
    }
  }
})

const { locale } = useI18n()
const groupStore = useClassGroupsStore()
const toast = useToast()
const isSaving = ref(false)
const dayToAdd = ref('')
const courseDays = ref<string[]>([])
const expiry = ref('')

function reset(group: ClassGroup) {
  courseDays.value = [...(group.course_days ?? [])]
  expiry.value = group.expires_at ? new Date(group.expires_at).toLocaleDateString('sv-SE') : ''
}
reset(props.group)
watch(() => props.group, reset)

// YYYY-MM-DD strings sort as dates do.
const days = computed(() => [...courseDays.value].sort())

// A course day is a calendar day, not an instant: read it in UTC, as the
// participation report does, so no timezone moves it to the day before.
function dayLabel(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(intlLocale(locale.value), { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
}

const endOfDay = (day: string) => new Date(`${day}T23:59:59`).toISOString()

function addDay() {
  if (!courseDays.value.includes(dayToAdd.value)) courseDays.value.push(dayToAdd.value)
  dayToAdd.value = ''
}

function removeDay(day: string) {
  courseDays.value = courseDays.value.filter(candidate => candidate !== day)
}

async function save() {
  isSaving.value = true
  try {
    // ocf-core takes no "no date" for expires_at: an empty field leaves it out.
    // It parses a time, not a date: the class closes at the end of that day.
    await groupStore.updateEntity('/class-groups', props.group.id, {
      course_days: days.value,
      ...(expiry.value ? { expires_at: endOfDay(expiry.value) } : {}),
    })
    toast.success(t('classDates.saved'))
    emit('updated')
  } catch (err) {
    toast.error(extractErrorMessage(err, t('classDates.error')))
  } finally {
    isSaving.value = false
  }
}
</script>
