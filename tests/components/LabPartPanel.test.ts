/**
 * A machine's setup in the lab editor: what its template gives it, read only,
 * and where to change that template.
 */
import { describe, it, expect } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import LabPartPanel from '../../src/components/LabNetwork/LabPartPanel.vue'

const template = {
  id: 't-web', name: 'web', title: 'Web server', kind: 'server', instance_kind: 'container', browser_ready: false,
  instance_type: 's', ports: [{ name: 'eth0' }, { name: 'eth1' }], disks: [], can_manage: true,
  setup_script: 'apt-get install -y nginx'
}

function mountPanel(overrides: Record<string, unknown> = {}) {
  return mount(LabPartPanel, {
    props: {
      kind: 'machine', part: { name: 'web', order: 1, machine_template_id: 't-web' },
      templates: [template], template, readonly: false, ...overrides
    } as any,
    global: { plugins: [createTestI18n()], stubs: { RouterLink: RouterLinkStub } }
  })
}

describe('LabPartPanel', () => {
  it('shows a machine\'s size, ports and setup script from its template, with links to edit or copy the template', () => {
    const wrapper = mountPanel()
    expect(wrapper.get('[data-testid="lab-part-size"]').text()).toBe('S')
    expect(wrapper.get('[data-testid="lab-part-ports"]').text()).toBe('eth0, eth1')
    expect(wrapper.get('[data-testid="lab-part-setup-script"]').text()).toBe('apt-get install -y nginx')
    const links = wrapper.findAllComponents(RouterLinkStub).map(l => l.props('to'))
    expect(links).toEqual(['/machine-templates/t-web', { path: '/machine-templates/new', query: { from: 't-web' } }])
    // Where the author reads the script, they find how to change it.
    expect(wrapper.get('.labinux-lab-panel-script-head').text()).toContain('Edit template')
  })

  it('says a template has no setup script, and offers only the copy of a template the author may not edit', () => {
    const wrapper = mountPanel({ template: { ...template, setup_script: '', can_manage: false } })
    expect(wrapper.get('[data-testid="lab-part-setup-script"]').text()).toBe('This template has no setup script.')
    expect(wrapper.findAllComponents(RouterLinkStub)).toHaveLength(1)
  })

  it('does not move a browser lab\'s machine to a template that cannot run there, and says why', async () => {
    const ready = { ...template, id: 't-ready', title: 'Ready', browser_ready: true }
    const change = (w: ReturnType<typeof mountPanel>) => w.get('[data-testid="lab-part-change-template"]')
    const props = { templates: [template, ready], template: ready, part: { name: 'web', order: 1, machine_template_id: 't-ready' } }
    const wrapper = mountPanel({ ...props, machine: 'local' })
    await wrapper.get('[data-testid="lab-part-template"]').setValue('t-web')
    expect(wrapper.text()).toContain("This template cannot run in the learner's browser")
    expect(change(wrapper).attributes('disabled')).toBeDefined()

    const inContainer = mountPanel({ ...props, machine: 'incus' })
    await inContainer.get('[data-testid="lab-part-template"]').setValue('t-web')
    expect(inContainer.text()).not.toContain("cannot run in the learner's browser")
    expect(change(inContainer).attributes('disabled')).toBeUndefined()
  })

  it('says in ocf-core\'s words why a template cannot run in the browser', async () => {
    const vm = { ...template, id: 't-vm', title: 'VM', browser_ready: true, browser_refusal: 'browser_vm_or_disks' }
    const ready = { ...template, id: 't-ready', title: 'Ready', browser_ready: false, browser_refusal: '' }
    const wrapper = mountPanel({ templates: [vm, ready], template: ready, part: { name: 'web', order: 1, machine_template_id: 't-ready' }, machine: 'local' })
    expect(wrapper.text()).not.toContain('In the browser')
    await wrapper.get('[data-testid="lab-part-template"]').setValue('t-vm')
    expect(wrapper.text()).toContain('In the browser, a machine cannot be a virtual machine or have extra disks.')
  })

  describe('what the lab adds to the machine', () => {
    const field = (w: ReturnType<typeof mountPanel>) => w.find('[data-testid="lab-part-lab-script"]')
    const save = (w: ReturnType<typeof mountPanel>) => w.get('[data-testid="lab-part-save-script"]')

    it('is written under the template\'s script, and saved once changed', async () => {
      const wrapper = mountPanel({ labScript: '' })
      expect(wrapper.text()).toContain('What this lab adds to this machine')
      expect((field(wrapper).element as HTMLTextAreaElement).value).toBe('')
      expect(save(wrapper).attributes('disabled')).toBeDefined()
      await field(wrapper).setValue('echo lab')
      expect(wrapper.emitted('update:labScript')!.at(-1)).toEqual(['echo lab'])
      await wrapper.setProps({ labScript: 'echo lab' } as any)
      await save(wrapper).trigger('click')
      expect(wrapper.emitted('save-script')).toHaveLength(1)
    })

    it('is only read by someone who may not edit the lab, and not shown when there is nothing to read', () => {
      const reader = mountPanel({ readonly: true, labScript: 'echo lab' })
      expect(field(reader).attributes('disabled')).toBeDefined()
      expect(reader.find('[data-testid="lab-part-save-script"]').exists()).toBe(false)
      expect(field(mountPanel({ readonly: true, labScript: '' })).exists()).toBe(false)
    })

    it('is no business of a switch', () => {
      expect(field(mountPanel({ kind: 'switch', part: { name: 'lan', kind: 'lab' }, template: undefined })).exists()).toBe(false)
    })
  })
})
