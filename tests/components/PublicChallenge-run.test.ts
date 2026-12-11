/**
 * A visitor's run of a challenge, from the start to the result: what the page
 * does with the machine, the clock, the instructions and the run's end. Only
 * the console and the instructions are stand-ins: the rest is the page's own.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { defineComponent, h } from 'vue'

vi.mock('vue-router', async importOriginal => ({
  ...await importOriginal<typeof import('vue-router')>(),
  useRoute: () => ({ params: { number: '4' }, query: {} }),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() })
}))
vi.mock('../../src/services/domain/challenges/publicChallengeService', async importOriginal => ({
  ...await importOriginal<object>(),
  publicChallengeService: {
    get: vi.fn(async () => ({ number: 4, title_fr: 'Le disque est plein', title_en: 'The disk is full', hook_fr: 'Trouvez le fichier.', hook_en: 'Find the file.', estimated_minutes: 10, og_image_url: '', publish_at: '2026-11-30T08:00:00Z', step_count: 3 })),
    availability: vi.fn(async () => ({ state: 'open', free: 5, cap: 10, retry_after: 0 })),
    list: vi.fn(async () => ({ challenges: [], next_publish_at: null })),
    start: vi.fn(async () => ({ session_id: 'run-1', token: 'guest-token', expires_at: '2099-01-01T00:00:00Z' }))
  }
}))
const service = vi.hoisted(() => ({ getSessionInfo: vi.fn(), abandonSession: vi.fn() }))
vi.mock('../../src/services/domain/scenario', () => ({ scenarioSessionService: service }))
const events = vi.hoisted(() => vi.fn())
vi.mock('../../src/services/domain/challenges/challengeEvents', () => ({ recordChallengeView: vi.fn(), sendChallengeEvent: events }))
const machine = vi.hoisted(() => ({ run: vi.fn(), user: vi.fn(), start: vi.fn(), stopAgent: vi.fn(), stop: vi.fn() }))
vi.mock('../../src/services/domain/terminal/localMachine', () => ({
  warmUpLocalMachine: vi.fn(),
  setConsoleUser: machine.user,
  setMachineRun: async (terminal: string, run: { apps: string[] | null }) => { machine.run(terminal, run); return run },
  startLocalAgent: (...a: unknown[]) => { machine.start(...a); return { stop: machine.stopAgent } },
  stopMachineOf: machine.stop,
  serveConsoleRelay: () => () => {},
  finishBrowserLabBuild: async () => {}
}))
const unavailable = vi.hoisted(() => ({ forRun: null as string | null }))
vi.mock('../../src/services/domain/terminal/localMachineFit', async importOriginal => ({
  ...await importOriginal<object>(),
  deviceClass: () => 'desktop',
  // Without a memory, the page asks before the start; with one, for the run's own machines.
  localMachineUnavailable: (memoryMiB?: number) => (memoryMiB === undefined ? null : unavailable.forRun)
}))

import PublicChallenge from '../../src/components/Pages/PublicChallenge.vue'
import { publicChallengeService } from '../../src/services/domain/challenges/publicChallengeService'
import { guestRunExpired, loadGuestRun } from '../../src/services/auth/guestRun'

const pasted: string[] = []
const Console = defineComponent({
  name: 'TerminalViewer',
  props: ['sessionInfo', 'consoleRoute', 'autoConnect', 'title', 'showSessionLine', 'showStopButton', 'showDestroyButton', 'popMode'],
  emits: ['session-expired'],
  setup: (_, { slots, expose }) => {
    expose({ pasteText: (text: string) => pasted.push(text) })
    return () => h('div', { 'data-testid': 'console' }, slots.overlay?.())
  }
})
const Instructions = defineComponent({
  name: 'ScenarioPanel',
  props: ['scenarioSessionId', 'isActive', 'sessionStatus', 'audience', 'collapsible'],
  emits: ['session-completed', 'paste-command', 'hint-revealed', 'scenario-info-loaded'],
  setup: (_, { slots }) => () => h('div', { 'data-testid': 'instructions' }, slots.banner?.())
})

const NOW = Date.parse('2026-12-11T10:00:00Z')
const booting = { id: 'run-1', scenario_id: 'sc', status: 'provisioning', provisioning_phase: 'setup_script', terminal_session_id: 'local-1', runtime: 'local', console: { kind: 'in_page' }, hostname: 'helios', session_user: 1000, machine_memory_mib: 512, scenario_text: { title: 'Le disque est plein', intro_text: '' } }
const ready = { ...booting, status: 'active', provisioning_phase: '', ready_at: '2026-12-11T10:00:07Z', server_time: '2026-12-11T10:00:10Z', penalty_seconds: 0 }
const solved = { ...ready, status: 'completed', duration_seconds: 90, completed_at: '2026-12-11T10:01:37Z' }

let wrapper: ReturnType<typeof mountPage>
function mountPage() {
  return mount(PublicChallenge, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: {
        'router-link': { template: '<a><slot /></a>' },
        Teleport: true,
        PublicChallengeShell: { template: '<div><slot name="heading" /><slot name="tools" /><slot name="exit" /><slot /></div>' },
        TerminalViewer: Console, ScenarioPanel: Instructions, ChallengeResult: true, InstanceBrand: true
      }
    }
  })
}
const info = (run: object) => service.getSessionInfo.mockResolvedValue(run)
const later = async (ms: number) => { await vi.advanceTimersByTimeAsync(ms); await flushPromises() }
const consoleOf = () => wrapper.findComponent(Console)
const preparing = () => wrapper.find('[data-testid="scenario-provisioning-overlay"]')
const instructions = () => wrapper.findComponent(Instructions)
const clock = () => wrapper.findComponent({ name: 'ScenarioElapsedTimer' }).props()
const said = () => wrapper.get('[data-testid="challenge-start-status"]').text()
const agentEnds = async (why: string) => { machine.start.mock.calls.at(-1)![3](why); await flushPromises() }

async function play(run: object = ready) {
  info(run)
  wrapper = mountPage()
  await flushPromises()
  await wrapper.get('[data-testid="challenge-start"]').trigger('click')
  await flushPromises()
}

describe('a visitor\'s run of a challenge', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    guestRunExpired.value = false
    unavailable.forRun = null
    pasted.length = 0
    vi.clearAllMocks()
    service.getSessionInfo.mockReset()
    service.abandonSession.mockReset().mockResolvedValue(undefined)
  })
  afterEach(() => {
    wrapper.unmount()
    vi.useRealTimers()
  })

  describe('from the click', () => {
    const screen = () => wrapper.find('[data-testid="lab-preparation"]')

    it('shows its preparation while a machine is asked for, then until the run is first read, on one clock', async () => {
      let start!: (run: object) => void
      vi.mocked(publicChallengeService.start).mockReturnValueOnce(new Promise(resolve => { start = resolve }) as never)
      let read!: (run: object) => void
      const prepared = { ...booting, preparation: { elapsed_seconds: 0, machines: [{ terminal_session_id: 'local-1', state: 'setup' }] } }
      info(prepared)
      service.getSessionInfo.mockReturnValueOnce(new Promise(resolve => { read = resolve }))
      wrapper = mountPage()
      await flushPromises()
      await wrapper.get('[data-testid="challenge-start"]').trigger('click')
      expect(screen().text()).toContain('Préparation du défi "Le disque est plein"')
      await later(2000)
      start({ session_id: 'run-1', token: 'guest-token', expires_at: '2099-01-01T00:00:00Z' })
      await flushPromises()
      expect(consoleOf().exists()).toBe(false)
      expect(screen().text()).toContain('Préparation du défi "Le disque est plein"')
      expect(screen().text()).toContain('0:02')
      read(prepared)
      await later(1000)
      expect(screen().text()).toContain('0:03')
    })

    it('leaves the page as it was when no machine is free', async () => {
      vi.mocked(publicChallengeService.start).mockRejectedValueOnce({ response: { status: 503, data: { state: 'full' } } })
      wrapper = mountPage()
      await flushPromises()
      await wrapper.get('[data-testid="challenge-start"]').trigger('click')
      await flushPromises()
      expect(screen().exists()).toBe(false)
      expect(wrapper.find('[data-testid="challenge-intro"]').exists()).toBe(true)
    })
  })

  describe('while it starts', () => {
    it('boots the run\'s machine in this page, as the run\'s user, and runs its agent with the visitor\'s token', async () => {
      await play(booting)
      expect(machine.user).toHaveBeenCalledWith('local-1', 1000)
      expect(machine.run).toHaveBeenCalledWith('local-1', expect.objectContaining({ apps: null, memoryMiB: 512 }))
      expect(machine.start).toHaveBeenCalledTimes(1)
      expect(machine.start.mock.calls[0].slice(0, 3)).toEqual(['run-1', 'local-1', 'guest-token'])
    })

    it('gives a visitor\'s machine no way to the internet, even when the lab has one', async () => {
      await play({ ...booting, relay: { urls: ['wss://relay.example'], token: 'r' } })
      expect(machine.run.mock.calls[0][1].relay).toBeUndefined()
    })

    it('reads the run every second until its console has opened, then stops', async () => {
      await play(booting)
      const reads = () => service.getSessionInfo.mock.calls.length
      const first = reads()
      await later(3000)
      expect(reads()).toBe(first + 3)
      info({ ...ready, ready_at: undefined })
      await later(1000)
      info(ready)
      await later(1000)
      const last = reads()
      await later(10_000)
      expect(reads()).toBe(last)
    })

    it('tries again after a read that failed', async () => {
      await play(booting)
      service.getSessionInfo.mockRejectedValueOnce(new Error('offline'))
      await later(1000)
      info(ready)
      await later(1000)
      expect(consoleOf().props('autoConnect')).toBe(true)
    })

    it('holds the console until the lab is built, under what the boot is doing', async () => {
      await play(booting)
      expect(consoleOf().props('autoConnect')).toBe(false)
      expect(preparing().exists()).toBe(true)
      info(ready)
      await later(1000)
      expect(consoleOf().props('autoConnect')).toBe(true)
      expect(preparing().exists()).toBe(false)
    })

    it('names the preparation after the challenge, not after its lab, and says when the clock starts', async () => {
      await play({ ...booting, scenario_text: { title: 'defi-04-disque' }, preparation: { elapsed_seconds: 3, machines: [{ terminal_session_id: 'local-1', state: 'setup' }] } })
      expect(preparing().text()).toContain('Préparation du défi "Le disque est plein"')
      expect(preparing().text()).not.toContain('defi-04-disque')
      expect(preparing().text()).toContain('Le chrono part quand votre terminal s\'ouvre.')
    })

    it('says why this computer cannot run the lab\'s machine, boots nothing, and gives the run back', async () => {
      unavailable.forRun = 'memory'
      await play(booting)
      expect(wrapper.get('[data-testid="challenge-refused"]').text()).toContain('mémoire')
      expect(machine.start).not.toHaveBeenCalled()
      expect(service.abandonSession).toHaveBeenCalledWith('run-1')
      expect(events).toHaveBeenCalledWith(4, 'refused', 'memory')
    })
  })

  describe('the clock', () => {
    it('waits for the console to open, then counts from it on this computer\'s clock', async () => {
      await play(booting)
      expect(clock().startedAt).toBeNull()
      info(ready)
      await later(1000)
      // The server is 9 s ahead of this computer: 10:00:07 there is 09:59:58 here.
      expect(clock().startedAt).toBe('2026-12-11T09:59:58.000Z')
    })

    it('adds a hint\'s penalty as soon as it is revealed', async () => {
      await play()
      info({ ...ready, penalty_seconds: 60 })
      instructions().vm.$emit('hint-revealed', 1)
      await flushPromises()
      expect(clock().penaltySeconds).toBe(60)
    })
  })

  describe('the console and the instructions', () => {
    it('names the console after its machine, and offers nothing a visitor has no use for', async () => {
      await play()
      const props = consoleOf().props()
      expect(props).toMatchObject({ title: 'helios', showSessionLine: false, consoleRoute: { kind: 'in_page' } })
      expect(props.sessionInfo).toMatchObject({ session_id: 'local-1', expires_at: '2099-01-01T00:00:00Z' })
      expect([props.showStopButton, props.showDestroyButton, props.popMode].filter(Boolean)).toEqual([])
    })

    it('speaks to the public, keeps the instructions open, and says the challenge above them', async () => {
      await play({ ...ready, scenario_text: { intro_text: 'Alerte : le disque.' } })
      expect(instructions().props()).toMatchObject({ scenarioSessionId: 'run-1', isActive: true, sessionStatus: 'active', audience: 'public', collapsible: false })
      expect(instructions().text()).toContain('Le disque est plein. 10 minutes.')
      expect(instructions().text()).toContain('Trouvez le fichier.')
      expect(wrapper.get('[data-testid="challenge-alert"]').text()).toContain('Alerte : le disque.')
    })

    it('keeps to the console, whatever desktop or flags its lab has', async () => {
      await play({ ...ready, machine_display: 'desktop', machine_apps: ['firefox'] })
      instructions().vm.$emit('scenario-info-loaded', { title: 'Le disque est plein', flags_enabled: true })
      await flushPromises()
      expect(machine.run.mock.calls[0][1].apps).toBeNull()
      expect(consoleOf().exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'ValidatedFlags' }).exists()).toBe(false)
    })

    it('types a clicked command in the console', async () => {
      await play()
      instructions().vm.$emit('paste-command', 'df -h')
      expect(pasted).toEqual(['df -h'])
    })
  })

  describe('with its instructions in their own window', () => {
    const popup = { closed: false, postMessage: vi.fn(), focus: vi.fn() }
    const button = () => wrapper.find('[data-testid="instructions-window-btn"]')
    const hello = async () => {
      window.dispatchEvent(new MessageEvent('message', { data: { labinuxInstructions: 'hello' }, source: popup as never, origin: window.location.origin }))
      await flushPromises()
    }

    async function away() {
      popup.closed = false
      popup.postMessage.mockClear()
      vi.spyOn(window, 'open').mockReturnValue(popup as never)
      await play()
      await button().trigger('click')
      await hello()
    }

    it('hands the window the visitor\'s run and the challenge\'s headline, with no token in an address', async () => {
      await away()
      expect(instructions().exists()).toBe(false)
      const { state } = popup.postMessage.mock.calls.at(-1)![0]
      expect(JSON.parse(state)).toMatchObject({
        run: 'run-1', title: 'Le disque est plein', audience: 'public', endsWithPage: true,
        headline: { title: 'Le disque est plein', minutes: 10, hook: 'Trouvez le fichier.' },
        guestRun: { run: 'run-1', token: 'guest-token' }, machine: { name: 'helios' }
      })
      expect(JSON.stringify(vi.mocked(window.open).mock.calls)).not.toContain('guest-token')
      expect(JSON.parse(state).pageUrl).not.toContain('guest-token')
    })

    it('closes the window once the challenge is solved, and cheers on the page', async () => {
      await away()
      info(solved)
      window.dispatchEvent(new MessageEvent('message', { data: { labinuxInstructions: 'ask', ask: JSON.stringify(['session-completed']) }, source: popup as never, origin: window.location.origin }))
      await flushPromises()
      expect(wrapper.get('[data-testid="challenge-done"]').text()).toContain('Bravo')
      expect(popup.postMessage).toHaveBeenCalledWith('ocf-terminal-pop-in', window.location.origin)
      expect(button().exists()).toBe(false)
    })

    it('closes the window with the run when the visitor leaves', async () => {
      await away()
      wrapper.unmount()
      expect(popup.postMessage).toHaveBeenLastCalledWith('ocf-terminal-pop-in', window.location.origin)
    })
  })

  describe('once it is solved', () => {
    async function solve() {
      await play()
      info(solved)
      instructions().vm.$emit('session-completed')
      await flushPromises()
    }
    const done = () => wrapper.get('[data-testid="challenge-done"]')
    const result = () => wrapper.findComponent({ name: 'ChallengeResult' })

    it('cheers in place of the instructions, stops the clock at the solved time, and keeps the console alive', async () => {
      await solve()
      expect(done().text()).toContain('Bravo')
      expect(instructions().exists()).toBe(false)
      expect(clock().stoppedAt).toBe('2026-12-11T10:01:27.000Z')
      expect(consoleOf().exists()).toBe(true)
      expect(preparing().exists()).toBe(false)
      // The run's end does not take the machine away while the page cheers.
      expect(machine.start.mock.calls[0][5]).toEqual({ keepEndedMachine: true })
      expect(machine.stop).not.toHaveBeenCalled()
    })

    it('shows the result after ten seconds, frees the machine and forgets the token', async () => {
      await solve()
      expect(done().text()).toContain('10')
      await later(9000)
      expect(result().exists()).toBe(false)
      await later(1000)
      expect(result().props('info')).toMatchObject({ duration_seconds: 90 })
      expect(result().props('runToken')).toBe('guest-token')
      expect(machine.stop).toHaveBeenCalledWith('local-1')
      expect(loadGuestRun()).toBeNull()
      expect(service.abandonSession).not.toHaveBeenCalled()
    })

    it('shows it at once when asked', async () => {
      await solve()
      await wrapper.get('[data-testid="challenge-done-go"]').trigger('click')
      expect(result().exists()).toBe(true)
    })

    it('waits for the visitor who stays with their terminal', async () => {
      await solve()
      await wrapper.get('[data-testid="challenge-done-stay"]').trigger('click')
      await later(60_000)
      expect(result().exists()).toBe(false)
      expect(done().text()).toContain('Votre terminal reste ouvert')
      await wrapper.get('[data-testid="challenge-done-go"]').trigger('click')
      expect(result().exists()).toBe(true)
    })

    it('takes the agent\'s end for the solved run\'s own, not for a time out', async () => {
      await play()
      info(solved)
      await agentEnds('ended')
      expect(done().text()).toContain('Bravo')
    })
  })

  describe('when it ends early', () => {
    const backToStart = () => {
      expect(wrapper.find('[data-testid="challenge-intro"]').exists()).toBe(true)
      expect(wrapper.get('[data-testid="challenge-start"]').text()).toBe('Relancer le défi')
      expect(service.abandonSession).toHaveBeenCalledWith('run-1')
      expect(machine.stop).toHaveBeenCalledWith('local-1')
    }

    it.each([
      ['other_tab', 'Ce défi est ouvert dans un autre onglet.'],
      ['lost', 'La page a été rechargée et la machine s\'est arrêtée. Vous pouvez relancer le défi.'],
      ['boot_failed', 'La machine de votre navigateur s\'est arrêtée. Vous pouvez relancer le défi.'],
      ['boot_too_slow', 'Votre ordinateur a mis trop de temps à démarrer la machine. Fermez les applications et les onglets dont vous n\'avez pas besoin, puis relancez le défi.'],
      ['crashed', 'La machine de votre navigateur s\'est arrêtée. Vous pouvez relancer le défi.'],
      ['halted', 'La machine de votre navigateur s\'est arrêtée. Vous pouvez relancer le défi.'],
      ['ended', 'Le temps de ce défi est écoulé. Vous pouvez le relancer.']
    ])('says why when the agent ends with %s, and offers to start again', async (why, words) => {
      await play()
      await agentEnds(why)
      expect(said()).toBe(words)
      backToStart()
    })

    it('says the machine could not be prepared when the setup failed', async () => {
      await play(booting)
      info({ ...booting, status: 'setup_failed' })
      await later(1000)
      expect(said()).toBe('La machine n\'a pas pu être préparée. Vous pouvez relancer le défi.')
      backToStart()
    })

    it('says the time is up when the console\'s countdown ends', async () => {
      await play()
      consoleOf().vm.$emit('session-expired')
      await flushPromises()
      expect(said()).toBe('Le temps de ce défi est écoulé. Vous pouvez le relancer.')
      backToStart()
    })

    it('says the time is up when ocf-core refuses the visitor\'s token', async () => {
      await play()
      guestRunExpired.value = true
      await flushPromises()
      expect(said()).toBe('Le temps de ce défi est écoulé. Vous pouvez le relancer.')
      backToStart()
    })
  })

  it('gives the machine and the run back when the visitor leaves', async () => {
    await play()
    wrapper.unmount()
    expect(machine.stopAgent).toHaveBeenCalled()
    expect(machine.stop).toHaveBeenCalledWith('local-1')
    expect(service.abandonSession).toHaveBeenCalledWith('run-1')
    const reads = service.getSessionInfo.mock.calls.length
    await vi.advanceTimersByTimeAsync(5000)
    expect(service.getSessionInfo.mock.calls.length).toBe(reads)
  })

  it('asks nothing before the page is closed: a run is easily started again', async () => {
    await play()
    const leaving = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(leaving)
    expect(leaving.defaultPrevented).toBe(false)
  })
})
