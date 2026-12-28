/**
 * A lab's tags: the author picks them in order beside its difficulty, from the
 * platform's list, and the lab's colours follow the first.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('axios', () => ({ default: { get: vi.fn().mockResolvedValue({ data: { apps: [] } }) } }))
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => ref(true) }),
}))
import { createTestI18n } from '../helpers/entityModalHelper'
import ScenarioEditModal from '../../src/components/ScenarioEditor/ScenarioEditModal.vue'

function mountModal(scenario: Record<string, unknown>) {
  const editingScenario = { isNew: false, entityId: 'sc-1', title: 'Lab', machine: 'incus', ...scenario }
  const wrapper = mount(ScenarioEditModal, {
    props: {
      visible: true, readonly: false, editingScenario, title: 'Scenario settings',
      orgScopes: [], groupScopes: [], platformScopeAvailable: false, availableCreateScopes: [],
      scopeHint: '', currentScenarioOrgLabel: null,
      labTags: [{ key: 'linux', name: 'Linux and shell', color: 'green' }, { key: 'network', name: 'Networking', color: 'violet' }],
    },
    global: { plugins: [createTestI18n()] },
  })
  return { wrapper, editingScenario }
}

describe('ScenarioEditModal — tags', () => {
  it('shows the lab\'s tags in order from the platform\'s list, and edits them', async () => {
    const { wrapper, editingScenario } = mountModal({ tag_keys: ['network'] })
    const picker = wrapper.get('.labinux-lab-tags')
    expect(picker.findAll('.labinux-lab-tag-name').map(name => name.text())).toEqual(['Networking'])
    await picker.get('[data-testid="lab-tag-add"]').setValue('linux')
    expect(editingScenario.tag_keys).toEqual(['network', 'linux'])
  })
})
