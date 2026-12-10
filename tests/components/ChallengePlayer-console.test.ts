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
  setMachineRun: (...a: unknown[]) => setMachineRun(...a),
  startLocalAgent: (...a: unknown[]) => startLocalAgent(...a),
  stopMachineOf: vi.fn()
}))
vi.mock('../../src/services/domain/terminal/localMachineFit', () => ({ localMachineUnavailable: () => null }))

import ChallengePlayer from '../../src/components/Challenges/ChallengePlayer.vue'

const ViewerStub = {
  name: 'TerminalViewer',
  props: ['consoleRoute'],
  template: '<div class="viewer-stub" :data-console="consoleRoute?.kind"></div>'
}

function mountPlayer() {
  return mount(ChallengePlayer, {
    props: { run: { run: 'run-1', token: 'tok' } as never, title: 'Défi #1', hook: 'Hook.', minutes: 10 },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { TerminalViewer: ViewerStub, LabCard: true, ChallengeBootOverlay: true, ScenarioPanel: true }
    }
  })
}

describe('ChallengePlayer — the console route', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks() })
  afterEach(() => { vi.useRealTimers() })

  it('boots the machine in this page when the run says its console is in the page', async () => {
    getSessionInfo.mockResolvedValue({ status: 'provisioning', terminal_session_id: 'local-1', runtime: 'local', console: { kind: 'in_page' } })
    const w = mountPlayer()
    await flushPromises()
    expect(w.get('.viewer-stub').attributes('data-console')).toBe('in_page')
    expect(startLocalAgent).toHaveBeenCalled()
  })

  it('boots nothing here for a run whose console goes through ocf-core', async () => {
    getSessionInfo.mockResolvedValue({
      status: 'provisioning', terminal_session_id: 'sess-1', runtime: 'incus',
      console: { kind: 'proxied', url: '/api/v1/terminals/sess-1/console' }
    })
    const w = mountPlayer()
    await flushPromises()
    expect(w.get('.viewer-stub').attributes('data-console')).toBe('proxied')
    expect(setMachineRun).not.toHaveBeenCalled()
    expect(startLocalAgent).not.toHaveBeenCalled()
  })
})
