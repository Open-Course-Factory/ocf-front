import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock axios at the HTTP boundary BEFORE importing the service.
vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn() }
    }
  }
}))

import axios from 'axios'
import { teacherService } from '../../src/services/domain/scenario/teacherService'
import type {
  SessionDetailResponse,
  SessionCommandsResponse,
  LearnerLiveProgress
} from '../../src/services/domain/scenario/teacherService'

const mockedAxios = vi.mocked(axios)

describe('teacherService.getSessionCommands', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('GETs the commands endpoint with default limit/offset', async () => {
    const payload: SessionCommandsResponse = {
      commands: [
        { session_uuid: 's1', sequence_num: 1, command_text: 'ls', executed_at: 1700000000 }
      ],
      total: 1,
      limit: 100,
      offset: 0
    }
    mockedAxios.get.mockResolvedValueOnce({ data: payload })

    const result = await teacherService.getSessionCommands('group-1', 'session-1')

    expect(mockedAxios.get).toHaveBeenCalledWith(
      '/teacher/groups/group-1/sessions/session-1/commands',
      { params: { limit: 100, offset: 0 } }
    )
    expect(result).toEqual(payload)
  })

  it('passes custom limit and offset', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: { commands: [], total: 0, limit: 50, offset: 100 }
    })

    await teacherService.getSessionCommands('group-1', 'session-1', 50, 100)

    expect(mockedAxios.get).toHaveBeenCalledWith(
      '/teacher/groups/group-1/sessions/session-1/commands',
      { params: { limit: 50, offset: 100 } }
    )
  })

  it('returns the raw response data shape', async () => {
    const payload: SessionCommandsResponse = {
      commands: [
        { session_uuid: 's', sequence_num: 1, command_text: 'echo hello', executed_at: 1700000100 },
        { session_uuid: 's', sequence_num: 2, command_text: 'pwd', executed_at: 1700000110 }
      ],
      total: 2,
      limit: 100,
      offset: 0
    }
    mockedAxios.get.mockResolvedValueOnce({ data: payload })

    const result = await teacherService.getSessionCommands('group-1', 'session-1')

    expect(result.commands).toHaveLength(2)
    expect(result.total).toBe(2)
    expect(result.commands[0].command_text).toBe('echo hello')
  })
})

describe('teacherService.getSessionDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('GETs the session detail endpoint and returns typed shape', async () => {
    const payload: SessionDetailResponse = {
      session_id: 'session-1',
      user_id: 'user-1',
      user_name: 'Alice',
      user_email: 'alice@example.com',
      scenario_id: 'scenario-1',
      scenario_title: 'Linux basics',
      status: 'in_progress',
      grade: 50,
      started_at: '2026-05-01T10:00:00Z',
      steps: [
        {
          step_order: 0,
          step_title: 'Step 1',
          step_type: 'terminal',
          status: 'completed',
          verify_attempts: 1,
          hints_revealed: 0,
          started_at: '2026-05-01T10:00:00Z',
          completed_at: '2026-05-01T10:05:00Z',
          time_spent_seconds: 300
        },
        {
          step_order: 1,
          step_title: 'Quiz',
          step_type: 'quiz',
          status: 'completed',
          verify_attempts: 1,
          hints_revealed: 0,
          started_at: '2026-05-01T10:05:00Z',
          completed_at: '2026-05-01T10:10:00Z',
          time_spent_seconds: 300,
          quiz_score: 0.66,
          questions: [
            {
              id: 'q1',
              order: 0,
              question_text: 'Pick A',
              question_type: 'multiple_choice',
              options: '["A","B","C"]',
              correct_answer: 'A',
              student_answer: 'A',
              is_correct: true,
              points: 1
            }
          ]
        }
      ]
    }
    mockedAxios.get.mockResolvedValueOnce({ data: payload })

    const result = await teacherService.getSessionDetail('group-1', 'session-1')

    expect(mockedAxios.get).toHaveBeenCalledWith(
      '/teacher/groups/group-1/sessions/session-1/detail'
    )
    // New fields are preserved through the typed call.
    expect(result.steps[0].started_at).toBe('2026-05-01T10:00:00Z')
    expect(result.steps[1].quiz_score).toBe(0.66)
    expect(result.steps[1].questions).toBeDefined()
    expect(result.steps[1].questions?.[0].is_correct).toBe(true)
    expect(result.steps[1].questions?.[0].options).toBe('["A","B","C"]')
  })

  it('tolerates missing optional fields (older sessions)', async () => {
    const payload: SessionDetailResponse = {
      session_id: 'session-1',
      user_id: 'user-1',
      scenario_id: 'scenario-1',
      scenario_title: 'Old scenario',
      status: 'completed',
      started_at: '2026-04-01T10:00:00Z',
      completed_at: '2026-04-01T10:30:00Z',
      steps: [
        {
          step_order: 0,
          step_title: 'Old step',
          status: 'completed',
          verify_attempts: 1,
          hints_revealed: 0,
          time_spent_seconds: 100
        }
      ]
    }
    mockedAxios.get.mockResolvedValueOnce({ data: payload })

    const result = await teacherService.getSessionDetail('group-1', 'session-1')

    expect(result.steps[0].started_at).toBeUndefined()
    expect(result.steps[0].questions).toBeUndefined()
  })
})

describe('teacherService.getGroupLiveProgress', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('GETs the live-progress endpoint of the class', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: [] })

    await teacherService.getGroupLiveProgress('group-1')

    expect(mockedAxios.get).toHaveBeenCalledWith('/teacher/groups/group-1/live-progress')
  })

  it('carries presence, position and results through on one row', async () => {
    const rows: LearnerLiveProgress[] = [
      {
        user_id: 'u-1',
        user_name: 'Léa Simon',
        user_email: 'lea@example.org',
        connected: true,
        terminal_session_id: 'sess-1',
        last_activity_at: '2026-08-04T09:41:00Z',
        idle: true,
        assignments: [
          {
            assignment_id: 'a-1',
            scenario_id: 'sc-1',
            scenario_title: 'Docker — the basics',
            deadline: '2026-08-04T18:00:00Z',
            session_id: 'ss-1',
            status: 'in_progress',
            session_status: 'abandoned',
            current_step: 3,
            current_step_title: 'Containers',
            total_steps: 6,
            current_step_elapsed_seconds: 840,
            hints_used: 2,
            started_at: '2026-08-04T09:00:00Z'
          }
        ]
      }
    ]
    mockedAxios.get.mockResolvedValueOnce({ data: rows })

    const result = await teacherService.getGroupLiveProgress('group-1')

    expect(result).toEqual(rows)
    // The raw session status survives alongside the collapsed three-value one.
    expect(result[0].assignments[0].status).toBe('in_progress')
    expect(result[0].assignments[0].session_status).toBe('abandoned')
  })

  it('reports a learner who has done nothing rather than dropping the row', async () => {
    const rows: LearnerLiveProgress[] = [
      {
        user_id: 'u-2',
        connected: false,
        idle: false,
        assignments: [
          {
            assignment_id: 'a-1',
            scenario_id: 'sc-1',
            scenario_title: 'Docker — the basics',
            status: 'not_started',
            current_step: 0,
            total_steps: 6,
            hints_used: 0
          }
        ]
      }
    ]
    mockedAxios.get.mockResolvedValueOnce({ data: rows })

    const result = await teacherService.getGroupLiveProgress('group-1')

    expect(result).toHaveLength(1)
    expect(result[0].assignments[0].status).toBe('not_started')
    expect(result[0].user_name).toBeUndefined()
  })

  it('answers with a list when the class has nothing to show', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: null })

    const result = await teacherService.getGroupLiveProgress('group-1')

    expect(result).toEqual([])
  })
})

describe('teacherService.getSessionDetailsBulk', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('POSTs to the bulk endpoint with session_ids body', async () => {
    const sessions: SessionDetailResponse[] = [
      {
        session_id: 's1',
        user_id: 'user-1',
        scenario_id: 'scenario-1',
        scenario_title: 'Linux basics',
        status: 'completed',
        started_at: '2026-05-01T10:00:00Z',
        steps: []
      },
      {
        session_id: 's2',
        user_id: 'user-2',
        scenario_id: 'scenario-1',
        scenario_title: 'Linux basics',
        status: 'completed',
        started_at: '2026-05-01T10:00:00Z',
        steps: []
      }
    ]
    mockedAxios.post.mockResolvedValueOnce({ data: { items: sessions } })

    await teacherService.getSessionDetailsBulk('group-1', ['s1', 's2'])

    expect(mockedAxios.post).toHaveBeenCalledWith(
      '/teacher/groups/group-1/sessions/details',
      { session_ids: ['s1', 's2'] }
    )
  })

  it('returns the items array, not the wrapper', async () => {
    const sessions: SessionDetailResponse[] = [
      {
        session_id: 'a',
        user_id: 'u',
        scenario_id: 'sc',
        scenario_title: 'X',
        status: 'completed',
        started_at: '2026-05-01T10:00:00Z',
        steps: []
      },
      {
        session_id: 'b',
        user_id: 'u',
        scenario_id: 'sc',
        scenario_title: 'X',
        status: 'completed',
        started_at: '2026-05-01T10:00:00Z',
        steps: []
      }
    ]
    mockedAxios.post.mockResolvedValueOnce({ data: { items: sessions } })

    const result = await teacherService.getSessionDetailsBulk('group-1', ['a', 'b'])

    expect(result).toEqual(sessions)
    expect(Array.isArray(result)).toBe(true)
    expect(result).toHaveLength(2)
  })

  it('returns empty array when items is missing or null', async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: {} })

    const result = await teacherService.getSessionDetailsBulk('group-1', [])

    expect(result).toEqual([])
  })
})

describe('teacherService.bulkStartScenario', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ocf-core resolves the distribution from the scenario itself and ignores
  // any instance_type the client sends; only the backend is the teacher's call.
  it('POSTs only the chosen backend, never a distribution', async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: { created: 3 } })

    await teacherService.bulkStartScenario('group-1', 'scenario-1', { backend: 'backend-a' })

    expect(mockedAxios.post).toHaveBeenCalledWith(
      '/teacher/groups/group-1/scenarios/scenario-1/bulk-start',
      { backend: 'backend-a' },
      expect.objectContaining({ timeout: expect.any(Number) })
    )
  })

  it('POSTs an empty body when no backend is chosen', async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: { created: 3 } })

    await teacherService.bulkStartScenario('group-1', 'scenario-1', {})

    expect(mockedAxios.post.mock.calls[0][1]).toEqual({})
  })
})

describe('teacherService.setAssignmentActive', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('PATCHes is_active=false to hide the scenario from learners', async () => {
    mockedAxios.patch.mockResolvedValueOnce({ data: null })

    await teacherService.setAssignmentActive('assign-1', false)

    expect(mockedAxios.patch).toHaveBeenCalledWith('/scenario-assignments/assign-1', { is_active: false })
  })

  it('PATCHes is_active=true to show it again', async () => {
    mockedAxios.patch.mockResolvedValueOnce({ data: null })

    await teacherService.setAssignmentActive('assign-1', true)

    expect(mockedAxios.patch).toHaveBeenCalledWith('/scenario-assignments/assign-1', { is_active: true })
  })
})

describe('teacherService.setStepGate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('PUTs the 1-based step number and returns the gate now in force', async () => {
    mockedAxios.put.mockResolvedValue({ data: { step_gate: 3 } })

    const gate = await teacherService.setStepGate('g-1', 'sc-1', 3)

    expect(mockedAxios.put).toHaveBeenCalledWith(
      '/teacher/groups/g-1/scenarios/sc-1/step-gate',
      { step_number: 3 }
    )
    expect(gate).toBe(3)
  })

  it('sends null to release everyone', async () => {
    mockedAxios.put.mockResolvedValue({ data: { step_gate: null } })

    const gate = await teacherService.setStepGate('g-1', 'sc-1', null)

    expect(mockedAxios.put).toHaveBeenCalledWith(
      '/teacher/groups/g-1/scenarios/sc-1/step-gate',
      { step_number: null }
    )
    expect(gate).toBeNull()
  })
})

describe('teacherService.setPortExposure', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('PATCHes only the flag and returns it, though the API answers 204 with no body', async () => {
    mockedAxios.patch.mockResolvedValueOnce({ status: 204, data: '' })

    const allowed = await teacherService.setPortExposure('sc-1', true)

    expect(mockedAxios.patch).toHaveBeenCalledWith('/scenarios/sc-1', { port_exposure_allowed: true })
    expect(allowed).toBe(true)
  })
})

describe('teacherService.getGroupAssignments', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // The generic list answers 20 rows a page by default: a class with more
  // assignments lost the rest from its Labs tab.
  it('reads every page of the class\'s assignments', async () => {
    const page = (n: number, from: number) => Array.from({ length: n }, (_, i) => ({ id: `a${from + i}` }))
    mockedAxios.get
      .mockResolvedValueOnce({ data: { data: page(100, 0), hasNextPage: true } })
      .mockResolvedValueOnce({ data: { data: page(5, 100), hasNextPage: false } })

    const result = await teacherService.getGroupAssignments('group-1')

    expect(result).toHaveLength(105)
    expect(mockedAxios.get).toHaveBeenCalledWith('/scenario-assignments', { params: { group_id: 'group-1', page: 2, size: 100 } })
  })
})
