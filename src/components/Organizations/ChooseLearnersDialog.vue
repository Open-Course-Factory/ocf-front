<!-- Choisir les apprenants (board 457, Classes; decision 9): a group's learners
     are chosen among its class's learners. A learner may be in several groups
     of a class, so each box is one call on this group only. -->
<template>
  <BaseModal :visible="visible" :title="t('chooseLearners.title', { group: group.display_name })" size="medium" @close="$emit('close')">
    <p class="labinux-panel-intro">{{ t('chooseLearners.intro', { class: classGroup.display_name }) }}</p>
    <table v-if="learners.length" class="labinux-panel-table">
      <tbody>
        <tr v-for="learner in learners" :key="learner.user_id" data-testid="choose-row">
          <td class="is-lead">
            <label class="labinux-check">
              <input
                type="checkbox"
                :checked="membershipIds.has(learner.user_id)"
                :disabled="busy === learner.user_id"
                @change="toggle(learner.user_id, $event)"
              />
              {{ nameOf(learner.user_id) }}
            </label>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="labinux-panel-intro">{{ t('chooseLearners.none') }}</p>

    <template #footer>
      <button type="button" class="labinux-btn is-primary" @click="$emit('close')">{{ t('chooseLearners.close') }}</button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import axios from 'axios'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { extractErrorMessage } from '../../utils/formatters'
import type { ClassGroup } from '../../types/group'

const props = defineProps<{
  visible: boolean
  group: ClassGroup
  classGroup: ClassGroup
  nameOf: (userId: string) => string
}>()
const emit = defineEmits<{ close: [], changed: [] }>()

const { t } = useTranslations({
  en: {
    chooseLearners: {
      title: 'Choose the learners of {group}',
      intro: "A group's learners come from its class, {class}. A learner can be in several groups of the class.",
      none: 'The class has no learner yet.',
      close: 'Close',
      error: 'Labinux could not change the group.'
    }
  },
  fr: {
    chooseLearners: {
      title: 'Choisir les apprenants de {group}',
      intro: "Les apprenants d'un groupe viennent de sa classe, {class}. Un apprenant peut être dans plusieurs groupes de la classe.",
      none: "La classe n'a pas encore d'apprenant.",
      close: 'Fermer',
      error: "Labinux n'a pas pu modifier le groupe."
    }
  }
})

const toast = useToast()
const busy = ref('')

const learners = computed(() => (props.classGroup.members ?? []).filter(m => m.role === 'member'))
// The page reloads the group after each change, but a second click can come
// first: the dialog keeps the membership ids it makes and removes.
const membershipIds = ref(new Map((props.group.members ?? []).map(m => [m.user_id, m.id])))

async function toggle(userId: string, event: Event) {
  const box = event.target as HTMLInputElement
  const membershipId = membershipIds.value.get(userId)
  busy.value = userId
  try {
    if (membershipId) {
      await axios.delete(`/group-members/${membershipId}`)
      membershipIds.value.delete(userId)
    } else {
      const { data } = await axios.post('/group-members', { group_id: props.group.id, user_id: userId, role: 'member' })
      membershipIds.value.set(userId, data.id)
    }
    emit('changed')
  } catch (err) {
    box.checked = membershipIds.value.has(userId)
    toast.error(extractErrorMessage(err, t('chooseLearners.error')))
  } finally {
    busy.value = ''
  }
}
</script>
