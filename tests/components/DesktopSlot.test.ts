/**
 * The desktop's slot: a bar with Full screen above the place where the
 * desktop's iframe is laid, the button idle until the desktop exists.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const fake = vi.hoisted(() => ({ framesChanged: () => {} }))
vi.mock('../../src/services/domain/terminal/localMachineDesktop', () => ({
  desktopFrames: new Map<string, HTMLIFrameElement>(),
  desktopFailures: new Set<string>(),
  onDesktopFrames: (changed: () => void) => { fake.framesChanged = changed; return () => {} },
}))
vi.mock('../../src/services/domain/terminal/localMachine', () => ({
  desktopLearnerTerminal: vi.fn().mockResolvedValue(1),
}))
import { desktopFrames } from '../../src/services/domain/terminal/localMachineDesktop'
import DesktopSlot from '../../src/components/Terminal/DesktopSlot.vue'
import { TERMINAL_TOOLS_TARGET } from '../../src/components/Terminal/terminalToolsTarget'

function mountSlot(props: Record<string, unknown> = {}, provide: Record<symbol, unknown> = {}) {
  return mount(DesktopSlot, {
    props: { terminal: 'local-t', covered: false, hold: false, title: 'Lab', sessionInfo: { expires_at: new Date(Date.now() + 3_600_000).toISOString() }, showStopButton: true, ...props },
    global: { provide, stubs: { RouterLink: { template: '<a><slot /></a>' } }, plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })] },
  })
}

describe('DesktopSlot', () => {
  afterEach(() => desktopFrames.clear())

  it('keeps Full screen idle while the desktop starts', () => {
    const wrapper = mountSlot()
    expect(wrapper.get('[data-testid="desktop-fullscreen"]').attributes('disabled')).toBeDefined()
  })

  it('says the desktop is stopped, not starting, once its machine is gone', async () => {
    desktopFrames.set('local-t', document.createElement('iframe'))
    const wrapper = mountSlot()
    desktopFrames.clear()
    fake.framesChanged()
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('stopped')
    expect(wrapper.text()).not.toContain('starting')
  })

  it('ends as a terminal does, once the run is over and its machine gone', async () => {
    desktopFrames.set('local-t', document.createElement('iframe'))
    const wrapper = mountSlot({ hasScenario: true })
    await flushPromises()
    // Completed, its machine still running: the learner keeps the desktop.
    await wrapper.setProps({ endReason: 'completed' })
    expect(wrapper.find('.terminal-end-state').exists()).toBe(false)

    desktopFrames.clear()
    fake.framesChanged()
    await wrapper.setProps({ endReason: 'abandoned' })
    expect(wrapper.get('.terminal-end-state').classes()).toContain('end-state--abandoned')
    expect(wrapper.text()).not.toContain('starting')
  })

  it('puts the desktop in full screen', async () => {
    const frame = document.createElement('iframe')
    frame.requestFullscreen = vi.fn().mockResolvedValue(undefined)
    desktopFrames.set('local-t', frame)
    const wrapper = mountSlot()
    await flushPromises()
    await wrapper.get('[data-testid="desktop-fullscreen"]').trigger('click')
    expect(frame.requestFullscreen).toHaveBeenCalled()
  })

  it('puts its tools in its place of a lab run\'s bar, as the consoles do, and leaves its own header out', async () => {
    const bar = document.createElement('div')
    bar.id = 'tools-bureau'
    document.body.appendChild(bar)
    const wrapper = mountSlot({ title: 'bureau' }, { [TERMINAL_TOOLS_TARGET]: () => '#tools-bureau' })
    await flushPromises()
    expect(bar.querySelector('[data-testid="desktop-fullscreen"]')).not.toBeNull()
    // The tab already says the machine's name.
    expect(wrapper.text()).not.toContain('bureau')
    wrapper.unmount()
    bar.remove()
  })

  it('keeps the desktop out of sight, as starting, while the run is being built', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 800, height: 600 } as DOMRect)
    const frame = document.createElement('iframe')
    desktopFrames.set('local-t', frame)
    const wrapper = mountSlot({ hold: true })
    await vi.waitFor(() => expect(frame.style.visibility).toBe('hidden'))
    expect(wrapper.get('[role="status"]').text()).toContain('starting')

    await wrapper.setProps({ hold: false })
    await vi.waitFor(() => expect(frame.style.visibility).toBe('visible'))
    expect(wrapper.find('[role="status"]').exists()).toBe(false)

    // A later step being prepared holds the console again: the learner keeps the desktop, as a terminal.
    await wrapper.setProps({ hold: true })
    await new Promise(resolve => requestAnimationFrame(resolve))
    expect(frame.style.visibility).toBe('visible')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    vi.restoreAllMocks()
  })

  it('does not say the desktop is starting under what covers it: a build, or a machine that could not boot', async () => {
    const wrapper = mountSlot({ covered: true, hold: true })
    expect(wrapper.text()).not.toContain('starting')
    await wrapper.setProps({ covered: false })
    expect(wrapper.text()).toContain('starting')
  })

  it('has the console\'s header: the run\'s name, the countdown, and Stop once the desktop exists', async () => {
    const frame = document.createElement('iframe')
    desktopFrames.set('local-t', frame)
    const wrapper = mountSlot()
    await flushPromises()
    expect(wrapper.text()).toContain('Lab')
    expect(wrapper.findComponent({ name: 'SessionCountdown' }).exists()).toBe(true)
    const stop = wrapper.findAll('button').find(b => b.text().includes('Stop'))
    expect(stop).toBeDefined()
    await stop!.trigger('click')
    expect(wrapper.emitted('stop')).toHaveLength(1)
  })
})
