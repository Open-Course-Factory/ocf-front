/**
 * The challenges' admin lists the challenge labs with the same page as the
 * labs: each lab says which challenge plays it, and at which level.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, reactive } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import axios from 'axios'
import { createTestI18n } from '../helpers/entityModalHelper'

vi.mock('axios')
const push = vi.hoisted(() => vi.fn())
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push }),
}))
const scenarios = reactive({ loadEntities: vi.fn(), listedKind: 'course', allOrganizations: false })
vi.mock('../../src/stores/scenarios', () => ({ useScenariosStore: () => scenarios }))
vi.mock('../../src/stores/organizations', () => ({ useOrganizationsStore: () => ({ currentOrganizationId: null }) }))
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError: vi.fn(), showSuccess: vi.fn() }),
}))

import AdminScenarios from '../../src/components/Pages/Admin/Scenarios.vue'

const LAB = { id: 'sc-1', title: 'Les journaux', kind: 'challenge' }
// The generic entity page is not under test: only one row's card is rendered.
const EntityStub = defineComponent({
  setup: (_, { slots }) => () => h('div', [slots.card?.({ entity: LAB, entityStore: { fieldList: new Map() } }), slots.actions?.({ entity: LAB })])
})

beforeEach(() => {
  setActivePinia(createPinia())
  push.mockReset()
  vi.mocked(axios.post).mockReset()
  scenarios.listedKind = 'course'
  vi.mocked(axios.get).mockReset().mockResolvedValue({ data: { data: [
    { id: 'c-3', number: 3, scenario_id: 'sc-1', expert_scenario_id: 'sc-2' },
    { id: 'c-5', number: 5, scenario_id: 'sc-9', expert_scenario_id: 'sc-1' }
  ], totalPages: 1 } })
})

const mountPage = async (kind?: 'challenge') => {
  const w = mount(AdminScenarios, { props: kind ? { kind } : {}, global: { plugins: [createTestI18n()], stubs: { Entity: EntityStub } } })
  await flushPromises()
  return w
}

describe('Admin scenarios — challenge labs', () => {
  it('lists the challenge labs, each with the challenges that play it', async () => {
    const w = await mountPage('challenge')
    expect(scenarios.listedKind).toBe('challenge')
    expect(w.findAll('[data-test="challenge-lab-use"]').map(b => b.text())).toEqual(['Challenge #5 · Expert', 'Challenge #3 · Discovery'])
  })

  it('lists the course labs by default, and reads no challenge', async () => {
    await mountPage()
    expect(scenarios.listedKind).toBe('course')
    expect(axios.get).not.toHaveBeenCalled()
  })

  it('tests a challenge lab on its challenge page, where it runs in the browser', async () => {
    const w = await mountPage('challenge')
    await w.find('[data-testid="scenario-test"]').trigger('click')
    expect(push).toHaveBeenCalledWith({ path: '/challenges/5', query: { level: 'expert' } })
    expect(axios.post).not.toHaveBeenCalled()
  })
})
