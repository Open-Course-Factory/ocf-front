/**
 * Each challenge in the admin list leads to its scenario, where the steps are
 * edited, and to the public page visitors see.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, defineComponent, h, ref } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const push = vi.fn()
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push, resolve: (to: any) => ({ href: `/challenges/${to.params.number}` }) }),
}))
const conceptionEnabled = ref(true)
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: (key: string) => computed(() => key === 'scenario_conception' && conceptionEnabled.value) }),
}))
vi.mock('../../src/stores/challenges', () => ({ useChallengesStore: () => ({}) }))

import AdminChallenges from '../../src/components/Pages/Admin/Challenges.vue'

let challenge: Record<string, unknown> = {}
// The generic entity page is not under test: only one row's actions are rendered.
const EntityStub = defineComponent({ setup: (_, { slots }) => () => h('div', slots.actions?.({ entity: challenge })) })

describe('Admin challenges — row actions', () => {
  beforeEach(() => {
    push.mockClear()
    conceptionEnabled.value = true
    challenge = { id: 'c-1', number: 3, scenario_id: 'sc-9' }
  })

  const mountPage = () => mount(AdminChallenges, {
    global: { plugins: [createTestI18n()], stubs: { Entity: EntityStub } },
  })

  it('opens the challenge\'s scenario in the editor', async () => {
    await mountPage().get('[data-testid="challenge-edit-scenario"]').trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'ScenarioEditor', query: { scenarioId: 'sc-9' } })
  })

  it('opens the expert lab in the editor too, when the challenge has one', async () => {
    expect(mountPage().find('[data-testid="challenge-edit-expert-scenario"]').exists()).toBe(false)
    challenge = { ...challenge, expert_scenario_id: 'sc-10' }
    await mountPage().get('[data-testid="challenge-edit-expert-scenario"]').trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'ScenarioEditor', query: { scenarioId: 'sc-10' } })
  })

  it('links to the public page of the challenge', () => {
    const link = mountPage().get('[data-testid="challenge-public-page"]')
    expect(link.attributes('href')).toBe('/challenges/3')
    expect(link.attributes('target')).toBe('_blank')
  })

  it('offers no editor while the lab editor feature is off', () => {
    conceptionEnabled.value = false
    const page = mountPage()
    expect(page.find('[data-testid="challenge-edit-scenario"]').exists()).toBe(false)
    expect(page.find('[data-testid="challenge-public-page"]').exists()).toBe(true)
  })
})
