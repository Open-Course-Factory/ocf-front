/**
 * A run on a machine in the learner's browser: the page starts the machine's
 * agent as soon as it knows the run, before the console opens (the run is
 * built through it while the console is held), and stops it on leaving.
 *
 * (Harness copied from TerminalSessionView-persistenceMode.test.ts.)
 *
 *
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

// ---- Mocks (must come before component import) ----

const mockAxiosGet = vi.fn()
const mockAxiosPost = vi.fn().mockResolvedValue({ data: {} })

vi.mock('axios', () => ({
  default: {
    get: (...args: any[]) => mockAxiosGet(...args),
    post: (...args: any[]) => mockAxiosPost(...args),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() }
    }
  }
}))

const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()
const route = vi.hoisted(() => ({ sessionId: 'local-abc' }))
const routeQuery = vi.hoisted((): Record<string, string> => ({}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: route.sessionId }, query: routeQuery }),
  useRouter: () => ({ push: mockRouterPush, replace: mockRouterReplace }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))

vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showConfirm: vi.fn().mockResolvedValue(true),
    showError: vi.fn(),
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn(),
    showMessage: vi.fn(),
    showAlert: vi.fn(),
    showPrompt: vi.fn()
  })
}))

vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getSessionByTerminal: vi.fn().mockResolvedValue({ id: 'run-1', status: 'active', terminal_session_id: 'local-abc', session_user: 1000 }),
    abandonSession: vi.fn().mockResolvedValue(undefined),
    resumeSession: vi.fn().mockResolvedValue({ terminal_session_id: 'local-rebuilt' }),
    getMyScenarioSessions: vi.fn().mockResolvedValue([{ id: 'run-1', scenario_id: 'sc-1', organization_id: 'org-1', locale: 'fr', current_step: 1 }]),
    launchScenario: vi.fn().mockResolvedValue({ terminal_session_id: 'local-new', scenario_session_id: 'run-2', status: 'provisioning' }),
    continueOnServers: vi.fn().mockResolvedValue({ terminal_session_id: 'sess-srv', scenario_session_id: 'run-1', machine: 'incus', status: 'provisioning' })
  }
}))

vi.mock('../../src/services/domain/terminal/terminalService', () => ({
  terminalService: {
    startSession: vi.fn().mockResolvedValue({}),
    stopSession: vi.fn().mockResolvedValue({}),
    deleteSession: vi.fn().mockResolvedValue({}),
    syncSession: vi.fn().mockResolvedValue({})
  }
}))

vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({
    userId: 'u-test',
    userName: 'test',
    userDisplayName: 'Test',
    userEmail: 'test@example.com',
    userRoles: ['Member'],
    secretToken: 'tok'
  })
}))

const agent = vi.hoisted(() => ({
  stop: vi.fn(), start: vi.fn(), consoleUser: vi.fn(), relay: vi.fn(), stopRelay: vi.fn(), run: vi.fn(),
  // What the machine booted as (null: a console), when it booted before this read of the run.
  booted: undefined as string[] | null | undefined
}))
vi.mock('../../src/services/domain/terminal/localMachine', () => ({
  startLocalAgent: (...args: unknown[]) => { agent.start(...args); return { stop: agent.stop } },
  setConsoleUser: (...args: unknown[]) => agent.consoleUser(...args),
  setMachineRun: async (terminal: string, run: { apps: string[] | null }) => { agent.run(terminal, run); return agent.booted === undefined ? run : { apps: agent.booted } },
  serveConsoleRelay: (...args: unknown[]) => { agent.relay(...args); return agent.stopRelay }
}))

import TerminalSessionView from '../../src/components/Pages/TerminalSessionView.vue'
import { scenarioSessionService } from '../../src/services/domain/scenario'

const PanelStub = {
  name: 'TerminalSessionPanel',
  props: ['sessionInfo', 'consoleRoute', 'showExposedPorts', 'desktop'],
  template: '<div class="tsp-stub" :data-console="consoleRoute?.kind" :data-exposed="String(showExposedPorts)" :data-desktop="String(desktop)"><slot name="console-overlay" /></div>'
}

function mountView() {
  setActivePinia(createPinia())
  return mount(TerminalSessionView, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { TerminalSessionPanel: PanelStub, ScenarioPanel: true, CommandHistory: true, BaseModal: true,
        'router-link': { props: ['to'], template: '<a><slot /></a>' } }
    }
  })
}

const BOOT = { jit: true, verbose: false, display: true, sound: true, append: '', console_hidden: false }

describe('TerminalSessionView on a local machine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    agent.booted = undefined
    localStorage.removeItem('ocf-local-machine-notice-dismissed')
    mockAxiosGet.mockImplementation(async (url: string) => url === '/terminals/user-sessions'
      ? { data: [{ session_id: route.sessionId, state: 'running', expires_at: new Date(Date.now() + 3_600_000).toISOString() }] }
      : { data: {} })
  })

  it('starts the agent of the run with the learner token, and stops it on leaving', async () => {
    route.sessionId = 'local-abc'
    const wrapper = mountView()
    await flushPromises()

    expect(agent.start).toHaveBeenCalledWith('run-1', 'local-abc', 'tok', expect.any(Function))
    expect(agent.consoleUser).toHaveBeenCalledWith('local-abc', 1000)
    // A popped-out terminal reaches this tab's machine through the page.
    expect(agent.relay).toHaveBeenCalledWith('local-abc')
    const panel = wrapper.find('.tsp-stub')
    expect(panel.attributes('data-console')).toBe('in_page')
    expect(panel.attributes('data-exposed')).toBe('false')
    // A run set to nothing keeps the console, apps or not.
    expect(panel.attributes('data-desktop')).toBe('false')
    // tt-backend records commands; a machine in the browser has nobody recording them.
    expect(wrapper.text()).not.toContain('recorded')

    wrapper.unmount()
    expect(agent.stop).toHaveBeenCalled()
    expect(agent.stopRelay).toHaveBeenCalled()
  })

  it('shows the desktop for a run set to one', async () => {
    route.sessionId = 'local-abc'
    vi.mocked(scenarioSessionService.getSessionByTerminal).mockResolvedValueOnce(
      { id: 'run-1', status: 'active', terminal_session_id: 'local-abc', machine_display: 'desktop', machine_memory_mib: 1024, machine_cpus: 2, machine_boot: BOOT } as never)
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('.tsp-stub').attributes('data-desktop')).toBe('true')
    // The machine gets the memory, CPUs and boot settings ocf-core gives the run.
    expect(agent.run).toHaveBeenCalledWith('local-abc', { apps: [], memoryMiB: 1024, cpus: 2, boot: BOOT })
  })

  it('gives the machine the relays ocf-core gives the run', async () => {
    route.sessionId = 'local-abc'
    const relay = { urls: ['wss://relay-a.example.test/'], token: 'jwt' }
    vi.mocked(scenarioSessionService.getSessionByTerminal).mockResolvedValueOnce(
      { id: 'run-1', status: 'active', terminal_session_id: 'local-abc', relay } as never)
    mountView()
    await flushPromises()
    expect(agent.run).toHaveBeenCalledWith('local-abc', expect.objectContaining({ relay }))
  })

  it('shows what the machine booted as, not what the scenario says since', async () => {
    route.sessionId = 'local-abc'
    agent.booted = null
    vi.mocked(scenarioSessionService.getSessionByTerminal).mockResolvedValueOnce(
      { id: 'run-1', status: 'active', terminal_session_id: 'local-abc', machine_display: 'desktop', machine_apps: ['python'] } as never)
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('.tsp-stub').attributes('data-desktop')).toBe('false')
  })

  it('starts no agent for a container', async () => {
    route.sessionId = 'sess-incus'
    const wrapper = mountView()
    await flushPromises()

    expect(agent.start).not.toHaveBeenCalled()
    expect(wrapper.find('.tsp-stub').attributes('data-console')).toBe('proxied')
    expect(wrapper.text()).toContain('recorded')
    expect(wrapper.find('.local-machine-notice').exists()).toBe(false)
  })

  it('reads what the run can do from ocf-core, not from the session id', async () => {
    route.sessionId = 'sess-browser'
    const none = {
      supervision: false, command_history: false, exposed_ports: false, rewiring: false,
      packet_capture: false, persistence: false, needs_device_fit: true
    }
    mockAxiosGet.mockImplementation(async (url: string) => url === '/terminals/user-sessions'
      ? { data: [{ session_id: 'sess-browser', state: 'running', runtime: 'local', capabilities: none, expires_at: new Date(Date.now() + 3_600_000).toISOString() }] }
      : { data: {} })
    vi.mocked(scenarioSessionService.getSessionByTerminal).mockResolvedValueOnce(
      { id: 'run-1', status: 'active', terminal_session_id: 'sess-browser', scenario_id: 'sc-1' } as never)
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).not.toContain('recorded')
    expect(wrapper.find('.local-machine-notice').exists()).toBe(true)
    expect(wrapper.find('.tsp-stub').attributes('data-exposed')).toBe('false')
  })

  // The agent's end, as startLocalAgent reports it.
  async function agentEnds(why: string, detail?: string) {
    const onEnd = agent.start.mock.calls[0][3] as (why: string, detail?: string) => void
    onEnd(why, detail)
    await flushPromises()
  }

  // Plan rule 7: the browser's reason at once, and the terminal given back so
  // the run's budget is free, not a build that times out a minute later.
  it('says why the machine could not start, and gives its terminal back', async () => {
    route.sessionId = 'local-abc'
    const wrapper = mountView()
    await flushPromises()

    await agentEnds('boot_failed', 'WebAssembly JSPI is not available')
    const banner = wrapper.find('[data-testid="local-machine-banner"]')
    expect(banner.text()).toContain('The machine could not start')
    expect(banner.text()).toContain('WebAssembly JSPI is not available')
    const { terminalService } = await import('../../src/services/domain/terminal/terminalService')
    expect(terminalService.deleteSession).toHaveBeenCalledWith('local-abc')
  })

  // A slow or busy computer: another browser would not help, closing things and trying again does.
  it('tells a learner whose computer was too slow what to do, and starts the machine again', async () => {
    route.sessionId = 'local-abc'
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.getComponent({ name: 'ScenarioPanel' }).props('isActive')).toBe(true)
    await agentEnds('boot_too_slow', 'the machine did not start within 180 s')
    const banner = wrapper.find('[data-testid="local-machine-banner"]')
    expect(banner.text()).toContain('The machine could not start')
    expect(banner.text()).toContain('Your computer took too long to start this lab\'s machines.')
    expect(banner.text()).not.toMatch(/180 s|Chrome/)
    // The banner's is the only way on: the instructions offer none without a machine.
    expect(wrapper.getComponent({ name: 'ScenarioPanel' }).props('isActive')).toBe(false)
    expect(log).toHaveBeenCalledWith(expect.any(String), 'the machine did not start within 180 s')
    const { terminalService } = await import('../../src/services/domain/terminal/terminalService')
    expect(terminalService.deleteSession).toHaveBeenCalledWith('local-abc')

    await banner.get('button').trigger('click')
    await flushPromises()
    expect(scenarioSessionService.resumeSession).toHaveBeenCalledWith('run-1')
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'local-rebuilt' } })
    log.mockRestore()
  })

  it.each([['too slow', 'boot_too_slow'], ['failed', 'boot_failed']])('offers to go on on the servers when the machine was %s, and opens the run there', async (_, why) => {
    route.sessionId = 'local-abc'
    vi.spyOn(console, 'error').mockImplementation(() => {})
    // ocf-core says the lab may run on the servers too.
    vi.mocked(scenarioSessionService.getSessionByTerminal).mockResolvedValue({ id: 'run-1', status: 'active', terminal_session_id: 'local-abc', session_user: 1000, can_continue_on_servers: true } as never)
    const wrapper = mountView()
    await flushPromises()
    await agentEnds(why, 'no room')

    const button = wrapper.get('[data-testid="local-machine-banner"] [data-testid="end-banner-secondary"]')
    expect(button.text()).toBe('Continue on the servers')
    await button.trigger('click')
    await flushPromises()
    expect(scenarioSessionService.continueOnServers).toHaveBeenCalledWith('run-1')
    expect(mockRouterReplace).toHaveBeenCalledWith(expect.objectContaining({ params: { sessionId: 'sess-srv' } }))
  })

  it('offers no move to the servers for a lab that runs in the browser only', async () => {
    route.sessionId = 'local-abc'
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(scenarioSessionService.getSessionByTerminal).mockResolvedValue({ id: 'run-1', status: 'active', terminal_session_id: 'local-abc', session_user: 1000 } as never)
    const wrapper = mountView()
    await flushPromises()
    await agentEnds('boot_too_slow', 'too slow')
    expect(wrapper.get('[data-testid="local-machine-banner"]').find('[data-testid="end-banner-secondary"]').exists()).toBe(false)
  })

  it('launches the lab again when it is the launch that was too slow', async () => {
    route.sessionId = 'local-abc'
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(scenarioSessionService.getSessionByTerminal).mockResolvedValue({
      id: 'run-1', status: 'setup_failed', terminal_session_id: 'local-abc', scenario_text: { title: 'Lab' },
      preparation: { elapsed_seconds: 200, machines: [{ name: '', terminal_session_id: 'local-abc', state: 'failed' }] }
    } as never)
    const wrapper = mountView()
    await flushPromises()
    await agentEnds('boot_too_slow', 'the machine did not start within 180 s')

    let answer!: (run: object) => void
    vi.mocked(scenarioSessionService.launchScenario).mockReturnValueOnce(new Promise(r => { answer = r }) as never)
    await wrapper.get('[data-testid="local-machine-banner"] button').trigger('click')
    await flushPromises()
    // The new launch shows at once, in the banner's place.
    expect(wrapper.find('[data-testid="local-machine-banner"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="lab-preparation"]').exists()).toBe(true)
    answer({ terminal_session_id: 'local-new', scenario_session_id: 'run-2', status: 'provisioning' })
    await flushPromises()
    expect(scenarioSessionService.resumeSession).not.toHaveBeenCalled()
    expect(mockRouterReplace).toHaveBeenCalledWith(expect.objectContaining({ params: { sessionId: 'local-new' } }))
  })

  it('says the machine stopped for lack of memory when it dies', async () => {
    route.sessionId = 'local-abc'
    const wrapper = mountView()
    await flushPromises()

    await agentEnds('crashed', 'out of memory')
    expect(wrapper.find('[data-testid="local-machine-banner"]').text())
      .toContain('The machine stopped: not enough memory. Close other tabs and reload the page.')
  })

  it('rebuilds the run on a new machine when the tab booted a new one (a reload)', async () => {
    route.sessionId = 'local-abc'
    mountView()
    await flushPromises()

    await agentEnds('lost')
    const { scenarioSessionService } = await import('../../src/services/domain/scenario')
    expect(scenarioSessionService.resumeSession).toHaveBeenCalledWith('run-1')
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'local-rebuilt' } })
  })

  it('says the run is open in another tab when it is', async () => {
    route.sessionId = 'local-abc'
    const wrapper = mountView()
    await flushPromises()

    await agentEnds('other_tab')
    expect(wrapper.find('.session-end-banner').text()).toContain('another tab')
  })

  it('reads the session again when the run ended on the server', async () => {
    route.sessionId = 'local-abc'
    mountView()
    await flushPromises()
    mockAxiosGet.mockClear()

    await agentEnds('ended')
    expect(mockAxiosGet).toHaveBeenCalledWith('/terminals/user-sessions')
  })

  it('says the run is in the browser because the machine quota is full, when the launch said so', async () => {
    route.sessionId = 'local-abc'
    routeQuery.machine_reason = 'quota'
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.get('[data-testid="quota-fallback-notice"]').text()).toContain('your machine quota is full')
    delete routeQuery.machine_reason
  })

  it('lets the learner close the notice for good, for every run', async () => {
    route.sessionId = 'local-abc'
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('.local-machine-notice').exists()).toBe(true)
    await wrapper.get('.local-machine-notice button').trigger('click')
    expect(wrapper.find('.local-machine-notice').exists()).toBe(false)
    wrapper.unmount()

    route.sessionId = 'local-other'
    const next = mountView()
    await flushPromises()
    expect(next.find('.local-machine-notice').exists()).toBe(false)
    next.unmount()
  })

  it('says a reload keeps the steps already validated, and speaks of every machine of a lab', async () => {
    route.sessionId = 'local-abc'
    const single = mountView()
    await flushPromises()
    expect(single.get('.local-machine-notice').text()).toContain('This machine runs in your browser.')
    expect(single.get('.local-machine-notice').text()).toContain('The steps you have already validated are kept')
    single.unmount()

    const machines = ['poste', 'routeur', 'serveur'].map((name, order) => ({ name, order, kind: 'client', x: 0, y: 0, terminal_session_id: order ? `local-${name}` : 'local-abc' }))
    vi.mocked(scenarioSessionService.getSessionByTerminal).mockResolvedValueOnce({
      id: 'run-1', status: 'active', terminal_session_id: 'local-abc', lab: { allow_rewiring: false, switches: [], cables: [], machines }
    } as never)
    const lab = mountView()
    await flushPromises()
    expect(lab.get('.local-machine-notice').text()).toContain('These 3 machines run in your browser.')
  })

  it('warns that a reload restarts the machine, and asks before leaving the page', async () => {
    route.sessionId = 'local-abc'
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('.local-machine-notice').text()).toContain('reload')
    const leaving = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(leaving)
    expect(leaving.defaultPrevented).toBe(true)

    wrapper.unmount()
    const after = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(after)
    expect(after.defaultPrevented).toBe(false)
  })
})
