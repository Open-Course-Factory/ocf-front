/**
 * A lab that runs in the learner's browser takes its machine's memory out of
 * their computer: above 2 GiB its card says how much RAM the computer needs,
 * and a computer the browser says is smaller cannot start it. A browser
 * without JSPI cannot start any: a Local lab's card says so, a By account lab
 * goes to a container.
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
const listScenariosMock = vi.fn()
const getMySessionsMock = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    listScenarios: (...args: any[]) => listScenariosMock(...args),
    getMyScenarioSessions: (...args: any[]) => getMySessionsMock(...args),
    launchScenario: (...args: any[]) => launchScenarioMock(...args),
    abandonSession: vi.fn().mockResolvedValue(undefined),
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

import MyLabs from '../../src/components/Pages/MyLabs.vue'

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

function mountLauncher() {
  return mount(MyLabs, {
    global: {
      plugins: [createTestI18n()],
      stubs: {
        ...openMenus,
        AdminBadge: true,
        ScenarioProvisioningOverlay: true,
        'router-link': { props: ['to'], template: '<a><slot /></a>' },
      }
    }
  })
}

const BIG = { id: 'sc-big', name: 'big', title: 'Big lab', launchable: true, machine: 'local', local_machine_memory_mib: 4096 }
const SMALL = { id: 'sc-small', name: 'small', title: 'Small lab', launchable: true, machine: 'local', local_machine_memory_mib: 1024 }

function setDeviceMemory(gb: number | undefined) {
  Object.defineProperty(navigator, 'deviceMemory', { value: gb, configurable: true })
}

// unkernel needs JSPI; Node only has it from version 24.
const wasm = WebAssembly as unknown as Record<string, unknown>
function setJspi(on: boolean) {
  for (const name of ['promising', 'Suspending']) {
    if (on) Object.defineProperty(wasm, name, { value: () => {}, configurable: true })
    else delete wasm[name]
  }
}

describe('MyLabs — the computer\'s memory', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setJspi(true)
    getMySessionsMock.mockResolvedValue([])
  })

  it('says a 4 GiB lab needs 8 GB, and lets a big enough computer start it', async () => {
    setDeviceMemory(8)
    listScenariosMock.mockResolvedValue([BIG, SMALL])
    const wrapper = mountLauncher()
    await flushPromises()
    const badges = wrapper.findAll('[data-testid="scenario-ram-badge"]')
    expect(badges).toHaveLength(1)
    expect(badges[0].text()).toBe('Computer with 8 GB of RAM required')
    expect(wrapper.findAll('[data-testid="scenario-launch-btn"]')).toHaveLength(2)
  })

  it('refuses it on a computer the browser says is smaller, and says why', async () => {
    setDeviceMemory(4)
    listScenariosMock.mockResolvedValue([BIG, SMALL])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.findAll('[data-testid="scenario-launch-btn"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('needs a computer with at least 8 GB of RAM. Your computer has less.')
  })

  // Chrome never says more than 8: a 32 GB laptop reads 8.
  it('lets a computer the browser caps at 8 GB start a lab of any size', async () => {
    setDeviceMemory(8)
    listScenariosMock.mockResolvedValue([{ ...BIG, local_machine_memory_mib: 8192 }])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-launch-btn"]').exists()).toBe(true)
  })

  it('only warns when the browser does not say (Firefox, Safari)', async () => {
    setDeviceMemory(undefined)
    listScenariosMock.mockResolvedValue([BIG])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-ram-badge"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="scenario-launch-btn"]').exists()).toBe(true)
  })
})

describe('MyLabs — the browser\'s CPUs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.unstubAllGlobals()
    setDeviceMemory(undefined)
    getMySessionsMock.mockResolvedValue([])
  })

  it('points to Firefox on a lab in the browser when the page is not isolated (Safari)', async () => {
    vi.stubGlobal('crossOriginIsolated', false)
    listScenariosMock.mockResolvedValue([SMALL, { id: 'sc-incus', name: 'incus', title: 'Incus lab', launchable: true }])
    const wrapper = mountLauncher()
    await flushPromises()
    const badges = wrapper.findAll('[data-testid="scenario-one-cpu-badge"]')
    expect(badges).toHaveLength(1)
    expect(badges[0].text()).toBe('Faster in Firefox')
  })

  it('says nothing where the page is isolated', async () => {
    vi.stubGlobal('crossOriginIsolated', true)
    listScenariosMock.mockResolvedValue([SMALL])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-one-cpu-badge"]').exists()).toBe(false)
  })
})

describe('MyLabs — a browser that cannot run the machine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setJspi(false)
    setDeviceMemory(undefined)
    getMySessionsMock.mockResolvedValue([])
  })

  it('refuses a Local lab and says which browser can run it', async () => {
    listScenariosMock.mockResolvedValue([{ ...SMALL, machine_setting: 'local' }])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-launch-btn"]').exists()).toBe(false)
    const notice = wrapper.find('[data-testid="scenario-unavailable-notice"]')
    expect(notice.text()).toContain('This lab runs in your browser, which cannot start its machine.')
    expect(notice.text()).toContain('Use Chrome or Edge 137 or later, or Firefox 153 or later.')
  })

  it('launches a By account lab, tells ocf-core why, and drops the browser badges', async () => {
    launchScenarioMock.mockResolvedValue({ scenario_session_id: 'run-1', terminal_session_id: 'sess-1', status: 'active', machine: 'incus' })
    listScenariosMock.mockResolvedValue([{ ...BIG, machine_setting: 'by_account', machine_reason: 'quota' }])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-ram-badge"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="scenario-quota-hint"]').exists()).toBe(false)
    await wrapper.find('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    expect(launchScenarioMock).toHaveBeenCalledWith('sc-big', expect.objectContaining({ local_machine_unavailable: 'browser' }))
  })

  it('refuses a By account lab ocf-core keeps in the browser, and offers the paid plans', async () => {
    listScenariosMock.mockResolvedValue([{ ...BIG, machine_setting: 'by_account', browser_fallback: 'none' }])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-launch-btn"]').exists()).toBe(false)
    const notice = wrapper.get('[data-testid="scenario-unavailable-notice"]')
    expect(notice.text()).toContain('This browser cannot start this lab\'s machine.')
    expect(notice.text()).toContain('or switch to a paid plan to run it on our servers.')
  })

  it('launches on a server a lab ocf-core sends there, whatever its own setting says', async () => {
    launchScenarioMock.mockResolvedValue({ scenario_session_id: 'run-1', terminal_session_id: 'sess-1', status: 'active', machine: 'incus' })
    listScenariosMock.mockResolvedValue([{ ...BIG, browser_fallback: 'server' }])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-unavailable-notice"]').exists()).toBe(false)
    await wrapper.get('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    expect(launchScenarioMock).toHaveBeenCalledWith('sc-big', expect.objectContaining({ local_machine_unavailable: 'browser' }))
  })

  it('explains ocf-core\'s refusal of a Local lab the card let through', async () => {
    setJspi(true)
    launchScenarioMock.mockRejectedValue({ response: { status: 422, data: { reason: 'local_machine_unavailable', error_message: 'x' } } })
    listScenariosMock.mockResolvedValue([SMALL])
    const wrapper = mountLauncher()
    await flushPromises()
    await wrapper.find('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    expect(showErrorSpy).toHaveBeenCalledWith(expect.stringContaining('this browser or device cannot start its machine'))
  })
})

describe('MyLabs — where a By account lab runs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setJspi(true)
    setDeviceMemory(undefined)
    getMySessionsMock.mockResolvedValue([])
  })

  it('says a lab goes to the browser because the machine quota is full', async () => {
    listScenariosMock.mockResolvedValue([{ ...SMALL, machine_setting: 'by_account', machine_reason: 'quota' }])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.get('[data-testid="scenario-quota-hint"]').text()).toContain('Your machine quota is full')
    expect(wrapper.find('[data-testid="scenario-launch-btn"]').exists()).toBe(true)
  })

  it('opens the run page saying why the run went to the browser', async () => {
    launchScenarioMock.mockResolvedValue({ scenario_session_id: 'run-q', terminal_session_id: 'local-q', status: 'active', machine: 'local', machine_reason: 'quota' })
    listScenariosMock.mockResolvedValue([{ ...SMALL, machine_setting: 'by_account', machine_reason: 'quota' }])
    const wrapper = mountLauncher()
    await flushPromises()
    await wrapper.find('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'local-q' }, state: { launched: true, askedAt: expect.any(Number) }, query: { machine_reason: 'quota' } })
  })

  it('says a lab that must run on a server cannot start in the browser', async () => {
    listScenariosMock.mockResolvedValue([{ id: 'sc-x', name: 'x', title: 'Exam', launchable: false, block_reason: 'needs_container' }])
    const wrapper = mountLauncher()
    await flushPromises()
    expect(wrapper.get('[data-testid="scenario-unavailable-notice"]').text()).toContain('This lab needs a server and cannot run in the browser.')
  })

  it('explains that a lab already runs in the browser', async () => {
    launchScenarioMock.mockRejectedValue({ response: { status: 409, data: { reason: 'local_machine_busy', error_message: 'x' } } })
    listScenariosMock.mockResolvedValue([SMALL])
    const wrapper = mountLauncher()
    await flushPromises()
    await wrapper.find('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    expect(showErrorSpy).toHaveBeenCalledWith('A lab is already running in your browser. Finish it before you launch another one.')
  })
})

describe('MyLabs — a lab a free plan cannot run', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setJspi(true)
    setDeviceMemory(undefined)
    getMySessionsMock.mockResolvedValue([])
  })

  it('links its card to the plans, opened on one with servers', async () => {
    listScenariosMock.mockResolvedValue([{ id: 'sc-p', name: 'p', title: 'Server lab', launchable: false, block_reason: 'needs_paid_plan' }])
    const wrapper = mountLauncher()
    await flushPromises()
    const link = wrapper.findComponent('[data-testid="scenario-unavailable-action"]')
    expect(link.text()).toBe('See the plans')
    expect(link.props('to')).toEqual({ name: 'AccountPlans', query: { highlight: 'servers' } })
  })

  it('offers the plans when ocf-core refuses the launch for want of servers', async () => {
    launchScenarioMock.mockRejectedValue({ response: { status: 422, data: { reason: 'needs_paid_plan', error_message: 'x' } } })
    listScenariosMock.mockResolvedValue([SMALL])
    const wrapper = mountLauncher()
    await flushPromises()
    await wrapper.find('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    expect(showConfirmSpy).toHaveBeenCalledWith(
      'With the free plan, your labs run in your browser. This lab needs a machine on our servers. Switch to a paid plan to run it.',
      expect.any(String),
      expect.objectContaining({ confirmButtonText: 'See the plans' })
    )
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'AccountPlans', query: { highlight: 'servers' } })
  })
})
