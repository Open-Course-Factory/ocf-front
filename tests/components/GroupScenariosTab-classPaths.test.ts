/**
 * A trainer gives a class a learning path (its labs come with the path's
 * dates), changes the path's dates once for all its labs, and takes the
 * path off the class: its labs stay, outside any path.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  getGroupAssignments: vi.fn(), setAssignmentActive: vi.fn(), getAssignmentsProgress: vi.fn(), listGroupAvailableScenarios: vi.fn(),
  assignPathToGroup: vi.fn(), setClassPathDates: vi.fn(), detachPathFromGroup: vi.fn(), getClassLaunchCheck: vi.fn()
}))
vi.mock('../../src/services/domain/scenario', () => ({ teacherService: api }))
const { showError, showConfirm } = vi.hoisted(() => ({ showError: vi.fn(), showConfirm: vi.fn() }))
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError, showSuccess: vi.fn(), showConfirm, showInfo: vi.fn(), showWarning: vi.fn() })
}))
const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
vi.mock('axios', () => ({
  default: { get, post, defaults: { baseURL: '', headers: { common: {} } }, interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

import GroupScenariosTab from '../../src/components/Groups/GroupScenariosTab.vue'

const PATHS = [
  { id: 'p-lin', title: 'Linux', description: '', is_public: false, shared_in_org: true, locked_order: true, scenario_ids: ['s-shell'] },
  { id: 'p-net', title: 'Réseaux', description: '', organization_id: 'org-1', is_public: false, shared_in_org: true, locked_order: false, scenario_ids: ['s-routing'] },
  { id: 'p-pub', title: 'Débuter', description: '', is_public: true, shared_in_org: false, locked_order: true, scenario_ids: ['s-a'] },
  { id: 'p-else', title: 'Ailleurs', description: '', organization_id: 'org-2', is_public: false, shared_in_org: true, locked_order: false, scenario_ids: ['s-b'] }
]
const onPath = (id: string, extra: object = {}) => ({
  id, scenario_id: `s-${id}`, group_id: 'g1', scope: 'group', is_active: true, scenario: { id: `s-${id}`, name: id, title: id, difficulty: 'beginner' },
  learning_path_id: 'p-lin', learning_path_title: 'Linux', path_position: 1, path_lab_count: 1,
  start_date: '2027-01-04T00:00:00Z', deadline: '2027-01-29T22:59:59Z', ...extra
})

async function openTab(labs: object[]) {
  api.getGroupAssignments.mockResolvedValue(labs)
  const wrapper = mount(GroupScenariosTab, {
    props: { groupId: 'g1', canEditGroup: true, organizationId: 'org-1' },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { teleport: true, ScenarioImportModal: true, AssignScenarioModal: true,
        BulkStartScenarioModal: { props: ['lockedLearners', 'learnerCount', 'lockCheckFailed'], template: '<div data-testid="bulk-stub">{{ learnerCount }}|{{ (lockedLearners ?? []).map(l => l.name + \':\' + l.previous).join(\',\') }}{{ lockCheckFailed ? \'|failed\' : \'\' }}</div>' }, ScenarioAssignmentResultModal: true, RemoveAssignmentConfirmModal: true, ResetAssignmentModal: true, PrepareClassLabModal: true }
    }
  })
  await flushPromises()
  return wrapper
}

describe('the learning paths of a class', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
    api.getAssignmentsProgress.mockResolvedValue([])
    get.mockResolvedValue({ data: { data: PATHS, totalPages: 1 } })
  })

  it('gives the class a path it does not run yet, with its dates as whole days', async () => {
    api.assignPathToGroup.mockResolvedValue(undefined)
    const wrapper = await openTab([onPath('shell')])

    await wrapper.get('[data-testid="add-path"]').trigger('click')
    await flushPromises()
    const choices = wrapper.findAll('#class-path-choice option').map(option => option.text())
    expect(choices, 'the class\'s organization\'s paths and the platform\'s only').toEqual(['Choisir un parcours', 'Débuter', 'Réseaux'])
    await wrapper.get('#class-path-choice').setValue('p-net')
    await wrapper.get('#class-path-start').setValue('2027-02-01')
    await wrapper.get('#class-path-deadline').setValue('2027-02-26')
    await wrapper.get('[data-testid="class-path-save"]').trigger('click')
    await flushPromises()

    expect(api.assignPathToGroup).toHaveBeenCalledWith('g1', {
      learning_path_id: 'p-net',
      start_date: new Date('2027-02-01T00:00:00').toISOString(),
      deadline: new Date('2027-02-26T23:59:59').toISOString()
    })
    expect(api.getGroupAssignments).toHaveBeenCalledTimes(2)
  })

  it('says which lab another path of the class already holds', async () => {
    api.assignPathToGroup.mockRejectedValue({ response: { status: 409, data: { error: { code: 'ENT012', message: 'the lab "routing" is already in the path "Linux" of this class', details: { reason: 'lab_in_other_path', scenario_title: 'routing', learning_path_title: 'Linux' } } } } })
    const wrapper = await openTab([onPath('shell')])
    await wrapper.get('[data-testid="add-path"]').trigger('click')
    await flushPromises()
    await wrapper.get('#class-path-choice').setValue('p-net')
    await wrapper.get('[data-testid="class-path-save"]').trigger('click')
    await flushPromises()

    expect(showError).toHaveBeenCalledWith('Le lab "routing" est déjà dans le parcours "Linux" de cette classe.')
  })

  it('changes the dates of every lab of a path at once, and clears one', async () => {
    api.setClassPathDates.mockResolvedValue(undefined)
    const wrapper = await openTab([onPath('shell')])

    await wrapper.get('[data-testid="path-dates"]').trigger('click')
    await flushPromises()
    expect((wrapper.get('#class-path-start').element as HTMLInputElement).value).toBe(new Date('2027-01-04T00:00:00Z').toLocaleDateString('sv-SE'))
    await wrapper.get('#class-path-deadline').setValue('')
    await wrapper.get('[data-testid="class-path-save"]').trigger('click')
    await flushPromises()

    expect(api.setClassPathDates).toHaveBeenCalledWith('g1', 'p-lin', {
      start_date: new Date(`${new Date('2027-01-04T00:00:00Z').toLocaleDateString('sv-SE')}T00:00:00`).toISOString(),
      deadline: null
    })
  })

  it('takes a path off the class once confirmed, saying its labs stay', async () => {
    showConfirm.mockResolvedValue(true)
    api.detachPathFromGroup.mockResolvedValue(undefined)
    const wrapper = await openTab([onPath('shell')])

    await wrapper.get('[data-testid="path-detach"]').trigger('click')
    await flushPromises()

    expect(showConfirm.mock.calls[0][0]).toContain('Ses labs restent dans la classe')
    expect(api.detachPathFromGroup).toHaveBeenCalledWith('g1', 'p-lin')
  })
  it('tells, before a start for the class, which learners the path still holds', async () => {
    api.getClassLaunchCheck.mockResolvedValue([
      { user_id: 'u1', scenario_id: 's-shell', can_launch: true, fits_now: true, path_lock: { learning_path_id: 'p-lin', previous_scenario_id: 's-files', previous_scenario_title: 'Files' } },
      { user_id: 'u2', scenario_id: 's-shell', can_launch: true, fits_now: true }
    ])
    post.mockResolvedValue({ data: [{ id: 'u1', email: 'alex@example.com', display_name: 'Alex Martin' }] })
    const wrapper = await openTab([onPath('shell')])

    await wrapper.get('[data-testid="bulk-start"]').trigger('click')
    await flushPromises()

    expect(api.getClassLaunchCheck).toHaveBeenCalledWith('g1', 's-shell')
    expect(post).toHaveBeenCalledWith('/users/batch', { user_ids: ['u1'] })
    expect(wrapper.get('[data-testid="bulk-stub"]').text(), 'the class size is unknown here').toBe('|Alex Martin:Files')
  })
  it('refuses a deadline before the start, and says why', async () => {
    const wrapper = await openTab([onPath('shell')])
    await wrapper.get('[data-testid="path-dates"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="path-dates"]').text()).toBe('Dates du parcours')

    await wrapper.get('#class-path-start').setValue('2027-02-10')
    await wrapper.get('#class-path-deadline').setValue('2027-02-01')
    expect(wrapper.get('[data-testid="class-path-dates-error"]').text()).toBe('La date à rendre vient avant la date d\'ouverture.')
    expect(wrapper.get('[data-testid="class-path-save"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('#class-path-deadline').attributes('aria-describedby')).toContain('class-path-dates-help')
    expect(wrapper.text()).toContain('À rendre le')
  })
  it('shows the start as loading while the class is checked, and keeps only the last click\'s answer', async () => {
    let answerFirst: (rows: object[]) => void = () => {}
    api.getClassLaunchCheck.mockReturnValueOnce(new Promise(resolve => { answerFirst = resolve }))
    api.getClassLaunchCheck.mockResolvedValueOnce([])
    post.mockResolvedValue({ data: [{ id: 'u1', email: 'alex@example.com', display_name: 'Alex Martin' }] })
    const wrapper = await openTab([onPath('shell'), onPath('perms', { path_position: 2 })])
    const starts = wrapper.findAll('[data-testid="bulk-start"]')

    await starts[0].trigger('click')
    await flushPromises()
    expect(starts[0].classes()).toContain('btn-loading')

    await starts[1].trigger('click')
    await flushPromises()
    answerFirst([{ user_id: 'u1', scenario_id: 's-shell', can_launch: true, path_lock: { learning_path_id: 'p-lin', previous_scenario_id: 'x', previous_scenario_title: 'Files' } }])
    await flushPromises()

    expect(wrapper.get('[data-testid="bulk-stub"]').text()).toBe('|')
  })
  it('says the order could not be checked when the class check fails, and still lets the start go', async () => {
    api.getClassLaunchCheck.mockRejectedValue({ response: { status: 503 } })
    const wrapper = await openTab([onPath('shell')])

    await wrapper.get('[data-testid="bulk-start"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="bulk-stub"]').text()).toBe('||failed')
  })
})
