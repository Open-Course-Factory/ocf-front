/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Shared types for the group scenarios feature (GroupScenariosTab + its modals).
 * Extracted from the previously-local interfaces in GroupScenariosTab.vue
 * (commit c2 of #244).
 */

export interface ScenarioAssignment {
  id: string
  scenario_id: string
  group_id: string
  scope: string
  start_date?: string
  deadline?: string
  is_active: boolean
  // The server the class's runs are built on; "" = automatic placement.
  backend?: string
  // Its place in the class's learning path (ocf-core dto.PathPlace); absent
  // for a lab given on its own. path_position counts from 1, 0 for a lab the
  // path no longer holds; path_lab_count is the path's number of labs.
  learning_path_id?: string
  learning_path_title?: string
  path_position?: number
  path_lab_count?: number
  // Taken off its learning path: kept, inactive, for its results.
  removed_from_path?: boolean
  // When the teacher published the class's results (RFC3339), null while
  // learners' grades are withheld.
  results_published_at?: string | null
  scenario?: {
    id: string
    name: string
    title: string
    difficulty: string
    organization_id?: string
  }
}

export interface Scenario {
  id: string
  name: string
  title: string
  difficulty: string
  source: 'org' | 'group' | 'public'
}

export interface NoKeyUser {
  user_id: string
  user_name?: string
  user_email?: string
  /** 'user_blocked' when the account is blocked; absent for any other cause. */
  reason?: string
}

export interface AssignmentResultError {
  user_id: string
  error?: string
}


export interface AssignmentProgress {
  scenario_id: string
  total_count: number
  completed_count: number
  avg_grade: number | null
  // Whether the scenario has an exam-mode quiz, i.e. learners' grades wait
  // for the teacher to publish them.
  has_exam_quiz?: boolean
}

export interface ScenarioResultItem {
  session_id: string
  user_id: string
  user_name?: string
  user_email?: string
  status: string
  grade?: number
  // Sum of correct quiz answers + correct flag captures
  correct_count?: number
  // Total quiz questions + count of flag-bearing steps in the scenario (static per scenario)
  total_correct_possible?: number
  current_step: number
  total_steps: number
  completed_steps: number
  total_hints_used: number
  started_at: string
  completed_at?: string
  // The learner handed in this scenario's exam and may not start it again
  // until the teacher allows a retake (which sets retake_allowed_at).
  exam_locked?: boolean
  retake_allowed_at?: string | null
  // Where the run ran ('incus' | 'local'), why when the quota moved it, and
  // whether its results are the learner's own word (checked on their machine).
  runtime?: string
  machine_reason?: string
  self_reported?: boolean
}
