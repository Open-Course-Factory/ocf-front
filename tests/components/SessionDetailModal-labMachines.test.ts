/**
 * A lab run of several machines in the teacher's run details: one entry per
 * machine, each opening that terminal's live view, as the single one does.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const mockGetSessionDetail = vi.fn()
const mockGetSessionCommands = vi.fn()
const mockSkipToStep = vi.fn()
const mockValidateStep = vi.fn()
const mockShowConfirm = vi.fn()

vi.mock('../../src/services/domain/scenario', () => ({
  teacherService: {
    getSessionDetail: (...a: any[]) => mockGetSessionDetail(...a),
    getSessionCommands: (...a: any[]) => mockGetSessionCommands(...a),
    skipToStep: (...a: any[]) => mockSkipToStep(...a),
    validateStep: (...a: any[]) => mockValidateStep(...a),
  },
}))

// Avoid pulling in element-plus etc. via the notification composable.
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError: vi.fn(), showSuccess: vi.fn(), showConfirm: (...a: any[]) => mockShowConfirm(...a) }),
}))

const downloaded: { csv: string }[] = []
vi.mock('../../src/utils/download', () => ({ downloadCsv: (csv: string) => downloaded.push({ csv }) }))

import SessionDetailModal from '../../src/components/Groups/SessionDetailModal.vue'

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

function mountModal(detail: Record<string, unknown>) {
  mockGetSessionDetail.mockResolvedValue({
    session_id: 'sess-1', user_id: 'u1', user_name: 'Alice', status: 'active',
    started_at: '2026-05-10T10:00:00.000Z', steps: [], ...detail
  })
  return mount(SessionDetailModal, {
    props: { visible: true, result: { session_id: 'sess-1', user_id: 'u1', status: 'active' }, groupId: 'g1' },
    global: {
      plugins: [createTestI18n()],
      stubs: { QuizAnswerReview: true, RouterLink: { props: ['to'], template: '<a :href="to.path + \'?group=\' + to.query.group"><slot /></a>' } }
    }
  })
}

describe('SessionDetailModal — the machines of a lab run', () => {
  beforeEach(() => vi.clearAllMocks())

  it('links each machine to its terminal\'s live view, the main one first', async () => {
    const wrapper = mountModal({
      terminal_session_id: 'term-router',
      machines: [{ name: 'router', terminal_session_id: 'term-router' }, { name: 'web', terminal_session_id: 'term-web' }]
    })
    await flushPromises()
    const links = wrapper.findAll('[data-testid="session-machine-link"]')
    expect(links.map(l => [l.text(), l.attributes('href')])).toEqual([
      ['router', '/terminal-session/term-router?group=g1'],
      ['web', '/terminal-session/term-web?group=g1']
    ])
  })

  it('shows no machine list for a run of one machine', async () => {
    const wrapper = mountModal({ terminal_session_id: 'term-1' })
    await flushPromises()
    expect(wrapper.find('[data-testid="session-machine-link"]').exists()).toBe(false)
  })
  it('reads the command history of the machine the teacher picks, the main one first', async () => {
    mockGetSessionCommands.mockImplementation((_g: string, _s: string, _l: number, _o: number, machine?: string) =>
      Promise.resolve({ commands: [{ session_uuid: 't', sequence_num: 1, command_text: machine === 'web' ? 'systemctl status nginx' : 'ip route', executed_at: '2026-05-10T10:01:00Z' }], total: 1 }))
    const wrapper = mountModal({
      terminal_session_id: 'term-router',
      machines: [{ name: 'router', terminal_session_id: 'term-router' }, { name: 'web', terminal_session_id: 'term-web' }]
    })
    await flushPromises()
    await wrapper.get('#detail-tab-commands').trigger('click')
    await flushPromises()

    const picker = wrapper.findAll('[data-testid="commands-machine"]')
    expect(picker.map(b => [b.text(), b.attributes('aria-pressed')])).toEqual([['router', 'true'], ['web', 'false']])
    expect(wrapper.get('.commands-table').text()).toContain('ip route')

    await picker[1].trigger('click')
    await flushPromises()
    expect(mockGetSessionCommands).toHaveBeenLastCalledWith('g1', 'sess-1', 100, 0, 'web')
    expect(wrapper.get('.commands-table').text()).toContain('systemctl status nginx')
  })

  it('shows no machine picker for a run of one machine', async () => {
    mockGetSessionCommands.mockResolvedValue({ commands: [], total: 0 })
    const wrapper = mountModal({ terminal_session_id: 'term-1' })
    await flushPromises()
    await wrapper.get('#detail-tab-commands').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="commands-machine"]').exists()).toBe(false)
  })
  it('exports every machine\'s commands in one CSV, with a Machine column', async () => {
    downloaded.length = 0
    mockGetSessionCommands.mockImplementation((_g: string, _s: string, _l: number, _o: number, machine?: string) =>
      Promise.resolve({
        commands: [{ session_uuid: 't', sequence_num: 1, command_text: machine === 'web' ? 'systemctl status nginx' : 'ip route', executed_at: machine === 'web' ? 1_700_000_060 : 1_700_000_000 }],
        total: 1
      }))
    const wrapper = mountModal({
      terminal_session_id: 'term-router',
      machines: [{ name: 'router', terminal_session_id: 'term-router' }, { name: 'web', terminal_session_id: 'term-web' }]
    })
    await flushPromises()
    await wrapper.get('#detail-tab-commands').trigger('click')
    await flushPromises()
    await wrapper.get('[data-testid="export-commands-csv"]').trigger('click')
    await flushPromises()

    const lines = downloaded[0].csv.split('\n')
    expect(lines[0]).toContain('Machine')
    expect(lines[1]).toContain('router')
    expect(lines[1]).toContain('ip route')
    expect(lines[2]).toContain('web')
    expect(lines[2]).toContain('systemctl status nginx')
  })
})
