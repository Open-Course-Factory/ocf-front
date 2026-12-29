/** How the labs offered and the runs made become one list, laid out by class and learning path. */
import { describe, it, expect } from 'vitest'
import { ref } from 'vue'
import { examHandedIn, useMyLabs } from '../../src/composables/useMyLabs'
import type { AvailableScenario, MyScenarioSession } from '../../src/services/domain/scenario'

const lab = (id: string, extra: Partial<AvailableScenario> = {}): AvailableScenario => ({ id, name: id, title: id, launchable: true, ...extra })
const place = (group: string, path = '', deadline?: string, position = 1) => ({
  group_id: group || undefined, group_name: group && `Class ${group}`, course_name: '', deadline,
  ...(path && { learning_path_id: `p-${path}`, learning_path_title: path, path_position: position, path_lab_count: 3 })
})
const run = (scenario_id: string, extra: Partial<MyScenarioSession> = {}) => ({
  id: `${scenario_id}-run`, scenario_id, scenario_title: scenario_id, status: 'completed', started_at: '2026-12-01T10:00:00Z', completed_steps: 2, total_steps: 4, ...extra
}) as MyScenarioSession

const mine = (labs: AvailableScenario[], runs: MyScenarioSession[] = []) => useMyLabs(ref(labs), ref(runs))
const standing = (view: ReturnType<typeof mine>) => Object.fromEntries(view.labs.value.map(found => [found.id, found.standing]))
const layout = (view: ReturnType<typeof mine>) => view.sections.value.map(section => [section.kind, section.className, section.path, ...section.labs.map(({ lab: found }) => found.id)])

describe('useMyLabs', () => {
  it('says of each lab whether it is to do, under way or finished', () => {
    const view = mine([lab('new'), lab('going'), lab('done'), lab('givenUp'), lab('cut'), lab('handedIn', { exam_locked: true })], [
      run('going', { status: 'active', resumable: true }), run('done'), run('givenUp', { status: 'abandoned' }),
      run('cut', { status: 'active', resumable: false })
    ])

    expect(standing(view)).toEqual({ new: 'todo', going: 'going', done: 'done', givenUp: 'todo', cut: 'todo', handedIn: 'done' })
  })

  it('trusts the run the launch would find over an older list of runs', () => {
    const view = mine([lab('a', { launchable: false, block_reason: 'session_exists', active_session_id: 'live', active_terminal_session_id: 't', active_session_resume_mode: 'paused' })], [run('a')])

    expect(view.labs.value[0]).toMatchObject({ standing: 'going', run: { id: 'live', terminal_session_id: 't', resume_mode: 'paused', resumable: true } })
    expect(view.labs.value[0].earlier.map(made => made.id)).toEqual(['a-run'])
  })

  it('shows the attempt that counts, keeps the others, and the best published grade', () => {
    const view = mine([lab('a')], [
      run('a', { id: 'last', status: 'abandoned' }), run('a', { id: 'second', grade: 60 }), run('a', { id: 'first', grade: 90 }),
      run('a', { id: 'hidden', grade: 100, grade_withheld: true })
    ])

    expect(view.labs.value[0]).toMatchObject({ run: { id: 'second' }, bestGrade: 90 })
    expect(view.labs.value[0].earlier.map(made => made.id)).toEqual(['last', 'first', 'hidden'])
  })

  it('counts an author\'s trial only while it runs', () => {
    const view = mine([lab('tried'), lab('trying')], [run('tried', { is_preview: true }), run('trying', { is_preview: true, status: 'active', resumable: true })])

    expect(standing(view)).toEqual({ tried: 'todo', trying: 'going' })
  })

  it('lays the labs out by class and learning path, in its order, then the open ones, then those played elsewhere', () => {
    const view = mine([
      lab('open'), lab('admin', { admin_only: true }),
      lab('loose', { assignments: [place('a', '', '2026-12-30T00:00:00Z')] }),
      lab('sooner', { assignments: [place('a', '', '2026-12-20T00:00:00Z')] }),
      lab('third', { assignments: [place('a', 'Networks', undefined, 3)] }),
      lab('first', { assignments: [place('a', 'Networks', '2026-12-30T00:00:00Z', 1)] }),
      lab('gone-from-path', { assignments: [place('a', 'Networks', undefined, 0)] }),
      lab('linux', { assignments: [place('a', 'Linux')] })
    ], [run('gone')])

    expect(layout(view)).toEqual([
      ['class', 'Class a', 'Linux', 'linux'],
      ['class', 'Class a', 'Networks', 'first', 'third', 'gone-from-path'],
      ['class', 'Class a', '', 'sooner', 'loose'],
      ['open', '', '', 'open'], ['admin', '', '', 'admin'], ['past', '', '', 'gone']
    ])
    expect(view.severalClasses.value).toBe(false)
  })

  it('shows a lab in each class that gives it, and not a second time for the organization', () => {
    const view = mine([lab('shared', { assignments: [place(''), place('b', 'Linux'), place('a', 'Linux')] }), lab('everyone', { assignments: [place('')] })])

    expect(layout(view)).toEqual([['class', 'Class a', 'Linux', 'shared'], ['class', 'Class b', 'Linux', 'shared'], ['class', '', '', 'everyone']])
    expect(view.severalClasses.value).toBe(true)
    expect(view.labs.value, 'one lab, whatever the classes').toHaveLength(2)
  })

  it('goes back first to the lab started last', () => {
    const under = (id: string, started_at: string) => run(id, { status: 'active', resumable: true, started_at })
    const view = mine([lab('old'), lab('recent')], [under('old', '2026-12-01T10:00:00Z'), under('recent', '2026-12-10T10:00:00Z')])

    expect(view.current.value?.id).toBe('recent')
    expect(mine([lab('a')], [run('a')]).current.value).toBeNull()
  })
})

describe('examHandedIn', () => {
  const labOf = (scenarios: AvailableScenario[], runs: object[]) => useMyLabs(ref(scenarios), ref(runs as MyScenarioSession[])).labs.value[0]

  it('says an exam was handed in when the lab says so, or its run does', () => {
    expect(examHandedIn(labOf([lab('exam', { exam_locked: true })], []))).toBe(true)
    expect(examHandedIn(labOf([], [run('gone', { exam_locked: true })]))).toBe(true)
    expect(examHandedIn(labOf([lab('shell')], [run('shell')]))).toBe(false)
  })
})

