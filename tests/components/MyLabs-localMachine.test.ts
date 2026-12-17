/**
 * The launcher opens the run page as soon as the launch answers: that page
 * shows the preparation, and builds a local run through the agent it starts.
 * (Harness from MyLabs-dunningLaunch.test.ts.)
 */
import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
  useRoute: () => ({ query: {} }),
}))

const showErrorSpy = vi.fn()
const showConfirmSpy = vi.fn().mockResolvedValue(true)
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showError: showErrorSpy,
    showConfirm: showConfirmSpy,
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn(),
    showMessage: vi.fn(),
    showAlert: vi.fn(),
    showPrompt: vi.fn(),
  })
}))

const launchScenarioMock = vi.fn()
const abandonSessionMock = vi.fn().mockResolvedValue(undefined)
const listScenariosMock = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    listScenarios: (...args: any[]) => listScenariosMock(...args),
    getMyScenarioSessions: vi.fn().mockResolvedValue([]),
    launchScenario: (...args: any[]) => launchScenarioMock(...args),
    abandonSession: (...args: any[]) => abandonSessionMock(...args),
  },
}))

vi.mock('../../src/services/domain/terminal/terminalService', () => ({
  terminalService: {
    getSessionOptions: vi.fn().mockResolvedValue({ allowed_sizes: [] }),
    getSizes: vi.fn().mockResolvedValue([]),
  }
}))

vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ currentOrganization: null })
}))

vi.mock('../../src/stores/subscriptions', () => ({
  useSubscriptionsStore: () => ({ currentSubscription: null })
}))

// The catalogue's authoring controls (Import, the access rule behind them)
// pull in the router and the membership stores; a learner's view is tested here.
vi.mock('../../src/composables/useScenarioEditorAccess', async () => {
  const { ref } = await import('vue')
  return { useScenarioEditorAccess: () => ({ canAccessScenarioEditor: ref(false), canExportScenario: () => false }) }
})
vi.mock('../../src/components/ScenarioEditor/ScenarioImportButton.vue', () => ({
  default: { template: '<button />' }
}))

vi.mock('../../src/composables/useLearnsHere', () => ({ useLearnsHere: () => ({ learnsHere: false }) }))
vi.mock('../../src/composables/useAdminViewMode', () => ({
  useAdminViewMode: () => ({ isAdmin: { value: false }, shouldFilterAsStandardUser: { value: false } })
}))

// Whether this browser can run a machine is MyLabs-computerMemory's subject.
vi.mock('../../src/services/domain/terminal/localMachineFit', async original => ({ ...await original<object>(), localMachineUnavailable: () => null }))

import MyLabs from '../../src/components/Pages/MyLabs.vue'
import ScenarioProvisioningOverlay from '../../src/components/Terminal/ScenarioProvisioningOverlay.vue'

function createTestI18n() {
  return createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false,
  })
}

function mountLauncher(overlay: unknown = true) {
  return mount(MyLabs, {
    global: {
      plugins: [createTestI18n()],
      stubs: {
        ...openMenus,
        AdminBadge: true,
        ScenarioProvisioningOverlay: overlay,
        'router-link': { props: ['to'], template: '<a><slot /></a>' },
      }
    }
  })
}

const SCENARIO = { id: 'sc1', name: 'Intro', title: 'Intro', launchable: true }
listScenariosMock.mockResolvedValue([SCENARIO])

describe('MyLabs — a run still being built', () => {
  beforeEach(() => vi.clearAllMocks())

  it('opens the run page while the run is still being built: the build runs in that page', async () => {
    launchScenarioMock.mockResolvedValue({
      scenario_session_id: 'run-1', terminal_session_id: 'local-1', status: 'provisioning',
      provisioning_phase: 'setup_script', machine: 'local',
    })
    const wrapper = mountLauncher()
    await flushPromises()
    await wrapper.get('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()

    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'local-1' }, state: { launched: true, askedAt: expect.any(Number) } })
  })

  it('opens a container\'s run page at once too, on the lab\'s preparation', async () => {
    launchScenarioMock.mockResolvedValue({
      scenario_session_id: 'run-2', terminal_session_id: 'sess-2', status: 'provisioning',
      provisioning_phase: 'setup_script', machine: 'incus',
    })
    const wrapper = mountLauncher()
    await flushPromises()
    await wrapper.get('[data-testid="scenario-launch-btn"]').trigger('click')
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'sess-2' }, state: { launched: true, askedAt: expect.any(Number) } })
  })

  it('covers the launcher while the launch is asked, and uncovers it when it is refused', async () => {
    let refuse!: (err: Error) => void
    launchScenarioMock.mockImplementation(() => new Promise((_, reject) => { refuse = reject }))
    const wrapper = mountLauncher()
    await flushPromises()
    const launch = wrapper.get('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('scenario-provisioning-overlay-stub').exists()).toBe(true)
    refuse(new Error('refused'))
    await launch
    await flushPromises()
    expect(wrapper.find('scenario-provisioning-overlay-stub').exists()).toBe(false)
    expect(showErrorSpy).toHaveBeenCalledTimes(1)
    expect(mockRouterPush).not.toHaveBeenCalled()
  })

  const CARD = {
    ...SCENARIO, title: 'Relier deux réseaux', machine: 'incus',
    preparation: { usual_seconds: 30, machines: [{ name: 'poste' }, { name: 'routeur' }], switches: ['lan-a', 'lan-b'] }
  }
  const answered = { scenario_session_id: 'run-3', terminal_session_id: 'sess-3', status: 'provisioning' }
  async function askLaunch(card: object) {
    let answer!: (result: object) => void
    launchScenarioMock.mockImplementation(() => new Promise(resolve => { answer = resolve }))
    listScenariosMock.mockResolvedValue([card])
    const wrapper = mountLauncher(ScenarioProvisioningOverlay)
    await flushPromises()
    const launch = wrapper.get('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    return { wrapper, launch, answer: (result: object) => answer(result), lines: () => wrapper.findAll('[data-testid="lab-preparation-part"]').map(l => l.text().replace(/\d+:\d\d/, '').trim()) }
  }

  it('shows the lab\'s preparation from the click, before ocf-core has answered', async () => {
    const { wrapper, launch, answer, lines } = await askLaunch(CARD)
    expect(wrapper.get('[data-testid="lab-preparation"]').text()).toContain('Preparing the lab "Relier deux réseaux"')
    expect(wrapper.get('[data-testid="lab-preparation-why"]').text()).toContain('30')
    expect(lines()).toEqual(['NetworkCreating the switches lan-a and lan-b', 'posteStarting the machine', 'routeurStarting the machine'])
    answer(answered)
    await launch
  })

  it('shows Linux first for a lab this browser will boot', async () => {
    const { launch, answer, lines } = await askLaunch({ ...CARD, machine: 'local' })
    expect(lines()[0]).toContain('Loading Linux into your browser')
    expect(lines()[2]).toContain('Waiting for Linux to load')
    answer(answered)
    await launch
  })

  it('cancels from the click: the run is abandoned once ocf-core has created it, and its page never opens', async () => {
    const { wrapper, launch, answer } = await askLaunch(CARD)
    await wrapper.get('[data-testid="provisioning-cancel"]').trigger('click')
    expect(wrapper.get('[data-testid="provisioning-cancel"]').text()).toContain('Cancelling')
    answer(answered)
    await launch
    await flushPromises()
    expect(abandonSessionMock).toHaveBeenCalledWith('run-3')
    expect(mockRouterPush).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="lab-preparation"]').exists()).toBe(false)
  })

  it('still cancels while the run page is loading: the run is abandoned and the labs come back', async () => {
    let arrive!: () => void
    mockRouterPush.mockImplementationOnce(() => new Promise<void>(resolve => { arrive = resolve }))
    const { wrapper, launch, answer } = await askLaunch(CARD)
    answer(answered)
    await flushPromises()
    await wrapper.get('[data-testid="provisioning-cancel"]').trigger('click')
    arrive()
    await launch
    await flushPromises()
    expect(abandonSessionMock).toHaveBeenCalledWith('run-3')
    expect(mockRouterPush).toHaveBeenLastCalledWith({ name: 'MyLabs' })
  })
})
