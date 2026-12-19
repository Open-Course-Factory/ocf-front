<!-- Déplacer des apprenants (board 457, Classes; decision 9): a group's learners
     are chosen among its class's learners. One click moves one learner, since
     ocf-core has no route to move several at once. -->
<template>
  <BaseModal :visible="visible" :title="t('moveLearners.title', { group: group.display_name })" size="medium" @close="$emit('close')">
    <p class="labinux-panel-intro">{{ t('moveLearners.intro', { class: classGroup.display_name }) }}</p>
    <table v-if="learners.length" class="labinux-panel-table">
      <tbody>
        <tr v-for="learner in learners" :key="learner.user_id" data-testid="move-row">
          <td class="is-lead">{{ nameOf(learner.user_id) }}</td>
          <td>{{ learner.current?.display_name ?? t('moveLearners.noGroup') }}</td>
          <td class="is-action">
            <button
              v-if="learner.current?.id === group.id"
              type="button"
              class="labinux-btn is-small"
              :disabled="busy === learner.user_id"
              @click="takeOut(learner.user_id)"
            >{{ t('moveLearners.takeOut') }}</button>
            <button
              v-else
              type="button"
              class="labinux-btn is-small"
              :disabled="busy === learner.user_id"
              @click="putIn(learner.user_id)"
            >{{ t('moveLearners.putIn', { group: group.display_name }) }}</button>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="labinux-panel-intro">{{ t('moveLearners.none') }}</p>

    <template #footer>
      <button type="button" class="labinux-btn is-primary" @click="$emit('close')">{{ t('moveLearners.close') }}</button>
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
  /** The group the learners go into. */
  group: ClassGroup
  /** Its class, with its members: the only learners a group may hold. */
  classGroup: ClassGroup
  /** The groups of that class, with their members. */
  siblings: ClassGroup[]
  nameOf: (userId: string) => string
}>()
const emit = defineEmits<{ close: [], changed: [] }>()

const { t } = useTranslations({
  en: {
    moveLearners: {
      title: 'Move learners into {group}',
      intro: "A group's learners come from its class, {class}. A learner you move here leaves their other group.",
      noGroup: 'No group',
      putIn: 'Put in {group}',
      takeOut: 'Take out of the group',
      none: 'The class has no learner yet.',
      close: 'Close',
      error: 'Labinux could not move the learner.'
    }
  },
  fr: {
    moveLearners: {
      title: 'Déplacer des apprenants vers {group}',
      intro: "Les apprenants d'un groupe viennent de sa classe, {class}. Un apprenant que vous déplacez ici quitte son autre groupe.",
      noGroup: 'Aucun groupe',
      putIn: 'Mettre dans {group}',
      takeOut: 'Retirer du groupe',
      none: "La classe n'a pas encore d'apprenant.",
      close: 'Fermer',
      error: "Labinux n'a pas pu déplacer l'apprenant."
    }
  }
})

const toast = useToast()
const busy = ref('')

/** The group membership of a learner among the class's groups. */
function membershipOf(userId: string) {
  for (const sibling of props.siblings) {
    const member = sibling.members?.find(m => m.user_id === userId && m.role === 'member')
    if (member) return { group: sibling, memberId: member.id }
  }
  return null
}

// The class's learners; its staff run the groups, they are not moved.
const learners = computed(() => (props.classGroup.members ?? [])
  .filter(m => m.role === 'member')
  .map(m => ({ user_id: m.user_id, current: membershipOf(m.user_id)?.group })))

async function act(userId: string, run: () => Promise<unknown>) {
  busy.value = userId
  try {
    await run()
    emit('changed')
  } catch (err) {
    toast.error(extractErrorMessage(err, t('moveLearners.error')))
  } finally {
    busy.value = ''
  }
}

const putIn = (userId: string) => act(userId, async () => {
  const before = membershipOf(userId)
  await axios.post('/group-members', { group_id: props.group.id, user_id: userId, role: 'member' })
  if (before) await axios.delete(`/group-members/${before.memberId}`)
})

const takeOut = (userId: string) => act(userId, () => axios.delete(`/group-members/${membershipOf(userId)!.memberId}`))
</script>
