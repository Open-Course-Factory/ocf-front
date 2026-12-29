/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

import axios from 'axios'
import { fetchEveryPage } from '../../core/http/fetchEveryPage'
import type { AssignmentProgress } from '../../../types/groupScenarios'
import type { LaunchCheckResult, VerifyStepResponse } from './scenarioSessionService'

// Per-question result on a quiz step (returned by /detail endpoint)
export interface SessionStepQuestionDetail {
  id: string
  order: number
  question_text: string
  // multiple_choice | free_text | true_false (multi_answer returned by some scenarios is also tolerated)
  question_type: string
  // JSON-encoded array string for multiple_choice; absent or empty otherwise
  options?: string
  correct_answer: string
  student_answer: string
  is_correct: boolean
  points: number
  explanation?: string
  // Set on a question scored by the option picked: show earned/max points,
  // not right/wrong. JSON-encoded int array, one per option.
  option_points?: string
  earned_points?: number
  max_points?: number
}

// Step shape inside SessionDetailResponse — mirror of backend GET /teacher/groups/:gid/sessions/:sid/detail
export interface SessionStepDetail {
  step_order: number
  step_title: string
  // 'terminal' | 'flag' | 'info' | 'quiz' | 'survey' (defaults to terminal when empty)
  step_type?: string
  status: string
  verify_attempts: number
  hints_revealed: number
  // ISO timestamp; nil when previous step has not been completed yet
  started_at?: string
  completed_at?: string
  time_spent_seconds: number
  // 0..1 — only set for quiz steps
  quiz_score?: number
  // Present only for quiz steps; absent (or empty) for non-quiz steps
  questions?: SessionStepQuestionDetail[]
}

export interface SessionDetailResponse {
  session_id: string
  user_id: string
  user_name?: string
  user_email?: string
  scenario_id: string
  scenario_title: string
  status: string
  // 0..1 (terminal/flag/info contribute 1.0 if completed, quiz contributes its quiz_score)
  grade?: number
  // Sum of correct quiz answers + correct flag captures across the session
  correct_count?: number
  // Total quiz questions + count of flag-bearing steps in the scenario (static per scenario)
  total_correct_possible?: number
  started_at: string
  completed_at?: string
  // A lab run's machines and their terminals, the main one first; absent for
  // a run of one machine.
  machines?: { name: string, terminal_session_id: string }[]
  steps: SessionStepDetail[]
}

export interface SessionCommand {
  session_uuid: string
  sequence_num: number
  command_text: string
  // unix seconds
  executed_at: number
}

export interface SessionCommandsResponse {
  commands: SessionCommand[]
  total: number
  limit: number
  offset: number
}

// Shape of one row in the paginated result list returned by
// GET /teacher/groups/:groupId/scenarios/:scenarioId/results.
// Owned here so views (GroupScenariosTab, future teacher dashboards) all
// agree on the contract — see issue #204.
export interface ScenarioResultItem {
  session_id: string
  user_id: string
  user_name?: string
  user_email?: string
  status: string
  grade?: number
  current_step: number
  total_steps: number
  completed_steps: number
  total_hints_used: number
  started_at: string
  completed_at?: string
}

// Aggregates for one scenario within one group, returned by
// GET /teacher/groups/:groupId/scenarios/:scenarioId/analytics.
// Mirror of services.ScenarioAnalytics in ocf-core — the field names differ from
// the column labels the analytics table shows, so keep them in step with the Go
// struct rather than with the UI.
export interface ScenarioAnalytics {
  total_sessions: number
  completed_count: number
  // Percentage 0..100 of SESSIONS: completed sessions over total sessions, so a
  // learner who retries counts once per attempt.
  //
  // Not the same metric as TeacherGroupAssignment.class_completion_rate, which
  // counts distinct MEMBERS over the class size. Same shape, different
  // population — they must not be unified under one name or swapped for each
  // other. Mirrors the note on both Go declarations.
  completion_rate: number
  // Absent when no completed session carries a grade
  avg_grade?: number
  // Absent when no session has completed yet
  avg_completion_time_seconds?: number
}

// One scenario assignment on a "Mes classes" console row, with the class's
// progress on it. Mirror of services.TeacherGroupAssignment in ocf-core.
export interface TeacherGroupAssignment {
  assignment_id: string
  scenario_id: string
  scenario_title: string
  start_date?: string
  deadline?: string
  // Distinct ACTIVE APPRENANTS who started / completed — not session counts and
  // not teaching staff (ocf-core !361): a teacher walking through their own
  // scenario is preparation, not class progress.
  started_count: number
  completed_count: number
  // Percentage 0..100 of the CLASS: distinct apprenants who completed over
  // TeacherGroupSummary.learner_count, so a learner who retries still counts
  // once and an enrolled teacher neither dilutes the rate nor pushes it past 100.
  //
  // Not the same metric as ScenarioAnalytics.completion_rate, which counts
  // completed SESSIONS over total sessions. The differing name is deliberate
  // (ocf-core !357): same shape, different population, so they must not be
  // unified or swapped. Mirrors the note on both Go declarations.
  class_completion_rate: number
  // Average grade over completed sessions, on the same 0..100 scale as
  // ScenarioResultItem.grade. Null until somebody finishes.
  avg_grade?: number | null
}

// One class the caller owns or manages, as the console lists it. Mirror of
// services.TeacherGroupSummary in ocf-core (GET /teacher/groups).
//
// Archived and expired classes are returned flagged rather than omitted, so a
// consumer that hides them is hiding them on purpose.
// One learner's run of a lab prepared for their class (ocf-core's
// LabPreparationOutput). reason is a launch check code for a refusal.
export interface LabPreparation {
  user_id: string
  status: 'waiting' | 'preparing' | 'ready' | 'refused' | 'failed' | 'cancelled'
  reason?: string
  message?: string
  scenario_session_id?: string
}

export interface TeacherGroupSummary {
  group_id: string
  name: string
  display_name: string
  organization_id?: string
  caller_role: 'owner' | 'manager'
  /** Set once the class is archived — the one flag `isInactiveClass` reads. */
  archived_at?: string | null
  /** Derived from archived_at on the backend; transitional, never branch on it. */
  is_active: boolean
  expires_at?: string
  /** Expiry passed but not archived yet: a hint, the hourly cron archives it. */
  is_expired: boolean
  /**
   * The WHOLE active roster, teaching staff included — the capacity figure, what
   * fills against ClassGroup.max_members and what an invitation consumes.
   *
   * Deliberately NOT the number of apprenants: the class creator is enrolled with
   * the owner role, so a class of 3 students taught by one teacher reports
   * member_count 4 and `learner_count` 3. Every learner-facing figure below reads
   * the other one. Mirrors services.TeacherGroupSummary.MemberCount.
   */
  member_count: number
  /**
   * The APPRENANTS — active memberships in core's LearnerRoles (issue #480,
   * ocf-core !361). The denominator of every learner-facing figure on the row:
   * "X/N connectés", "3/N ont terminé", and the population `idle_member_count`
   * and `live_session_count` are counted over.
   *
   * Core !361 always sends it, so 0 there is a real answer — a class of staff
   * only. It stays optional for the backends that predate !361, where absent
   * means "not reported"; `classLearnerCount` below is the one place that turns
   * an absent one into the roster count, and nothing may turn it into a zero.
   */
  learner_count?: number
  /** Terminal sessions of those APPRENANTS running right now (ocf-core !361). */
  live_session_count: number
  /**
   * APPRENANTS whose scenario progress has been stale for longer than
   * `idle_threshold_minutes` — the "stuck learner" detector (core !360, narrowed
   * to learners in !361).
   *
   * Idle means no scenario event (step, verify, hint, quiz) in that window, NOT
   * an absence of keystrokes and NOT a disconnection: a learner reading a long
   * instruction counts as idle, and one who closed the tab does not appear here
   * at all. Any label built from it has to stay in that register.
   *
   * Core !360 always sends it, so 0 there is a real answer — nobody is stuck.
   * It stays optional for the backends that predate !360, where absent means
   * "not reported" rather than zero. Both render nothing, so no caller has to
   * tell them apart; none may turn absent INTO a zero either.
   */
  idle_member_count?: number

  /** The window, in minutes, `idle_member_count` was computed over. */
  idle_threshold_minutes?: number
  assignments: TeacherGroupAssignment[]
  /**
   * A group's class (#455, ocf-core !885): its id and its name, sent even when
   * the caller does not run the class. Both are absent on a class.
   */
  parent_group_id?: string
  parent_display_name?: string
  /** The class's training days, YYYY-MM-DD; always a list, maybe empty. */
  course_days: string[]
}

/**
 * A class that has been archived — by its teacher, or by the hourly cron once
 * its expiry passed (ocf-core#491).
 *
 * The one definition of "not a class you teach today": the console folds these
 * away, and the row mutes and re-labels itself from the same predicate. Two
 * copies of this rule would let the list and the row disagree about the very
 * same class. It deliberately ignores `is_expired`: an expired class is an
 * archive PENDING, still open until the backend stamps it.
 */
export function isInactiveClass(summary: Pick<TeacherGroupSummary, 'archived_at'>): boolean {
  return !!summary.archived_at
}

/** What a class is called on screen, wherever it is shown. */
export function classDisplayName(summary: TeacherGroupSummary): string {
  return summary.display_name || summary.name
}

/**
 * How many APPRENANTS a class has — the denominator every learner-facing figure
 * is stated over: how many are connected, how many finished a scenario.
 *
 * The single home of the pre-!361 fallback. A backend that does not report
 * `learner_count` yet leaves the console counting the whole roster, exactly as
 * it did before this rule existed — one class over-counted by its teachers is
 * better than one class reported empty. An explicit 0 is an answer and stays 0:
 * a class of teaching staff has no apprenant, and `??` is what tells the two
 * apart. Never re-derive this from a roster's roles; core's LearnerRoles owns
 * who is an apprenant.
 */
export function classLearnerCount(summary: TeacherGroupSummary): number {
  return summary.learner_count ?? summary.member_count
}

// The three-value standing the class view renders. Mirror of the
// LearnerStatus* constants in ocf-core services/teacherLiveProgressService.go.
export type LearnerAssignmentStatus = 'not_started' | 'in_progress' | 'completed'

// Where one learner stands on one of the class's active assignments. Mirror of
// services.LearnerAssignmentProgress in ocf-core.
//
// An assignment the learner never opened is returned all-zero with
// status 'not_started' rather than omitted — "assigned, untouched" is a state
// the class view must show, not a gap.
export interface LearnerAssignmentProgress {
  assignment_id: string
  scenario_id: string
  scenario_title: string
  // Its place in the class's learning path (dto.PathPlace); absent for a lab on its own.
  learning_path_id?: string
  learning_path_title?: string
  path_position?: number
  path_lab_count?: number
  deadline?: string
  // The attempt this row describes; absent when not started.
  session_id?: string
  status: LearnerAssignmentStatus
  // The RAW scenario_sessions.status behind `status`, absent when not started.
  // `status` collapses every non-completed attempt into 'in_progress', so an
  // abandoned or setup_failed run is only visible here — render it as an
  // annotation rather than folding it into the three statuses.
  session_status?: string
  // The raw step order: its base varies by authoring path (most scenarios
  // start at 0), so never place a learner with it — use current_step_number.
  current_step: number
  // 1-based position of the current step among the scenario's steps; 0 when
  // not started. The column the learner sits in.
  current_step_number: number
  current_step_title?: string
  total_steps: number
  // How long the learner has been on the step they are on now. Absent unless
  // the attempt is in progress. Computed server-side at fetch time, so it is
  // stale by up to one polling interval and must not be ticked locally.
  current_step_elapsed_seconds?: number
  hints_used: number
  // 0..100, same scale as ScenarioResultItem.grade. Absent until graded.
  grade?: number
  started_at?: string
  completed_at?: string
  // 1-based number of the step the teacher holds the class before; absent
  // when the assignment is open. Same value on every row of the assignment.
  step_gate?: number
  // The learner finished the step before the gate and waits for its release.
  waiting_at_gate: boolean
  // Failed checks on the current step; 0 once it is done.
  failed_attempts: number
  // The attempt's machine while it is live in this class.
  terminal_session_id?: string
  // On this lab now: its machine runs or, on a lab without one, the learner
  // answered something lately. Decided by ocf-core, as needs_help is.
  present: boolean
  // Present and stuck on the step, by failed checks or by doing nothing.
  needs_help: boolean
}

// One row of the merged class view: who the learner is, whether they are
// present, and where they stand on each of the class's assignments. Mirror of
// services.LearnerLiveProgress in ocf-core (GET /teacher/groups/:id/live-progress).
//
// Every ACTIVE member of the class gets a row, including one who has done
// nothing — the surface invigilates exams, so a missing learner would read as
// "nobody to worry about".
export interface LearnerLiveProgress {
  user_id: string
  user_name?: string
  user_email?: string
  // A terminal session alive right now AND supervisable in the class's
  // organization — the same rule the supervision wall lists tiles by.
  connected: boolean
  // The live session the "watch" action targets. Absent when not connected.
  terminal_session_id?: string
  // The lab their live machine runs, assigned to the class or not. Absent when
  // not connected, and on a machine started without a lab.
  current_lab?: { scenario_id: string, title: string }
  // Most recent SCENARIO interaction (verify, hint, quiz, step completion),
  // not keystrokes: ocf-core stores no per-command timestamp.
  last_activity_at?: string
  // Present, but no scenario activity for the backend's idle threshold —
  // computed by isLearnerIdle in ocf-core so this view and the "N inactifs"
  // badge on the classes console cannot disagree. Never re-derive it here.
  //
  // A learner with no live session is ABSENT (connected=false), not idle: the
  // two states mean different things and must stay distinguishable.
  idle: boolean
  assignments: LearnerAssignmentProgress[]
}

// GET /teacher/groups/:groupId/participation-report: recorded activity over a
// period. Evidence of activity, not of hours attended.
export interface ParticipationDay {
  date: string
  commands: number
  first_activity: string
  last_activity: string
}

export interface ScenarioParticipation {
  title: string
  status: string
  grade?: number
  steps_completed: number
  steps_total: number
  verify_attempts: number
  /** Checked on the learner's own machine (a run in their browser): their word. */
  self_reported?: boolean
}

export interface LearnerParticipation {
  user_id: string
  name: string
  email: string
  has_left: boolean
  commands: number // on the reported days
  days: ParticipationDay[]
  scenarios: ScenarioParticipation[]
}

export interface ActivityDay {
  date: string
  active_learners: number
}

export interface ParticipationReport {
  title: string
  organization_name: string
  organization_siret: string
  organization_declaration_number: string
  convention_reference: string
  from: string
  to: string // last day, inclusive
  timezone: string
  generated_at: string
  trainers: string[]
  days: string[] // the report's columns
  activity_days: ActivityDay[] // every day with activity, reported or not
  other_activity_days: number
  learners: LearnerParticipation[]
  commands_available: boolean
}

export const teacherService = {
  // --- Cross-class overview ---

  // Every class the caller owns or manages, with its live sessions and
  // assignment progress, in one request. The console renders this list and the
  // group cards read their live counts from the same response — see
  // stores/teacherGroups.ts.
  async getManagedGroups(): Promise<TeacherGroupSummary[]> {
    const response = await axios.get('/teacher/groups')
    return Array.isArray(response.data) ? response.data : []
  },

  // One row per active member of the class, joining supervision presence with
  // scenario position and assignment results — the data behind the merged
  // "Classe en direct" view (issue #310). Always an array: an unknown class, a
  // class with no member and a class with no assignment all list nothing.
  async getGroupLiveProgress(groupId: string): Promise<LearnerLiveProgress[]> {
    const response = await axios.get(`/teacher/groups/${groupId}/live-progress`)
    return Array.isArray(response.data) ? response.data : []
  },

  // No course days reports every day with activity.
  async getParticipationReport(groupId: string, from: string, to: string, timezone: string, courseDays: string[]): Promise<ParticipationReport> {
    const response = await axios.get(`/teacher/groups/${groupId}/participation-report`, {
      params: { from, to, tz: timezone, days: courseDays.join(',') || undefined },
    })
    return response.data
  },

  async saveConventionReference(groupId: string, conventionReference: string): Promise<void> {
    await axios.patch(`/class-groups/${groupId}`, { convention_reference: conventionReference })
  },

  // --- Group scenario assignment operations ---

  async getGroupAssignments(groupId: string): Promise<any[]> {
    return fetchEveryPage('/scenario-assignments', { group_id: groupId })
  },

  // The classes a lab is assigned to, as assignments (group_id set for a class).
  async getScenarioAssignments(scenarioId: string): Promise<any[]> {
    const response = await axios.get('/scenario-assignments', {
      params: { scenario_id: scenarioId, size: 100 }
    })
    return response.data?.data || response.data || []
  },

  // Per-assignment progress (attempt/completion counts + avg grade) for a group.
  async getAssignmentsProgress(groupId: string): Promise<AssignmentProgress[]> {
    const response = await axios.get(`/teacher/groups/${groupId}/assignments-progress`)
    return response.data
  },

  // backend names the server the class's runs are built on; omitted or "",
  // ocf-core places each run on the least loaded allowed server.
  async assignScenarioToGroup(groupId: string, scenarioId: string, data?: { start_date?: string; deadline?: string; backend?: string }): Promise<any> {
    const response = await axios.post('/scenario-assignments', {
      scenario_id: scenarioId,
      group_id: groupId,
      scope: 'group',
      start_date: data?.start_date || undefined,
      deadline: data?.deadline || undefined,
      backend: data?.backend || undefined
    })
    return response.data
  },

  // Publishing lets the class's learners see their grade on this scenario;
  // unpublishing withholds it again. Returns the new results_published_at.
  async publishResults(groupId: string, scenarioId: string): Promise<string | null> {
    const response = await axios.post(`/teacher/groups/${groupId}/scenarios/${scenarioId}/results/publish`)
    return response.data?.results_published_at ?? null
  },

  async unpublishResults(groupId: string, scenarioId: string): Promise<string | null> {
    const response = await axios.delete(`/teacher/groups/${groupId}/scenarios/${scenarioId}/results/publish`)
    return response.data?.results_published_at ?? null
  },

  // Lets a learner who handed in the exam take it again; their current run
  // stays in the history. Returns the new retake_allowed_at.
  async allowRetake(groupId: string, sessionId: string): Promise<string | null> {
    const response = await axios.post(`/teacher/groups/${groupId}/sessions/${sessionId}/allow-retake`)
    return response.data?.retake_allowed_at ?? null
  },

  // --- A class's learning paths: every lab of the path at once ---

  // Assigns every lab of the path to the class, with these dates; a lab the
  // class has already gets the path on its assignment.
  async assignPathToGroup(groupId: string, data: { learning_path_id: string, start_date?: string, deadline?: string }): Promise<void> {
    await axios.post(`/teacher/groups/${groupId}/learning-paths`, data)
  },

  // The dates of every lab of the path in the class; null for none.
  async setClassPathDates(groupId: string, pathId: string, dates: { start_date: string | null, deadline: string | null }): Promise<void> {
    await axios.patch(`/teacher/groups/${groupId}/learning-paths/${pathId}`, dates)
  },

  // Takes the path off the class: its labs stay assigned, outside any path.
  async detachPathFromGroup(groupId: string, pathId: string): Promise<void> {
    await axios.delete(`/teacher/groups/${groupId}/learning-paths/${pathId}`)
  },

  async removeAssignment(assignmentId: string): Promise<void> {
    await axios.delete(`/scenario-assignments/${assignmentId}`)
  },

  // Show or hide an assigned scenario for learners. An inactive assignment is
  // left out of the learner's scenario list and cannot be launched; the
  // teacher still sees it (and its results) in the group.
  async setAssignmentActive(assignmentId: string, isActive: boolean): Promise<void> {
    await axios.patch(`/scenario-assignments/${assignmentId}`, { is_active: isActive })
  },

  // --- Teacher dashboard operations ---

  async getScenarioResults(groupId: string, scenarioId: string): Promise<ScenarioResultItem[]> {
    const response = await axios.get(
      `/teacher/groups/${groupId}/scenarios/${scenarioId}/results`
    )
    return response.data?.items || []
  },

  async getScenarioAnalytics(groupId: string, scenarioId: string): Promise<ScenarioAnalytics> {
    const response = await axios.get(
      `/teacher/groups/${groupId}/scenarios/${scenarioId}/analytics`
    )
    return response.data
  },

  async getSessionDetail(groupId: string, sessionId: string): Promise<SessionDetailResponse> {
    const response = await axios.get(
      `/teacher/groups/${groupId}/sessions/${sessionId}/detail`
    )
    return response.data
  },

  async getSessionDetailsBulk(
    groupId: string,
    sessionIds: string[]
  ): Promise<SessionDetailResponse[]> {
    const response = await axios.post(
      `/teacher/groups/${groupId}/sessions/details`,
      { session_ids: sessionIds }
    )
    return response.data?.items || []
  },

  async getSessionCommands(
    groupId: string,
    sessionId: string,
    limit = 100,
    offset = 0,
    // A lab run's machine, by name; '' is the main one.
    machine = ''
  ): Promise<SessionCommandsResponse> {
    const response = await axios.get(
      `/teacher/groups/${groupId}/sessions/${sessionId}/commands`,
      { params: machine ? { limit, offset, machine } : { limit, offset } }
    )
    return response.data
  },

  async skipToStep(groupId: string, sessionId: string, stepOrder: number): Promise<any> {
    const response = await axios.post(
      `/teacher/groups/${groupId}/sessions/${sessionId}/skip-to-step`,
      { step_order: stepOrder }
    )
    return response.data
  },

  // Holds the class before step number stepNumber (1-based, as the progress
  // columns count): learners who finish the step before it wait. null releases
  // everyone. Returns the gate now in force, as a step number.
  async setStepGate(groupId: string, scenarioId: string, stepNumber: number | null): Promise<number | null> {
    const response = await axios.put(
      `/teacher/groups/${groupId}/scenarios/${scenarioId}/step-gate`,
      { step_number: stepNumber }
    )
    return response.data?.step_gate ?? null
  },

  // Lets learners of every run of the scenario publish a port, or not. Only the
  // one field is sent: the scenario PATCH keeps whatever it is not given.
  // Returns the setting now stored: the PATCH answers 204 with no body, so a
  // success means the value sent.
  async setPortExposure(scenarioId: string, allowed: boolean): Promise<boolean> {
    await axios.patch(`/scenarios/${scenarioId}`, { port_exposure_allowed: allowed })
    return allowed
  },

  // Counts the learner's current step as passed; the run then advances as
  // after a passed check, still subject to the gate. Refused for quiz and exam
  // steps.
  async validateStep(groupId: string, sessionId: string): Promise<VerifyStepResponse> {
    const response = await axios.post(`/teacher/groups/${groupId}/sessions/${sessionId}/validate-step`)
    return response.data
  },

  // The distribution is resolved server-side from the scenario; only the
  // backend is the teacher's choice. With user_id, for that learner alone, who
  // must not have the lab open: for the class, the runs under way are replaced.
  async bulkStartScenario(groupId: string, scenarioId: string, data: { backend?: string, user_id?: string }): Promise<any> {
    // Longer timeout: challenge scenarios run setup.sh for each student (~90s each, parallelized in batches)
    const response = await axios.post(
      `/teacher/groups/${groupId}/scenarios/${scenarioId}/bulk-start`,
      data,
      { timeout: 300000 }
    )
    return response.data
  },

  // ocf-core's launch check for every learner of the class, in one request.
  async getClassLaunchCheck(groupId: string, scenarioId: string): Promise<LaunchCheckResult[]> {
    const response = await axios.get(`/teacher/groups/${groupId}/scenarios/${scenarioId}/launch-check`)
    return response.data
  },

  // Queues a run of the lab for every learner of the class; ocf-core starts
  // them a few at a time per server and answers each learner's preparation.
  async prepareClassLab(groupId: string, scenarioId: string): Promise<LabPreparation[]> {
    const response = await axios.post(`/teacher/groups/${groupId}/scenarios/${scenarioId}/prepare`)
    return response.data
  },

  async getClassLabPreparation(groupId: string, scenarioId: string): Promise<LabPreparation[]> {
    const response = await axios.get(`/teacher/groups/${groupId}/scenarios/${scenarioId}/prepare`)
    return response.data
  },

  // The learners still waiting are not prepared; runs already launched go on.
  async cancelClassLabPreparation(groupId: string, scenarioId: string): Promise<LabPreparation[]> {
    const response = await axios.delete(`/teacher/groups/${groupId}/scenarios/${scenarioId}/prepare`)
    return response.data
  },

  async resetGroupScenarioSessions(groupId: string, scenarioId: string): Promise<any> {
    const response = await axios.post(
      `/teacher/groups/${groupId}/scenarios/${scenarioId}/reset-sessions`
    )
    return response.data
  },

  // --- Supporting data ---

  async listScenarios(): Promise<any[]> {
    const response = await axios.get('/scenarios')
    return response.data?.data || response.data || []
  },

  // --- Scenario import/export operations ---

  async uploadScenario(file: File, onProgress?: (percent: number) => void): Promise<any> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await axios.post('/scenarios/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (e.total && onProgress) {
          onProgress(Math.round((e.loaded * 100) / e.total))
        }
      }
    })
    return response.data
  },

  async exportScenarioJSON(scenarioId: string): Promise<any> {
    const response = await axios.get(`/scenarios/${scenarioId}/export`, { params: { format: 'json' } })
    return response.data
  },

  async exportScenarioArchive(scenarioId: string): Promise<Blob> {
    const response = await axios.get(`/scenarios/${scenarioId}/export`, {
      params: { format: 'killerkoda' },
      responseType: 'blob'
    })
    return response.data
  },

  async exportScenariosJSON(ids: string[]): Promise<any[]> {
    const response = await axios.post('/scenarios/export', { ids })
    return response.data
  },

  async importScenarioJSON(data: any): Promise<any> {
    const response = await axios.post('/scenarios/import-json', data)
    return response.data
  },

  /**
   * Imports scenario JSON into a class, an organization or — with neither —
   * the platform. The three routes upsert by title within the destination's
   * organization, so importing into a scenario's own organization updates it.
   */
  async importScenarioJSONInto(destination: { groupId?: string; organizationId?: string }, data: any): Promise<any> {
    if (destination.groupId) return teacherService.groupImportScenarioJSON(destination.groupId, data)
    if (destination.organizationId) return teacherService.orgImportScenarioJSON(destination.organizationId, data)
    return teacherService.importScenarioJSON(data)
  },

  // --- Group-level import/export ---

  async groupExportScenarioJSON(groupId: string, scenarioId: string): Promise<any> {
    const response = await axios.get(`/groups/${groupId}/scenarios/${scenarioId}/export`, { params: { format: 'json' } })
    return response.data
  },

  async groupExportScenarioArchive(groupId: string, scenarioId: string): Promise<Blob> {
    const response = await axios.get(`/groups/${groupId}/scenarios/${scenarioId}/export`, {
      params: { format: 'killerkoda' },
      responseType: 'blob'
    })
    return response.data
  },

  async groupImportScenarioJSON(groupId: string, data: any): Promise<any> {
    const response = await axios.post(`/groups/${groupId}/scenarios/import-json`, data)
    return response.data
  },

  async groupUploadScenario(groupId: string, file: File, onProgress?: (percent: number) => void): Promise<any> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await axios.post(`/groups/${groupId}/scenarios/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (e.total && onProgress) {
          onProgress(Math.round((e.loaded * 100) / e.total))
        }
      }
    })
    return response.data
  },

  // --- Organization-level scenario management ---

  async orgListScenarios(orgId: string): Promise<any[]> {
    const response = await axios.get(`/organizations/${orgId}/scenarios`)
    return response.data?.data || response.data || []
  },

  async orgImportScenarioJSON(orgId: string, data: any): Promise<any> {
    const response = await axios.post(`/organizations/${orgId}/scenarios/import-json`, data)
    return response.data
  },

  async orgUploadScenario(orgId: string, file: File, onProgress?: (percent: number) => void): Promise<any> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await axios.post(`/organizations/${orgId}/scenarios/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (e.total && onProgress) {
          onProgress(Math.round((e.loaded * 100) / e.total))
        }
      }
    })
    return response.data
  },

  async orgExportScenarioJSON(orgId: string, scenarioId: string): Promise<any> {
    const response = await axios.get(`/organizations/${orgId}/scenarios/${scenarioId}/export`, { params: { format: 'json' } })
    return response.data
  },

  async orgExportScenarioArchive(orgId: string, scenarioId: string): Promise<Blob> {
    const response = await axios.get(`/organizations/${orgId}/scenarios/${scenarioId}/export`, {
      params: { format: 'killerkoda' },
      responseType: 'blob'
    })
    return response.data
  },

  async orgDeleteScenario(orgId: string, scenarioId: string): Promise<void> {
    await axios.delete(`/organizations/${orgId}/scenarios/${scenarioId}`)
  },

  // Combined listing for group assign modal
  async listGroupAvailableScenarios(groupId: string): Promise<any[]> {
    const response = await axios.get(`/groups/${groupId}/scenarios`)
    return response.data?.data || response.data || []
  },

  // The labs a trainer may put on a path of their organization, by title:
  // ocf-core's AssignablePathLabs, which the path's save checks too.
  async listPathLabs(orgId: string): Promise<{ id: string, title: string }[]> {
    const response = await axios.get(`/organizations/${orgId}/learning-path-labs`)
    return response.data
  },

  // The labs an administrator may put on a platform path, by title: the rule
  // a public path's save checks (AssignablePathLabs).
  async listPlatformPathLabs(): Promise<{ id: string, title: string }[]> {
    const response = await axios.get('/learning-path-labs')
    return response.data
  }
}
