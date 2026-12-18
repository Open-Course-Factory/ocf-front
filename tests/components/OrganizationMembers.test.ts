/**
 * Membres (board 457, Members): how many members out of how many, the add and
 * import buttons for managers only, and the former members below. The import
 * dialog opens on arrival from the old import page (?import=1).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

const query = ref<Record<string, string>>({})
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRoute: () => ({ params: { id: 'org-1' }, get query() { return query.value } }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
const get = vi.fn()
vi.mock('axios', () => ({ default: { get: (...a: unknown[]) => get(...a) } }))

const space = {
  organizationId: ref('org-1'),
  organization: ref({ id: 'org-1', display_name: 'Solution Exemple', max_members: 50 }),
  role: ref<string | null>('manager'),
  canManage: ref(true),
  isOwner: ref(false),
  showAdminBadge: ref(false),
  isOpen: ref(true),
}
vi.mock('../../src/composables/useOrganizationSpace', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/composables/useOrganizationSpace')>()),
  useOrganizationPage: () => space,
}))

import OrganizationMembers from '../../src/components/Pages/OrganizationMembers.vue'

const member = (id: string, role: string, left_at: string | null = null) =>
  ({ id: `m-${id}`, user_id: id, role, left_at, joined_at: '2025-09-02T00:00:00Z', user: { display_name: id, email: `${id}@example.com` } })

async function mountPage() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(OrganizationMembers, {
    global: { plugins: [i18n], stubs: { OrganizationMembersTable: true, FormerMembersPanel: true, AddMemberDialog: true, ImportMembersDialog: true } },
  })
  await flushPromises()
  return w
}

describe('Membres', () => {
  beforeEach(() => {
    query.value = {}
    space.canManage.value = true
    get.mockImplementation(async (url: string) => ({
      data: url.endsWith('/members') ? [member('claire', 'owner'), member('emma', 'member'), member('chloe', 'member', '2026-12-05T00:00:00Z')] : [],
    }))
  })

  it('counts the current members against the limit', async () => {
    const w = await mountPage()

    expect(w.get('h1').text()).toBe('Membres')
    expect(w.text()).toContain('2 membres, 50 au maximum.')
  })

  it('gives a manager the add and import buttons, and the former members', async () => {
    const w = await mountPage()

    expect(w.find('[data-testid="members-add"]').exists()).toBe(true)
    expect(w.find('[data-testid="members-import"]').exists()).toBe(true)
    expect(w.findComponent({ name: 'FormerMembersPanel' }).props('members')).toHaveLength(1)
  })

  it('gives anyone else the list only', async () => {
    space.canManage.value = false
    const w = await mountPage()

    expect(w.find('[data-testid="members-add"]').exists()).toBe(false)
    expect(w.find('[data-testid="members-import"]').exists()).toBe(false)
    expect(w.findComponent({ name: 'FormerMembersPanel' }).exists()).toBe(false)
  })

  it('opens the import dialog on arrival from the old import page', async () => {
    query.value = { import: '1' }
    const w = await mountPage()

    expect(w.findComponent({ name: 'ImportMembersDialog' }).props('visible')).toBe(true)
  })
})
