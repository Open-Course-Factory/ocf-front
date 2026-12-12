/**
 * The lab editor's workspace: what it lets the author do, given their plan and
 * the lab. The canvas is stubbed: its events are the author's gestures here.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises, RouterLinkStub, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed, defineComponent, h, ref } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const machines = [{ id: 'm0', scenario_id: 'lab-1', name: 'router', machine_template_id: 't-router', order: 0, x: 0, y: 0 }]
const switches = [{ id: 's1', scenario_id: 'lab-1', name: 'lan', kind: 'lab', x: 0, y: 200 }]
const cables = [{ id: 'c1', scenario_id: 'lab-1', machine_id: 'm0', port: 'eth1', switch_id: 's1', vlan: 10, tagged_vlans: [] }]
const templates = [{ id: 't-router', name: 'frr', title: 'Router', kind: 'router', organization_id: 'org-1', instance_type: 'S', ports: [{ name: 'eth0' }, { name: 'eth1' }] }]

function network(url: string) {
  if (url.startsWith('/scenario-machines')) return Promise.resolve({ data: { data: machines } })
  if (url.startsWith('/scenario-switches')) return Promise.resolve({ data: { data: switches } })
  if (url.startsWith('/scenario-cables')) return Promise.resolve({ data: { data: cables } })
  if (url.startsWith('/machine-templates')) return Promise.resolve({ data: { data: templates, totalPages: 1 } })
  return Promise.resolve({ data: {} })
}
const get = vi.fn(network)
const post = vi.fn()
const patch = vi.fn()
vi.mock('axios', () => ({
  default: {
    get: (url: string) => get(url),
    post: (...a: unknown[]) => post(...a),
    patch: (...a: unknown[]) => patch(...a),
    delete: vi.fn(),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
const confirm = vi.fn()
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showConfirm: (...a: unknown[]) => confirm(...a), showError: vi.fn(), showSuccess: vi.fn() })
}))
const multiMachineLabs = ref(true)
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: (name: string) => computed(() => name !== 'multi_machine_labs' || multiMachineLabs.value) })
}))
vi.mock('../../src/composables/useScenarioEditorAccess', () => ({
  useScenarioEditorAccess: () => ({ canAccessScenarioEditor: computed(() => true) })
}))

import LabEditorWorkspace from '../../src/components/LabNetwork/LabEditorWorkspace.vue'

const CanvasStub = defineComponent({
  name: 'LabNetworkCanvas',
  props: ['nodes', 'edges', 'readonly', 'pickedCable'],
  emits: ['cable', 'move', 'plug', 'select'],
  setup: () => () => h('div')
})

async function mountTab(canEdit = true, allowRewiring = false, machine = 'incus', extra: Record<string, unknown> = {}) {
  const wrapper = mount(LabEditorWorkspace, {
    props: { scenarioId: 'lab-1', labOrganizationId: 'org-1', canEdit, allowRewiring, machine, ...extra },
    slots: { default: '<div data-testid="steps-view">steps</div>' },
    global: { plugins: [createTestI18n()], stubs: { LabNetworkCanvas: CanvasStub, RouterLink: RouterLinkStub } }
  })
  await flushPromises()
  // A lab of one machine opens with its equipment folded away: unfold it.
  const fold = wrapper.get('[data-testid="lab-run-map-fold"]')
  if (fold.attributes('aria-expanded') === 'false') await fold.trigger('click')
  return wrapper
}

/** The equipment's second view, the drawing. */
async function showDrawing(wrapper: VueWrapper) {
  await wrapper.get('#tab-map-drawing').trigger('click')
  return wrapper.getComponent(CanvasStub)
}

describe('LabEditorWorkspace', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    get.mockImplementation(network)
    multiMachineLabs.value = true
  })

  it('draws the lab\'s machines with their template\'s ports, and its switches', async () => {
    const canvas = await showDrawing(await mountTab())
    expect(canvas.props('nodes').map((n: any) => n.data.name)).toEqual(['router', 'lan'])
    expect(canvas.props('nodes')[0].data).toMatchObject({ kind: 'router', main: true, ends: [{ id: 'eth0', side: 'left' }, { id: 'eth1', side: 'bottom' }] })
    expect(canvas.props('readonly')).toBe(false)
  })

  it('shows the network read only, and says why, when the platform allows one machine per lab', async () => {
    multiMachineLabs.value = false
    const wrapper = await mountTab()
    expect((await showDrawing(wrapper)).props('readonly')).toBe(true)
    expect(wrapper.find('[data-testid="lab-add-machines"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="lab-network-status"]').text()).toContain('This platform allows one machine per lab')
  })

  // ocf-core's answer to a lab a browser could not hold (LocalLabRunProblem).
  const overBrowserLimits = { response: { status: 400, data: { error: { code: 'ENT004', details: { field: 'machine', reason_key: 'browser_limits', limits: { machines: 4, switches: 8, cables_per_machine: 4 } } } } } }

  it.each(['local', 'by_account'])('lets the author build the network of a lab that runs in the learner\'s browser (%s)', async machine => {
    post.mockResolvedValueOnce({ data: { id: 's2', scenario_id: 'lab-1', name: 'lan-2', kind: 'lab', x: 0, y: 0 } })
    const wrapper = await mountTab(true, false, machine)
    expect((await showDrawing(wrapper)).props('readonly')).toBe(false)
    expect(wrapper.get('[data-testid="lab-network-status"]').text()).toBe('')
    expect(wrapper.find('[data-testid="lab-add-machines"]').exists()).toBe(false)
    await wrapper.get('#tab-map-list').trigger('click')
    expect(wrapper.find('[data-testid="lab-add-machines"]').exists()).toBe(true)
    await wrapper.get('[data-testid="lab-add-switch"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('lan-2')
  })

  it('says how large a network the browser holds when ocf-core refuses one more part', async () => {
    post.mockRejectedValueOnce(overBrowserLimits)
    const wrapper = await mountTab(true, false, 'local')
    await wrapper.get('[data-testid="lab-add-switch"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="lab-network-status"]').text())
      .toBe('In the browser, a lab has at most 4 machines, 8 switches and 4 cables per machine. For a larger network, choose a container in the lab settings.')
  })

  it('promises no number of machines a browser may not hold', async () => {
    const wrapper = await mountTab(true, false, 'local')
    await wrapper.get('[data-testid="lab-add-machines"]').trigger('click')
    expect(wrapper.find('[data-testid="add-machines-slots"]').exists()).toBe(false)
  })

  it('cables the port the author drags onto a switch, and says when the port has a cable', async () => {
    post.mockRejectedValueOnce({ response: { status: 409, data: { error: { code: 'conflict', message: 'taken' } } } })
    const wrapper = await mountTab()

    ;(await showDrawing(wrapper)).vm.$emit('cable', 'm0', 'eth1', 's1')
    await flushPromises()

    expect(post).toHaveBeenCalledWith('/scenario-cables', expect.objectContaining({ machine_id: 'm0', port: 'eth1', switch_id: 's1' }))
    expect(wrapper.get('[data-testid="lab-network-status"]').text()).toContain('This port already has a cable')
  })

  it('moves the end of a cable the author drops on another side, and puts it back, saying why, when ocf-core refuses', async () => {
    patch.mockResolvedValueOnce({ status: 204 })
    const wrapper = await mountTab()
    const canvas = await showDrawing(wrapper)
    const endOnSwitch = () => canvas.props('nodes')[1].data.ends[0].side

    canvas.vm.$emit('plug', { cable: 'c1', end: 'switch', device: 's1', side: 'left' })
    await flushPromises()
    expect(patch.mock.calls).toEqual([['/scenario-cables/c1', { switch_side: 'left' }]])
    expect(endOnSwitch()).toBe('left')

    patch.mockRejectedValueOnce({ response: { status: 409 } })
    canvas.vm.$emit('plug', { cable: 'c1', end: 'switch', device: 's1', side: 'right' })
    await flushPromises()
    expect(endOnSwitch()).toBe('left')
    expect(wrapper.get('[data-testid="lab-network-status"]').text()).toContain('This port already has a cable')
  })

  it('saves the side chosen in the cable\'s panel as a drop on the drawing is', async () => {
    patch.mockResolvedValueOnce({ status: 204 })
    const wrapper = await mountTab()
    const canvas = await showDrawing(wrapper)
    canvas.vm.$emit('select', { type: 'cable', id: 'c1' })
    await flushPromises()
    await wrapper.get('[data-testid="lab-cable-side-switch"]').setValue('right')
    await flushPromises()
    expect(patch.mock.calls).toEqual([['/scenario-cables/c1', { switch_side: 'right' }]])
    expect(canvas.props('nodes')[1].data.ends[0].side).toBe('right')
  })

  it('offers the ends of the cable the author picked to be moved', async () => {
    const wrapper = await mountTab()
    const canvas = await showDrawing(wrapper)
    canvas.vm.$emit('select', { type: 'cable', id: 'c1' })
    await flushPromises()
    expect(canvas.props('pickedCable')).toBe('c1')
  })

  it('gives a machine the colour its author picks, on its tab, in the list and on the drawing', async () => {
    patch.mockResolvedValueOnce({ status: 204 })
    const wrapper = await mountTab()
    await wrapper.get('[data-testid="lab-part-colour"] input[value="coral"]').setValue()
    await flushPromises()
    expect(patch.mock.calls).toEqual([['/scenario-machines/m0', { color: 'coral' }]])
    expect(wrapper.get('#tab-machine-m0').attributes('style')).toContain('--tab-color: var(--color-accent-coral)')
    expect(wrapper.get('[data-testid="lab-equipment-machine"]').attributes('style')).toContain('--machine-color: var(--color-accent-coral)')
    expect((await showDrawing(wrapper)).props('nodes')[0].data.color).toBe('var(--color-accent-coral)')
  })

  it('adds the Internet node once', async () => {
    post.mockResolvedValueOnce({ data: { id: 's2', scenario_id: 'lab-1', name: 'internet', kind: 'internet', x: 0, y: 0 } })
    const wrapper = await mountTab()

    await wrapper.get('[data-testid="lab-add-internet"]').trigger('click')
    await flushPromises()

    expect(post).toHaveBeenCalledWith('/scenario-switches', expect.objectContaining({ kind: 'internet', name: 'internet' }))
    expect(wrapper.find('[data-testid="lab-add-internet"]').exists()).toBe(false)
  })

  it('names a new lab switch after the ones the lab has', async () => {
    post.mockResolvedValueOnce({ data: { id: 's3', scenario_id: 'lab-1', name: 'lan-2', kind: 'lab', x: 0, y: 0 } })
    const wrapper = await mountTab()
    await wrapper.get('[data-testid="lab-add-switch"]').trigger('click')
    expect(post).toHaveBeenCalledWith('/scenario-switches', expect.objectContaining({ kind: 'lab', name: 'lan-2' }))
  })

  it('asks before deleting a switch, naming the cables that go with it, and keeps it on a no', async () => {
    confirm.mockResolvedValueOnce(false)
    const wrapper = await mountTab()
    ;(await showDrawing(wrapper)).vm.$emit('select', { type: 'switch', id: 's1' })
    await flushPromises()
    await wrapper.get('[data-testid="lab-part-delete"]').trigger('click')
    await flushPromises()
    expect(confirm.mock.calls[0][0]).toBe('You are about to delete the switch lan, with its cables: router eth1 · VLAN 10. This cannot be undone.')
    expect(wrapper.find('[data-testid="lab-panel-switch"]').exists()).toBe(true)
    expect((await showDrawing(wrapper)).props('nodes').map((n: any) => n.data.name)).toEqual(['router', 'lan'])
  })

  it('deletes a cable once the author says yes, naming both its ends', async () => {
    confirm.mockResolvedValueOnce(true)
    const wrapper = await mountTab()
    ;(await showDrawing(wrapper)).vm.$emit('select', { type: 'cable', id: 'c1' })
    await flushPromises()
    await wrapper.get('[data-testid="lab-cable-delete"]').trigger('click')
    await flushPromises()
    expect(confirm.mock.calls[0][0]).toBe('You are about to delete the cable router eth1 → lan. This cannot be undone.')
    expect(wrapper.find('[data-testid="lab-panel-cable"]').exists()).toBe(false)
    expect((await showDrawing(wrapper)).props('edges')).toEqual([])
  })

  it('cables a free port to a switch from two lists, without the drawing', async () => {
    post.mockResolvedValueOnce({ data: { id: 'c2', scenario_id: 'lab-1', machine_id: 'm0', port: 'eth0', switch_id: 's1', vlan: 0, tagged_vlans: [] } })
    const wrapper = await mountTab()
    ;(await showDrawing(wrapper)).vm.$emit('select', { type: 'switch', id: 's1' })
    await flushPromises()
    const form = wrapper.get('[data-testid="lab-add-cable"]')
    // A group a screen reader names: its two lists belong to "Add a cable".
    expect([form.element.tagName, form.get('legend').text()]).toEqual(['FIELDSET', 'Add a cable'])
    expect(form.findAll('[data-testid="lab-add-cable-port"] option').map(o => o.text())).toEqual(['router eth0'])
    expect(form.findAll('[data-testid="lab-add-cable-switch"] option').map(o => o.text())).toEqual(['lan'])
    await form.get('[data-testid="lab-add-cable-submit"]').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('[data-testid="lab-part-cable"]').map(c => c.text())).toEqual(['router eth1 · VLAN 10', 'router eth0'])
  })

  it('opens the panel of the machine the author picks', async () => {
    const wrapper = await mountTab()
    ;(await showDrawing(wrapper)).vm.$emit('select', { type: 'machine', id: 'm0' })
    await flushPromises()
    expect(wrapper.find('[data-testid="lab-panel-machine"]').exists()).toBe(true)
  })
  it('opens a cable from its machine\'s panel, where the drawing may hide it', async () => {
    const wrapper = await mountTab()
    ;(await showDrawing(wrapper)).vm.$emit('select', { type: 'machine', id: 'm0' })
    await flushPromises()

    const cable = wrapper.get('[data-testid="lab-part-cable"]')
    expect(cable.text()).toBe('eth1 → lan · VLAN 10')
    await cable.trigger('click')

    expect(wrapper.get('[data-testid="lab-panel-cable"]').text()).toContain('router eth1 → lan')
  })

  it('lists a switch\'s cables by machine and port', async () => {
    const wrapper = await mountTab()
    ;(await showDrawing(wrapper)).vm.$emit('select', { type: 'switch', id: 's1' })
    await flushPromises()
    expect(wrapper.get('[data-testid="lab-part-cable"]').text()).toBe('router eth1 · VLAN 10')
  })
  it('offers to replace a new lab\'s untouched default machine when adding machines', async () => {
    const fresh = { ...machines[0], name: 'main', machine_template_id: 't-own' }
    const own = { id: 't-own', name: 'lab', title: 'Lab', kind: 'server', organization_id: 'org-1', lab_owned: true, setup_script: '', ports: [] }
    get.mockImplementation((url: string) => {
      if (url.startsWith('/scenario-machines')) return Promise.resolve({ data: { data: [fresh] } })
      if (url.startsWith('/scenario-switches') || url.startsWith('/scenario-cables')) return Promise.resolve({ data: { data: [] } })
      if (url.startsWith('/machine-templates')) return Promise.resolve({ data: { data: [...templates, own], totalPages: 1 } })
      return Promise.resolve({ data: {} })
    })
    const wrapper = await mountTab()
    await wrapper.get('[data-testid="lab-add-machines"]').trigger('click')
    expect(wrapper.find('[data-testid="add-machines-replace"]').exists()).toBe(true)
  })

  it('keeps a configured main machine out of the replace offer', async () => {
    const wrapper = await mountTab()
    await wrapper.get('[data-testid="lab-add-machines"]').trigger('click')
    expect(wrapper.find('[data-testid="add-machines-replace"]').exists()).toBe(false)
  })
  it('shows what the lab already costs beside the slots left', async () => {
    const wrapper = await mountTab()
    await wrapper.get('[data-testid="lab-add-machines"]').trigger('click')
    expect(wrapper.get('[data-testid="add-machines-total"]').text()).toBe('This lab has 1 machine: 1 S')
  })
  it('says whether learners may cut cables, and where that is decided', async () => {
    expect((await mountTab(true, false)).get('[data-testid="lab-network-rewiring"]').text())
      .toContain('turn on "Let learners cut and reconnect cables" in the lab settings')
    expect((await mountTab(true, true)).get('[data-testid="lab-network-rewiring"]').text())
      .toBe('Learners can cut and reconnect cables in this lab.')
  })
  it('lays out a drawing whose parts overlap, and keeps the new places for the author', async () => {
    patch.mockResolvedValue({ data: {} })
    const stacked = [
      { ...machines[0], x: 0, y: 0 },
      { id: 'm1', scenario_id: 'lab-1', name: 'web', machine_template_id: 't-router', order: 1, x: 0, y: 0 }
    ]
    get.mockImplementation((url: string) => url.startsWith('/scenario-machines')
      ? Promise.resolve({ data: { data: stacked } })
      : url.startsWith('/scenario-switches') ? Promise.resolve({ data: { data: [{ ...switches[0], y: 0 }] } }) : network(url))
    const wrapper = await mountTab()
    await flushPromises()

    const positions = (await showDrawing(wrapper)).props('nodes').map((n: any) => n.position)
    expect(new Set(positions.map((p: any) => `${p.x},${p.y}`)).size).toBe(3)
    expect(patch.mock.calls.map(([url]) => url).sort()).toEqual(['/scenario-machines/m0', '/scenario-machines/m1', '/scenario-switches/s1'])
  })
  it('lists the lab\'s machines first, with their template, distribution and size, each one set up from its row', async () => {
    templates[0] = { ...templates[0], compatible_instance_types: [{ instance_type: 'debian' }] } as any
    const wrapper = await mountTab()
    const row = wrapper.get('[data-testid="lab-equipment-machine"]')
    expect(row.text()).toContain('router')
    expect(row.text()).toContain('Router · debian · S')

    await wrapper.get('[data-testid="lab-equipment-edit-router"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="lab-panel-machine"]').exists()).toBe(true)
  })
  it('lays out only on load: a part the author drops on another stays where it was dropped', async () => {
    patch.mockResolvedValue({ data: {} })
    const apart = [{ ...machines[0], x: 400, y: 0 }]
    get.mockImplementation((url: string) => url.startsWith('/scenario-machines')
      ? Promise.resolve({ data: { data: apart } })
      : url.startsWith('/scenario-switches') ? Promise.resolve({ data: { data: [{ ...switches[0], x: 0, y: 0 }] } }) : network(url))
    const wrapper = await mountTab()
    const canvas = await showDrawing(wrapper)

    canvas.vm.$emit('move', 'machine', 'm0', { x: 10, y: 10 })
    await flushPromises()
    expect(patch.mock.calls.map(([url]) => url)).toEqual(['/scenario-machines/m0'])
    expect(canvas.props('nodes')[0].position).toEqual({ x: 10, y: 10 })
  })
  it('leaves out the name of a lab\'s own template, which says nothing new', async () => {
    templates[0] = { ...templates[0], lab_owned: true, title: 'Routing lab (router)' } as any
    const wrapper = await mountTab()
    expect(wrapper.get('[data-testid="lab-equipment-machine"]').text()).not.toContain('Routing lab (router)')
    templates[0] = { ...templates[0], lab_owned: false, title: 'Router' } as any
  })
  it('adds machines, a switch and Internet from the equipment list\'s header, each button named', async () => {
    const wrapper = await mountTab()
    const header = wrapper.get('[data-testid="lab-equipment"] .labinux-equipment-head')
    expect(header.get('[data-testid="lab-add-machines"]').text()).toBe('Add')
    expect(header.get('[data-testid="lab-add-machines"]').attributes('aria-label')).toBe('Add machines')
    expect(header.get('[data-testid="lab-add-switch"]').attributes('aria-label')).toBe('Add switch')
    expect(header.get('[data-testid="lab-add-internet"]').attributes('aria-label')).toBe('Add Internet')
  })
  it('offers to add machines only once the lab and the templates are read, so the dialog starts right', async () => {
    let releaseTemplates: () => void = () => {}
    get.mockImplementation((url: string) => url.startsWith('/machine-templates')
      ? new Promise(resolve => { releaseTemplates = () => resolve({ data: { data: templates, totalPages: 1 } }) })
      : network(url))
    const wrapper = await mountTab()
    expect(wrapper.get('[data-testid="lab-add-machines"]').attributes('disabled')).toBeDefined()

    releaseTemplates()
    await flushPromises()
    expect(wrapper.get('[data-testid="lab-add-machines"]').attributes('disabled')).toBeUndefined()
  })
  it('names the distribution ocf-core reports for a machine\'s template, and none when it reports none', async () => {
    templates[0] = { ...templates[0], lab_owned: true, compatible_instance_types: [], distribution: 'alpine' } as any
    const named = await mountTab()
    expect(named.get('[data-testid="lab-equipment-machine"]').text()).toContain('alpine · S')
    expect((await showDrawing(named)).props('nodes')[0].data.subtitle).toBe('alpine')

    templates[0] = { ...templates[0], distribution: undefined } as any
    const unnamed = await mountTab()
    expect(unnamed.get('[data-testid="lab-equipment-machine"]').text()).not.toContain('alpine')
    templates[0] = { ...templates[0], lab_owned: false } as any
  })
  it('reads only the templates this lab may use: its organization\'s, the public ones and its own', async () => {
    await mountTab()
    const reads = get.mock.calls.map(([url]) => String(url)).filter(url => url.startsWith('/machine-templates'))
    expect(reads.length).toBeGreaterThan(0)
    expect(reads.every(url => url.includes('for_lab=lab-1'))).toBe(true)
  })

  describe('laid out as a run', () => {
    const two = [machines[0], { id: 'm1', scenario_id: 'lab-1', name: 'web', machine_template_id: 't-router', order: 1, x: 300, y: 0 }]
    beforeEach(() => {
      get.mockImplementation((url: string) => url.startsWith('/scenario-machines') ? Promise.resolve({ data: { data: two } }) : network(url))
    })
    const tabNames = (wrapper: VueWrapper) => wrapper.findAll('.labinux-lab-editor-machines [role="tab"]').map(tab => tab.text())
    const openTab = (wrapper: VueWrapper) => wrapper.get('.labinux-lab-editor-machines [aria-selected="true"]').text()

    it('saves what the lab adds to each machine, and keeps what is not saved yet while the author looks elsewhere', async () => {
      const wrapper = await mountTab()
      const script = () => wrapper.get('[data-testid="lab-part-lab-script"]')
      const written = () => (script().element as HTMLTextAreaElement).value
      const dirty = () => wrapper.emitted('update:dirty')?.at(-1)
      await script().setValue('echo router')
      expect(dirty()).toEqual([true])
      await wrapper.get('#tab-machine-m1').trigger('click')
      expect(written()).toBe('')
      await wrapper.get('#tab-machine-m0').trigger('click')
      expect(written()).toBe('echo router')

      patch.mockRejectedValueOnce({ response: { status: 500 } })
      await wrapper.get('[data-testid="lab-part-save-script"]').trigger('click')
      await flushPromises()
      expect(written()).toBe('echo router')
      expect(wrapper.get('[data-testid="lab-network-status"]').text()).toBe('The change could not be saved.')
      expect(dirty()).toEqual([true])

      patch.mockResolvedValueOnce({ data: {} })
      await wrapper.get('[data-testid="lab-part-save-script"]').trigger('click')
      await flushPromises()
      expect(patch).toHaveBeenLastCalledWith('/scenario-machines/m0', { setup_script: 'echo router' })
      expect(written()).toBe('echo router')
      expect(dirty()).toEqual([false])
    })

    it('opens one window tab per machine, the main one first and open on its setup', async () => {
      const wrapper = await mountTab()
      expect(tabNames(wrapper)).toEqual(['router', 'web'])
      expect(openTab(wrapper)).toBe('router')
      expect((wrapper.get('[data-testid="lab-part-name"]').element as HTMLInputElement).value).toBe('router')
      expect(wrapper.get('[data-testid="steps-view"]').isVisible()).toBe(true)
    })

    it('opens a machine\'s tab from its row in the list, and from the drawing', async () => {
      const wrapper = await mountTab()
      await wrapper.get('[data-testid="lab-equipment-edit-web"]').trigger('click')
      expect(openTab(wrapper)).toBe('web')

      ;(await showDrawing(wrapper)).vm.$emit('select', { type: 'machine', id: 'm0' })
      await flushPromises()
      expect(openTab(wrapper)).toBe('router')
    })

    it('opens the selected step\'s machine, and the main one for a step that names none', async () => {
      const wrapper = await mountTab(true, false, false, { stepKey: 'a', stepMachine: 'web' })
      expect(openTab(wrapper)).toBe('web')

      await wrapper.setProps({ stepKey: 'b', stepMachine: '' })
      expect(openTab(wrapper)).toBe('router')
    })

    it('opens the step\'s machine again when the author picks another step on it', async () => {
      const wrapper = await mountTab(true, false, false, { stepKey: 'a', stepMachine: 'web' })
      await wrapper.get('#tab-machine-m0').trigger('click')

      await wrapper.setProps({ stepKey: 'b' })
      expect(openTab(wrapper)).toBe('web')
    })

    it('shows the list beside the tabs for several machines, and folds it away for one', async () => {
      const several = mount(LabEditorWorkspace, {
        props: { scenarioId: 'lab-1', labOrganizationId: 'org-1', canEdit: true, machine: 'incus' },
        global: { plugins: [createTestI18n()], stubs: { LabNetworkCanvas: CanvasStub, RouterLink: RouterLinkStub } }
      })
      await flushPromises()
      expect(several.get('[data-testid="lab-run-map-fold"]').attributes('aria-expanded')).toBe('true')

      get.mockImplementation(network)
      const one = mount(LabEditorWorkspace, {
        props: { scenarioId: 'lab-1', labOrganizationId: 'org-1', canEdit: true, machine: 'incus' },
        global: { plugins: [createTestI18n()], stubs: { LabNetworkCanvas: CanvasStub, RouterLink: RouterLinkStub } }
      })
      await flushPromises()
      expect(one.get('[data-testid="lab-run-map-fold"]').attributes('aria-expanded')).toBe('false')
      expect(one.findAll('.labinux-lab-editor-machines [role="tab"]').map(tab => tab.text())).toEqual(['router'])
    })

    it('gives the page the lab\'s machines, for the steps that name one', async () => {
      const wrapper = await mountTab()
      const sent = wrapper.emitted('machines')!
      expect((sent[sent.length - 1][0] as { name: string }[]).map(m => m.name)).toEqual(['router', 'web'])
    })

    it('shows a switch picked in the list where the machines are set up, and goes back to the machine on close', async () => {
      const wrapper = await mountTab()
      await wrapper.get('[data-testid="lab-equipment-switch"] button').trigger('click')
      expect(wrapper.find('[data-testid="lab-panel-switch"]').exists()).toBe(true)
      expect(wrapper.find('.labinux-lab-editor-machines [aria-selected="true"]').exists()).toBe(false)

      await wrapper.get('[data-testid="lab-panel-switch"] .btn-link').trigger('click')
      expect(openTab(wrapper)).toBe('router')
    })
  })
})
