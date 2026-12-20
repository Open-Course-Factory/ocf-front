/**
 * "Continue on the servers": a browser run that cannot start on this computer
 * goes on on the servers, in the same attempt (POST continue-on-servers). The
 * page opens the run's new terminal; a refusal says why, the browser run untouched.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createTestI18n } from '../helpers/entityModalHelper'

const replace = vi.fn()
vi.mock('vue-router', async importOriginal => ({ ...await importOriginal<object>(), useRouter: () => ({ replace, push: vi.fn() }) }))
const showError = vi.fn()
vi.mock('../../src/composables/useNotification', () => ({ useNotification: () => ({ showError, showConfirm: vi.fn() }) }))
vi.mock('../../src/stores/subscriptions', () => ({ useSubscriptionsStore: () => ({ currentSubscription: null }) }))
const continueOnServers = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({ scenarioSessionService: { continueOnServers: (...a: unknown[]) => continueOnServers(...a) } }))

import { useScenarioRunRecovery } from '../../src/composables/useScenarioRunRecovery'

function use() {
  let recovery!: ReturnType<typeof useScenarioRunRecovery>
  mount(defineComponent({ setup() { recovery = useScenarioRunRecovery(); return () => h('div') } }), { global: { plugins: [createTestI18n()] } })
  return recovery
}
const refusal = (status: number, data: Record<string, unknown>) => Object.assign(new Error(`HTTP ${status}`), { response: { status, data } })

describe('useScenarioRunRecovery, continuing a browser run on the servers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('opens the run\'s new terminal on the servers', async () => {
    continueOnServers.mockResolvedValue({ terminal_session_id: 'sess-srv', scenario_session_id: 'run-1', machine: 'incus', status: 'provisioning' })
    expect(await use().continueOnServers('run-1')).toBe(true)
    expect(continueOnServers).toHaveBeenCalledWith('run-1')
    expect(replace).toHaveBeenCalledWith(expect.objectContaining({ params: { sessionId: 'sess-srv' } }))
  })

  it('says the learner\'s own plan has no room left, as a launch does', async () => {
    continueOnServers.mockRejectedValue(refusal(403, { source: 'budget', reason: 'budget_exhausted', error_message: 'budget' }))
    expect(await use().continueOnServers('run-1')).toBe(false)
    await flushPromises()
    expect(showError).toHaveBeenCalledWith('Your plan\'s machines are all in use right now. Stop another terminal or try again in a moment.')
    expect(replace).not.toHaveBeenCalled()
  })

  it('says a lab that runs in the browser only cannot go on the servers', async () => {
    continueOnServers.mockRejectedValue(refusal(422, { reason: 'local_machine_unavailable' }))
    expect(await use().continueOnServers('run-1')).toBe(false)
    expect(showError).toHaveBeenCalledWith('This lab runs in the browser only: it cannot continue on the servers.')
  })
})
