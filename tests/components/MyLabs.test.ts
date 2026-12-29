/**
 * "Mes labs", in French: the lab under way first, the class's labs by course,
 * and on each lab what was made of it. The refusals of a launch are in the
 * MyLabs-* files.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises, type DOMWrapper } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { openMenus } from '../helpers/openMenus'

const route = vi.hoisted(() => ({ query: {} as Record<string, string> }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useRoute: () => route }))
const dialogs = vi.hoisted(() => ({ showError: vi.fn(), showConfirm: vi.fn(), showSuccess: vi.fn() }))
vi.mock('../../src/composables/useNotification', () => ({ useNotification: () => dialogs }))
const api = vi.hoisted(() => ({ listScenarios: vi.fn(), getMyScenarioSessions: vi.fn(), launchScenario: vi.fn(), abandonSession: vi.fn(), resumeSession: vi.fn() }))
vi.mock('../../src/services/domain/scenario', () => ({ scenarioSessionService: api }))
vi.mock('../../src/stores/organizations', () => ({ useOrganizationsStore: () => ({ currentOrganization: { id: 'org-here' }, isPersonalOrganizationContext: false }) }))
vi.mock('../../src/stores/subscriptions', () => ({ useSubscriptionsStore: () => ({ currentSubscription: null }) }))
vi.mock('../../src/composables/useScenarioEditorAccess', () => ({ useScenarioEditorAccess: () => ({ canAccessScenarioEditor: false, canExportScenario: () => false }) }))
vi.mock('../../src/components/ScenarioEditor/ScenarioImportButton.vue', () => ({ default: { template: '<button />' } }))
vi.mock('../../src/composables/useLearnsHere', () => ({ useLearnsHere: () => ({ learnsHere: false }) }))
vi.mock('../../src/composables/useAdminViewMode', () => ({ useAdminViewMode: () => ({ isAdmin: { value: false }, shouldFilterAsStandardUser: { value: false } }) }))

import MyLabs from '../../src/components/Pages/MyLabs.vue'
import { labPalette, posterPalette } from '../../src/components/Showcase/posterPalette'

const inClass = (group: string, path: string, deadline?: string, position = 1) => ({ assignments: [{
  group_id: group, group_name: `Classe ${group}`, course_name: '', deadline,
  ...(path && { learning_path_id: `p-${path}`, learning_path_title: path, path_position: position, path_lab_count: 2 })
}] })
const lab = (id: string, extra: object = {}) => ({ id, name: id, title: id, launchable: true, step_count: 12, estimated_time_minutes: 90, ...extra })
const run = (scenario_id: string, extra: object = {}) => ({
  id: `run-${scenario_id}`, scenario_id, scenario_title: scenario_id, status: 'completed', completed_at: '2026-12-10T10:00:00Z', started_at: '2026-12-09T10:00:00Z',
  terminal_session_id: `t-${scenario_id}`, completed_steps: 3, total_steps: 12, ...extra
})
const underWay = (id: string, extra: object = {}) => run(id, { status: 'active', resumable: true, resume_mode: 'live', completed_at: undefined, ...extra })

async function openPage(labs: object[], runs: object[] = []) {
  api.listScenarios.mockResolvedValue(labs)
  api.getMyScenarioSessions.mockResolvedValue(runs)
  const wrapper = mount(MyLabs, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { ...openMenus, ClassesElsewhereNotice: true, ScenarioProvisioningOverlay: true, 'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' } }
    }
  })
  await flushPromises()
  return wrapper
}
const network = [{ key: 'network', name: 'Réseau', color: 'violet' }]
const textOf = (found: DOMWrapper<Element>) => found.text().replace(/\s+/g, ' ')

describe('Mes labs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    route.query = {}
    localStorage.clear()
    dialogs.showConfirm.mockResolvedValue(true)
    api.abandonSession.mockResolvedValue(undefined)
    api.launchScenario.mockResolvedValue({ scenario_session_id: 'new', terminal_session_id: 't-new', status: 'active' })
  })

  it('starts with the lab under way, at its step', async () => {
    const wrapper = await openPage([lab('GameShell', inClass('a', 'Linux'))], [underWay('GameShell')])

    const current = wrapper.get('[data-testid="current-lab"]')
    expect(textOf(current)).toContain('GameShell')
    expect(textOf(current)).toContain('Étape 4 sur 12')
    expect(current.get('a').attributes('href')).toBe('/terminal-session/t-GameShell')
  })

  it('shows the lab under way on the welcome page\'s billboard, with what it is about', async () => {
    const wrapper = await openPage([lab('GameShell', { ...inClass('a', 'Linux'), description: 'Un château à explorer.' })], [underWay('GameShell')])

    const current = wrapper.get('[data-testid="current-lab"]')
    expect(current.classes()).toContain('labinux-billboard')
    expect(current.find('.labinux-billboard-window').exists(), 'no drawn terminal: the block stays compact').toBe(false)
    expect(current.get('.labinux-billboard-kicker').text()).toBe('Linux')
    expect(textOf(current)).toContain('Un château à explorer.')
  })

  it('colours each lab as its poster on the welcome page', async () => {
    const wrapper = await openPage([lab('shell', inClass('a', 'Linux'))])

    expect(wrapper.get('[data-scenario-id="shell"]').attributes('style')).toContain(`--row-accent: ${posterPalette('shell').bg}`)
  })

  it('colours the billboard\'s kicker by the first tag of the lab under way', async () => {
    const wrapper = await openPage([lab('ping', { ...inClass('a', 'Réseaux'), tags: network })], [underWay('ping')])

    const palette = labPalette({ id: 'ping', scenario: { tags: network } })
    expect(wrapper.get('[data-testid="current-lab"] .labinux-billboard-kicker').attributes('style')).toContain(`--kicker-bg: ${palette.bg}`)
  })

  it('colours a lab by its first tag when it has one', async () => {
    const wrapper = await openPage([lab('ping', { ...inClass('a', 'Réseaux'), tags: network })])

    expect(wrapper.get('[data-scenario-id="ping"]').attributes('style')).toContain(`--row-accent: ${labPalette({ id: 'ping', scenario: { tags: network } }).bg}`)
  })

  it('shows the class\'s labs by learning path, and the open ones folded after them', async () => {
    const wrapper = await openPage([lab('routing', inClass('a', 'Réseaux')), lab('shell', inClass('a', 'Linux')), lab('rogue')], [run('shell')])

    const sections = wrapper.findAll('[data-testid="lab-section"]')
    expect(sections.map(section => section.get('h3').text())).toEqual(['Linux', 'Réseaux', 'Labs ouverts à tous'])
    expect(sections[0].text()).toContain('1 lab, 1 terminé')
    expect(sections[1].text()).toContain('1 lab, aucun terminé')
    expect(sections.map(section => section.findAll('[data-testid="scenario-card"]').length)).toEqual([1, 1, 0])
    expect(wrapper.text(), 'one class needs no name').not.toContain('Classe a')
  })

  it('numbers a class path\'s labs in its order, and names the lab to finish before a locked one', async () => {
    const wrapper = await openPage([
      lab('second', { ...inClass('a', 'Linux', undefined, 2), path_lock: { learning_path_id: 'p-Linux', previous_scenario_id: 'first', previous_scenario_title: 'first' } }),
      lab('first', inClass('a', 'Linux', undefined, 1))
    ])

    const rows = wrapper.findAll('[data-testid="scenario-card"]')
    expect(rows.map(row => row.attributes('data-scenario-id'))).toEqual(['first', 'second'])
    expect(rows.map(row => row.get('[data-testid="lab-position"]').text())).toEqual(['1', '2'])
    expect(rows[1].get('[data-testid="lab-path-locked"]').text()).toBe('Terminez d\'abord le lab "first".')
    expect(rows[1].find('[data-testid="scenario-launch-btn"]').exists()).toBe(false)
    expect(rows[1].get('[data-testid="scenario-locked-btn"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="lab-section-intro"]').text()).toBe('Parcours de votre classe\u00a0: faites les labs dans l\'ordre.')
    const chips = wrapper.findAll('button[aria-pressed]')
    expect(chips.map(chip => chip.text().replace(/\s+/g, ' '))).toEqual(['Tous 2', 'À faire 1', 'En cours 0', 'Terminés 0', 'Verrouillés 1'])
    await chips[4].trigger('click')
    expect(wrapper.findAll('[data-testid="scenario-card"]').map(row => row.attributes('data-scenario-id'))).toEqual(['second'])
  })

  it('calls a class path without a lock simply the class\'s path, and names the other labs of the class', async () => {
    const wrapper = await openPage([lab('first', inClass('a', 'Linux')), lab('loose', inClass('a', ''))])

    expect(wrapper.get('[data-testid="lab-section-intro"]').text()).toBe('Parcours de votre classe.')
    expect(wrapper.text(), 'no chip for locked labs when none is').not.toContain('Verrouillés')
    expect(wrapper.findAll('[data-testid="lab-section"] h3').map(title => title.text())).toEqual(['Linux', 'Autres labs de la classe'])
  })

  it('tags a lab open to all as public, beside the class\'s labs', async () => {
    const wrapper = await openPage([lab('shell', inClass('a', 'Linux')), lab('rogue')])
    await wrapper.findAll('[data-testid="fold-section"]')[1].trigger('click')

    expect(wrapper.get('[data-scenario-id="rogue"] [data-testid="lab-public-badge"]').text()).toBe('Lab public')
    expect(wrapper.find('[data-scenario-id="shell"] [data-testid="lab-public-badge"]').exists()).toBe(false)
  })

  it('shows one class\'s labs alone when asked for it, named, with the way back to all', async () => {
    route.query = { class: 'b' }
    const wrapper = await openPage([lab('one', inClass('a', 'Linux')), lab('two', inClass('b', 'Réseaux')), lab('rogue')])

    expect(wrapper.findAll('[data-testid="scenario-card"]').map(row => row.attributes('data-scenario-id'))).toEqual(['two'])
    expect(wrapper.get('h2').text()).toBe('Classe b')
    expect(wrapper.get('[data-testid="all-my-labs"]').attributes('href')).toBe('/labs')
    expect(wrapper.text()).toContain('Tous 1')
  })

  it('names the classes when there are several', async () => {
    const wrapper = await openPage([lab('one', inClass('a', '')), lab('two', inClass('b', '')), lab('rogue')])

    expect(wrapper.findAll('h2').map(title => title.text())).toEqual(['Classe a', 'Classe b', 'Autres labs'])
    expect(wrapper.findAll('h3').map(title => title.text())).toEqual(['Labs de la classe', 'Labs de la classe', 'Labs ouverts à tous'])
  })

  it('warns of a lab due tomorrow, and dates the others', async () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const wrapper = await openPage([lab('urgent', inClass('a', '', tomorrow.toISOString())), lab('calm', inClass('a', '', '2099-01-08T12:00:00Z')), lab('done', inClass('a', '', tomorrow.toISOString()))], [run('done')])

    expect(wrapper.findAll('[data-testid="lab-due-soon"]').map(badge => badge.text())).toEqual(['À rendre demain'])
    expect(textOf(wrapper.get('[data-scenario-id="calm"]'))).toMatch(/12 étapes · environ 1 h 30 · à rendre le 08\/01\/2099/)
  })

  it.each([
    ['a published grade', { grade: 81.4 }, 'Terminé le 10/12/2026 · note 81 %'],
    ['an exam not graded yet', { grade: null, grade_withheld: true }, 'Rendu le 10/12/2026 · votre formateur publiera votre note']
  ])('says of a finished lab: %s', async (_case, extra, expected) => {
    const wrapper = await openPage([lab('exam')], [run('exam', extra)])

    expect(textOf(wrapper.get('[data-testid="scenario-card"]'))).toContain(expected)
    expect(wrapper.get('[data-testid="scenario-review-btn"]').attributes('href')).toBe('/terminal-session/t-exam')
  })

  it('tells the attempts before the one that counts, when asked', async () => {
    const wrapper = await openPage([lab('shell')], [run('shell', { id: 'r2', grade: 60 }), run('shell', { id: 'r1', grade: 90, started_at: '2026-11-02T10:00:00Z' })])
    expect(textOf(wrapper.get('[data-testid="scenario-card"]'))).toContain('note 60 % · meilleure note 90 %')
    expect(wrapper.find('[data-testid="earlier-attempts"]').exists()).toBe(false)

    await wrapper.get('[data-testid="show-attempts"]').trigger('click')

    expect(textOf(wrapper.get('[data-testid="earlier-attempts"]'))).toContain('commencé le 02/11/2026 · Terminé · note 90 %')
  })

  it.each([
    ['paused', 'En pause', 'scenario-resume-btn'],
    ['rebuild', 'À relancer', 'scenario-rebuild-btn']
  ])('says a run is %s, and how to go on', async (resume_mode, word, button) => {
    const wrapper = await openPage([lab('shell')], [underWay('shell', { resume_mode })])

    const row = wrapper.get('[data-testid="scenario-card"]')
    expect(row.text()).toContain(word)
    expect(row.text()).toMatch(/étape 4/i)
    expect(row.find(`[data-testid="${button}"]`).exists()).toBe(true)
  })

  it('keeps the labs no longer offered here, and starts them again where they were played', async () => {
    const wrapper = await openPage([], [underWay('elsewhere', { organization_id: 'org-there', locale: 'fr' })])
    await wrapper.get('[data-section="past"] [data-testid="fold-section"]').trigger('click')

    await wrapper.get('[data-testid="scenario-start-over-btn"]').trigger('click')
    await flushPromises()

    expect(api.abandonSession).toHaveBeenCalledWith('run-elsewhere')
    expect(api.launchScenario).toHaveBeenCalledWith('elsewhere', { organization_id: 'org-there', locale: 'fr' })
  })

  it('gives an attempt up only once confirmed', async () => {
    dialogs.showConfirm.mockResolvedValueOnce(false)
    const wrapper = await openPage([lab('shell')], [underWay('shell')])
    const giveUp = () => wrapper.get('[data-testid="lab-history-abandon"]').trigger('click')

    await giveUp()
    await flushPromises()
    expect(api.abandonSession).not.toHaveBeenCalled()

    await giveUp()
    await flushPromises()
    expect(api.abandonSession).toHaveBeenCalledWith('run-shell')
    expect(api.listScenarios).toHaveBeenCalledTimes(2)
  })

  it('finds a lab by its name or its standing, in a folded section too', async () => {
    const wrapper = await openPage([lab('shell', inClass('a', 'Linux')), lab('rogue'), lab('done')], [run('done')])
    const names = () => wrapper.findAll('[data-testid="scenario-card"]').map(row => row.attributes('data-scenario-id'))
    expect(names()).toEqual(['shell'])

    await wrapper.get('input[type="search"]').setValue('ROGUE')
    expect(names()).toEqual(['rogue'])

    await wrapper.get('input[type="search"]').setValue('')
    await wrapper.findAll('button[aria-pressed]').find(chip => chip.text().startsWith('Terminés'))!.trigger('click')
    expect(names()).toEqual(['done'])

    await wrapper.get('input[type="search"]').setValue('nothing')
    expect(wrapper.text()).toContain('Aucun lab ne correspond.')
  })

  it('stands without the runs, and says when the labs cannot be read', async () => {
    api.listScenarios.mockResolvedValue([lab('shell')])
    api.getMyScenarioSessions.mockRejectedValue(new Error('down'))
    const wrapper = await openPage([lab('shell')])
    expect(wrapper.findAll('[data-testid="scenario-card"]')).toHaveLength(1)

    api.listScenarios.mockRejectedValueOnce(new Error('down'))
    await (wrapper.vm as any).load()
    await flushPromises()
    expect(wrapper.text()).toContain('Impossible de charger vos labs.')
  })
})
