/**
 * Adding machines to a lab: a template, how many, a hostname numbered when
 * there are several, within the machine slots the plan leaves.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import AddMachinesDialog from '../../src/components/LabNetwork/AddMachinesDialog.vue'

const templates = [
  { id: 't-web', name: 'debian-web', title: 'Web server', hostname: 'web' },
  { id: 't-router', name: 'frr-router', title: 'Router', hostname: '' }
] as any[]

function mountDialog(slots = 3, takenNames: string[] = ['router'], extra: Record<string, unknown> = {}) {
  return mount(AddMachinesDialog, {
    props: { templates, takenNames, slots, ...extra },
    global: {
      plugins: [createTestI18n()],
      stubs: {
        BaseModal: {
          props: ['visible', 'confirmText', 'confirmDisabled'],
          emits: ['confirm', 'close'],
          template: '<div><slot /><button data-test="confirm" :disabled="confirmDisabled" @click="$emit(\'confirm\')">{{ confirmText }}</button></div>'
        }
      }
    }
  })
}

describe('AddMachinesDialog', () => {
  // A count of machines under the plan's "machines per lab", not of CPU or RAM:
  // the sentence says so, so nobody reads it as the quota.
  it('says how many more machines this lab may have, without naming a plan: the platform sets it', () => {
    expect(mountDialog(3).text()).toContain('This lab can have 3 more machines.')
    expect(mountDialog(1).text()).toContain('This lab can have 1 more machine.')
    expect(mountDialog(3).text()).not.toContain('plan')
  })

  it('names one machine after its template\'s hostname, several with numbers', async () => {
    const wrapper = mountDialog()
    expect(wrapper.text()).toContain('web')
    await wrapper.get('[data-testid="add-machines-count"]').setValue(2)
    expect(wrapper.get('[data-testid="add-machines-names"]').text()).toContain('web-1, web-2')
  })

  it('takes the template\'s name when it sets no hostname, and numbers past the lab\'s', async () => {
    const wrapper = mountDialog()
    await wrapper.get('[data-testid="add-machines-template"]').setValue('t-router')
    await wrapper.get('[data-testid="add-machines-hostname"]').setValue('router')
    expect(wrapper.get('[data-testid="add-machines-names"]').text()).toContain('router-2')
  })

  it('adds what the author chose', async () => {
    const wrapper = mountDialog()
    await wrapper.get('[data-testid="add-machines-count"]').setValue(2)
    await wrapper.get('[data-test="confirm"]').trigger('click')
    expect(wrapper.emitted('add')![0]).toEqual(['t-web', ['web-1', 'web-2'], false])
  })

  it('refuses more machines than slots, and a hostname that is not a DNS label', async () => {
    const wrapper = mountDialog(2)
    await wrapper.get('[data-testid="add-machines-count"]').setValue(3)
    expect(wrapper.get('[data-test="confirm"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[data-testid="add-machines-count"]').setValue(1)
    await wrapper.get('[data-testid="add-machines-hostname"]').setValue('Web_1')
    expect(wrapper.get('[data-test="confirm"]').attributes('disabled')).toBeDefined()
  })

  it('offers nothing to add without a slot', () => {
    expect(mountDialog(0).get('[data-test="confirm"]').attributes('disabled')).toBeDefined()
  })
  it('offers to replace the lab\'s untouched default machine, and frees its slot', async () => {
    const wrapper = mountDialog(0, ['main'], { defaultMain: 'main' })
    const replace = wrapper.get('[data-testid="add-machines-replace"]')
    expect((replace.element as HTMLInputElement).checked).toBe(true)
    await wrapper.get('[data-test="confirm"]').trigger('click')
    expect(wrapper.emitted('add')![0]).toEqual(['t-web', ['web'], true])

    await replace.setValue(false)
    expect(wrapper.get('[data-test="confirm"]').attributes('disabled')).toBeDefined()
  })

  describe('for a lab that runs in the learner\'s browser', () => {
    const browserTemplates = [{ ...templates[0], browser_ready: false }, { ...templates[1], browser_ready: true }]
    const said = "This template cannot run in the learner's browser: choose a container for where this lab runs, or pick a template that can."
    const confirm = (w: ReturnType<typeof mountDialog>) => w.get('[data-test="confirm"]')

    it.each(['local', 'by_account'])('starts on a template that runs there, and says why another does not (%s)', async machine => {
      const wrapper = mountDialog(3, ['router'], { templates: browserTemplates, machine })
      expect((wrapper.get('[data-testid="add-machines-template"]').element as HTMLSelectElement).value).toBe('t-router')
      expect(wrapper.text()).not.toContain(said)
      expect(confirm(wrapper).attributes('disabled')).toBeUndefined()
      await wrapper.get('[data-testid="add-machines-template"]').setValue('t-web')
      expect(wrapper.get('[data-testid="add-machines-names"]').text()).toBe(said)
      expect(confirm(wrapper).attributes('disabled')).toBeDefined()
    })

    it('asks nothing of a lab in a container', () => {
      const wrapper = mountDialog(3, ['router'], { templates: browserTemplates, machine: 'incus' })
      expect((wrapper.get('[data-testid="add-machines-template"]').element as HTMLSelectElement).value).toBe('t-web')
      expect(confirm(wrapper).attributes('disabled')).toBeUndefined()
    })
  })
})
