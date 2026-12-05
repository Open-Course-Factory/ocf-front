/**
 * Starting a class on a lab of several machines: ocf-core refuses (409
 * lab_run_bulk_start), since each learner launches it as one lab run, and the
 * trainer is told so. (Harness from GroupScenariosTab-localMachines.test.ts.)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

const getGroupAssignments = vi.fn()
const bulkStartScenario = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({
  teacherService: {
    getGroupAssignments: (...a: any[]) => getGroupAssignments(...a),
    getAssignmentsProgress: vi.fn().mockResolvedValue([]),
    listGroupAvailableScenarios: vi.fn().mockResolvedValue([]),
    bulkStartScenario: (...a: any[]) => bulkStartScenario(...a),
  },
}))

let releaseBackends: (servers: unknown[]) => void = () => {}
const getBackends = vi.fn(() => new Promise(resolve => { releaseBackends = resolve }))
vi.mock('../../src/services/domain/terminal', () => ({
  terminalService: { getBackends: (...a: unknown[]) => getBackends(...a) },
}))

const showError = vi.fn()
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError: (...a: unknown[]) => showError(...a), showSuccess: vi.fn(), showConfirm: vi.fn(), showInfo: vi.fn(), showWarning: vi.fn() }),
}))

import GroupScenariosTab from '../../src/components/Groups/GroupScenariosTab.vue'
import { useTerminalBackendsStore } from '../../src/stores/terminalBackends'

const servers = [
  { id: 'main', name: 'Main', connected: true, is_default: true },
  { id: 'spare', name: 'Spare', connected: true, is_default: false },
]

const ASSIGNMENT = {
  id: 'a1', scenario_id: 'scn-1', group_id: 'g1', scope: 'group', is_active: true, backend: 'spare',
  scenario: { id: 'scn-1', name: 'lab', title: 'Lab', difficulty: 'beginner' },
}

async function mountTab(org: { organizationId?: string } = { organizationId: 'org-1' }, stubs: Record<string, boolean> = {}) {
  const wrapper = mount(GroupScenariosTab, {
    props: { groupId: 'g1', canEditGroup: true, ...org },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: {
        ScenarioImportModal: true, AssignScenarioModal: true,
        BulkStartScenarioModal: true, ScenarioAssignmentResultModal: true, RemoveAssignmentConfirmModal: true,
        ResetAssignmentModal: true, SessionDetailModal: true, ...stubs,
      },
    },
  })
  await flushPromises()
  return wrapper
}

describe('GroupScenariosTab — class start on a lab of several machines', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    getGroupAssignments.mockResolvedValue([{ ...ASSIGNMENT }])
  })

  it('tells the trainer that each learner launches the lab themselves', async () => {
    bulkStartScenario.mockRejectedValue({ response: { status: 409, data: { reason: 'lab_run_bulk_start', error: 'a lab of several machines is launched by each learner' } } })
    const wrapper = await mountTab({})
    wrapper.findComponent({ name: 'AssignmentCard' }).vm.$emit('bulk-start')
    await flushPromises()
    wrapper.findComponent({ name: 'BulkStartScenarioModal' }).vm.$emit('confirm')
    await flushPromises()

    expect(String(showError.mock.calls[0]?.[0])).toContain('Each learner launches this lab themselves')
  })
})
