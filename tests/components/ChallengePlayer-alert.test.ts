/**
 * The commander's alert (the lab's intro) is a challenge's story: the player
 * can read it, folded under the hook, while the run goes on.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const getSessionInfo = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: { getSessionInfo: (...a: unknown[]) => getSessionInfo(...a) }
}))
vi.mock('../../src/services/domain/terminal/localMachine', () => ({
  setConsoleUser: vi.fn(), setMachineRun: vi.fn(), startLocalAgent: vi.fn(), stopMachineOf: vi.fn()
}))

import ChallengePlayer from '../../src/components/Challenges/ChallengePlayer.vue'

function mountPlayer() {
  return mount(ChallengePlayer, {
    props: { run: { run: 'run-1', token: 'tok' } as never, title: 'Défi #1', hook: 'Rétablissez les mesures.', minutes: 10, askedAt: Date.now() },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: {
        TerminalViewer: true,
        ScenarioPanel: { template: '<div><slot name="banner" /></div>' }
      }
    }
  })
}

describe('ChallengePlayer — the alert', () => {
  beforeEach(() => { vi.useFakeTimers(); getSessionInfo.mockReset() })
  afterEach(() => { vi.useRealTimers() })

  it('folds the whole alert under the hook', async () => {
    getSessionInfo.mockResolvedValue({ id: 'run-1', status: 'provisioning', scenario_text: { intro_text: "# L'oxygène\n\n**Station Hélios, cycle 214.**" } })
    const w = mountPlayer()
    await flushPromises()
    const alert = w.get('[data-testid="challenge-alert"]')
    expect(alert.element.tagName).toBe('DETAILS')
    expect(alert.get('summary').text()).toBe("Lire l'alerte en entier")
    expect(alert.text()).toContain('Station Hélios, cycle 214.')
  })

  it('shows no alert when the lab has no intro', async () => {
    getSessionInfo.mockResolvedValue({ id: 'run-1', status: 'provisioning' })
    const w = mountPlayer()
    await flushPromises()
    expect(w.find('[data-testid="challenge-alert"]').exists()).toBe(false)
  })
})
