/**
 * Where each learner of a class is, and whom the trainer goes to first.
 *
 * ocf-core says who is present on a lab, who waits and who needs help; these
 * tests are about what the page makes of it: one state per learner, the order
 * of the list, the filters, and the spread over the steps of each lab.
 */
import { describe, it, expect } from 'vitest'
import { ref } from 'vue'
import { useClassLive, ALL_LABS } from '../../src/composables/useClassLive'
import type { LearnerAssignmentProgress, LearnerLiveProgress } from '../../src/services/domain/scenario/teacherService'

const lab = (overrides: Partial<LearnerAssignmentProgress> = {}): LearnerAssignmentProgress => ({
  assignment_id: 'shell', scenario_id: 'sc-shell', scenario_title: 'Shell basics', status: 'not_started',
  current_step: 0, current_step_number: 0, total_steps: 6, hints_used: 0, failed_attempts: 0,
  waiting_at_gate: false, present: false, needs_help: false, ...overrides
})
const on = (step: number, overrides: Partial<LearnerAssignmentProgress> = {}) =>
  lab({ status: 'in_progress', session_status: 'active', present: true, current_step_number: step, current_step_elapsed_seconds: 120, ...overrides })
const network = (entry: LearnerAssignmentProgress) =>
  ({ ...entry, assignment_id: 'net', scenario_id: 'sc-net', scenario_title: 'Two networks' })
const learner = (name: string, ...assignments: LearnerAssignmentProgress[]): LearnerLiveProgress =>
  ({ user_id: name, user_name: name, connected: assignments.some(a => a.present), idle: false, assignments })

const live = (learners: LearnerLiveProgress[], chosen = ALL_LABS) => useClassLive(ref(learners), ref(chosen))
const states = (view: ReturnType<typeof live>) => Object.fromEntries(view.rows.value.map(row => [row.name, row.state]))

describe('useClassLive', () => {
  it('gives each learner of a lab one state', () => {
    const view = live([
      learner('Helped', on(4, { needs_help: true })),
      learner('Held', on(5, { waiting_at_gate: true })),
      learner('Working', on(3)),
      learner('Finished', lab({ status: 'completed' })),
      learner('Left', on(2, { present: false })),
      learner('GaveUp', on(2, { present: false, session_status: 'abandoned' })),
      learner('NoMachine', on(1, { present: false, session_status: 'setup_failed' })),
      learner('Starting', on(1, { present: false, session_status: 'provisioning' }))
    ], 'shell')

    expect(states(view)).toEqual({
      Helped: 'help', Held: 'waiting', Working: 'working', Finished: 'done',
      Left: 'away', GaveUp: 'away', NoMachine: 'help', Starting: 'working'
    })
  })

  it('on one lab, lists who opened it and names the others apart', () => {
    const view = live([learner('Here', on(1), network(lab())), learner('Elsewhere', lab(), network(on(2)))], 'shell')

    expect(view.rows.value.map(row => row.name)).toEqual(['Here'])
    expect(view.missing.value).toEqual(['Elsewhere'])
  })

  it('on all labs, shows each learner on the lab they are on, and never leaves anybody out', () => {
    const view = live([
      learner('Second', on(2, { present: false }), network(on(3))),
      learner('Nowhere', lab(), network(lab())),
      learner('AllDone', lab({ status: 'completed' }), network(lab({ status: 'completed' }))),
      learner('OneDone', lab({ status: 'completed' }), network(lab())),
      learner('Unassigned')
    ])

    expect(states(view)).toEqual({ Second: 'working', Nowhere: 'away', AllDone: 'done', OneDone: 'away', Unassigned: 'away' })
    expect(view.rows.value.find(row => row.name === 'Second')?.lab?.assignment_id).toBe('net')
  })

  // Two machines running: ocf-core names the one opened last.
  it('tells a learner who works on something else from an absent one', () => {
    const working = (name: string, current_lab: LearnerLiveProgress['current_lab'], ...labs: LearnerAssignmentProgress[]) =>
      ({ ...learner(name, ...labs), connected: true, terminal_session_id: `m-${name}`, current_lab })
    const view = live([
      working('PublicLab', { scenario_id: 'sc-public', title: 'Docker' }, lab()),
      working('LeftForIt', { scenario_id: 'sc-public', title: 'Docker' }, on(2, { present: false })),
      working('FreeMachine', undefined, lab()),
      working('StillOnFinished', { scenario_id: 'sc-shell', title: 'Shell basics' }, lab({ status: 'completed' }), network(lab())),
      learner('Nowhere', lab())
    ])

    expect(Object.fromEntries(view.rows.value.map(row => [row.name, [row.state, row.elsewhereOn, row.terminalId]]))).toEqual({
      PublicLab: ['elsewhere', 'Docker', 'm-PublicLab'],
      LeftForIt: ['elsewhere', 'Docker', 'm-LeftForIt'],
      FreeMachine: ['elsewhere', undefined, 'm-FreeMachine'],
      StillOnFinished: ['done', undefined, 'm-StillOnFinished'],
      Nowhere: ['away', undefined, undefined]
    })
  })

  it('on one lab, says which other lab of the class a learner went to', () => {
    const view = live([learner('Moved', on(2, { present: false }), network(on(1)))], 'shell')

    expect(view.rows.value[0]).toMatchObject({ state: 'elsewhere', elsewhereOn: 'Two networks' })
  })

  it('with two labs under way, takes the one whose machine was opened last', () => {
    const both = learner('Both', on(1, { terminal_session_id: 'm-old' }), network(on(1, { terminal_session_id: 'm-new' })))
    both.terminal_session_id = 'm-new'

    expect(live([both]).rows.value[0].lab?.assignment_id).toBe('net')
  })

  it('puts first those to help, the longest stuck before the others', () => {
    const view = live([
      learner('Zoe', on(1)),
      learner('Abel', on(1)),
      learner('Done', lab({ status: 'completed' })),
      learner('Held', on(1, { waiting_at_gate: true })),
      learner('Away', lab()),
      learner('Stuck5', on(1, { needs_help: true, current_step_elapsed_seconds: 300 })),
      learner('Stuck9', on(1, { needs_help: true, current_step_elapsed_seconds: 540 }))
    ])

    expect(view.rows.value.map(row => row.name)).toEqual(['Stuck9', 'Stuck5', 'Held', 'Away', 'Abel', 'Zoe', 'Done'])
  })

  it('counts each state', () => {
    const view = live([learner('A', on(1)), learner('B', on(1)), learner('C', lab())])

    expect(view.counts.value).toEqual({ help: 0, waiting: 0, away: 1, elsewhere: 0, working: 2, done: 0 })
  })

  it('lists the labs of the class with how many are on each', () => {
    const view = live([learner('A', on(1), network(lab())), learner('B', on(1, { present: false }), network(on(1)))])

    expect(view.labs.value.map(option => [option.title, option.present])).toEqual([['Shell basics', 1], ['Two networks', 1]])
  })

  it('falls back to all labs when the chosen one is no longer assigned', () => {
    const view = live([learner('A', on(1))], 'gone')

    expect(view.chosenLab.value).toBeNull()
    expect(view.rows.value).toHaveLength(1)
  })

  it('spreads those who opened a lab over its steps, the finished last', () => {
    const view = live([
      learner('A', on(3)), learner('B', on(3, { needs_help: true })), learner('C', on(5)),
      learner('D', lab({ status: 'completed' })), learner('E', lab()),
      learner('Quit', on(1, { present: false, session_status: 'abandoned' }))
    ], 'shell')

    expect(view.tracks.value).toHaveLength(1)
    expect(view.tracks.value[0].stops).toEqual([
      { step: 3, count: 2, needsHelp: true }, { step: 5, count: 1, needsHelp: false }
    ])
    expect(view.tracks.value[0].done).toBe(1)
  })

  it('on all labs, draws the labs somebody is on', () => {
    const view = live([learner('A', on(1), network(lab({ status: 'completed' })))])

    expect(view.tracks.value.map(track => track.lab.title)).toEqual(['Shell basics'])
  })

  it('names a learner by whatever identity arrived', () => {
    const anonymous = { ...learner('x', on(1)), user_name: undefined, user_email: 'x@example.org' }

    expect(live([anonymous]).rows.value[0].name).toBe('x@example.org')
  })
})
