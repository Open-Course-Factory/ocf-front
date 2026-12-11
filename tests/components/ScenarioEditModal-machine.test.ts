/**
 * Where a scenario's runs run: a container (Incus, the default), a machine in
 * the learner's browser, or whichever the learner's plan prefers.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const get = vi.fn().mockResolvedValue({ data: { apps: ['nvim', 'python', 'postgres'] } })
vi.mock('axios', () => ({ default: { get: (...args: unknown[]) => get(...args) } }))
import { createTestI18n } from '../helpers/entityModalHelper'
import { reactive, ref } from 'vue'

const desktopFlag = ref(true)
const localMachinesFlag = ref(true)
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({
    createReactiveFlag: (flag: string) => (flag === 'local_machines' ? localMachinesFlag : desktopFlag)
  }),
}))

import ScenarioEditModal from '../../src/components/ScenarioEditor/ScenarioEditModal.vue'

function mountModal(scenario: Record<string, unknown>) {
  // Reactive, as ScenarioEditor's ref makes it: the modal writes into this object
  // and reads it back through computeds (test-utils 2.6 no longer deep-wraps props).
  const editingScenario = reactive<Record<string, unknown>>({ isNew: false, entityId: 'sc-1', title: 'Lab', ...scenario })
  const wrapper = mount(ScenarioEditModal, {
    props: {
      visible: true, readonly: false, editingScenario, title: 'Scenario settings',
      orgScopes: [], groupScopes: [], platformScopeAvailable: false, availableCreateScopes: [],
      scopeHint: '', currentScenarioOrgLabel: null,
    },
    global: { plugins: [createTestI18n()] },
  })
  return { wrapper, editingScenario }
}

describe('ScenarioEditModal — machine', () => {
  // Machines in the browser are switched off on most platforms: the authors
  // there have only containers, and nothing to choose.
  it('asks nothing while machines in the browser are switched off', () => {
    localMachinesFlag.value = false
    const { wrapper } = mountModal({ machine: 'incus' })
    expect(wrapper.find('#scenario-machine').exists()).toBe(false)
    localMachinesFlag.value = true
  })

  it('keeps a scenario\'s machine in the browser while switched off, and says it runs in a container', () => {
    localMachinesFlag.value = false
    const { wrapper } = mountModal({ machine: 'local' })
    const select = wrapper.get('#scenario-machine')
    expect((select.element as HTMLSelectElement).value).toBe('local')
    expect(select.get('option[value="local"]').attributes('disabled')).toBeDefined()
    expect(select.find('option[value="by_account"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="scenario-machine-off"]').exists()).toBe(true)
    localMachinesFlag.value = true
  })

  it('offers the three machines and shows the scenario\'s', () => {
    const { wrapper } = mountModal({ machine: 'local' })
    const select = wrapper.get('#scenario-machine')
    expect(select.findAll('option').map(o => o.attributes('value'))).toEqual(['incus', 'local', 'by_account'])
    expect((select.element as HTMLSelectElement).value).toBe('local')
  })

  it('edits the scenario\'s machine', async () => {
    const { wrapper, editingScenario } = mountModal({ machine: 'incus' })
    await wrapper.get('#scenario-machine').setValue('by_account')
    expect(editingScenario.machine).toBe('by_account')
  })
})

describe('ScenarioEditModal — terminal or desktop', () => {
  it('shows a terminal by default, and edits the choice', async () => {
    const { wrapper, editingScenario } = mountModal({ machine: 'local' })
    const select = wrapper.get('[data-testid="scenario-machine-display"]')
    expect((select.element as HTMLSelectElement).value).toBe('terminal')
    await select.setValue('desktop')
    expect(editingScenario.machine_display).toBe('desktop')
  })

  const desktopOption = (wrapper: ReturnType<typeof mountModal>['wrapper']) =>
    wrapper.get('[data-testid="scenario-machine-display"]').find('option[value="desktop"]')

  it('offers the desktop only when the platform switches it on', () => {
    desktopFlag.value = true
    expect(desktopOption(mountModal({ machine: 'local' }).wrapper).attributes('disabled')).toBeUndefined()
    desktopFlag.value = false
    expect(desktopOption(mountModal({ machine: 'local' }).wrapper).exists()).toBe(false)
    desktopFlag.value = true
  })

  it('keeps a desktop scenario\'s value while the switch is off, and says so', () => {
    desktopFlag.value = false
    const { wrapper } = mountModal({ machine: 'local', machine_display: 'desktop' })
    expect((wrapper.get('[data-testid="scenario-machine-display"]').element as HTMLSelectElement).value).toBe('desktop')
    expect(desktopOption(wrapper).attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-testid="scenario-machine-display-off"]').exists()).toBe(true)
    desktopFlag.value = true
  })

  it('still names the desktop of a lab moved to a container, as a choice it cannot make there', () => {
    const { wrapper } = mountModal({ machine: 'incus', machine_display: 'desktop' })
    expect((wrapper.get('[data-testid="scenario-machine-display"]').element as HTMLSelectElement).value).toBe('desktop')
    expect(desktopOption(wrapper).attributes('disabled')).toBeDefined()
  })

  it('offers a terminal or nothing for a lab in a container, never a desktop', () => {
    const { wrapper } = mountModal({ machine: 'incus' })
    const select = wrapper.get('[data-testid="scenario-machine-display"]')
    expect(select.findAll('option').map(o => o.attributes('value'))).toEqual(['terminal', 'none'])
  })

  it('hides the machine of a lab made only of quizzes', async () => {
    const { wrapper, editingScenario } = mountModal({ machine: 'incus' })
    await wrapper.get('[data-testid="scenario-machine-display"]').setValue('none')
    expect(editingScenario.machine_display).toBe('none')
  })
})

describe('ScenarioEditModal — apps the desktop offers', () => {
  it('lists the platform\'s apps for a desktop, and ticks the scenario\'s', async () => {
    const { wrapper } = mountModal({ machine: 'local', machine_display: 'desktop', machine_apps: '["python"]' })
    await flushPromises()
    expect(get).toHaveBeenCalledWith('/scenarios/local-machine-apps')
    const box = (app: string) => wrapper.get(`[data-testid="scenario-machine-app-${app}"]`).element as HTMLInputElement
    expect(box('python').checked).toBe(true)
    expect(box('nvim').checked).toBe(false)
  })

  it('stores the ticked apps in the platform\'s order, and none as empty', async () => {
    const { wrapper, editingScenario } = mountModal({ machine: 'by_account', machine_display: 'desktop', machine_apps: '["python"]' })
    await flushPromises()
    await wrapper.get('[data-testid="scenario-machine-app-nvim"]').setValue(true)
    expect(editingScenario.machine_apps).toBe('["nvim","python"]')
    await wrapper.get('[data-testid="scenario-machine-app-nvim"]').setValue(false)
    await wrapper.get('[data-testid="scenario-machine-app-python"]').setValue(false)
    expect(editingScenario.machine_apps).toBe('')
  })

  it('offers nothing to choose for a terminal or a lab in a container', async () => {
    for (const scenario of [{ machine: 'incus' }, { machine: 'local', machine_apps: '["python"]' }]) {
      const { wrapper } = mountModal(scenario)
      await flushPromises()
      expect(wrapper.find('[data-testid^="scenario-machine-app-"]').exists()).toBe(false)
    }
  })
})

describe('ScenarioEditModal — how the desktop\'s machine boots', () => {
  const choice = (wrapper: ReturnType<typeof mountModal>['wrapper'], key: string) =>
    wrapper.get(`[data-testid="scenario-machine-boot-${key}"]`)

  it('is offered only for a desktop in the browser', () => {
    expect(mountModal({ machine: 'local', machine_display: 'desktop' }).wrapper.find('[data-testid="scenario-machine-boot"]').exists()).toBe(true)
    expect(mountModal({ machine: 'local' }).wrapper.find('[data-testid="scenario-machine-boot"]').exists()).toBe(false)
    expect(mountModal({ machine: 'incus', machine_display: 'desktop' }).wrapper.find('[data-testid="scenario-machine-boot"]').exists()).toBe(false)
  })

  it('shows the scenario\'s overrides, and the platform\'s default elsewhere', () => {
    const { wrapper } = mountModal({ machine: 'local', machine_display: 'desktop', machine_boot: '{"jit":false,"sound":true}' })
    expect((choice(wrapper, 'jit').element as HTMLSelectElement).value).toBe('off')
    expect((choice(wrapper, 'sound').element as HTMLSelectElement).value).toBe('on')
    expect((choice(wrapper, 'verbose').element as HTMLSelectElement).value).toBe('default')
  })

  it('stores only the settings the author chose, and none as empty', async () => {
    const { wrapper, editingScenario } = mountModal({ machine: 'local', machine_display: 'desktop' })
    await choice(wrapper, 'verbose').setValue('on')
    await choice(wrapper, 'console_hidden').setValue('off')
    expect(JSON.parse(editingScenario.machine_boot as string)).toEqual({ verbose: true, console_hidden: false })
    await choice(wrapper, 'verbose').setValue('default')
    await choice(wrapper, 'console_hidden').setValue('default')
    expect(editingScenario.machine_boot).toBe('')
  })

  it('never offers the kernel command line', () => {
    const { wrapper } = mountModal({ machine: 'local', machine_display: 'desktop' })
    expect(wrapper.find('[data-testid="scenario-machine-boot-append"]').exists()).toBe(false)
  })
})

describe('ScenarioEditModal — internet for a machine in the browser', () => {
  it('edits whether the machine reaches the internet', async () => {
    const { wrapper, editingScenario } = mountModal({ machine: 'local', machine_network: false })
    const box = wrapper.get('#scenario-machine-network')
    expect((box.element as HTMLInputElement).checked).toBe(false)
    await box.setValue(true)
    expect(editingScenario.machine_network).toBe(true)
  })

  // A container's network is its plan's and its size's, not this setting's.
  it('asks nothing for a container', () => {
    const { wrapper } = mountModal({ machine: 'incus' })
    expect(wrapper.find('#scenario-machine-network').exists()).toBe(false)
  })
})
