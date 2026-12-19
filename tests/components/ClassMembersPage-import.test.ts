/**
 * A class's Apprenants page imports a file of people straight into the class
 * (decision 9), through the import dialog of Membres. ocf-core takes an
 * import from the organisation's managers only, so nobody else gets the button.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

const context = {
  groupId: ref('b3a'),
  group: ref({ id: 'b3a', display_name: 'Groupe A', organization_id: 'org-1' }),
  subgroups: ref([]),
  canManageClass: ref(true),
  canDeleteClass: ref(true),
  isOwner: ref(false),
  isOrgManager: ref(true),
  isPlatformAdmin: ref(false),
  applyMemberCountDelta: vi.fn(),
}
vi.mock('../../src/composables/useClassContext', () => ({ useClassContext: () => context }))

import ClassMembersPage from '../../src/components/Class/ClassMembersPage.vue'

function mountPage() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ClassMembersPage, {
    global: {
      plugins: [i18n],
      stubs: {
        GroupMembersManager: { template: '<div><slot name="toolbar-extra" /></div>' },
        ImportMembersDialog: { name: 'ImportMembersDialog', props: ['visible', 'organizationId', 'targetClass'], template: '<div />' },
      },
    },
  })
}

describe("a class's learners page", () => {
  beforeEach(() => { context.isOrgManager.value = true; context.isPlatformAdmin.value = false })

  it("opens the import on the class, for the organisation's managers", async () => {
    const w = mountPage()
    await w.get('[data-testid="class-import"]').trigger('click')
    const dialog = w.getComponent({ name: 'ImportMembersDialog' })

    expect(dialog.props('visible')).toBe(true)
    expect(dialog.props('organizationId')).toBe('org-1')
    expect(dialog.props('targetClass')).toMatchObject({ id: 'b3a' })
  })

  it('offers no import to someone who runs the class without managing the organisation', () => {
    context.isOrgManager.value = false

    expect(mountPage().find('[data-testid="class-import"]').exists()).toBe(false)
  })
})
