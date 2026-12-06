/**
 * The supervision wall groups each learner's terminals: one tile per learner,
 * named after them, holding their terminals. A lab run's machines are one
 * entry named after the lab, switched by tabs, so the teacher knows which
 * machine belongs to which lab.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const getGroupLiveSessions = vi.fn()

vi.mock('../../src/services/domain/terminal/supervisionService', () => ({
  supervisionService: {
    getGroupLiveSessions: (...args: unknown[]) => getGroupLiveSessions(...args)
  },
  buildSuperviseWsUrl: () => 'ws://test/supervise'
}))

vi.mock('../../src/services/domain/scenario', () => ({
  teacherService: { getGroupLiveProgress: vi.fn().mockResolvedValue([]) }
}))

import GroupLiveSessionsTab from '../../src/components/Groups/GroupLiveSessionsTab.vue'

const SupervisionViewerStub = {
  name: 'SupervisionViewer',
  props: ['sessionId', 'learnerName', 'compact'],
  emits: ['expand', 'activity'],
  template: '<div class="viewer-stub" :data-session-id="sessionId" @click="$emit(\'expand\')">{{ learnerName }}</div>'
}

function mountWall() {
  return mount(GroupLiveSessionsTab, {
    props: { groupId: 'grp-1', canSupervise: true },
    attachTo: document.body,
    global: {
      plugins: [createI18n({
        legacy: false, locale: 'en', fallbackLocale: 'en',
        messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false
      })],
      stubs: { SupervisionViewer: SupervisionViewerStub }
    }
  })
}

function learnerTiles(wrapper: ReturnType<typeof mountWall>) {
  return wrapper.findAll('.live-sessions-tile')
}

describe('GroupLiveSessionsTab — one tile per learner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('puts all of a learner’s terminals in one tile named after the learner', async () => {
    getGroupLiveSessions.mockResolvedValue([
      { session_id: 's-k1', user_id: 'u-karim', user_name: 'Karim', name: 'Debian' },
      { session_id: 's-lea', user_id: 'u-lea', user_name: 'Lea', name: 'Alpine' },
      { session_id: 's-k2', user_id: 'u-karim', user_name: 'Karim', name: 'Ubuntu' }
    ])

    const wrapper = mountWall()
    await flushPromises()

    const tiles = learnerTiles(wrapper)
    expect(tiles.map(t => t.find('.live-sessions-learner-name').text())).toEqual(['Karim', 'Lea'])
    expect(tiles[0].findAll('.viewer-stub').map(v => v.text())).toEqual(['Debian', 'Ubuntu'])
  })

  it('shows a lab run as one entry named after the lab, its machines switched by tabs', async () => {
    getGroupLiveSessions.mockResolvedValue([
      { session_id: 's-router', user_id: 'u-karim', user_name: 'Karim', name: 'scenario-Routing lab · router', lab_run_id: 'run-1', lab_machine: 'router' },
      { session_id: 's-client', user_id: 'u-karim', user_name: 'Karim', name: 'scenario-Routing lab · client', lab_run_id: 'run-1', lab_machine: 'client' },
      { session_id: 's-shell', user_id: 'u-karim', user_name: 'Karim', name: 'Debian' }
    ])

    const wrapper = mountWall()
    await flushPromises()

    const lab = wrapper.find('.live-sessions-entry')
    expect(lab.findAll('[role="tab"]').map(tab => tab.text())).toEqual(['router', 'client'])
    expect(lab.findAll('.viewer-stub').map(v => [v.attributes('data-session-id'), v.text()]))
      .toEqual([['s-router', 'Routing lab']])

    await lab.findAll('[role="tab"]')[1].trigger('click')

    expect(lab.find('.viewer-stub').attributes('data-session-id')).toBe('s-client')
    expect(wrapper.findAll('.viewer-stub').map(v => v.text())).toEqual(['Routing lab', 'Debian'])
  })

  it('names the lab on the focused viewer and switches between its machines there', async () => {
    getGroupLiveSessions.mockResolvedValue([
      { session_id: 's-router', user_id: 'u-karim', user_name: 'Karim', name: 'Routing lab · router', lab_run_id: 'run-1', lab_machine: 'router' },
      { session_id: 's-client', user_id: 'u-karim', user_name: 'Karim', name: 'Routing lab · client', lab_run_id: 'run-1', lab_machine: 'client' }
    ])
    const wrapper = mountWall()
    await flushPromises()

    await wrapper.find('.viewer-stub').trigger('click')

    const focused = wrapper.find('.live-sessions-focused')
    expect(focused.find('.live-sessions-focused-lab').text()).toContain('Routing lab')
    await focused.findAll('[role="tab"]')[1].trigger('click')
    expect(focused.find('.viewer-stub').attributes('data-session-id')).toBe('s-client')
    expect(focused.find('.viewer-stub').text()).toBe('Karim')
  })

  it('keeps a learner’s place on the wall when their first terminal ends', async () => {
    localStorage.setItem('ocf-live-wall-order-grp-1', JSON.stringify({ v: 1, order: ['u-lea', 'u-karim'] }))
    getGroupLiveSessions.mockResolvedValue([
      { session_id: 's-k1', user_id: 'u-karim', user_name: 'Karim', name: 'Debian' },
      { session_id: 's-k2', user_id: 'u-karim', user_name: 'Karim', name: 'Ubuntu' },
      { session_id: 's-lea', user_id: 'u-lea', user_name: 'Lea', name: 'Alpine' }
    ])
    const wrapper = mountWall()
    await flushPromises()
    const names = () => learnerTiles(wrapper).map(t => t.find('.live-sessions-learner-name').text())
    expect(names()).toEqual(['Lea', 'Karim'])

    getGroupLiveSessions.mockResolvedValue([
      { session_id: 's-k2', user_id: 'u-karim', user_name: 'Karim', name: 'Ubuntu' },
      { session_id: 's-lea', user_id: 'u-lea', user_name: 'Lea', name: 'Alpine' }
    ])
    await wrapper.find('.live-sessions-header button').trigger('click')
    await flushPromises()

    expect(names()).toEqual(['Lea', 'Karim'])
  })
})
