/**
 * Saving a template that labs use: the author sees which labs, and chooses.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import MachineTemplateInUseDialog from '../../src/components/MachineTemplates/MachineTemplateInUseDialog.vue'

function mountDialog(inUse = { labs: [{ id: 'l1', title: 'Firewall basics' }, { id: 'l2', title: 'VLANs' }], other_count: 4 }, canApplyToAll = true) {
  return mount(MachineTemplateInUseDialog, {
    props: { inUse, canApplyToAll },
    global: {
      plugins: [createTestI18n()],
      stubs: {
        BaseModal: {
          props: ['visible', 'confirmText'],
          emits: ['confirm', 'close'],
          template: '<div><slot /><button data-test="confirm" @click="$emit(\'confirm\')">{{ confirmText }}</button></div>'
        }
      }
    }
  })
}

describe('MachineTemplateInUseDialog', () => {
  it('names the labs the author sees and counts the others', () => {
    const text = mountDialog().text()
    expect(text).toContain('Firewall basics')
    expect(text).toContain('VLANs')
    expect(text).toContain('4 labs in other organizations')
  })

  it('counts one other lab in the singular', () => {
    expect(mountDialog({ labs: [], other_count: 1 }).text()).toContain('and 1 lab in another organization')
  })

  it('says nothing about other organizations when there are none', () => {
    expect(mountDialog({ labs: [{ id: 'l1', title: 'A' }], other_count: 0 }).text()).not.toContain('other organizations')
  })

  it('preselects freezing the current version', async () => {
    const wrapper = mountDialog()
    await wrapper.find('[data-test="confirm"]').trigger('click')
    expect(wrapper.emitted('choose')![0]).toEqual(['freeze'])
  })

  it('saves with the choice the author makes', async () => {
    const wrapper = mountDialog()
    await wrapper.find('input[value="all"]').setValue()
    await wrapper.find('[data-test="confirm"]').trigger('click')
    expect(wrapper.emitted('choose')![0]).toEqual(['all'])
  })
  it('greys out changing every lab, with the reason, when ocf-core says the author may not', () => {
    const wrapper = mountDialog(undefined, false)
    expect(wrapper.get('input[value="all"]').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('Only a manager or an owner of the organization')
  })
})
