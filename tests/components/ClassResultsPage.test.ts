/**
 * "Bilan", in French: how far the class got on each lab, under the learning paths
 * of the class, how far each learner got on them, and the grades of an exam, which learners see only once
 * published.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises, type DOMWrapper } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'
import { openMenus } from '../helpers/openMenus'

const api = vi.hoisted(() => ({
  getGroupAssignments: vi.fn(), getAssignmentsProgress: vi.fn(), getScenarioAnalytics: vi.fn(), getScenarioResults: vi.fn(),
  publishResults: vi.fn(), unpublishResults: vi.fn(), allowRetake: vi.fn(), getGroupLiveProgress: vi.fn()
}))
vi.mock('../../src/services/domain/scenario', () => ({ teacherService: api }))
const dialogs = vi.hoisted(() => ({ showError: vi.fn(), showConfirm: vi.fn(), showSuccess: vi.fn() }))
vi.mock('../../src/composables/useNotification', () => ({ useNotification: () => dialogs }))
vi.mock('../../src/composables/useClassContext', () => ({ useClassContext: () => ({ groupId: ref('g-1') }) }))
const learners = vi.hoisted(() => ({ count: 12 as number | undefined }))
vi.mock('../../src/stores/teacherGroups', () => ({ useTeacherGroupsStore: () => ({ learnerCountOf: () => learners.count }) }))
const downloadCsv = vi.hoisted(() => vi.fn())
vi.mock('../../src/utils/download', () => ({ downloadCsv }))

import ClassResultsPage from '../../src/components/Class/ClassResultsPage.vue'

const lab = (id: string, path = '', extra: object = {}) => ({ id, scenario_id: `s-${id}`, group_id: 'g-1', scope: 'group', is_active: true, results_published_at: null, scenario: { id: `s-${id}`, name: id, title: id, difficulty: 'beginner' },
  ...(path && { learning_path_id: `p-${path}`, learning_path_title: path, path_position: 1, path_lab_count: 2 }), ...extra })
const did = (id: string, total_count: number, completed_count: number, extra: object = {}) => ({ scenario_id: `s-${id}`, total_count, completed_count, avg_grade: null, ...extra })

async function openPage(labs: object[], progress: object[] = []) {
  api.getGroupAssignments.mockResolvedValue(labs)
  api.getAssignmentsProgress.mockResolvedValue(progress)
  const wrapper = mount(ClassResultsPage, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { ...openMenus, SessionDetailModal: true, 'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' } }
    }
  })
  await flushPromises()
  return wrapper
}
const textOf = (found: DOMWrapper<Element>) => found.text().replace(/\s+/g, ' ')

describe('Bilan', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    learners.count = 12
    dialogs.showConfirm.mockResolvedValue(true)
    api.getScenarioAnalytics.mockResolvedValue({ total_sessions: 0, completed_count: 0, completion_rate: 0 })
    api.getGroupLiveProgress.mockResolvedValue([])
  })

  it('says how far the class got, lab by lab and path by path', async () => {
    api.getScenarioAnalytics.mockImplementation(async (_group: string, id: string) => ({ total_sessions: 1, completed_count: 1, completion_rate: 100, avg_completion_time_seconds: id === 's-routing' ? 4200 : undefined }))
    const wrapper = await openPage([lab('shell', 'Linux'), lab('perms', 'Linux', { path_position: 2 }), lab('routing', 'Réseaux')], [did('shell', 11, 1, { avg_grade: 81 }), did('routing', 9, 9, { avg_grade: 78.2 })])

    const [linux, networks] = wrapper.findAll('[data-testid="results-path"]')
    expect(textOf(linux)).toContain('2 labs · terminés à 4 % · note moyenne 81 %')
    expect(wrapper.findAll('[data-testid="results-lab"]').map(row => textOf(row.get('small')))).toEqual([
      'Terminé par 1 apprenant sur 12 · 10 autres l\'ont commencé · note moyenne 81 %',
      'Personne ne l\'a commencé',
      'Terminé par 9 apprenants sur 12 · note moyenne 78 % · 1 h 10 en moyenne'
    ])
    expect(textOf(networks)).toContain('1 lab · terminés à 75 %')
  })

  it('keeps a lab whose time could not be read', async () => {
    api.getScenarioAnalytics.mockRejectedValue(new Error('down'))
    const wrapper = await openPage([lab('shell')], [did('shell', 2, 2)])

    expect(textOf(wrapper.get('[data-testid="results-lab"]'))).toContain('Terminé par 2 apprenants sur 12')
  })

  it('publishes the grades of an exam once confirmed, and hides them again', async () => {
    api.publishResults.mockResolvedValue('2026-12-18T10:00:00Z')
    api.unpublishResults.mockResolvedValue(null)
    const wrapper = await openPage([lab('exam'), lab('shell')], [did('exam', 12, 12, { has_exam_quiz: true }), did('shell', 1, 1)])
    expect(wrapper.findAll('[data-testid="results-publish"]'), 'only where grades wait').toHaveLength(1)
    expect(wrapper.text()).toContain('notes non publiées')

    dialogs.showConfirm.mockResolvedValueOnce(false)
    await wrapper.get('[data-testid="results-publish"]').trigger('click')
    await flushPromises()
    expect(api.publishResults).not.toHaveBeenCalled()

    await wrapper.get('[data-testid="results-publish"]').trigger('click')
    await flushPromises()
    expect(api.publishResults).toHaveBeenCalledWith('g-1', 's-exam')
    expect(wrapper.text()).toContain('notes publiées le 18/12/2026')

    await wrapper.get('[data-testid="results-unpublish"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('notes non publiées')
  })

  it('says why the grades could not be published, and changes nothing', async () => {
    api.publishResults.mockRejectedValue({ response: { data: { error_message: 'Refusé' } } })
    const wrapper = await openPage([lab('exam')], [did('exam', 1, 1, { has_exam_quiz: true })])

    await wrapper.get('[data-testid="results-publish"]').trigger('click')
    await flushPromises()

    expect(dialogs.showError).toHaveBeenCalledWith('Refusé')
    expect(wrapper.text()).toContain('notes non publiées')
  })

  it('opens the results of a lab, where another attempt at the exam is allowed after a confirmation', async () => {
    api.getScenarioResults.mockResolvedValue([{ session_id: 'run', user_id: 'u', user_name: 'Karim', status: 'completed', grade: 40, current_step: 1, total_steps: 1, completed_steps: 1, total_hints_used: 0, started_at: '2026-12-07T09:00:00Z', exam_locked: true, retake_allowed_at: null }])
    api.allowRetake.mockResolvedValue('2026-12-18T11:00:00Z')
    const wrapper = await openPage([lab('exam')], [did('exam', 1, 1)])

    await wrapper.get('[data-testid="view-results"]').trigger('click')
    await flushPromises()
    expect(api.getScenarioResults).toHaveBeenCalledWith('g-1', 's-exam')
    expect(wrapper.text()).toContain('Karim')

    await wrapper.get('[data-testid="retake-allow"]').trigger('click')
    expect(api.allowRetake).not.toHaveBeenCalled()
    await wrapper.findAll('.base-modal-footer .btn-primary').at(-1)!.trigger('click')
    await flushPromises()
    expect(api.allowRetake).toHaveBeenCalledWith('g-1', 'run')
    expect(wrapper.find('[data-testid="retake-allow"]').exists()).toBe(false)
  })

  it('exports a line per lab, as the page shows it: its learning path, its place, and whether it was taken off', async () => {
    const wrapper = await openPage([lab('shell', 'Linux'), lab('old', 'Linux', { is_active: false, removed_from_path: true, path_position: 0 })], [did('shell', 11, 1, { avg_grade: 81 })])

    await wrapper.get('[data-testid="export-results"]').trigger('click')

    const [header, line, removed] = downloadCsv.mock.calls[0][0].replace(/"/g, '').split('\n')
    expect(header).toBe('Parcours,Place dans le parcours,Lab,Retiré du parcours,Apprenants,Commencé par,Terminé par,Note moyenne,Temps moyen (min)')
    expect(line).toBe('Linux,1,shell,,12,11,1,81,')
    expect(removed).toBe('Linux,,old,oui,12,0,0,,')
  })

  it('says how many finished and started a lab in sentences that read alike', async () => {
    const wrapper = await openPage([lab('a'), lab('b')], [did('a', 30, 0), did('b', 30, 24)])

    expect(wrapper.findAll('[data-testid="results-lab"]').map(row => textOf(row.get('small')))).toEqual([
      'Aucun apprenant ne l\'a terminé · 30 l\'ont commencé',
      'Terminé par 24 apprenants sur 12 · 6 autres l\'ont commencé'
    ])
  })

  it('leads to the participation sheet and the commands, even without a lab', async () => {
    const wrapper = await openPage([])

    expect(wrapper.text()).toContain('Cette classe n\'a pas encore de lab')
    expect(wrapper.get('[data-testid="open-participation"]').attributes('href')).toBe('/classes/g-1/participation')
    expect(wrapper.get('[data-testid="open-commands"]').attributes('href')).toBe('/classes/g-1/commands')
  })

  it('says when the results cannot be read', async () => {
    api.getGroupAssignments.mockRejectedValue(new Error('down'))
    api.getAssignmentsProgress.mockResolvedValue([])
    const wrapper = mount(ClassResultsPage, { global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} } })], stubs: { LabResultsDialog: true, 'router-link': true } } })
    await flushPromises()

    expect(wrapper.text()).toContain('Impossible de charger les résultats.')
  })
  it('says how far each learner got on each learning path, the furthest behind first', async () => {
    const onPath = (status: string, position: number) => ({ assignment_id: `a${position}`, scenario_id: `s${position}`, scenario_title: 'x', status, learning_path_id: 'p-lin', learning_path_title: 'Linux', path_position: position, path_lab_count: 2 })
    api.getGroupLiveProgress.mockResolvedValue([
      { user_id: 'u1', user_name: 'Lou Petit', connected: false, assignments: [onPath('completed', 1), onPath('completed', 2)] },
      { user_id: 'u2', user_name: 'Alex Martin', connected: false, assignments: [onPath('in_progress', 1), onPath('not_started', 2)] }
    ])
    const wrapper = await openPage([lab('shell', 'Linux')])

    const rows = wrapper.findAll('[data-testid="path-completion-row"]').map(row => row.findAll('td').map(cell => cell.text()).join(' | '))
    expect(rows).toEqual(['Alex Martin | 0 sur 2 | x', 'Lou Petit | 2 sur 2 | —'])
  })
  it('keeps a lab taken off its learning path under the path, with its results, saying so', async () => {
    const wrapper = await openPage([lab('shell', 'Linux'), lab('old', 'Linux', { is_active: false, removed_from_path: true, path_position: 0 })], [did('shell', 6, 6), did('old', 4, 4)])
    expect(textOf(wrapper.get('[data-testid="results-path"]')), 'the path counts only its labs').toContain('1 lab · terminés à 50 %')

    const rows = wrapper.findAll('[data-testid="results-lab"]')
    expect(rows.map(row => row.get('strong').text())).toEqual(['shell', 'old'])
    expect(textOf(rows[1].get('small'))).toBe('Terminé par 4 apprenants sur 12 · retiré du parcours')
  })
})
