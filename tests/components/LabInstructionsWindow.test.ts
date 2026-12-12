/**
 * The window that holds a lab's instructions: what a learner reads there as
 * their lab goes on, waits, reloads or closes, and what it asks the page.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { defineComponent, h, nextTick, ref } from 'vue'
import LabInstructionsWindow from '../../src/components/Pages/LabInstructionsWindow.vue'

// Whether the step on screen has a command to click, as the real panel says.
const hasCommands = ref(true)
const hasMachineSections = ref(false)
const Instructions = defineComponent({
  name: 'ScenarioPanel',
  props: ['scenarioSessionId', 'isActive', 'sessionStatus', 'audience', 'collapsible', 'clockStartedAt', 'machines'],
  emits: ['paste-command'],
  setup: (_, { slots, expose }) => { expose({ hasCommands, hasMachineSections }); return () => h('div', { 'data-testid': 'instructions' }, slots.banner?.()) }
})
const machine = (name: string, order: number) => ({ name, order, kind: 'server', x: 0, y: 0, terminal_session_id: name })
const network = {
  lab: { allow_rewiring: true, machines: [machine('bureau', 0), machine('serveur', 1)], switches: [{ name: 'lan', kind: 'lab', x: 0, y: 0 }], cables: [{ machine: 'bureau', port: 'eth0', switch: 'lan' }] },
  active: 'serveur', cut: [], rewiring: 'allowed'
}
const base = { run: 'run-1', title: 'Réparer le réseau', status: 'active', isActive: true, pause: null, machine: { name: 'serveur', color: 'teal' }, network, pageUrl: '/terminal-session/t', endsWithPage: false, guestRun: null }

let opener: { closed: boolean, postMessage: ReturnType<typeof vi.fn>, focus: ReturnType<typeof vi.fn> }
let wrapper: ReturnType<typeof open>
const open = () => mount(LabInstructionsWindow, {
  global: {
    plugins: [createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
    stubs: { ScenarioPanel: Instructions, LabNetworkCanvas: true }
  }
})
const hears = (data: object) => {
  window.dispatchEvent(new MessageEvent('message', { data, source: opener as never, origin: window.location.origin }))
  return nextTick()
}
const told = (over: object = {}) => hears({ labinuxInstructions: 'state', state: JSON.stringify({ ...base, ...over }) })
const status = () => wrapper.get('[data-testid="instructions-window-status"]').text()
const typed = () => wrapper.find('[data-testid="instructions-window-typed"]')
const typedShows = () => (typed().element as HTMLElement).style.visibility === 'visible'
const asked = () => opener.postMessage.mock.calls.map(c => c[0].ask).filter(Boolean).map(ask => JSON.parse(ask))

describe('a lab\'s instructions in their own window', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    opener = { closed: false, postMessage: vi.fn(), focus: vi.fn() }
    vi.stubGlobal('opener', opener)
    wrapper = open()
  })
  afterEach(() => {
    wrapper.unmount()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows the step, and says on which machine a clicked command is typed', async () => {
    await told()
    expect(status()).toBe('Réparer le réseau')
    expect(wrapper.getComponent(Instructions).props()).toMatchObject({ scenarioSessionId: 'run-1', isActive: true, collapsible: false })
    expect(typed().text()).toBe('Cliquez sur une commande pour l\'écrire dans le terminal de serveur, puis appuyez sur Entrée.')
    await told({ machine: null })
    expect(typed().text()).toBe('Cliquez sur une commande pour l\'écrire dans le terminal, puis appuyez sur Entrée.')
  })

  it('opens a section for each machine of the lab, and leaves the instructions to say where a command goes', async () => {
    await told()
    expect(wrapper.getComponent(Instructions).props('machines')).toEqual(network.lab.machines)
    hasMachineSections.value = true
    await nextTick()
    // The instructions say it above the step, as on the page: the line keeps its place.
    expect(typedShows()).toBe(false)
    hasMachineSections.value = false
    wrapper.getComponent(Instructions).vm.$emit('paste-command', 'ip a', 'serveur')
    expect(asked()).toEqual([['paste-command', 'ip a', 'serveur']])
  })

  it('says nothing of commands on a step that has none to click, and keeps the line\'s place', async () => {
    await told()
    hasCommands.value = false
    await nextTick()
    expect(typedShows()).toBe(false)
    hasCommands.value = true
    await nextTick()
    expect(typedShows()).toBe(true)
  })

  it('asks the page to type a command, open a machine and cut a cable', async () => {
    await told()
    wrapper.getComponent(Instructions).vm.$emit('paste-command', 'ip -br addr')
    await wrapper.get('[data-testid="lab-equipment-open-bureau"]').trigger('click')
    await wrapper.get('[data-testid="lab-equipment-cable"]').trigger('click')
    expect(asked()).toEqual([['paste-command', 'ip -br addr'], ['open-machine', 'bureau'], ['toggle-cable', 'bureau:eth0']])
  })

  it('shows no equipment for a lab of one machine', async () => {
    await told({ network: null })
    expect(wrapper.find('[data-testid="lab-equipment"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="instructions"]').exists()).toBe(true)
  })

  it('says the page reloads and takes no answer meanwhile, then goes on with the run it shows', async () => {
    await told()
    await hears({ labinuxInstructions: 'leaving' })
    expect(status()).toBe('La page du lab se recharge.')
    expect(wrapper.getComponent(Instructions).props('isActive')).toBe(false)
    await told({ run: 'run-2' })
    expect(status()).toBe('Réparer le réseau')
    expect(wrapper.getComponent(Instructions).props('scenarioSessionId')).toBe('run-2')
  })

  it('loads the step again for a page that reloaded, which knows nothing of its lab yet', async () => {
    await told({ page: 1 })
    const first = wrapper.getComponent(Instructions).element
    await told({ page: 1, isActive: false })
    expect(wrapper.getComponent(Instructions).element).toBe(first)
    await told({ page: 2 })
    expect(wrapper.getComponent(Instructions).element).not.toBe(first)
  })

  it('says the page is closed, what is kept, and reopens it', async () => {
    await told()
    opener.closed = true
    vi.advanceTimersByTime(600)
    await nextTick()
    expect(status()).toBe('La page du lab est fermée. Votre progression est conservée.')
    const reopened = vi.spyOn(window, 'open').mockReturnValue(null)
    await wrapper.get('[data-testid="instructions-window-reopen"]').trigger('click')
    expect(reopened).toHaveBeenCalledWith('/terminal-session/t')
  })

  it('promises no progress to a visitor whose machine went with the page', async () => {
    await told({ endsWithPage: true })
    opener.closed = true
    vi.advanceTimersByTime(600)
    await nextTick()
    expect(status()).toBe('La page du lab est fermée et sa machine s\'est arrêtée. Rouvrez la page pour recommencer.')
  })

  it('says where to resume a paused lab', async () => {
    await told({ pause: 'paused', isActive: false })
    expect(status()).toBe('Lab en pause. Reprenez-le depuis la page du lab.')
    expect(typedShows()).toBe(false)
  })

  it('shows a challenge\'s headline above its steps', async () => {
    await told({ headline: { title: 'Le disque est plein', minutes: 10, hook: 'Trouvez le fichier.', alert: 'Alerte.' } })
    expect(wrapper.get('[data-testid="instructions"]').text()).toContain('Le disque est plein. 10 minutes.')
  })
})
