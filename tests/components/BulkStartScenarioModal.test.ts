/**
 * BulkStartScenarioModal confirms a bulk start for a whole class.
 *
 * It no longer asks for a distribution: ocf-core resolves the image from the
 * scenario's own declaration (!415) and ignored whatever the picker sent. The
 * only choice left to the teacher is which backend to build on, and that is
 * shown only when the organization has backends.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

import BulkStartScenarioModal from '../../src/components/Groups/modals/BulkStartScenarioModal.vue'
import ScenarioAssignmentResultModal from '../../src/components/Groups/modals/ScenarioAssignmentResultModal.vue'
import { useTerminalBackendsStore } from '../../src/stores/terminalBackends'

function createTestI18n() {
  return createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false,
  })
}

const assignment = {
  id: 'a1',
  scenario_id: 's1',
  group_id: 'g1',
  scope: 'group',
  is_active: true,
}

function mountModal(props: Record<string, unknown> = {}) {
  return mount(BulkStartScenarioModal, {
    props: { visible: true, assignment, ...props },
    global: {
      plugins: [createTestI18n()],
      stubs: { BackendSelector: { template: '<div class="backend-selector-stub" />' } },
    },
  })
}

describe('BulkStartScenarioModal', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders no overlay when visible is false', () => {
    expect(mountModal({ visible: false }).find('.base-modal-overlay').exists()).toBe(false)
  })

  it('asks for no distribution', () => {
    const wrapper = mountModal()
    expect(wrapper.find('.base-modal-overlay').exists()).toBe(true)
    expect(wrapper.find('select').exists()).toBe(false)
  })

  it('offers the backend choice only when the organization has backends', async () => {
    const without = mountModal()
    expect(without.find('.backend-selector-stub').exists()).toBe(false)

    useTerminalBackendsStore().backends = [{ id: 'b1', name: 'Backend A' } as any]
    const withBackends = mountModal()
    expect(withBackends.find('.backend-selector-stub').exists()).toBe(true)
  })

  it('emits confirm when the confirm button is clicked', async () => {
    const wrapper = mountModal()
    await wrapper.find('.base-modal-footer .btn-primary').trigger('click')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.emitted('close')).toBeFalsy()
  })

  it('emits close when the cancel button is clicked', async () => {
    const wrapper = mountModal()
    await wrapper.find('.base-modal-footer .btn-secondary').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.emitted('confirm')).toBeFalsy()
  })

  it('counts the learners a locked path still holds, names them on demand, and says the start ignores the order', async () => {
    const wrapper = mountModal({ learnerCount: 28, lockedLearners: [{ id: 'u1', name: 'Alex Martin', previous: 'Files' }, { id: 'u2', name: 'Sam Durand', previous: 'Files' }, { id: 'u3', name: 'Lou Petit', previous: 'Files' }] })

    expect(wrapper.get('[data-testid="bulk-start-locked"]').text()).toContain('3 learners of 28 have not finished the lab before this one')
    expect(wrapper.text()).toContain('If you start it, the order of the learning path does not apply.')
    expect(wrapper.find('[data-testid="bulk-start-locked-names"]').exists()).toBe(false)

    const toggle = wrapper.get('[data-testid="bulk-start-locked-show"]')
    await toggle.trigger('click')
    const names = wrapper.get('[data-testid="bulk-start-locked-names"]')
    expect(toggle.attributes('aria-controls')).toBe(names.attributes('id'))
    expect(names.findAll('li').map(item => item.text())).toEqual([
      'Alex Martin must finish "Files" first.', 'Sam Durand must finish "Files" first.', 'Lou Petit must finish "Files" first.'
    ])
  })

  it('counts the held learners alone when the class\'s size is not known', () => {
    expect(mountModal({ lockedLearners: [{ id: 'u1', name: 'Alex Martin', previous: 'Files' }] }).get('[data-testid="bulk-start-locked"]').text())
      .toContain('1 learner has not finished the lab before this one')
  })

  it('says nothing of the order when no learner is held', () => {
    expect(mountModal({ learnerCount: 28, lockedLearners: [] }).find('[data-testid="bulk-start-locked"]').exists()).toBe(false)
  })
  it('is titled as what is about to happen, even beside the result dialog that shares its words', () => {
    const i18n = createTestI18n()
    mount(ScenarioAssignmentResultModal, { props: { visible: false, message: '' }, global: { plugins: [i18n] } })
    const wrapper = mount(BulkStartScenarioModal, { props: { visible: true, assignment }, global: { plugins: [i18n], stubs: { BackendSelector: true } } })

    expect(wrapper.get('.base-modal-title').text()).toBe('Start the lab for the class')
    expect(wrapper.text()).toContain('Every learner of the class gets a session')
  })
  it('says the order could not be checked when the class check failed', () => {
    expect(mountModal({ lockCheckFailed: true }).get('[data-testid="bulk-start-locked"]').text())
      .toBe('The order of the learning path could not be checked: some learners may not have finished the lab before this one.')
  })
})
