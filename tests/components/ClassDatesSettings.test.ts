/**
 * Dates (board 455, Settings; decision 10): the class settings own the course
 * days, which the Classes page and the participation report read, and the
 * date Labinux archives the class by itself.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const updateEntity = vi.fn()
vi.mock('../../src/stores/classGroups', () => ({ useClassGroupsStore: () => ({ updateEntity: (...a: unknown[]) => updateEntity(...a) }) }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

import ClassDatesSettings from '../../src/components/Class/ClassDatesSettings.vue'

const CLASS = { id: 'b3', display_name: 'Linux B3', course_days: ['2027-01-06', '2027-01-05'], expires_at: '2027-01-31T00:00:00Z' }

function mountSection(group: object = CLASS) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ClassDatesSettings, { props: { group: group as never }, global: { plugins: [i18n] } })
}
const days = (w: ReturnType<typeof mountSection>) => w.findAll('[data-test="course-day"]').map(d => d.text())

describe("a class's dates", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateEntity.mockResolvedValue({})
  })

  it('lists the course days in order, with their weekday', () => {
    expect(days(mountSection())).toEqual(['mar. 05/01/2027', 'mer. 06/01/2027'])
  })

  it('adds and removes days, then saves them with the archive date', async () => {
    const w = mountSection()
    await w.get('[data-test="course-day-add-input"]').setValue('2027-01-07')
    await w.get('[data-test="course-day-add"]').trigger('click')
    await w.findAll('[data-test="course-day-remove"]')[0].trigger('click')
    await w.get('[data-test="class-expiry"]').setValue('2027-02-15')
    await w.get('[data-test="class-dates-save"]').trigger('click')
    await flushPromises()

    expect(days(w)).toEqual(['mer. 06/01/2027', 'jeu. 07/01/2027'])
    // ocf-core parses a time, not a date: the class closes at the end of that day.
    expect(updateEntity).toHaveBeenCalledWith('/class-groups', 'b3', { course_days: ['2027-01-06', '2027-01-07'], expires_at: new Date('2027-02-15T23:59:59').toISOString() })
    expect(w.emitted('updated')).toHaveLength(1)
  })

  it('adds a day only once, and leaves the archive date out when there is none', async () => {
    const w = mountSection({ id: 'b3', course_days: ['2027-01-05'] })
    await w.get('[data-test="course-day-add-input"]').setValue('2027-01-05')
    await w.get('[data-test="course-day-add"]').trigger('click')
    await w.get('[data-test="class-dates-save"]').trigger('click')
    await flushPromises()

    expect(updateEntity).toHaveBeenCalledWith('/class-groups', 'b3', { course_days: ['2027-01-05'] })
  })
})
