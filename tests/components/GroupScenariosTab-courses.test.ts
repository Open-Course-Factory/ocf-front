/** The labs of a class are shown by course: the labs the trainer gave the same course name. */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  getGroupAssignments: vi.fn(), setAssignmentCourse: vi.fn(), setAssignmentActive: vi.fn(),
  getAssignmentsProgress: vi.fn(), listGroupAvailableScenarios: vi.fn()
}))
vi.mock('../../src/services/domain/scenario', () => ({ teacherService: api }))
const showError = vi.hoisted(() => vi.fn())
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError, showSuccess: vi.fn(), showConfirm: vi.fn(), showInfo: vi.fn(), showWarning: vi.fn() })
}))

import GroupScenariosTab from '../../src/components/Groups/GroupScenariosTab.vue'

const lab = (id: string, course_name: string, is_active = true) =>
  ({ id, scenario_id: `s-${id}`, group_id: 'g1', scope: 'group', is_active, course_name, scenario: { id: `s-${id}`, name: id, title: id, difficulty: 'beginner' } })

async function openTab(labs: ReturnType<typeof lab>[]) {
  api.getGroupAssignments.mockResolvedValue(labs)
  const wrapper = mount(GroupScenariosTab, {
    props: { groupId: 'g1', canEditGroup: true },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { ScenarioImportModal: true, AssignScenarioModal: true, BulkStartScenarioModal: true, ScenarioAssignmentResultModal: true, RemoveAssignmentConfirmModal: true, ResetAssignmentModal: true, SessionDetailModal: true, PrepareClassLabModal: true }
    }
  })
  await flushPromises()
  return wrapper
}
type Tab = Awaited<ReturnType<typeof openTab>>
const shown = (wrapper: Tab) => wrapper.findAll('[data-testid="course"]').map(course =>
  [course.find('h3').exists() ? course.get('h3').text() : 'no heading', ...course.findAll('.labinux-assignment-row strong').map(title => title.text())])
async function save(wrapper: Tab, name: string) {
  await wrapper.get('#labinux-course-name').setValue(name)
  await wrapper.get('[data-testid="save-course"]').trigger('click')
  await flushPromises()
}

describe('the labs of a class, by course', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
    api.getAssignmentsProgress.mockResolvedValue([])
    api.setAssignmentCourse.mockResolvedValue(undefined)
    api.setAssignmentActive.mockResolvedValue(undefined)
  })

  it('groups them, the labs in no course last', async () => {
    const wrapper = await openTab([lab('loose', ''), lab('routing', 'Réseaux'), lab('shell', 'Linux', false), lab('firewall', 'Réseaux')])

    expect(shown(wrapper)).toEqual([['Linux', 'shell'], ['Réseaux', 'routing', 'firewall'], ['Sans cours', 'loose']])
    expect(wrapper.findAll('[data-testid="course"]')[0].text()).toContain('1 lab, aucun visible par les apprenants')
    expect(wrapper.findAll('[data-testid="course"]')[1].text()).toContain('2 labs, 2 visibles par les apprenants')
  })

  it('makes a new course of the labs the trainer picks', async () => {
    const wrapper = await openTab([lab('shell', ''), lab('routing', '')])
    await wrapper.get('[data-testid="new-course"]').trigger('click')
    await wrapper.get('#labinux-course-name').setValue('Linux')
    expect(wrapper.get('[data-testid="save-course"]').attributes('disabled'), 'a course is its labs').toBeDefined()
    await wrapper.get('input[type="checkbox"][value="shell"]').setValue(true)

    await save(wrapper, ' Linux ')

    expect(api.setAssignmentCourse.mock.calls).toEqual([['shell', 'Linux']])
    expect(shown(wrapper)).toEqual([['Linux', 'shell'], ['Sans cours', 'routing']])
  })

  it('moves one lab, out of any course too', async () => {
    const wrapper = await openTab([lab('shell', 'Linux')])
    await wrapper.get('.labinux-assignment-row .dropdown-trigger').trigger('click')
    await wrapper.get('[data-testid="change-course"]').trigger('click')

    await save(wrapper, '')

    expect(api.setAssignmentCourse).toHaveBeenCalledWith('shell', '')
    expect(shown(wrapper), 'with no course left, there is nothing to tell apart').toEqual([['no heading', 'shell']])
  })

  it('renames a course on each of its labs, and shows what was refused', async () => {
    api.setAssignmentCourse.mockImplementation(async (id: string) => { if (id === 'firewall') throw new Error('refused') })
    const wrapper = await openTab([lab('routing', 'Réseaux'), lab('firewall', 'Réseaux'), lab('shell', 'Linux')])
    await wrapper.findAll('[data-testid="rename-course"]')[1].trigger('click')

    await save(wrapper, 'Réseau avancé')

    expect(api.setAssignmentCourse.mock.calls.map(([id]) => id)).toEqual(['routing', 'firewall'])
    expect(showError).toHaveBeenCalledOnce()
    expect(shown(wrapper)).toEqual([['Linux', 'shell'], ['Réseau avancé', 'routing'], ['Réseaux', 'firewall']])
  })

  it('folds a course, and finds it folded on the next visit', async () => {
    const labs = [lab('shell', 'Linux'), lab('routing', 'Réseaux')]
    const wrapper = await openTab(labs)
    const heading = (page: Tab) => page.findAll('[data-testid="fold-section"]')[0]
    expect(heading(wrapper).attributes('aria-expanded')).toBe('true')

    await heading(wrapper).trigger('click')
    expect(shown(wrapper)).toEqual([['Linux'], ['Réseaux', 'routing']])

    const again = await openTab(labs)
    expect(heading(again).attributes('aria-expanded')).toBe('false')
    await heading(again).trigger('click')
    expect(shown(again)).toEqual([['Linux', 'shell'], ['Réseaux', 'routing']])
  })

  it('shows the labs left in no course, even folded, once there is no course to unfold', async () => {
    localStorage.setItem('labinux-folded-courses-g1', '[""]')

    expect(shown(await openTab([lab('shell', '')]))).toEqual([['no heading', 'shell']])
  })

  it('opens every course when what was kept is unreadable', async () => {
    localStorage.setItem('labinux-folded-courses-g1', '{oops')

    expect(shown(await openTab([lab('shell', 'Linux')]))).toEqual([['Linux', 'shell']])
  })

  it('hides a whole course, then shows it again', async () => {
    const wrapper = await openTab([lab('routing', 'Réseaux'), lab('firewall', 'Réseaux', false)])
    const toggle = () => wrapper.get('[data-testid="toggle-course"]')
    expect(toggle().text()).toBe('Tout masquer')

    await toggle().trigger('click')
    await flushPromises()
    expect(api.setAssignmentActive.mock.calls).toEqual([['routing', false]])
    expect(toggle().text()).toBe('Tout montrer')

    await toggle().trigger('click')
    await flushPromises()
    expect(api.setAssignmentActive.mock.calls.slice(1)).toEqual([['routing', true], ['firewall', true]])
  })
})
