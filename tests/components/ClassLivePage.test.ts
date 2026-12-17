/**
 * The "En direct" page of a class, mounted with its real parts. Only the
 * network, the confirmations and the WebSocket screen are stubbed.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { computed, defineComponent, h, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'

const api = vi.hoisted(() => ({
  getGroupLiveProgress: vi.fn(), setStepGate: vi.fn(), validateStep: vi.fn(), bulkStartScenario: vi.fn(),
  getGroupLiveSessions: vi.fn(), getParticipantControls: vi.fn(), setNetwork: vi.fn(), showConfirm: vi.fn()
}))
vi.mock('../../src/services/domain/scenario', () => ({ teacherService: api, scenarioSessionService: { getScenario: vi.fn().mockResolvedValue({}) } }))
vi.mock('../../src/services/domain/terminal/supervisionService', () => ({ supervisionService: api }))
vi.mock('../../src/services/domain/terminal/participantControlsService', () => ({ participantControlsService: api }))
vi.mock('../../src/composables/useNotification', () => ({ useNotification: () => ({ showConfirm: api.showConfirm, showError: vi.fn(), showSuccess: vi.fn() }) }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userId: 'trainer', userRoles: [] }) }))
let poll: () => unknown = () => {}
vi.mock('../../src/composables/useVisiblePolling', () => ({ useVisiblePolling: (fn: () => unknown) => { poll = fn } }))
vi.mock('../../src/composables/useClassContext', () => ({
  useClassContext: () => ({
    groupId: ref('g-1'), group: ref({ organization_id: 'org-1' }), canManageClass: ref(true),
    isPlatformAdmin: ref(false), isOwner: ref(true), isManager: ref(false), isOrgManager: ref(false)
  })
}))

import ClassLivePage from '../../src/components/Class/ClassLivePage.vue'

// The screen's WebSocket, replaced by its id and the controls the panel draws.
const Screen = defineComponent({
  props: { sessionId: String, compact: Boolean },
  emits: ['expand'],
  setup(props, { slots, emit }) {
    const typing = ref(false)
    const controls = computed(() => ({ hasControl: typing.value, canTakeHand: true, controlledByOther: false, toggleControl: () => { typing.value = !typing.value }, maximize: () => {} }))
    return () => h('div', { class: props.compact ? 'screen-tile' : 'screen', 'data-session': props.sessionId, onClick: () => props.compact && emit('expand') }, slots.controls?.(controls.value))
  }
})

const lab = (over = {}) => ({
  assignment_id: 'shell', scenario_id: 'sc-shell', scenario_title: 'GameShell', status: 'not_started', current_step: 0,
  current_step_number: 0, total_steps: 12, hints_used: 0, failed_attempts: 0, waiting_at_gate: false, present: false, needs_help: false, ...over
})
const on = (step: number, over = {}) => lab({ status: 'in_progress', session_status: 'active', session_id: `run-${step}`, present: true, current_step_number: step, current_step_elapsed_seconds: 180, ...over })
const person = (id: string, name: string, machine: string | undefined, ...assignments: object[]) =>
  ({ user_id: id, user_name: name, connected: !!machine, idle: false, terminal_session_id: machine, assignments })

const LUCAS = person('lucas', 'Lucas Petit', 'm-lucas', on(4, { needs_help: true, failed_attempts: 5, terminal_session_id: 'm-lucas', current_step_title: 'Explorer la cave' }))
const SOFIA = person('sofia', 'Sofia Rossi', 'm-sofia', on(3, { terminal_session_id: 'm-sofia' }))
const EMMA = person('emma', 'Emma Fontaine', undefined, lab())

const participant = (id: string) => ({ user_id: id, user_name: id, role: 'member', class_block: null, org_blocked: false, global_block: false, network_cut: false, sessions: [] })

async function openPage(query = '') {
  const page = { template: '<div />' }
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/classes/:id/live', name: 'ClassLive', component: page },
    { path: '/classes/:id/labs', name: 'ClassScenarios', component: page },
    { path: '/terminal-session/:sessionId', name: 'TerminalSessionView', component: page }
  ] })
  await router.push(`/classes/g-1/live${query}`)
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} } })
  const wrapper = mount(ClassLivePage, { attachTo: document.body, global: { plugins: [createPinia(), i18n, router], stubs: { SupervisionViewer: Screen, SessionDetailModal: true, teleport: true } } })
  await flushPromises()
  return { wrapper, router }
}
type Page = Awaited<ReturnType<typeof openPage>>['wrapper']
const names = (page: Page) => page.findAll('.labinux-learner-row strong').map(name => name.text())
const panel = (page: Page) => page.get('.labinux-learner-panel')
const chip = (page: Page, value: string) => page.get(`[data-testid="filter-${value}"]`)

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  localStorage.clear()
  document.body.innerHTML = ''
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never
  api.getGroupLiveProgress.mockResolvedValue([EMMA, SOFIA, LUCAS])
  api.getGroupLiveSessions.mockResolvedValue([])
  api.getParticipantControls.mockResolvedValue(['lucas', 'sofia', 'emma'].map(participant))
  api.showConfirm.mockResolvedValue(true)
})

describe('the class, in one look', () => {
  it('lists the learners, those to help first, and opens the first one beside them', async () => {
    const { wrapper } = await openPage()

    expect(names(wrapper)).toEqual(['Lucas Petit', 'Emma Fontaine', 'Sofia Rossi'])
    expect(wrapper.get('[data-testid="pace-line"]').text()).toBe('2 apprenants sur 3 au travail.')
    expect(panel(wrapper).get('h2').text()).toBe('Lucas Petit')
    expect(panel(wrapper).get('[data-testid="learner-headline"]').text()).toBe('À aider · 3 min sur l\'étape, 5 essais ratés')
    expect(panel(wrapper).text()).toContain('Étape 4 sur 12 : Explorer la cave')
    expect(panel(wrapper).get('.screen').attributes('data-session')).toBe('m-lucas')
  })

  it('filters by state, and says when nobody is in it', async () => {
    const { wrapper } = await openPage()

    expect(chip(wrapper, 'help').text()).toBe('À aider 1')
    await chip(wrapper, 'working').trigger('click')
    expect(names(wrapper)).toEqual(['Sofia Rossi'])

    await chip(wrapper, 'done').trigger('click')
    expect(wrapper.text()).toContain('Personne dans cet état.')
  })

  it('on one lab, lists who opened it and names the others', async () => {
    const { wrapper } = await openPage()

    await wrapper.get('[data-testid="live-lab"]').setValue('shell')

    expect(names(wrapper)).toEqual(['Lucas Petit', 'Sofia Rossi'])
    expect(wrapper.text()).toContain('N\'ont pas ouvert ce lab : Emma Fontaine.')
  })

  it('keeps the learner on screen when a refresh changes the order', async () => {
    const { wrapper } = await openPage()
    api.getGroupLiveProgress.mockResolvedValue([EMMA, { ...SOFIA, assignments: [on(3, { needs_help: true, terminal_session_id: 'm-sofia', current_step_elapsed_seconds: 900 })] }, LUCAS])

    await poll()
    await flushPromises()

    expect(names(wrapper)[0]).toBe('Sofia Rossi')
    expect(panel(wrapper).get('h2').text()).toBe('Lucas Petit')
  })

  it('holds the rows still under the mouse', async () => {
    const { wrapper } = await openPage()
    const list = wrapper.get('.labinux-class-live-rows').element
    const move = (type: string) => list.dispatchEvent(Object.assign(new Event(type), { pointerType: 'mouse' }))
    move('pointerenter')
    api.getGroupLiveProgress.mockResolvedValue([EMMA, SOFIA, { ...LUCAS, assignments: [on(5, { terminal_session_id: 'm-lucas' })] }])
    await poll()
    await flushPromises()
    expect(names(wrapper)[0]).toBe('Lucas Petit')

    move('pointerleave')
    await flushPromises()
    expect(names(wrapper)[0]).toBe('Emma Fontaine')
  })

  it('opens on somebody at work rather than on an absent learner', async () => {
    api.getGroupLiveProgress.mockResolvedValue([EMMA, SOFIA])
    const { wrapper } = await openPage()

    expect(names(wrapper)[0]).toBe('Emma Fontaine')
    expect(panel(wrapper).get('h2').text()).toBe('Sofia Rossi')
  })

  it('goes to the next learner', async () => {
    const { wrapper } = await openPage()

    await wrapper.get('[data-testid="next-learner"]').trigger('click')

    expect(panel(wrapper).get('h2').text()).toBe('Emma Fontaine')
  })
})

describe('the page when something is missing', () => {
  it('says why the class is refused', async () => {
    api.getGroupLiveProgress.mockRejectedValue({ response: { status: 403 } })

    expect((await openPage()).wrapper.text()).toContain('Vous n\'avez pas le droit de suivre cette classe.')
  })

  it('keeps the rows when a refresh fails, and says how old they are', async () => {
    const { wrapper } = await openPage()
    api.getGroupLiveProgress.mockRejectedValue(new Error('network'))

    await poll()
    await flushPromises()

    expect(names(wrapper)).toHaveLength(3)
    expect(wrapper.get('[role="alert"]').text()).toContain('La dernière actualisation a échoué')
  })

  it('says it when the class has no learner', async () => {
    api.getGroupLiveProgress.mockResolvedValue([])

    expect((await openPage()).wrapper.text()).toContain('Cette classe n\'a pas encore d\'apprenant')
  })

  it('stands without the screens when the plan does not include them', async () => {
    api.getGroupLiveSessions.mockRejectedValue({ response: { status: 403 } })
    const { wrapper } = await openPage()

    expect(names(wrapper)).toHaveLength(3)
    expect(wrapper.find('.screen').exists()).toBe(false)
    expect(panel(wrapper).get('[data-testid="no-screen"]').text()).toBe('Le forfait de l\'organisation ne permet pas de voir les écrans.')
    expect(panel(wrapper).find('[data-testid="validate-step"]').exists()).toBe(true)
  })

  it('says a lab has no machine to look at', async () => {
    api.getGroupLiveProgress.mockResolvedValue([person('quiz', 'Inès', undefined, on(2))])

    expect(panel((await openPage()).wrapper).get('[data-testid="no-screen"]').text()).toBe('Ce lab n\'a pas de machine à regarder.')
  })
})

describe('what the trainer can do', () => {
  it('takes the keyboard, and says it is shared', async () => {
    const { wrapper } = await openPage()

    await wrapper.get('[data-testid="take-hand"]').trigger('click')

    expect(wrapper.get('[data-testid="take-hand"]').text()).toBe('Rendre la main')
    expect(wrapper.get('[data-testid="learner-note"]').text()).toBe('Vous tapez dans le même terminal que Lucas.')
  })

  it('passes the step once confirmed, and reads the class again', async () => {
    api.validateStep.mockResolvedValue({})
    const { wrapper } = await openPage()

    await wrapper.get('[data-testid="validate-step"]').trigger('click')
    await flushPromises()

    expect(api.validateStep).toHaveBeenCalledWith('g-1', 'run-4')
    expect(wrapper.get('[data-testid="learner-note"]').text()).toBe('L\'étape 4 est validée.')
    expect(api.getGroupLiveProgress).toHaveBeenCalledTimes(2)
  })

  it('shows why a step cannot be passed', async () => {
    api.validateStep.mockRejectedValue({ response: { data: { error_message: 'Quiz steps cannot be validated' } } })
    const { wrapper } = await openPage()

    await wrapper.get('[data-testid="validate-step"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="learner-note"]').text()).toBe('Quiz steps cannot be validated')
  })

  it('starts the lab of one absent learner, for them alone', async () => {
    api.bulkStartScenario.mockResolvedValue({ created: 1 })
    const { wrapper } = await openPage()
    await wrapper.get('[data-learner-id="emma"]').trigger('click')

    await wrapper.get('[data-testid="start-machine"]').trigger('click')
    await flushPromises()

    expect(api.bulkStartScenario).toHaveBeenCalledWith('g-1', 'sc-shell', { user_id: 'emma' })
    expect(wrapper.get('[data-testid="learner-note"]').text()).toBe('La machine démarre.')
  })

  it('never offers to start over a lab left open', async () => {
    api.getGroupLiveProgress.mockResolvedValue([person('left', 'Yanis', undefined, on(5, { present: false }))])
    const { wrapper } = await openPage()

    expect(wrapper.find('[data-testid="start-machine"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="no-screen"]').text()).toContain('Le lab reprendra à la même étape')
  })

  it('holds the class before a step, then opens it step by step', async () => {
    api.setStepGate.mockResolvedValue(6)
    const held = (step: number | undefined) => [{ ...SOFIA, assignments: [on(3, { step_gate: step, terminal_session_id: 'm-sofia' })] }]
    api.getGroupLiveProgress.mockResolvedValue(held(undefined))
    const { wrapper } = await openPage()
    await wrapper.get('[data-testid="live-lab"]').setValue('shell')
    expect(wrapper.text()).toContain('Toutes les étapes sont ouvertes')

    await wrapper.get('[data-testid="class-actions"] button').trigger('click')
    await wrapper.get('[data-testid="hold-class"]').trigger('click')
    api.getGroupLiveProgress.mockResolvedValue(held(6))
    await wrapper.get('#labinux-hold-step').setValue('6')
    await wrapper.get('[data-testid="confirm-hold"]').trigger('click')
    await flushPromises()
    expect(api.setStepGate).toHaveBeenLastCalledWith('g-1', 'sc-shell', 6)
    expect(wrapper.text()).toContain('Ouvert jusqu\'à l\'étape 5')

    await wrapper.get('[data-testid="open-next-step"]').trigger('click')
    expect(api.setStepGate).toHaveBeenLastCalledWith('g-1', 'sc-shell', 7)
  })

  it('opening the last held step leaves nothing held', async () => {
    api.setStepGate.mockResolvedValue(null)
    api.getGroupLiveProgress.mockResolvedValue([{ ...SOFIA, assignments: [on(3, { step_gate: 12 })] }])
    const { wrapper } = await openPage()
    await wrapper.get('[data-testid="live-lab"]').setValue('shell')

    await wrapper.get('[data-testid="open-next-step"]').trigger('click')

    expect(api.setStepGate).toHaveBeenCalledWith('g-1', 'sc-shell', null)
  })

  it('shows every machine of a lab that has several', async () => {
    api.getGroupLiveSessions.mockResolvedValue([
      { session_id: 'm-lucas', user_id: 'lucas', lab_run_id: 'run', lab_machine: 'routeur' },
      { session_id: 'm-poste', user_id: 'lucas', lab_run_id: 'run', lab_machine: 'poste' }
    ])
    const { wrapper } = await openPage()

    await wrapper.findAll('[role="tab"]').find(tab => tab.text() === 'poste')!.trigger('click')

    expect(panel(wrapper).get('.screen').attributes('data-session')).toBe('m-poste')
  })
})

describe('the ways in', () => {
  it('opens on the screens from a link, and a screen opens its learner', async () => {
    const { wrapper } = await openPage('?view=wall')

    expect(wrapper.findAll('.labinux-screen').map(tile => tile.attributes('data-learner-id'))).toEqual(['lucas', 'emma', 'sofia'])
    await wrapper.get('[data-session="m-sofia"].screen-tile').trigger('click')
    expect(panel(wrapper).get('h2').text()).toBe('Sofia Rossi')
  })

  it('opens on the learner of a terminal', async () => {
    const { wrapper } = await openPage('?focus=m-sofia')

    expect(panel(wrapper).get('h2').text()).toBe('Sofia Rossi')
  })

  it('remembers list or screens for the class', async () => {
    const first = await openPage()
    await first.wrapper.findAll('button').find(button => button.text() === 'Écrans')!.trigger('click')
    await flushPromises()
    expect(first.router.currentRoute.value.query.view).toBe('wall')
    first.wrapper.unmount()

    expect((await openPage()).wrapper.find('.labinux-screens').exists()).toBe(true)
  })

  it('without room for both, opens on the list alone: nobody is watched until chosen', async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never
    const { wrapper } = await openPage()
    expect(wrapper.find('.labinux-learner-panel').exists()).toBe(false)

    await wrapper.get('[data-learner-id="sofia"]').trigger('click')
    expect(wrapper.get('.labinux-class-live-learners').isVisible()).toBe(false)
    await wrapper.get('[data-testid="back-to-class"]').trigger('click')
    expect(wrapper.get('.labinux-class-live-learners').isVisible()).toBe(true)
  })
})
