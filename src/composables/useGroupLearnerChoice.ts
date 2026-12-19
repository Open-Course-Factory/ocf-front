import { computed, ref } from 'vue'
import { fetchGroupMembers, type GroupMember } from './useGroupMembers'
import type { ClassGroup } from '../types'

/**
 * What "Choisir les apprenants" needs on a group's own pages (#457 decision 9):
 * a group's learners come from its class (ocf-core !885), so the dialog is fed
 * with the class roster and the group's current memberships, two reads.
 */
export function useGroupLearnerChoice(group: () => ClassGroup) {
  const classRoster = ref<GroupMember[]>([])
  const groupRoster = ref<GroupMember[]>([])
  const isOpen = ref(false)

  async function load() {
    const { id, parent_group_id } = group()
    if (!parent_group_id) return
    ;[classRoster.value, groupRoster.value] = await Promise.all([fetchGroupMembers(parent_group_id), fetchGroupMembers(id)])
  }

  async function open() {
    await load()
    isOpen.value = true
  }

  const learnersOf = (roster: GroupMember[]) => roster.filter(m => m.role === 'member').length
  const classOfGroup = computed(() => ({ ...group().parent_group, id: group().parent_group_id, members: classRoster.value }) as ClassGroup)
  const groupWithMembers = computed(() => ({ ...group(), members: groupRoster.value }) as ClassGroup)

  function nameOf(userId: string) {
    const user = classRoster.value.find(m => m.user_id === userId)?.user
    return user?.display_name || user?.email || userId
  }

  return {
    isOpen, load, open, nameOf, classOfGroup, groupWithMembers,
    classLearnerCount: computed(() => learnersOf(classRoster.value)),
    groupLearnerCount: computed(() => learnersOf(groupRoster.value)),
  }
}
