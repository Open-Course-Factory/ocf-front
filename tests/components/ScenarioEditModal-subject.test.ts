/**
 * A lab's subject: the author files it under one, or none, beside its
 * difficulty, and the lab's colours follow it.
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
    },
    global: { plugins: [createTestI18n()] },
  })
  return { wrapper, editingScenario }
}

describe('ScenarioEditModal — subject', () => {
  it('offers no subject and the six subjects, shows the lab\'s, and edits it', async () => {
    const { wrapper, editingScenario } = mountModal({ subject: 'network' })
    const select = wrapper.get('#scenario-subject')
    expect(select.findAll('option').map(o => o.text())).toEqual(['None', 'Linux and shell', 'System administration', 'Networking', 'Containers', 'Programming', 'Security'])
    expect((select.element as HTMLSelectElement).value).toBe('network')
    await select.setValue('')
    expect(editingScenario.subject).toBe('')
  })
})
