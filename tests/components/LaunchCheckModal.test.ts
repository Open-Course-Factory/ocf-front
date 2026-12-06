/**
 * "Check for a learner": the trainer picks a class, then a learner, and reads
 * whether the lab would start for them. ocf-core's answers are mocked here;
 * e2e/lab-launch-check.spec.ts runs the same flow against the real one.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'

const get = vi.fn()
vi.mock('axios', () => ({
  default: {
    get: (...a: unknown[]) => get(...a),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))

import LaunchCheckModal from '../../src/components/ScenarioEditor/LaunchCheckModal.vue'

const classes = [
  { group_id: 'g2', name: 'a1', display_name: 'A1 systèmes', caller_role: 'owner', is_active: true, is_expired: false },
  { group_id: 'g1', name: 'b3', display_name: 'B3 réseau', caller_role: 'owner', is_active: true, is_expired: false },
  { group_id: 'g0', name: 'old', display_name: 'Old class', caller_role: 'owner', is_active: false, is_expired: false, archived_at: '2026-01-01' }
]
const members = [
  { id: 'm0', group_id: 'g1', user_id: 'u0', role: 'owner', is_active: true, user: { display_name: 'Grace Trainer' } },
  { id: 'm1', group_id: 'g1', user_id: 'u1', role: 'member', is_active: true, user: { display_name: 'Ada' } }
]
const fits = { user_id: 'u1', scenario_id: 'lab-1', can_launch: true, fits_now: true, needs: { machines: 2, cpu: 1000, memory_mb: 1024 }, plan: { name: 'Solo', max_cpu: 2000, max_memory_mb: 2048 } }

function answer(check: unknown) {
  get.mockImplementation((url: string) => {
    if (url === '/teacher/groups') return Promise.resolve({ data: classes })
    if (url === '/group-members') return Promise.resolve({ data: { data: members, hasNextPage: false } })
    // The lab is assigned to B3 only.
    if (url === '/scenario-assignments') return Promise.resolve({ data: { data: [{ id: 'a1', scenario_id: 'lab-1', group_id: 'g1' }] } })
    if (String(url).startsWith('/scenarios/lab-1/launch-check')) return check instanceof Error ? Promise.reject(check) : Promise.resolve({ data: check })
    return Promise.resolve({ data: {} })
  })
}

async function checkAda() {
  const wrapper = mount(LaunchCheckModal, {
    props: { visible: true, scenarioId: 'lab-1' },
    global: { plugins: [createTestI18n()], stubs: { teleport: true } }
  })
  await flushPromises()
  await wrapper.get('[data-testid="launch-check-class"]').setValue('g1')
  await flushPromises()
  await wrapper.get('[data-testid="launch-check-learner"]').setValue('u1')
  await wrapper.get('[data-testid="launch-check-run"]').trigger('click')
  await flushPromises()
  return wrapper
}

const refused = (status: number, error: string) => Object.assign(new Error(error), { response: { status, data: { error } } })

describe('LaunchCheckModal', () => {
  beforeEach(() => get.mockReset())

  it('lists the open classes, those the lab is assigned to first, then the chosen class\'s learners only', async () => {
    answer(fits)
    const wrapper = await checkAda()
    const names = wrapper.findAll('[data-testid="launch-check-class"] option').map(o => o.text()).slice(1)
    expect(names).toEqual(['B3 réseau', 'A1 systèmes'])
    expect(wrapper.get('[data-testid="launch-check-learner"]').text()).toContain('Ada')
    expect(wrapper.get('[data-testid="launch-check-learner"]').text()).not.toContain('Grace Trainer')
    expect(get).toHaveBeenCalledWith('/scenarios/lab-1/launch-check', { params: { user_id: 'u1' } })
  })

  it('says yes, with what the lab needs beside what the plan allows', async () => {
    answer(fits)
    const result = (await checkAda()).get('[data-testid="launch-check-result"]').text()
    expect(result).toContain('Ada can launch this lab.')
    expect(result).toContain('The lab needs 2 machines, 1 vCPU and 1.0 GiB.')
    expect(result).toContain('The plan Solo allows 2 vCPU and 2.0 GiB.')
  })

  it('says no and why, and what would also stop it right now', async () => {
    answer({ ...fits, can_launch: false, reason: 'no_access', fits_now: false, now_reason: 'no_access' })
    const result = (await checkAda()).get('[data-testid="launch-check-result"]').text()
    expect(result).toContain('Ada cannot launch this lab.')
    expect(result).toContain('The lab is not assigned to this learner.')
    expect(result).not.toContain('For now')

    answer({ ...fits, fits_now: false, now_reason: 'budget_exhausted' })
    const busy = (await checkAda()).get('[data-testid="launch-check-result"]').text()
    expect(busy).toContain('Ada can launch this lab.')
    expect(busy).toContain('For now: The learner\'s running sessions use too much of their plan right now.')
  })

  it('says plainly when the trainer does not teach the learner, or the terminals do not answer', async () => {
    answer(refused(403, 'You do not teach this learner'))
    expect((await checkAda()).text()).toContain('This learner is not in a class you manage.')
    answer(refused(503, 'unavailable'))
    expect((await checkAda()).text()).toContain('The terminal service does not answer, so the check cannot tell yet. Try again in a moment.')
  })
})
