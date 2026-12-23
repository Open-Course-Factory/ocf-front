/**
 * A learner's lab run with several machines: the drawing, and one terminal
 * tab per machine, the main machine first. The page's own console (the main
 * machine's, with its overlays) comes in through the slot.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'
import type { RunLab } from '../../src/types/labRun'
import type { RunCapabilities } from '../../src/types/runRuntime'

const setLabPort = vi.fn()
vi.mock('../../src/services/domain/scenario/scenarioSessionService', () => ({
  scenarioSessionService: { setLabPort: (...a: unknown[]) => setLabPort(...a) }
}))

import LabRunWorkspace from '../../src/components/LabNetwork/LabRunWorkspace.vue'

const lab: RunLab = {
  allow_rewiring: true,
  machines: [
    { name: 'router', order: 0, kind: 'router', x: 0, y: 0, terminal_session_id: 'term-router' },
    { name: 'web', order: 1, kind: 'server', x: 300, y: 0, terminal_session_id: 'term-web' }
  ],
  switches: [{ name: 'lan', kind: 'lab', x: 150, y: 200 }],
  cables: [{ machine: 'web', port: 'eth0', switch: 'lan' }]
}

const withInternet: RunLab = {
  ...lab,
  switches: [...lab.switches, { name: 'wan', kind: 'internet', x: 0, y: 300 }],
  cables: [...lab.cables, { machine: 'router', port: 'eth1', switch: 'wan' }]
}

const CanvasStub = defineComponent({
  name: 'LabNetworkCanvas',
  props: ['nodes', 'edges', 'readonly', 'hint', 'forRun'],
  emits: ['select'],
  setup: () => () => h('div')
})
const pasted: { terminal: string, text: string }[] = []
const PanelStub = defineComponent({
  name: 'TerminalSessionPanel',
  props: { sessionInfo: Object, holdConsole: Boolean, showStopButton: Boolean, windowLabel: String, consoleRoute: Object, showHistory: Boolean, canPopOut: Boolean, showSessionLine: Boolean, desktop: Boolean },
  setup: (props, { expose }) => {
    expose({ pasteText: (text: string) => pasted.push({ terminal: props.sessionInfo!.session_id, text }) })
    return () => h('div', {
      'data-testid': `console-${props.sessionInfo!.session_id}`,
      'data-desktop': String(props.desktop),
      'data-console': props.consoleRoute?.kind,
      'data-history': String(props.showHistory)
    })
  }
})

const SERVER_CAPABILITIES: RunCapabilities = {
  supervision: true, command_history: true, exposed_ports: true, rewiring: true,
  packet_capture: false, persistence: false, needs_device_fit: false
}

function mountWorkspace(props: Partial<{ lab: RunLab, stepMachine: string, labTitle: string, capabilities: RunCapabilities, covered: boolean, bareConsole: boolean }> = {}) {
  return mount(LabRunWorkspace, {
    props: {
      lab, scenarioSessionId: 'run-1', pageTerminalId: 'term-router', capabilities: SERVER_CAPABILITIES,
      sessionInfo: { session_id: 'term-router', state: 'running' }, stepMachine: '', consoleHeld: false, covered: false, ...props
    },
    slots: { default: '<div data-testid="page-console">main console</div>' },
    attachTo: document.body,
    global: { plugins: [createTestI18n()], stubs: { LabNetworkCanvas: CanvasStub, TerminalSessionPanel: PanelStub } }
  })
}

// The map column shows the equipment list first; the drawing is its second view.
async function showDrawing(wrapper: ReturnType<typeof mountWorkspace>) {
  await wrapper.get('#tab-map-drawing').trigger('click')
}

describe('LabRunWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pasted.length = 0
    // A wide screen: the map column opens unfolded.
    window.innerWidth = 1920
  })

  it('opens one tab per machine, the main one first and selected, on the page\'s own console', () => {
    const wrapper = mountWorkspace()
    // Each tab says its machine, then its state for screen readers.
    expect(wrapper.findAll('.labinux-lab-run-terminals [role="tab"]').map(t => t.text().split(' ')[0])).toEqual(['router', 'web'])
    expect(wrapper.get('[data-testid="page-console"]').isVisible()).toBe(true)
    // Another machine's console waits until its tab is opened.
    expect(wrapper.find('[data-testid="console-term-web"]').exists()).toBe(false)
  })

  it('opens a machine\'s terminal when the learner clicks it on the drawing', async () => {
    const wrapper = mountWorkspace()
    await showDrawing(wrapper)
    wrapper.findComponent(CanvasStub).vm.$emit('select', { type: 'machine', id: 'web' })
    await flushPromises()
    expect(wrapper.get('[data-testid="console-term-web"]').isVisible()).toBe(true)
    expect(wrapper.get('[data-testid="page-console"]').isVisible()).toBe(false)
  })

  it('names each machine\'s popped-out window after the machine and the lab', async () => {
    const wrapper = mountWorkspace({ labTitle: 'Two networks' })
    await wrapper.setProps({ stepMachine: 'web' })
    expect(wrapper.getComponent(PanelStub).props('windowLabel')).toBe('web · Two networks')
  })

  // A visitor has no account: nothing on any console may need one.
  it('keeps what needs an account off every machine\'s console when the page\'s is bare', async () => {
    const wrapper = mountWorkspace({ bareConsole: true })
    await wrapper.setProps({ stepMachine: 'web' })
    const panel = wrapper.getComponent(PanelStub)
    expect(panel.props('canPopOut')).toBe(false)
    expect(panel.props('showSessionLine')).toBe(false)
    expect(panel.props('showHistory')).toBe(false)
  })

  it('names a machine\'s popped-out window after the machine before the lab\'s title is known', async () => {
    const wrapper = mountWorkspace()
    await wrapper.setProps({ stepMachine: 'web' })
    expect(wrapper.getComponent(PanelStub).props('windowLabel')).toBe('web')
  })

  // Being prepared, paused or to rebuild: it is the whole lab, not its first machine.
  it('shows what covers the lab under every tab, then the open tab\'s own console', async () => {
    const wrapper = mountWorkspace({ covered: true })
    await wrapper.get('#tab-machine-web').trigger('click')
    expect(wrapper.get('[data-testid="page-console"]').isVisible()).toBe(true)
    expect(wrapper.get('[data-testid="console-term-web"]').isVisible()).toBe(false)

    await wrapper.setProps({ covered: false })
    expect(wrapper.get('[data-testid="page-console"]').isVisible()).toBe(false)
    expect(wrapper.get('[data-testid="console-term-web"]').isVisible()).toBe(true)
  })

  it('lands on the step\'s machine when a step starts, and marks it on the drawing', async () => {
    const wrapper = mountWorkspace()
    await showDrawing(wrapper)
    await wrapper.setProps({ stepMachine: 'web' })
    expect(wrapper.get('[data-testid="console-term-web"]').isVisible()).toBe(true)
    const nodes = wrapper.findComponent(CanvasStub).props('nodes')
    expect(nodes.find((n: any) => n.data.name === 'web').data.highlighted).toBe(true)
  })

  it('cuts a cable the learner clicks, then plugs it back', async () => {
    setLabPort.mockResolvedValue(undefined)
    const wrapper = mountWorkspace()
    await showDrawing(wrapper)
    const canvas = wrapper.findComponent(CanvasStub)

    canvas.vm.$emit('select', { type: 'cable', id: 'web:eth0' })
    await flushPromises()
    expect(setLabPort).toHaveBeenLastCalledWith('run-1', 'web', 'eth0', false)
    expect(canvas.props('edges')[0].class).toBe('is-cut')

    canvas.vm.$emit('select', { type: 'cable', id: 'web:eth0' })
    await flushPromises()
    expect(setLabPort).toHaveBeenLastCalledWith('run-1', 'web', 'eth0', true)
    expect(canvas.props('edges')[0].class).toBe('')
  })

  it('says why a cable could not change, and keeps it as it was', async () => {
    setLabPort.mockRejectedValueOnce({ response: { status: 409 } })
    const wrapper = mountWorkspace()
    await showDrawing(wrapper)
    wrapper.findComponent(CanvasStub).vm.$emit('select', { type: 'cable', id: 'web:eth0' })
    await flushPromises()
    expect(wrapper.get('[data-testid="lab-run-status"]').text()).toContain('Your run is not running')
    expect(wrapper.findComponent(CanvasStub).props('edges')[0].class).toBe('')
  })

  it('leaves cables alone when the lab does not allow rewiring', async () => {
    const wrapper = mountWorkspace({ lab: { ...lab, allow_rewiring: false } })
    await showDrawing(wrapper)
    wrapper.findComponent(CanvasStub).vm.$emit('select', { type: 'cable', id: 'web:eth0' })
    await flushPromises()
    expect(setLabPort).not.toHaveBeenCalled()
  })
  it('leaves cables alone when the run\'s runtime cannot rewire', async () => {
    const wrapper = mountWorkspace({ capabilities: { ...SERVER_CAPABILITIES, rewiring: false } })
    expect(wrapper.find('[data-testid="lab-equipment-cable"]').exists()).toBe(false)
    await showDrawing(wrapper)
    wrapper.findComponent(CanvasStub).vm.$emit('select', { type: 'cable', id: 'web:eth0' })
    await flushPromises()
    expect(setLabPort).not.toHaveBeenCalled()
  })

  it('opens another machine\'s console on the route ocf-core gives it, with history when the runtime keeps one', async () => {
    const machines = lab.machines.map(m => m.name === 'web' ? { ...m, console: { kind: 'in_page' as const } } : m)
    const wrapper = mountWorkspace({ lab: { ...lab, machines }, capabilities: { ...SERVER_CAPABILITIES, command_history: false } })
    await wrapper.findAll('.labinux-lab-run-terminals [role="tab"]')[1].trigger('click')
    const web = wrapper.get('[data-testid="console-term-web"]')
    expect(web.attributes('data-console')).toBe('in_page')
    expect(web.attributes('data-history')).toBe('false')
  })

  it('shows as a desktop the machine whose console is one, and keeps it mounted while another tab is open', async () => {
    const machines = [...lab.machines.map(m => ({ ...m, console: { kind: 'in_page' as const } })),
      { name: 'bureau', order: 2, kind: 'client', x: 0, y: 0, terminal_session_id: 'term-bureau', console: { kind: 'in_page_desktop' as const } }]
    const wrapper = mountWorkspace({ lab: { ...lab, machines } })
    const tabs = wrapper.findAll('.labinux-lab-run-terminals [role="tab"]')
    await wrapper.get('button[title="Open the desktop of bureau"]').trigger('click')
    await tabs[1].trigger('click')
    expect(wrapper.get('[data-testid="console-term-bureau"]').attributes('data-desktop')).toBe('true')
    expect(wrapper.get('[data-testid="console-term-bureau"]').isVisible()).toBe(false)
    expect(wrapper.get('[data-testid="console-term-web"]').attributes('data-desktop')).toBe('false')
  })

  it('opens another machine\'s console through ocf-core when the run names no route', async () => {
    const wrapper = mountWorkspace()
    await wrapper.findAll('.labinux-lab-run-terminals [role="tab"]')[1].trigger('click')
    const web = wrapper.get('[data-testid="console-term-web"]')
    expect(web.attributes('data-console')).toBe('proxied')
    expect(web.attributes('data-history')).toBe('true')
  })

  it('says under the equipment list how to cut a cable, when the lab allows it, and that machines open otherwise', () => {
    expect(mountWorkspace().get('[data-testid="lab-equipment-hint"]').text()).toBe('Click a cable to cut it or plug it back in. A cut cable shows dashed.')
    const readOnly = mountWorkspace({ capabilities: { ...SERVER_CAPABILITIES, rewiring: false } })
    expect(readOnly.get('[data-testid="lab-equipment-hint"]').text()).toBe('Click a machine to open its terminal.')
  })

  it('cuts and plugs back a cable from its switch\'s row, so none needs pointing at on the drawing', async () => {
    setLabPort.mockResolvedValue(undefined)
    const wrapper = mountWorkspace()
    const button = wrapper.get('[data-testid="lab-equipment-cable"]')
    expect(button.attributes('title')).toBe('web eth0')
    expect(button.attributes('aria-pressed')).toBe('false')

    await button.trigger('click')
    await flushPromises()

    expect(setLabPort).toHaveBeenCalledWith('run-1', 'web', 'eth0', false)
    expect(wrapper.get('[data-testid="lab-equipment-cable"]').attributes('aria-pressed')).toBe('true')
  })

  it('greys the cable buttons on a server too old to cut a cable, and says why without asking it', async () => {
    const wrapper = mountWorkspace({ lab: { ...lab, rewiring_supported: false } })
    const button = wrapper.get('[data-testid="lab-equipment-cable"]')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('title')).toBe('Cutting a cable needs Incus 6.21 or later on this server')

    await button.trigger('click')
    await flushPromises()
    expect(setLabPort).not.toHaveBeenCalled()
    expect(wrapper.get('[data-testid="lab-run-status"]').text()).toBe('Cutting a cable needs Incus 6.21 or later on this server')
    await showDrawing(wrapper)
    expect(wrapper.getComponent(CanvasStub).props('hint')).toBe('Cutting a cable needs Incus 6.21 or later on this server')
  })
  it('names the server\'s refusal of a cut it cannot make', async () => {
    setLabPort.mockRejectedValueOnce({ response: { status: 409, data: { reason: 'cable_cut_unsupported' } } })
    const wrapper = mountWorkspace()
    await wrapper.get('[data-testid="lab-equipment-cable"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="lab-run-status"]').text()).toBe('Cutting a cable needs Incus 6.21 or later on this server')
  })
  it('lists no cable buttons when the lab does not allow rewiring', () => {
    const wrapper = mountWorkspace({ lab: { ...lab, allow_rewiring: false } })
    expect(wrapper.find('[data-testid="lab-equipment-cable"]').exists()).toBe(false)
  })
  it('cuts the internet cable from the list and the drawing, as any other', async () => {
    setLabPort.mockResolvedValue(undefined)
    const wrapper = mountWorkspace({ lab: withInternet })
    const button = () => wrapper.get('[data-testid="lab-equipment-cable"][title="router eth1"]')
    await button().trigger('click')
    await flushPromises()
    expect(setLabPort).toHaveBeenLastCalledWith('run-1', 'router', 'eth1', false)
    expect(button().attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-testid="lab-run-status"]').text()).toBe('Cable router eth1 cut.')

    await showDrawing(wrapper)
    wrapper.getComponent(CanvasStub).vm.$emit('select', { type: 'cable', id: 'router:eth1' })
    await flushPromises()
    expect(setLabPort).toHaveBeenLastCalledWith('run-1', 'router', 'eth1', true)
  })
  it('marks the internet in the list with the drawing\'s globe, not a switch', () => {
    const icons = mountWorkspace({ lab: withInternet }).findAll('[data-testid="lab-equipment-switch"] .labinux-equipment-icon')
    expect(icons.map(i => i.classes().find(c => c === 'lucide-globe' || c === 'lucide-network'))).toEqual(['lucide-network', 'lucide-globe'])
  })
  it('says why the internet cable cannot be plugged back in, and leaves it cut', async () => {
    const cables = withInternet.cables.map(c => c.switch === 'wan' ? { ...c, connected: false } : c)
    const wrapper = mountWorkspace({ lab: { ...withInternet, cables } })
    setLabPort.mockRejectedValueOnce({ response: { status: 403, data: { reason: 'internet_cut' } } })
    const button = wrapper.get('[data-testid="lab-equipment-cable"][title="router eth1"]')
    await button.trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="lab-run-status"]').text())
      .toBe('This cable cannot be plugged back in: your trainer cut the Internet, or your plan does not include it.')
    expect(button.attributes('aria-pressed')).toBe('true')
  })
  it('pastes a command into the open tab\'s console, and leaves the main machine\'s to the page', async () => {
    const wrapper = mountWorkspace()
    const workspace = wrapper.vm as unknown as { pasteText(text: string): boolean }
    expect(workspace.pasteText('hostname')).toBe(false)
    expect(pasted).toEqual([])

    await wrapper.setProps({ stepMachine: 'web' })
    expect(workspace.pasteText('hostname')).toBe(true)
    expect(pasted).toEqual([{ terminal: 'term-web', text: 'hostname' }])
  })
  it('draws the network for a run: no minimap, fitted to its column', async () => {
    const wrapper = mountWorkspace()
    await showDrawing(wrapper)
    expect(wrapper.getComponent(CanvasStub).props('forRun')).toBe(true)
  })

  it('folds the drawing away for wider terminals, and brings it back', async () => {
    const wrapper = mountWorkspace()
    await showDrawing(wrapper)
    const fold = wrapper.get('[data-testid="lab-run-map-fold"]')
    expect(fold.attributes('aria-expanded')).toBe('true')
    // On the tabs' line: a line of its own would cost the column its height.
    expect(fold.element.parentElement!.querySelector('[role="tablist"]')).not.toBeNull()

    await fold.trigger('click')
    expect(wrapper.get('[data-testid="lab-run-map-fold"]').attributes('aria-expanded')).toBe('false')
    expect(wrapper.findComponent(CanvasStub).exists()).toBe(false)
    expect(wrapper.find('.labinux-panel-resize-handle').exists()).toBe(false)

    await wrapper.get('[data-testid="lab-run-map-fold"]').trigger('click')
    expect(wrapper.findComponent(CanvasStub).exists()).toBe(true)
  })
  it('sizes the map by dragging its right edge, and keeps that width for the next run', async () => {
    localStorage.removeItem('lab-map-width')
    const wrapper = mountWorkspace()
    const map = () => wrapper.get('.labinux-lab-map').attributes('style')
    const start = parseInt(/width: (\d+)px/.exec(map() ?? '')![1])

    await wrapper.get('.labinux-panel-resize-handle').trigger('mousedown', { clientX: 300 })
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 340 }))
    document.dispatchEvent(new MouseEvent('mouseup'))
    await flushPromises()

    expect(map()).toContain(`width: ${start + 40}px`)
    expect(localStorage.getItem('lab-map-width')).toBe(String(start + 40))
  })

  it('drags the map from the width it shows, when the page gives it less than it asked for', async () => {
    localStorage.setItem('lab-map-width', '400')
    const wrapper = mountWorkspace()
    const map = wrapper.get('.labinux-lab-map').element as HTMLElement
    vi.spyOn(map, 'offsetWidth', 'get').mockReturnValue(300)
    await wrapper.get('.labinux-lab-map-column .labinux-panel-resize-handle').trigger('mousedown', { clientX: 300 })
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 320 }))
    await flushPromises()
    expect(map.style.width).toBe('320px')
    document.dispatchEvent(new MouseEvent('mouseup'))
  })

  it('gives the drawing its own wider column, and the list back its width', async () => {
    localStorage.removeItem('lab-map-width')
    localStorage.removeItem('lab-map-drawing-width')
    const wrapper = mountWorkspace()
    const width = () => parseInt(/width: (\d+)px/.exec(wrapper.get('.labinux-lab-map').attributes('style') ?? '')![1])
    const list = width()

    await showDrawing(wrapper)
    expect(width()).toBe(Math.round(window.innerWidth / 2))

    await wrapper.get('.labinux-panel-resize-handle').trigger('mousedown', { clientX: 500 })
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 450 }))
    document.dispatchEvent(new MouseEvent('mouseup'))
    await flushPromises()
    expect(localStorage.getItem('lab-map-drawing-width')).toBe(String(width()))
    expect(localStorage.getItem('lab-map-width')).toBeNull()

    await wrapper.get('#tab-map-list').trigger('click')
    expect(width()).toBe(list)
  })
  it('shows a cable cut before the page opened as cut, from the run\'s own state', async () => {
    setLabPort.mockResolvedValue(undefined)
    const wrapper = mountWorkspace({ lab: { ...lab, cables: [{ machine: 'web', port: 'eth0', switch: 'lan', connected: false }] } })
    const button = wrapper.get('[data-testid="lab-equipment-cable"]')
    expect(button.attributes('aria-pressed')).toBe('true')

    await button.trigger('click')
    await flushPromises()
    expect(setLabPort).toHaveBeenCalledWith('run-1', 'web', 'eth0', true)
  })

  it('tells how to cut a cable, without hedging on what the drawing shows', async () => {
    const wrapper = mountWorkspace()
    await showDrawing(wrapper)
    expect(wrapper.getComponent(CanvasStub).props('hint')).toBe('Click a cable to cut it or plug it back in. A cut cable shows dashed.')
  })
  it('lists the lab\'s equipment beside the drawing, each machine\'s terminal one click away', async () => {
    const wrapper = mountWorkspace()
    const rows = wrapper.findAll('[data-testid="lab-equipment-machine"]')
    expect(rows.map(r => r.find('.labinux-equipment-name').text())).toEqual(['router', 'web'])

    await wrapper.get('[data-testid="lab-equipment-open-web"]').trigger('click')
    expect(wrapper.get('#tab-machine-web').attributes('aria-selected')).toBe('true')
    expect(wrapper.get('[data-testid="lab-equipment-open-web"]').attributes('aria-pressed')).toBe('true')
  })
  it('shows the equipment first, and the drawing as its second view', async () => {
    const wrapper = mountWorkspace()
    expect(wrapper.find('[data-testid="lab-equipment"]').exists()).toBe(true)
    expect(wrapper.findComponent(CanvasStub).exists()).toBe(false)
    await showDrawing(wrapper)
    expect(wrapper.findComponent(CanvasStub).exists()).toBe(true)
    expect(wrapper.find('[data-testid="lab-equipment"]').exists()).toBe(false)
  })
  it('starts with the map folded to a rail on a screen narrower than 1500 px, for a wide terminal', () => {
    const width = window.innerWidth
    try {
      window.innerWidth = 1366
      expect(mountWorkspace().get('[data-testid="lab-run-map-fold"]').attributes('aria-expanded')).toBe('false')
      window.innerWidth = 1920
      expect(mountWorkspace().get('[data-testid="lab-run-map-fold"]').attributes('aria-expanded')).toBe('true')
    } finally {
      window.innerWidth = width
    }
  })
  it('names each machine\'s tab in its colour with a status dot, the open console\'s tools in the same bar', async () => {
    const wrapper = mountWorkspace({ lab: { ...lab, cables: [{ machine: 'web', port: 'eth0', switch: 'lan', connected: false }] } })
    const tabs = wrapper.findAll('.labinux-lab-run-terminals [role="tab"]')
    expect(tabs[0].attributes('style')).toContain('--tab-color')
    expect(tabs.map(t => t.find('.tab-strip__dot').classes().find(c => c.startsWith('is-')))).toEqual(['is-on', 'is-cut'])
    const tools = wrapper.findAll('.labinux-lab-run-bar .labinux-lab-run-tools')
    expect(tools.map(d => [d.attributes('id'), d.isVisible()])).toEqual([['lab-tools-term-router', true], ['lab-tools-term-web', false]])
  })
})
