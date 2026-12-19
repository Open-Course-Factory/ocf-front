/**
 * Archiver / Restaurer (board 455, Settings and Archived; decision 12): one
 * section carries either verb. Archiving opens the existing dialog; restoring
 * brings the groups back too, as ocf-core !885 does.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const unarchiveEntity = vi.fn()
vi.mock('../../src/stores/classGroups', () => ({ useClassGroupsStore: () => ({ unarchiveEntity: (...a: unknown[]) => unarchiveEntity(...a) }) }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

import ClassArchiveSettings from '../../src/components/Class/ClassArchiveSettings.vue'

const OPEN = { id: 'b3', display_name: 'Linux B3' }
const ARCHIVED = { ...OPEN, archived_at: '2027-01-10T00:00:00Z' }

function mountSection(group: object, groupCount = 3) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ClassArchiveSettings, {
    props: { group: group as never, groupCount, retentionDays: 30 },
    global: { plugins: [i18n], stubs: { ClassArchiveDialog: { name: 'ClassArchiveDialog', props: ['visible', 'group', 'groupCount', 'retentionDays'], template: '<div />' } } },
  })
}

describe("a class's archive section", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    unarchiveEntity.mockResolvedValue({})
  })

  it('opens the archive dialog, saying the groups go with the class', async () => {
    const w = mountSection(OPEN)
    expect(w.text()).toContain('Labinux archive ses 3 groupes avec elle.')
    await w.get('[data-test="archive-class"]').trigger('click')

    const dialog = w.getComponent({ name: 'ClassArchiveDialog' })
    expect(dialog.props('visible')).toBe(true)
    expect(dialog.props('groupCount')).toBe(3)
  })

  it('restores an archived class with its groups', async () => {
    const w = mountSection(ARCHIVED)
    expect(w.text()).toContain('Labinux rouvre aussi ses 3 groupes.')
    await w.get('[data-test="restore-class"]').trigger('click')
    await flushPromises()

    expect(unarchiveEntity).toHaveBeenCalledWith('/class-groups', 'b3')
    expect(w.emitted('updated')).toHaveLength(1)
  })

  it('says nothing of groups for a class without any', () => {
    expect(mountSection(OPEN, 0).text()).not.toContain('groupe')
  })
})
