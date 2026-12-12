/**
 * In a lab of several machines, a command under a title that names one of them
 * is typed on that machine, whatever terminal is open.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'

vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showConfirm: vi.fn(), showError: vi.fn(), showSuccess: vi.fn(), showInfo: vi.fn(), showWarning: vi.fn() })
}))
const getCurrentStep = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getCurrentStep: () => getCurrentStep(),
    getSessionInfo: vi.fn().mockResolvedValue({ id: 'run-1', scenario_id: 'sc-1', status: 'active' }),
    getScenario: vi.fn().mockResolvedValue({ id: 'sc-1', name: 'lab', title: 'Lab' })
  }
}))
import ScenarioPanel from '../../src/components/Terminal/ScenarioPanel.vue'

const machines = [{ name: 'poste', order: 0 }, { name: 'routeur', order: 1 }]
const step = {
  step_order: 0, position: 1, step_orders: [0], total_steps: 1, title: 'Step', step_type: 'terminal', status: 'active', hints_total_count: 0, hints_revealed: 0,
  text: 'Intro: `pwd`{{exec}}\n\n### Sur `routeur`\n\n`ip a`{{exec}}\n\n```\nip route\n```{{exec}}',
  hint: 'Regardez.\n\n### Sur `poste`\n\n`ping routeur`{{exec}}'
}

async function mountPanel(props: Record<string, unknown> = { machines }) {
  const wrapper = mount(ScenarioPanel, {
    props: { scenarioSessionId: 'run-1', isActive: true, sessionStatus: 'active', ...props },
    global: { plugins: [createTestI18n()], stubs: { ScenarioElapsedTimer: true } }
  })
  await flushPromises()
  return wrapper
}
type Panel = Awaited<ReturnType<typeof mountPanel>>
const click = (panel: Panel, command: string) => panel.findAll('.exec-command').find(c => c.text() === command)!.trigger('click')

describe('ScenarioPanel, the machine a command is typed on', () => {
  beforeEach(() => getCurrentStep.mockResolvedValue(step))

  it('says the machine of the section, for an inline command, a block and a hint, and none elsewhere', async () => {
    const panel = await mountPanel()
    await click(panel, 'pwd')
    await click(panel, 'ip a')
    await panel.get('.paste-terminal-btn').trigger('click')
    await panel.get('.hint-toggle').trigger('click')
    await click(panel, 'ping routeur')
    expect(panel.emitted('paste-command')).toEqual([['pwd', undefined], ['ip a', 'routeur'], ['ip route', 'routeur'], ['ping routeur', 'poste']])
  })

  it('keeps the buttons of a block when the machines are known after the step', async () => {
    const panel = await mountPanel({})
    expect(panel.find('.labinux-machine-section').exists()).toBe(false)
    await panel.setProps({ machines })
    await flushPromises()
    await panel.get('.paste-terminal-btn').trigger('click')
    expect(panel.emitted('paste-command')).toEqual([['ip route', 'routeur']])
  })

  it('tells the page whether the step has sections', async () => {
    const says = (panel: Panel) => (panel.vm as unknown as { hasMachineSections: boolean }).hasMachineSections
    expect(says(await mountPanel())).toBe(true)
    expect(says(await mountPanel({}))).toBe(false)
  })

  it('says above a step with sections that a click types a command on its machine', async () => {
    expect((await mountPanel()).get('[data-testid="machine-sections-hint"]').text()).toBe('Click a command to type it in its machine\'s terminal, then press Enter.')
    expect((await mountPanel({})).find('[data-testid="machine-sections-hint"]').exists()).toBe(false)
  })

  it('has no section in a challenge', async () => {
    expect((await mountPanel({ machines, audience: 'public' })).find('.labinux-machine-section').exists()).toBe(false)
  })
})
