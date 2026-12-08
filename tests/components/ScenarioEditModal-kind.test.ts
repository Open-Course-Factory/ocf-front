/**
 * A lab is a course's or a challenge's: the author says which, and the admin
 * lists and the challenge form follow it.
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

describe('ScenarioEditModal — kind', () => {
  it('shows whether the lab is a course\'s or a challenge\'s, and edits it', async () => {
    const { wrapper, editingScenario } = mountModal({ kind: 'course' })
    const select = wrapper.get('#scenario-kind')
    expect(select.findAll('option').map(o => o.text())).toEqual(['Course', 'Challenge'])
    expect((select.element as HTMLSelectElement).value).toBe('course')
    await select.setValue('challenge')
    expect(editingScenario.kind).toBe('challenge')
  })
})
