/**
 * "Prepare the class's machines": the trainer reads first who can launch the
 * lab (ocf-core's class launch check), then starts every learner's run and
 * follows each one. ocf-core's answers are mocked here.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'

const get = vi.fn()
const post = vi.fn()
const del = vi.fn()
vi.mock('axios', () => ({
  default: {
    get: (...a: unknown[]) => get(...a),
    post: (...a: unknown[]) => post(...a),
    delete: (...a: unknown[]) => del(...a),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))

import PrepareClassLabModal from '../../src/components/Groups/modals/PrepareClassLabModal.vue'

const members = [
  { id: 'm0', group_id: 'g1', user_id: 'u0', role: 'owner', is_active: true, user: { display_name: 'Grace Trainer' } },
  { id: 'm1', group_id: 'g1', user_id: 'u1', role: 'member', is_active: true, user: { display_name: 'Ada' } },
  { id: 'm2', group_id: 'g1', user_id: 'u2', role: 'member', is_active: true, user: { display_name: 'Bob' } }
]
const checks = [
  { user_id: 'u1', scenario_id: 'lab-1', can_launch: true, fits_now: true, path_lock: { learning_path_id: 'p', previous_scenario_id: 'x', previous_scenario_title: 'Files', source: 'class' } },
  { user_id: 'u2', scenario_id: 'lab-1', can_launch: false, reason: 'no_plan', fits_now: false, now_reason: 'no_plan' }
]
const base = '/teacher/groups/g1/scenarios/lab-1'

function answer(preparations: unknown[]) {
  get.mockImplementation((url: string) => {
    if (url === '/group-members') return Promise.resolve({ data: { data: members, hasNextPage: false } })
    if (url === `${base}/launch-check`) return Promise.resolve({ data: checks })
    if (url === `${base}/prepare`) return Promise.resolve({ data: preparations })
    return Promise.resolve({ data: {} })
  })
}

async function open() {
  const wrapper = mount(PrepareClassLabModal, {
    props: { visible: true, groupId: 'g1', scenarioId: 'lab-1' },
    global: { plugins: [createTestI18n()], stubs: { teleport: true } }
  })
  await flushPromises()
  return wrapper
}

describe('PrepareClassLabModal', () => {
  beforeEach(() => { get.mockReset(); post.mockReset(); del.mockReset() })

  it('shows first who can launch the lab, and why not, for the learners only', async () => {
    answer([])
    const list = (await open()).get('[data-testid="prepare-class-list"]').text()
    expect(list).toContain('Ada')
    expect(list).toContain('Bob')
    expect(list).toContain('The learner has no plan in the organization where the lab would run.')
    expect(list).not.toContain('Grace Trainer')
    expect(list).toContain('"Files" is not finished yet. If you prepare the machine, the order of the learning path does not apply.')
  })

  it('prepares the class and follows each learner', async () => {
    answer([])
    post.mockResolvedValue({ data: [
      { user_id: 'u1', status: 'preparing' },
      { user_id: 'u2', status: 'refused', reason: 'no_plan' }
    ] })
    const wrapper = await open()

    await wrapper.get('[data-testid="prepare-class-run"]').trigger('click')
    await flushPromises()

    expect(post).toHaveBeenCalledWith(`${base}/prepare`)
    const list = wrapper.get('[data-testid="prepare-class-list"]').text()
    expect(list).toContain('Being prepared')
    expect(list).toContain('Refused')
    wrapper.unmount()
  })

  it('reopens on the preparation under way, and stops the learners still waiting', async () => {
    answer([{ user_id: 'u1', status: 'ready' }, { user_id: 'u2', status: 'waiting' }])
    del.mockResolvedValue({ data: [{ user_id: 'u1', status: 'ready' }, { user_id: 'u2', status: 'cancelled' }] })
    const wrapper = await open()
    expect(wrapper.get('[data-testid="prepare-class-summary"]').text()).toContain('1 of 2 ready')

    await wrapper.get('[data-testid="prepare-class-run"]').trigger('click')
    await flushPromises()

    expect(del).toHaveBeenCalledWith(`${base}/prepare`)
    expect(wrapper.get('[data-testid="prepare-class-list"]').text()).toContain('Cancelled')
    wrapper.unmount()
  })
})

describe('PrepareClassLabModal reasons', () => {
  beforeEach(() => { get.mockReset(); post.mockReset(); del.mockReset() })

  it('says why a learner\'s run was not prepared ahead', async () => {
    answer([
      { user_id: 'u1', status: 'refused', reason: 'session_needs_rebuild' },
      { user_id: 'u2', status: 'refused', reason: 'local_machine' }
    ])
    const list = (await open()).get('[data-testid="prepare-class-list"]').text()
    expect(list).toContain('The learner\'s run lost its machines')
    expect(list).toContain('This lab runs in the learner\'s browser')
  })

  it('says nothing about the class while it is being read', async () => {
    get.mockImplementation(() => new Promise(() => {}))
    const wrapper = mount(PrepareClassLabModal, {
      props: { visible: true, groupId: 'g1', scenarioId: 'lab-1' },
      global: { plugins: [createTestI18n()], stubs: { teleport: true } }
    })
    await flushPromises()
    expect(wrapper.get('[data-testid="prepare-class-list"]').text()).not.toContain('no learners')
  })
})
