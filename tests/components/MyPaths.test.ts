/**
 * The learning paths a learner may follow: each path lists its labs in order,
 * says how many they finished, and, once followed, a locked path keeps a lab
 * closed until they finish the one before it, naming that lab.
 */
import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
  useRoute: () => ({ query: {} }),
}))
const { showError, showInfo, launchScenarioMock } = vi.hoisted(() => ({ showError: vi.fn(), showInfo: vi.fn(), launchScenarioMock: vi.fn() }))
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError, showInfo, showConfirm: vi.fn(), showSuccess: vi.fn() })
}))

const listScenariosMock = vi.fn()
const getMySessionsMock = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    listScenarios: (...args: any[]) => listScenariosMock(...args),
    getMyScenarioSessions: (...args: any[]) => getMySessionsMock(...args),
    launchScenario: (...args: any[]) => launchScenarioMock(...args),
  },
}))
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ currentOrganization: null })
}))
vi.mock('../../src/composables/useScenarioEditorAccess', async () => {
  const { ref } = await import('vue')
  return { useScenarioEditorAccess: () => ({ canAccessScenarioEditor: ref(false), canExportScenario: () => false }) }
})
const { isAdmin, canRunClassrooms, push } = vi.hoisted(() => ({ isAdmin: { value: false }, canRunClassrooms: { value: false }, push: vi.fn() }))
vi.mock('../../src/composables/useAdminViewMode', () => ({
  useAdminViewMode: () => ({ isAdmin, shouldFilterAsStandardUser: { value: false } })
}))
vi.mock('../../src/composables/useClassroomEntitlement', () => ({ useClassroomEntitlement: () => ({ canRunClassrooms }) }))

const PATH = { id: 'p1', title: 'Débuter sous Linux', description: 'Les bases du shell.', is_public: true, shared_in_org: false, locked_order: true, scenario_ids: ['a', 'b', 'c'] }
const { api } = vi.hoisted(() => ({
  api: {
    get: vi.fn(),
    post: vi.fn((_url: string, body: any) => Promise.resolve({ data: { id: 'f9', user_id: 'u1', created_at: '', ...body } })),
    delete: vi.fn(() => Promise.resolve({ data: {} })),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('axios', () => ({ default: api }))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

import MyPaths from '../../src/components/Pages/MyPaths.vue'

const lab = (id: string, title: string) => ({ id, name: id, title, launchable: true })
const lockedBehind = (offered: object, previous: string) => ({ ...offered, path_lock: { learning_path_id: 'p1', previous_scenario_id: 'x', previous_scenario_title: previous, source: 'follow' } })
const completed = (scenario_id: string) => ({ id: `run-${scenario_id}`, scenario_id, scenario_title: scenario_id, status: 'completed', terminal_session_id: `t-${scenario_id}`, started_at: '2026-12-01T10:00:00Z' })

function serve(follows: any[]) {
  api.get.mockImplementation((url: string) => Promise.resolve({ data: { data: url.startsWith('/learning-path-follows') ? follows : [PATH], totalPages: 1 } }))
}

function mountPage() {
  return mount(MyPaths, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { ...openMenus, AdminBadge: true, ScenarioProvisioningOverlay: true, 'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' } }
    }
  })
}

describe('MyPaths', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    localStorage.clear()
    isAdmin.value = false
    canRunClassrooms.value = false
    listScenariosMock.mockResolvedValue([lab('a', 'Files'), lab('b', 'Permissions'), lab('c', 'Processes')])
    getMySessionsMock.mockResolvedValue([completed('a')])
  })

  it('keeps a lab closed when ocf-core says a path holds it, naming the lab to finish first', async () => {
    serve([{ id: 'f1', user_id: 'u1', learning_path_id: 'p1', created_at: '' }])
    listScenariosMock.mockResolvedValue([lab('a', 'Files'), lab('b', 'Permissions'), lockedBehind(lab('c', 'Processes'), 'Permissions')])
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('1 of 3 labs finished')
    const rows = wrapper.findAll('[data-testid="scenario-card"]')
    expect(rows.map(row => row.attributes('data-scenario-id'))).toEqual(['a', 'b', 'c'])
    expect(rows[1].find('[data-testid="scenario-launch-btn"]').exists()).toBe(true)
    expect(rows[2].find('[data-testid="scenario-launch-btn"]').exists()).toBe(false)
    expect(rows[2].get('[data-testid="lab-path-locked"]').text()).toBe('Finish the lab "Permissions" first.')
  })
  it('opens a lab ocf-core opens, even on a followed locked path whose lab before it is not finished', async () => {
    serve([{ id: 'f1', user_id: 'u1', learning_path_id: 'p1', created_at: '' }])
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="lab-path-locked"]').exists()).toBe(false)
  })

  it('follows a path on Follow, and reads the labs again for the locks the follow sets', async () => {
    serve([])
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="lab-path-locked"]').exists()).toBe(false)
    const follow = wrapper.get('[data-testid="learning-path-follow"]')
    expect(follow.text()).toBe('Follow')

    listScenariosMock.mockResolvedValue([lab('a', 'Files'), lab('b', 'Permissions'), lockedBehind(lab('c', 'Processes'), 'Permissions')])
    await follow.trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="learning-path-follow"]').text()).toBe('Stop following')
    expect(wrapper.find('[data-testid="lab-path-locked"]').exists()).toBe(true)
  })
  it('holds the place of the paths while they load', async () => {
    serve([])
    const wrapper = mountPage()
    expect(wrapper.find('.labinux-row-skeleton[aria-busy="true"]').exists()).toBe(true)

    await flushPromises()
    expect(wrapper.find('.labinux-row-skeleton').exists()).toBe(false)
  })
  it('numbers the labs of a path by their place on it', async () => {
    serve([])
    const wrapper = mountPage()
    await flushPromises()

    const rows = wrapper.findAll('[data-testid="scenario-card"]')
    expect(rows.map(row => row.get('[data-testid="lab-position"]').text())).toEqual(['1', '2', '3'])
    expect(rows[0].get('strong').text()).toContain('Files')
    expect(rows[2].get('.labinux-lab-position .ocf-sr-only').text()).toBe('Lab 3 of the learning path')
  })
  it('names the lab to finish first, and the way out, when a followed path refuses a launch', async () => {
    serve([])
    launchScenarioMock.mockRejectedValue({ response: { status: 403, data: { reason: 'path_locked', previous_scenario_title: 'Permissions' } } })
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.get('[data-scenario-id="c"] [data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()

    expect(showError).not.toHaveBeenCalled()
    expect(showInfo).toHaveBeenCalledWith('This lab opens once you have finished the lab "Permissions", the one before it in your learning path. To do the labs in any order, click Stop following.', 'Lab locked')
  })
  it('shows a trainer, then an administrator, where they write paths', async () => {
    serve([])
    expect((await mountLoaded()).find('[data-testid="manage-paths-link"]').exists()).toBe(false)

    canRunClassrooms.value = true
    expect((await mountLoaded()).get('[data-testid="manage-paths-link"]').attributes('href')).toBe('/manage-paths')

    canRunClassrooms.value = false
    isAdmin.value = true
    const forAdmin = await mountLoaded()
    expect(forAdmin.get('[data-testid="manage-paths-link"]').attributes('href')).toBe('/admin/learning-paths')
    expect(forAdmin.find('[data-testid="manage-paths-admin-badge"]').exists()).toBe(true)
  })

  it('offers the way to write a first path once, in the empty page', async () => {
    canRunClassrooms.value = true
    api.get.mockImplementation(() => Promise.resolve({ data: { data: [], totalPages: 1 } }))
    const wrapper = await mountLoaded()

    expect(wrapper.find('[data-testid="manage-paths-link"]').exists()).toBe(false)
    await wrapper.get('.empty-state-page button').trigger('click')
    expect(push).toHaveBeenCalledWith('/manage-paths')
  })

  it('tells a learner what a path is, that stopping keeps their finished labs, and when none is there yet', async () => {
    serve([{ id: 'f1', user_id: 'u1', learning_path_id: 'p1', created_at: '' }])
    const wrapper = await mountLoaded()
    expect(wrapper.text()).toContain('Follow a learning path to see how far you got.')
    expect(wrapper.get('[data-testid="learning-path-unfollow-note"]').text()).toBe('Your finished labs stay finished.')

    api.get.mockImplementation(() => Promise.resolve({ data: { data: [], totalPages: 1 } }))
    expect((await mountLoaded()).get('.empty-state-page').text()).toContain('No learning path is available to you yet.')
  })
})

async function mountLoaded() {
  const wrapper = mountPage()
  await flushPromises()
  return wrapper
}
