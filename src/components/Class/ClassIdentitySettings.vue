<!-- La classe / Le groupe (board 455, Settings and Group; decisions 9, 11, 15,
     16): saved together like the organisation's own section. A group has no
     places of its own: it follows its class. -->
<template>
  <section class="labinux-panel labinux-settings" aria-labelledby="class-identity-title">
    <h2 id="class-identity-title" class="labinux-panel-title">{{ isGroup ? t('classIdentity.groupTitle') : t('classIdentity.classTitle') }}</h2>
    <div class="labinux-settings-grid">
      <div class="labinux-field">
        <label for="class-name" class="labinux-field-label">{{ t('classIdentity.name') }}</label>
        <input id="class-name" v-model="form.display_name" type="text" class="labinux-input" data-test="class-name" />
      </div>
      <div v-if="!isGroup" class="labinux-field">
        <label for="class-seats" class="labinux-field-label">{{ t('classIdentity.seats') }}</label>
        <input id="class-seats" v-model.number="form.max_members" type="number" min="1" class="labinux-input" aria-describedby="class-seats-help" data-test="class-seats" />
        <span id="class-seats-help" class="labinux-field-help">{{ seatsLine }}</span>
      </div>
    </div>
    <div class="labinux-field">
      <label for="class-description" class="labinux-field-label">{{ t('classIdentity.description') }}</label>
      <input id="class-description" v-model="form.description" type="text" class="labinux-input" />
    </div>
    <p v-for="fact in facts" :key="fact" class="labinux-panel-intro">{{ fact }}</p>
    <button type="button" class="labinux-btn is-primary labinux-settings-save" data-test="class-identity-save" :disabled="isSaving || !form.display_name.trim()" @click="save">
      {{ t('classIdentity.save') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useClassGroupsStore } from '../../stores/classGroups'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { useFormatters } from '../../composables/useFormatters'
import { useClassPeriodLabel } from '../../composables/useClassPeriodLabel'
import { extractErrorMessage } from '../../utils/formatters'
import type { ClassGroup } from '../../types'

const props = defineProps<{
  group: ClassGroup
  ownerName: string
  organizationName: string
  /** The whole roster: what fills the places (ocf-core counts staff too). */
  memberCount: number
  /** The apprenants, as core counts them; undefined when it did not say. */
  learnerCount?: number
}>()
const emit = defineEmits<{ updated: [] }>()

const { t } = useTranslations({
  en: {
    classIdentity: {
      classTitle: 'The class',
      groupTitle: 'The group',
      name: 'Name',
      seats: 'Number of places',
      description: 'Description',
      seatsTaken: 'No place is taken. | 1 place is taken. | {n} places are taken.',
      seatsTakenBy: 'No place is taken. | 1 place is taken: {learners} and {staff}. | {n} places are taken: {learners} and {staff}.',
      learners: 'no learner | 1 learner | {n} learners',
      staff: 'no instructor | 1 instructor | {n} instructors',
      staffTakesSeat: 'Each instructor takes a place too.',
      organization: '{class} belongs to the organisation {organization}. A class never changes organisation.',
      created: '{owner} created the class on {date}.',
      groupOf: '{group} is part of the class {class} and follows its dates, {period}.',
      groupOfNoDates: '{group} is part of the class {class} and follows its dates.',
      save: 'Save',
      saved: 'The settings are saved.',
      error: 'Labinux could not save the settings.'
    }
  },
  fr: {
    classIdentity: {
      classTitle: 'La classe',
      groupTitle: 'Le groupe',
      name: 'Nom',
      seats: 'Nombre de places',
      description: 'Description',
      seatsTaken: "Aucune place n'est prise. | 1 place est prise. | {n} places sont prises.",
      seatsTakenBy: "Aucune place n'est prise. | 1 place est prise : {learners} et {staff}. | {n} places sont prises : {learners} et {staff}.",
      learners: 'aucun apprenant | 1 apprenant | {n} apprenants',
      staff: 'aucun intervenant | 1 intervenant | {n} intervenants',
      staffTakesSeat: 'Chaque intervenant occupe aussi une place.',
      organization: "{class} appartient à l'organisation {organization}. Une classe ne change jamais d'organisation.",
      created: '{owner} a créé la classe le {date}.',
      groupOf: '{group} fait partie de la classe {class} et suit ses dates, {period}.',
      groupOfNoDates: '{group} fait partie de la classe {class} et suit ses dates.',
      save: 'Enregistrer',
      saved: 'Les réglages sont enregistrés.',
      error: "Labinux n'a pas pu enregistrer les réglages."
    }
  }
})

const groupStore = useClassGroupsStore()
const toast = useToast()
const { formatDate } = useFormatters()
const { periodLabel } = useClassPeriodLabel()
const isGroup = computed(() => !!props.group.parent_group_id)
const isSaving = ref(false)
const form = ref(formOf(props.group))

function formOf(group: ClassGroup) {
  return { display_name: group.display_name ?? '', description: group.description ?? '', max_members: group.max_members }
}

watch(() => props.group, group => { form.value = formOf(group) })

const seatsLine = computed(() => {
  const taken = props.memberCount
  const learners = props.learnerCount
  // Two figures read at different moments may cross while a roster reloads.
  const staff = Math.max(0, taken - (learners ?? 0))
  const sentence = learners === undefined
    ? t('classIdentity.seatsTaken', { n: taken }, taken)
    : t('classIdentity.seatsTakenBy', {
      n: taken,
      learners: t('classIdentity.learners', { n: learners }, learners),
      staff: t('classIdentity.staff', { n: staff }, staff),
    }, taken)
  return `${sentence} ${t('classIdentity.staffTakesSeat')}`
})

const facts = computed(() => {
  const group = props.group
  if (isGroup.value) {
    const parent = group.parent_group
    const period = parent ? periodLabel(parent) : ''
    const names = { group: group.display_name, class: parent?.display_name ?? '' }
    return [period ? t('classIdentity.groupOf', { ...names, period }) : t('classIdentity.groupOfNoDates', names)]
  }
  return [
    t('classIdentity.organization', { class: group.display_name, organization: props.organizationName }),
    t('classIdentity.created', { owner: props.ownerName, date: formatDate(group.created_at) }),
  ]
})

async function save() {
  isSaving.value = true
  const { max_members, ...fields } = form.value
  try {
    await groupStore.updateEntity('/class-groups', props.group.id, {
      display_name: fields.display_name.trim(),
      description: fields.description.trim(),
      ...(isGroup.value ? {} : { max_members }),
    })
    toast.success(t('classIdentity.saved'))
    emit('updated')
  } catch (err) {
    toast.error(extractErrorMessage(err, t('classIdentity.error')))
  } finally {
    isSaving.value = false
  }
}
</script>
