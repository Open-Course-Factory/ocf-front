import { computed, ref } from 'vue'
import axios from 'axios'
import type { ClassGroup } from '../types/group'
import type { OrganizationMember } from '../types'

/**
 * The members of an organisation and the classes each one belongs to, read in
 * two requests: the members with their accounts, the classes with their members.
 */
export function useOrganizationMembers(organizationId: () => string) {
  const members = ref<OrganizationMember[]>([])
  const classes = ref<ClassGroup[]>([])
  const isLoading = ref(false)
  const loadFailed = ref(false)

  // Offboarded members (ocf-core#492) carry left_at; removed ones are never listed.
  const current = computed(() => members.value.filter(m => !m.left_at))
  const former = computed(() => members.value.filter(m => m.left_at))

  const owner = computed(() => current.value.find(m => m.role === 'owner') ?? null)

  const classesOf = (userId: string) => classes.value.filter(c => c.members?.some(m => m.user_id === userId))

  async function load() {
    isLoading.value = true
    loadFailed.value = false
    try {
      const [membersResponse, classesResponse] = await Promise.all([
        axios.get(`/organizations/${organizationId()}/members`, { params: { include: 'User' } }),
        axios.get(`/organizations/${organizationId()}/groups`, { params: { includes: 'Members' } }),
      ])
      members.value = membersResponse.data ?? []
      classes.value = classesResponse.data ?? []
    } catch {
      loadFailed.value = true
    } finally {
      isLoading.value = false
    }
  }

  return { members, classes, current, former, owner, classesOf, isLoading, loadFailed, load }
}

/** How a member is named: their name, else their address. */
export const memberName = (member: OrganizationMember) =>
  member.user?.display_name || member.user?.name || member.user?.email || member.user_id
