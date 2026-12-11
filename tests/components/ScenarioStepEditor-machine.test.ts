/**
 * A step of a multi-machine lab names the machine its scripts run on; empty
 * is the main machine. Without lab machines the step editor is unchanged.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import ScenarioStepEditor from '../../src/components/ScenarioEditor/ScenarioStepEditor.vue'

const machines = [
  { id: 'm0', scenario_id: 'l', name: 'router', machine_template_id: 't', order: 0, x: 0, y: 0 },
  { id: 'm1', scenario_id: 'l', name: 'web', machine_template_id: 't', order: 1, x: 0, y: 0 }
]

function mountEditor(props: Record<string, unknown>) {
  return mount(ScenarioStepEditor, {
    props: { isNew: false, stepData: { title: 'Serve', order: 1, step_type: 'terminal', ...props.step as object }, ...props },
    global: { plugins: [createTestI18n()], stubs: { BaseModal: { template: '<div><slot /><slot name="footer" /></div>' } } }
  })
}

describe('ScenarioStepEditor — the machine a step runs on', () => {
  it('offers the lab\'s machines, the main one by default', () => {
    const wrapper = mountEditor({ machines })
    const options = wrapper.get('[data-testid="step-machine"]').findAll('option')
    expect(options.map(o => [o.attributes('value'), o.text()])).toEqual([['', 'The main machine (router)'], ['web', 'web']])
    expect((wrapper.vm as any).formData.machine).toBe('')
  })

  it('keeps the step\'s machine and edits it', async () => {
    const wrapper = mountEditor({ machines, step: { machine: 'web' } })
    expect((wrapper.vm as any).formData.machine).toBe('web')
    await wrapper.get('[data-testid="step-machine"]').setValue('')
    expect((wrapper.vm as any).formData.machine).toBe('')
  })

  // Lab files write it: ocf-core takes the main machine's name as well as ''.
  it('shows the main machine when the step names it, and leaves the step as it is until the author picks', async () => {
    // A browser shows nothing for a value no option has; happy-dom shows the first option.
    const shown = vi.spyOn(HTMLSelectElement.prototype, 'value', 'set')
    const wrapper = mountEditor({ machines, step: { machine: 'router' } })
    const picker = wrapper.get<HTMLSelectElement>('[data-testid="step-machine"]')
    expect(shown.mock.calls.filter((_, call) => (shown.mock.contexts[call] as HTMLSelectElement).id === picker.element.id)).toEqual([['']])
    shown.mockRestore()
    expect((wrapper.vm as any).formData.machine).toBe('router')
    await picker.setValue('web')
    expect((wrapper.vm as any).formData.machine).toBe('web')
    await picker.setValue('')
    expect((wrapper.vm as any).formData.machine).toBe('')
  })

  it('stays as it was in a lab with one machine', () => {
    const wrapper = mountEditor({ machines: machines.slice(0, 1) })
    expect(wrapper.find('[data-testid="step-machine"]').exists()).toBe(false)
    expect((wrapper.vm as any).formData).not.toHaveProperty('machine')
  })

  it('stays as it was without lab machines', () => {
    const wrapper = mountEditor({})
    expect(wrapper.find('[data-testid="step-machine"]').exists()).toBe(false)
    expect((wrapper.vm as any).formData).not.toHaveProperty('machine')
  })

  it('shows the sections a learner will see, and says how to write one', () => {
    const step = { text_content: 'Intro.\n\n### On `web`\n\nServe.' }
    const wrapper = mountEditor({ machines, step })
    expect(wrapper.get('[data-testid="step-preview"] .labinux-machine-section').attributes('aria-label')).toBe('Machine web')
    expect(wrapper.get('[data-testid="step-section-hint"]').text()).toContain('### On `web`')

    const alone = mountEditor({ machines: machines.slice(0, 1), step })
    expect(alone.find('.labinux-machine-section').exists()).toBe(false)
    expect(alone.find('[data-testid="step-section-hint"]').exists()).toBe(false)
  })
})
