/** The labs of a class are shown under their learning paths, in each path's order, the labs given on their own last. */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  getGroupAssignments: vi.fn(), setAssignmentActive: vi.fn(),
  getAssignmentsProgress: vi.fn(), listGroupAvailableScenarios: vi.fn()
}))
vi.mock('../../src/services/domain/scenario', () => ({ teacherService: api }))
const showError = vi.hoisted(() => vi.fn())
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError, showSuccess: vi.fn(), showConfirm: vi.fn(), showInfo: vi.fn(), showWarning: vi.fn() })
}))

import GroupScenariosTab from '../../src/components/Groups/GroupScenariosTab.vue'

const lab = (id: string, path?: [string, number], is_active = true) => ({
  id, scenario_id: `s-${id}`, group_id: 'g1', scope: 'group', is_active, scenario: { id: `s-${id}`, name: id, title: id, difficulty: 'beginner' },
  ...(path && { learning_path_id: `p-${path[0]}`, learning_path_title: path[0], path_position: path[1], path_lab_count: 3 })
})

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
const shown = (wrapper: Tab) => wrapper.findAll('[data-testid="lab-section"]').map(section =>
  [section.find('h3').exists() ? section.get('h3').text() : 'no heading', ...section.findAll('.labinux-assignment-row strong').map(title => title.text())])

describe('the labs of a class, by learning path', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
    api.getAssignmentsProgress.mockResolvedValue([])
    api.setAssignmentActive.mockResolvedValue(undefined)
  })

  it('groups them by path, each in its order and numbered, the labs on their own last', async () => {
    const wrapper = await openTab([lab('loose'), lab('firewall', ['Réseaux', 2]), lab('shell', ['Linux', 1], false), lab('routing', ['Réseaux', 1])])

    expect(shown(wrapper)).toEqual([['Linux', 'shell'], ['Réseaux', 'routing', 'firewall'], ['Labs hors parcours', 'loose']])
    const sections = wrapper.findAll('[data-testid="lab-section"]')
    expect(sections[1].findAll('[data-testid="assignment-position"]').map(n => n.text())).toEqual(['1', '2'])
    expect(sections[2].find('[data-testid="assignment-position"]').exists()).toBe(false)
    expect(sections[0].text()).toContain('1 lab, aucun visible par les apprenants')
    expect(sections[1].text()).toContain('2 labs, 2 visibles par les apprenants')
  })

  it('shows the labs with no heading when no path brings any', async () => {
    expect(shown(await openTab([lab('shell')]))).toEqual([['no heading', 'shell']])
    expect((await openTab([lab('shell')])).find('[data-testid="new-course"]').exists()).toBe(false)
  })

  it('folds a path, and finds it folded on the next visit', async () => {
    const labs = [lab('shell', ['Linux', 1]), lab('routing', ['Réseaux', 1])]
    const wrapper = await openTab(labs)
    const heading = (page: Tab) => page.findAll('[data-testid="fold-section"]')[0]
    expect(heading(wrapper).attributes('aria-expanded')).toBe('true')

    await heading(wrapper).trigger('click')
    expect(shown(wrapper)).toEqual([['Linux'], ['Réseaux', 'routing']])

    const again = await openTab(labs)
    expect(heading(again).attributes('aria-expanded')).toBe('false')
  })

  it('hides a whole path, then shows it again', async () => {
    const wrapper = await openTab([lab('routing', ['Réseaux', 1]), lab('firewall', ['Réseaux', 2], false)])
    const toggle = () => wrapper.get('[data-testid="toggle-section"]')
    expect(toggle().text()).toBe('Tout masquer')

    await toggle().trigger('click')
    await flushPromises()
    expect(api.setAssignmentActive.mock.calls).toEqual([['routing', false]])
    expect(toggle().text()).toBe('Tout montrer')

    await toggle().trigger('click')
    await flushPromises()
    expect(api.setAssignmentActive.mock.calls.slice(1)).toEqual([['routing', true], ['firewall', true]])
  })
  it('counts on the path only the labs still on it', async () => {
    const wrapper = await openTab([lab('shell', ['Linux', 1]), { ...lab('old', ['Linux', 0], false), removed_from_path: true }])
    expect(wrapper.get('[data-testid="lab-section"]').text()).toContain('1 lab, 1 retiré du parcours, 1 visible par les apprenants')
  })
  it('never shows again a lab taken off the path when showing the whole path', async () => {
    const wrapper = await openTab([lab('shell', ['Linux', 1], false), { ...lab('old', ['Linux', 0], false), removed_from_path: true }])
    await wrapper.get('[data-testid="toggle-section"]').trigger('click')
    await flushPromises()
    expect(api.setAssignmentActive.mock.calls).toEqual([['shell', true]])
  })
})
