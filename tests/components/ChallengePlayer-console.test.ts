/**
 * A challenge's console goes where ocf-core's console route says: in this
 * page, which boots the machine, or through ocf-core to a server.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const getSessionInfo = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: { getSessionInfo: (...a: unknown[]) => getSessionInfo(...a) }
}))
const setMachineRun = vi.fn()
const startLocalAgent = vi.fn()
vi.mock('../../src/services/domain/terminal/localMachine', () => ({
  setConsoleUser: vi.fn(),
  setMachineRun: async (...a: unknown[]) => { setMachineRun(...a); return a[1] },
  startLocalAgent: (...a: unknown[]) => { startLocalAgent(...a); return { stop: vi.fn() } },
  serveConsoleRelay: () => () => {},
  finishBrowserLabBuild: async () => {},
  stopMachineOf: vi.fn()
}))
vi.mock('../../src/services/domain/terminal/localMachineFit', async original => ({ ...await original<object>(), localMachineUnavailable: () => null }))

import ChallengePlayer from '../../src/components/Challenges/ChallengePlayer.vue'

const ViewerStub = {
  name: 'TerminalViewer',
  props: ['consoleRoute'],
  template: '<div class="viewer-stub" :data-console="consoleRoute?.kind"></div>'
}

function mountPlayer() {
  return mount(ChallengePlayer, {
    props: { run: { run: 'run-1', token: 'tok' } as never, title: 'Défi #1', hook: 'Hook.', minutes: 10, askedAt: Date.now() },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { TerminalViewer: ViewerStub, ScenarioPanel: true, CommandHistory: true }
    }
  })
}

describe('ChallengePlayer — the console route', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks() })
  afterEach(() => { vi.useRealTimers() })

  it('boots the machine in this page when the run says its console is in the page', async () => {
    getSessionInfo.mockResolvedValue({ id: 'run-1', status: 'provisioning', terminal_session_id: 'local-1', runtime: 'local', console: { kind: 'in_page' } })
    const w = mountPlayer()
    await flushPromises()
    expect(w.get('.viewer-stub').attributes('data-console')).toBe('in_page')
    expect(startLocalAgent).toHaveBeenCalled()
  })

  it('boots every machine of a lab run in this page', async () => {
    getSessionInfo.mockResolvedValue({
      id: 'run-1', status: 'provisioning', terminal_session_id: 'local-p', runtime: 'local', console: { kind: 'in_page' },
      lab: {
        allow_rewiring: false,
        machines: [
          { name: 'poste', order: 0, kind: 'client', x: 0, y: 0, terminal_session_id: 'local-p', memory_mb: 256 },
          { name: 'routeur', order: 1, kind: 'router', x: 0, y: 0, terminal_session_id: 'local-r', memory_mb: 256 }
        ],
        switches: [{ name: 'lan', kind: 'lab', x: 0, y: 0 }],
        cables: [{ machine: 'poste', port: 'eth0', switch: 'lan' }, { machine: 'routeur', port: 'eth0', switch: 'lan' }]
      }
    })
    mountPlayer()
    await flushPromises()
    expect(setMachineRun.mock.calls.map(c => [c[0], (c[1] as { lab?: { name: string } }).lab?.name])).toEqual([['local-p', 'poste'], ['local-r', 'routeur']])
    expect(startLocalAgent).toHaveBeenCalledTimes(1)
  })

  it('boots nothing here for a run whose console goes through ocf-core', async () => {
    getSessionInfo.mockResolvedValue({
      id: 'run-1', status: 'provisioning', terminal_session_id: 'sess-1', runtime: 'incus',
      console: { kind: 'proxied', url: '/api/v1/terminals/sess-1/console' }
    })
    const w = mountPlayer()
    await flushPromises()
    expect(w.get('.viewer-stub').attributes('data-console')).toBe('proxied')
    expect(setMachineRun).not.toHaveBeenCalled()
    // The history and the ports are an account's routes.
    expect(w.findComponent({ name: 'CommandHistory' }).exists()).toBe(false)
    expect(startLocalAgent).not.toHaveBeenCalled()
  })
})
