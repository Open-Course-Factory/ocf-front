/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

import axios from 'axios'
import type { RunLab } from '../../../types/labRun'
import type { RunDescriptorFields } from '../../../types/runRuntime'
import { localMachineUnavailable, type LocalMachineUnavailable } from '../terminal/localMachineFit'
import type { TemplateLayer } from '../terminal/labinuxBoot'

export interface CurrentStepResponse {
  step_order: number
  // 1-based index among the scenario's ordered steps — the ONLY value to
  // display as "step N of M". Orders are data-driven (0- or 1-based by
  // authoring path); arithmetic on step_order renders "Étape 3 / 2".
  position?: number
  // Every step's order in display order, for mapping a display position
  // back to the order to navigate to (progress dots, Previous button).
  step_orders?: number[]
  // Each step's type, paired with step_orders: the learner's copy of the
  // scenario has no steps, so this is how the page knows what comes next.
  step_types?: string[]
  // The lab machine the step runs on, '' (or absent) for the main one.
  machine?: string
  total_steps: number
  title: string
  text?: string
  text_content?: string
  step_type?: string // 'terminal' | 'flag' | 'info' | 'quiz' | 'survey' (defaults to 'terminal' when empty)
  show_immediate_feedback?: boolean // quiz only
  quiz_scoring_mode?: QuizScoringMode | '' // quiz only; empty = all_or_nothing
  show_terminal?: boolean // quiz/survey only: open with the console docked beside it
  questions?: CurrentStepQuestion[] // quiz only
  hint?: string
  status: string // 'locked' | 'active' | 'completed' | 'skipped'
  has_flag: boolean
  hints_total_count: number
  hints_revealed: number
  // A submitted quiz, replayed when the learner goes back to it: their answers
  // and the correction. Absent on an exam step and before submission.
  quiz_answers?: Record<string, string>
  quiz_result?: SubmitQuizResponse
  // The step is passed but the teacher holds the class before the next one:
  // the run stays here until POST /continue says otherwise.
  waiting_at_gate?: boolean
  // The step has a setup of its own that reprovision-step can run again.
  // Absent (an older ocf-core) reads as resettable.
  resettable?: boolean
}

export interface CurrentStepQuestion {
  id: string
  order: number
  question_text: string
  question_type: string // 'multiple_choice' | 'multi_answer' | 'true_false' | 'free_text'
  options?: string | string[] // backend sends JSON-encoded string for choice types; may be array if pre-parsed
}

export interface QuizQuestionResult {
  question_id: string
  correct: boolean
  correct_answer?: string
  explanation?: string
  // Set on a question scored by the option picked: show earned/max points,
  // not right/wrong.
  option_points?: string
  earned_points?: number
  max_points?: number
}

export type QuizScoringMode = 'all_or_nothing' | 'partial' | 'partial_question_floor'

// Both partial modes credit each right tick and charge the penalty; the floor
// variant only stops a question going below 0. Empty means all_or_nothing.
export function isPartialScoringMode(mode: string | undefined): boolean {
  return mode === 'partial' || mode === 'partial_question_floor'
}

// In exam mode (show_immediate_feedback=false) a learner's own run gets no
// grade back: score, correct_count and per_question_results are omitted.
// Teacher previews (any mode) and learning mode carry them. Render from what
// the response holds, never from the step's mode — the backend decides.
export interface SubmitQuizResponse {
  score?: number // 0.0 - 1.0
  correct_count?: number
  total: number
  per_question_results?: QuizQuestionResult[]
  next_step?: number
  next_step_provisioning?: boolean
  provisioning_timeout_seconds?: number
  next_step_provisioning_failed?: boolean
  // The step is passed but the teacher holds the class before the next one:
  // the run stays here until POST /continue says otherwise.
  waiting_at_gate?: boolean
}

/**
 * Whether the learner stays on the quiz results until they move on by hand:
 * in learning mode, and whenever the response carries a breakdown to read
 * (a teacher previewing an exam). Otherwise — a learner's exam run — the
 * player advances on its own. ScenarioPanel and ScenarioQuizPanel both use it.
 */
export function quizResultAwaitsReview(
  step: Pick<CurrentStepResponse, 'show_immediate_feedback' | 'step_type'> | null | undefined,
  result: Pick<SubmitQuizResponse, 'per_question_results'>
): boolean {
  // A survey has nothing to review: it always moves on by itself.
  if (step?.step_type === 'survey') return false
  return !!step?.show_immediate_feedback || !!result.per_question_results?.length
}

export interface RevealHintResponse {
  level: number
  content: string
  total: number
}

/** A candidate verify script run on a preview (POST /scenario-sessions/:id/test-verify). */
export interface TestVerifyResponse {
  passed: boolean
  exit_code: number
  output: string
  duration_ms: number
}

export interface VerifyStepResponse {
  passed: boolean
  output?: string
  next_step?: number
  // True strictly when the next step's preparation was left running in the
  // background (session status 'provisioning') and the client must poll;
  // synchronously-completed preparation returns false/omitted.
  next_step_provisioning?: boolean
  // Effective backend timeout for that preparation — the client's poll
  // ceiling must stay strictly above it (timeout + margin).
  provisioning_timeout_seconds?: number
  // True when the next step's preparation ran inline and failed. The advance
  // itself still stands — the backend never rolls it back — so the session
  // stays 'active' and no poll will ever reveal this: it is readable only
  // here. The client must offer the reprovision retry instead of loading a
  // step whose environment was never built.
  next_step_provisioning_failed?: boolean
  // The step is passed but the teacher holds the class before the next one:
  // the run stays here until POST /continue says otherwise.
  waiting_at_gate?: boolean
}

export interface SubmitFlagResponse {
  correct: boolean
  message?: string
  next_step?: number
  next_step_provisioning?: boolean
  provisioning_timeout_seconds?: number
  next_step_provisioning_failed?: boolean
  // The step is passed but the teacher holds the class before the next one:
  // the run stays here until POST /continue says otherwise.
  waiting_at_gate?: boolean
}

export interface SkipToStepResponse {
  step_order: number
  next_step_provisioning?: boolean
  provisioning_timeout_seconds?: number
  next_step_provisioning_failed?: boolean
}

export interface ReprovisionStepResponse {
  step_order: number
  // Session status immediately after the call: 'provisioning' when the setup
  // was left running and the client must poll until it clears, 'active' when
  // it already finished inline.
  status: string
}

export interface ValidatedFlag {
  step_order: number
  /**
   * 1-based level this flag was captured on. Optional only so the UI keeps
   * working against a backend that predates it — prefer this over arithmetic
   * on step_order, which is 0-based for imported scenarios and 1-based for
   * authored ones.
   */
  position?: number
  flag: string
  submitted_at: string
}

/**
 * How unkernel boots a machine in the browser (ocf-core: the platform's
 * defaults, GET /local-machines/boot-defaults, with a scenario's overrides).
 */
export interface MachineBoot {
  jit: boolean
  verbose: boolean
  display: boolean
  sound: boolean
  /** The kernel command line; empty: the kernel's own. */
  append: string
  /** A desktop's console minimizes itself once the machine has booted. */
  console_hidden: boolean
}

/**
 * How a machine in the learner's browser reaches the internet (ocf-core:
 * LocalMachineRelayAccess): the relays of its pool, and the token each of
 * them accepts. Absent, the machine has only the Debian mirror.
 */
export interface MachineRelay {
  urls: string[]
  token: string
}

/** How the launch or the rebuild of a run is going (ocf-core dto.RunPreparation). */
export interface RunPreparation {
  /** Since the run's machines were created; absent in the first second. */
  elapsed_seconds?: number
  /** The median time of this lab's latest builds; absent without any. */
  usual_seconds?: number
  machines: {
    /** Absent for a run of one machine. */
    name?: string
    terminal_session_id: string
    /** Absent until the build reaches the machine. */
    state?: 'setup' | 'ready' | 'copied' | 'failed'
  }[]
}

/** What a launch of the lab would prepare, the main machine first (the same type in ocf-core). */
export interface LaunchPreparation {
  usual_seconds?: number
  machines: {
    /** Its hostname for a lab of one machine; absent without one. */
    name?: string
    /** The machine's order in the lab, which gives its colour without one of its own; absent for 0, the main one. */
    order?: number
    /** The author's colour for it (utils/labNetwork MACHINE_COLORS). */
    color?: string
    /** Shown as a desktop. */
    desktop?: boolean
  }[]
  /** The switches between the machines; absent without any. */
  switches?: string[]
}

/** runtime, capabilities and the run's terminal's console route: describeRun reads them. */
export interface ScenarioSessionInfo extends RunDescriptorFields {
  id: string
  scenario_id: string
  user_id: string
  current_step: number
  status: string // 'active' | 'provisioning' | 'completed' | 'abandoned' | 'setup_failed'
  started_at: string
  /** When the learner's console first opened (server clock): the run's time counts from here. */
  ready_at?: string
  /** The server's clock when it answered: ready_at is counted against it. */
  server_time?: string
  /** A run a trainer prepared: its clock starts on the learner's first console attach. */
  clock_starts_on_open?: boolean
  /** The class (group) that assigned the run, and its parent group, when an assignment brought it. */
  group_name?: string
  parent_group_name?: string
  /** The organisation, for an organisation-wide assignment. */
  organization_name?: string
  /** The assignment's deadline (RFC 3339), when it has one. */
  due_at?: string
  /** The machine's hostname, as its prompt shows it. */
  hostname?: string
  completed_at?: string
  /** Once completed: completed_at − ready_at. */
  duration_seconds?: number
  /** Once completed: false when a step was done faster than its challenge allows. */
  plausible?: boolean
  /** Once completed: the hints revealed over the run. */
  hints_used?: number
  /** What a challenge's hints add to its time so far; duration_seconds includes it. */
  penalty_seconds?: number
  /** Once completed with a plausible time: that time and the hints, signed for the share link. */
  result_share?: string
  terminal_session_id?: string
  grade?: number
  provisioning_phase?: string
  /** Only while the run is launched or rebuilt, and once its launch has failed. */
  preparation?: RunPreparation
  // How the run is resumed, as MyScenarioSession.resume_mode: 'rebuild' when
  // its container is gone and a new one is built at the current step. Absent
  // when the run cannot be resumed.
  resume_mode?: 'live' | 'paused' | 'rebuild'
  // An author's preview run: never rebuilt, so losing its terminal ends it.
  is_preview?: boolean
  // The uid the learner's console runs as; absent, root.
  session_user?: number
  /** What the run's machine shows: a terminal (the default), a desktop, or nothing (a lab of quizzes only). */
  machine_display?: 'terminal' | 'desktop' | 'none'
  /** The apps the desktop's launcher offers. */
  machine_apps?: string[]
  /** The memory of a machine in the learner's browser, from the scenario's size. */
  machine_memory_mib?: number
  /** Its CPUs, from the scenario's size. */
  machine_cpus?: number
  /** How it boots: the platform's defaults with the scenario's overrides. */
  machine_boot?: MachineBoot
  /** The image layers a machine alone boots over the base; a lab run's are with each machine (lab). */
  layers?: string[]
  /** The layer prepared from its template, to boot over those. */
  template_layer?: TemplateLayer
  /** Its relays, when the lab gives the internet (machine_network) and the plan allows it. */
  relay?: MachineRelay
  /** A lab run's network and each machine's terminal; absent for a run of one machine. */
  lab?: RunLab
  /** A browser run that cannot start may go on on the servers (POST continue-on-servers); false or absent, it may not. */
  can_continue_on_servers?: boolean
  /**
   * The scenario's prose in the language this session is being played in.
   *
   * Sent with the session because the session is what knows the locale — the
   * scenario endpoint answers in the language the scenario was written in, and
   * a client asking it has no way to tell the difference.
   */
  scenario_text?: {
    title?: string
    description?: string
    intro_text?: string
    finish_text?: string
  }
}

export interface MyScenarioSession {
  id: string
  scenario_id: string
  scenario_title: string
  status: string // 'active' | 'provisioning' | 'completed' | 'abandoned' | 'setup_failed'
  current_step: number
  total_steps: number
  completed_steps: number
  grade?: number | null
  // True while the teacher has not published the class's results: grade is
  // then null and must read as "not published", never as "not graded".
  grade_withheld?: boolean
  // Same verdict as AvailableScenario.exam_locked, for this run's scenario.
  exam_locked?: boolean
  started_at: string
  completed_at?: string
  terminal_session_id?: string
  provisioning_phase?: string
  // The organization the run lives in — its terminal's, whose trainers
  // supervise it, else the scenario's — and the language it is played in.
  // What starting it over must launch with.
  organization_id?: string
  locale?: string
  // Whether the learner can still return to this run. The backend decides:
  // `status` stays 'active' until something notices the terminal is gone, so
  // deriving it here offered a Resume button into a dead container.
  resumable?: boolean
  // How a resumable run comes back: 'live' when its terminal is running,
  // 'paused' when the platform stopped it with the disk kept — the run goes on
  // at the same step once the terminal is started again, 'rebuild' when its
  // container is gone and a new one is built at the current step. Absent when
  // the run cannot be resumed.
  resume_mode?: 'live' | 'paused' | 'rebuild'
  // An author's "Play as learner" run rather than a learner's.
  is_preview?: boolean
  // Stopping the run ends it (abandon) rather than leaving it to be rebuilt.
  ends_on_stop?: boolean
}

// A card of GET /scenario-sessions/available. When the learner already has a
// run of the scenario it is blocked with 'session_exists' and names that run.
export interface AvailableScenario extends ScenarioInfo {
  launchable: boolean
  block_reason?: string
  active_session_id?: string
  active_terminal_session_id?: string
  // Same meaning as MyScenarioSession.resume_mode, for the active run.
  active_session_resume_mode?: 'live' | 'paused' | 'rebuild'
  // The backend's CanManageScenario verdict for the caller, as on
  // GET /scenarios/:id. Absent from an ocf-core that does not send it yet.
  can_manage?: boolean
  // CanRunScenario for the caller: may play it and export it. Absent from an
  // ocf-core that predates it.
  can_run?: boolean
  // The learner submitted this scenario's exam and no retake was allowed:
  // launching, relaunching or starting over is refused with 409
  // reason 'exam_already_submitted'.
  exam_locked?: boolean
  // The memory of the machine a run would get in the learner's browser;
  // absent when it would run in a container.
  local_machine_memory_mib?: number
  // Shown while the launch is asked; absent from an older ocf-core.
  preparation?: LaunchPreparation
  // Set by the launcher, not ocf-core: why this browser cannot run that
  // machine (localMachineUnavailable), sent with the launch.
  local_machine_unavailable?: LocalMachineUnavailable
  // Where a launch would put the run and why, as on LaunchScenarioResponse.
  // Absent when the card is blocked before a machine is chosen.
  machine?: 'incus' | 'local'
  machine_reason?: MachineReason
  // The scenario's own setting (Scenario.Machine): a By account lab that this
  // browser cannot run goes to a container, a Local one cannot start.
  machine_setting?: 'incus' | 'local' | 'by_account'
  // Where a run goes when the browser cannot take its machine: a container
  // ('server') or nowhere ('none'). Absent from older cores.
  browser_fallback?: 'server' | 'none'
  step_count?: number
  machine_count?: number
  /** Visible only because the caller administers the platform. */
  admin_only?: boolean
  // The open assignments that bring the lab to the caller, one per class; none
  // for a lab only the public catalogue offers.
  assignments?: LabAssignment[]
  /** The lab a learning path holds this learner behind (PathLockOf: a class's or a followed one); absent when nothing does. */
  path_lock?: { learning_path_id: string, previous_scenario_id: string, previous_scenario_title: string, source: 'class' | 'follow' }
  [key: string]: any
}

export interface LabAssignment {
  /** Absent for an assignment to the whole organization. */
  group_id?: string
  group_name?: string
  /** "" files the lab under no course; replaced by its learning path. */
  course_name: string
  deadline?: string
  /** Its place in the class's learning path (dto.PathPlace); absent for a lab on its own. */
  learning_path_id?: string
  learning_path_title?: string
  /** From 1; 0 for a lab the path no longer holds. */
  path_position?: number
  path_lab_count?: number
}

/** A lab tag as a lab carries it: its name in the app's language, its colour one of TAG_COLORS. */
export interface LabTag {
  key: string
  name: string
  color: string
}

export interface ScenarioInfo {
  id: string
  name: string
  title: string
  description?: string
  intro_text?: string
  finish_text?: string
  difficulty?: string
  /** Its tags, in order: the first gives the lab its colours (labPalette). */
  tags?: LabTag[]
  estimated_time_minutes?: number
  flags_enabled?: boolean
  // Mirrors Scenario.CrashTraps in ocf-core, which is what EndCrashTrapRun
  // gates permadeath on. GET /scenarios/:id always serializes it (no
  // omitempty) and the scenario redactor leaves it in place for learners.
  crash_traps?: boolean
  // Mirrors Scenario.PortExposureAllowed: whether the exposed-ports panel is
  // mounted for this run. Serialized without omitempty like crash_traps.
  port_exposure_allowed?: boolean
  // Mirrors Scenario.Machine: where its runs run ("incus", "local",
  // "by_account"). Each run's own machine is decided at launch.
  machine?: string
  // Mirrors Scenario.HasFlagSteps: whether any step is a flag step. Sent even
  // to learners, whose copy has no steps. Absent from an older ocf-core.
  has_flag_steps?: boolean
  // The backend's CanRunScenario verdict for the caller (a trainer of the
  // scenario): the panel lets them skip their own run to a later step.
  can_run?: boolean
}

// What launch, preview and resume answer. provisioning_timeout_seconds is set
// only while status is 'provisioning': how long the build may take, the
// client's poll deadline.
// ocf-core's launch check (GET /scenarios/:id/launch-check, judgeLaunch).
export interface LaunchCheckResult {
  user_id: string
  scenario_id: string
  organization_id?: string | null
  can_launch: boolean
  /** Present only when can_launch is false. */
  reason?: string
  message?: string
  fits_now?: boolean
  now_reason?: string
  now_message?: string
  /** Absent when the check refused before sizing the machines, or for a lab in the browser. */
  needs?: { machines: number, cpu: number, memory_mb: number }
  /** Absent when the learner has no plan. */
  plan?: { name: string, max_cpu: number, max_memory_mb: number }
  /** The lab a locked learning path holds the learner behind; absent when none does. A trainer's start ignores it. */
  path_lock?: { learning_path_id: string, previous_scenario_id: string, previous_scenario_title: string }
}

export interface LaunchScenarioResponse {
  terminal_session_id: string
  scenario_session_id: string
  status: string
  provisioning_phase?: string
  provisioning_timeout_seconds?: number
  // Where the run runs: "local" for a machine in the learner's browser,
  // which the run page boots and builds the run through.
  machine?: 'incus' | 'local'
  machine_reason?: MachineReason
}

/**
 * Why a run went where it did, when the learner should know: "quota", a By
 * account run sent to the browser because the plan's containers are all in
 * use (ocf-core services.MachineDecision.Reason).
 */
export type MachineReason = 'quota'

export const scenarioSessionService = {
  async getMyScenarioSessions(): Promise<MyScenarioSession[]> {
    const response = await axios.get('/scenario-sessions/my')
    return response.data?.data || response.data || []
  },

  async startScenario(scenarioId: string, options?: { terminal_session_id?: string; backend?: string; instance_type?: string }): Promise<ScenarioSessionInfo> {
    // Longer timeout: challenge scenarios run setup.sh which installs packages (~60-90s)
    const response = await axios.post('/scenario-sessions/start', { scenario_id: scenarioId, ...options }, { timeout: 180000 })
    return response.data
  },

  async listScenarios(organizationId?: string): Promise<AvailableScenario[]> {
    const params: Record<string, string> = {}
    if (organizationId) params.organization_id = organizationId
    const response = await axios.get('/scenario-sessions/available', { params })
    return response.data?.data || response.data || []
  },

  // A launch or a preview says whether this browser can run a machine of its
  // own (plan rule 7): ocf-core then sends a By account scenario to a
  // container, and refuses a Local one (422, reason local_machine_unavailable).
  // Without the lab's memory, only the browser and the device are judged.
  async launchScenario(scenarioId: string, options?: { backend?: string; organization_id?: string; locale?: string; local_machine_unavailable?: LocalMachineUnavailable }): Promise<LaunchScenarioResponse> {
    const response = await axios.post('/scenario-sessions/launch', {
      scenario_id: scenarioId,
      local_machine_unavailable: localMachineUnavailable(),
      ...options
    }, { timeout: 180000 })
    return response.data
  },

  // Whether the lab would start for this learner, judged as their launch
  // would be, without starting anything (GET /scenarios/:id/launch-check).
  // Only for a trainer who manages the lab and teaches the learner (403 otherwise).
  async getLaunchCheck(scenarioId: string, userId: string): Promise<LaunchCheckResult> {
    const response = await axios.get(`/scenarios/${scenarioId}/launch-check`, { params: { user_id: userId } })
    return response.data
  },

  async previewScenario(scenarioId: string, options?: { backend?: string; organization_id?: string; from_step_order?: number }): Promise<LaunchScenarioResponse> {
    // Trainer-side preview: backend POST /scenarios/:id/preview creates a real
    // terminal + scenario session bypassing the assignment check.
    // Long timeout matches launchScenario — terminal provisioning takes time.
    const response = await axios.post(`/scenarios/${scenarioId}/preview`, { local_machine_unavailable: localMachineUnavailable(), ...options }, { timeout: 180000 })
    return response.data
  },

  async getCurrentStep(sessionId: string): Promise<CurrentStepResponse> {
    const response = await axios.get(`/scenario-sessions/${sessionId}/current-step`)
    return response.data
  },

  async verifyStep(sessionId: string): Promise<VerifyStepResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/verify`)
    return response.data
  },

  /** Runs `script` in a preview's container; the session itself does not move. */
  async testVerifyScript(sessionId: string, script: string): Promise<TestVerifyResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/test-verify`, { script }, { timeout: 30000 })
    return response.data
  },

  // Moves on past the teacher's gate once it is released. While it still
  // holds the response says waiting_at_gate; 409 when the step is not done.
  async continueAfterGate(sessionId: string): Promise<VerifyStepResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/continue`)
    return response.data
  },

  async submitFlag(sessionId: string, flag: string): Promise<SubmitFlagResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/submit-flag`, { flag })
    return response.data
  },

  async submitQuiz(sessionId: string, answers: Record<string, string>): Promise<SubmitQuizResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/submit-quiz`, { answers })
    return response.data
  },

  /**
   * Gets the learner back into an open run whatever became of its terminal: a
   * live one is returned as is, a paused one is started in place, and one
   * whose container is gone is rebuilt on a new terminal at the current step
   * (status 'provisioning', phase 'replay'). Same timeout as a launch: a
   * rebuild creates the terminal before answering.
   */
  async resumeSession(sessionId: string): Promise<LaunchScenarioResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/resume`, undefined, { timeout: 180000 })
    return response.data
  },

  /** Moves a run from the learner's browser to the servers, in the same attempt (ocf-core ContinueOnServers). */
  async continueOnServers(sessionId: string): Promise<LaunchScenarioResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/continue-on-servers`, undefined, { timeout: 180000 })
    return response.data
  },

  async abandonSession(sessionId: string): Promise<void> {
    await axios.post(`/scenario-sessions/${sessionId}/abandon`)
  },

  async getSessionByTerminal(terminalSessionId: string): Promise<ScenarioSessionInfo | null> {
    try {
      const response = await axios.get(`/scenario-sessions/by-terminal/${terminalSessionId}`)
      return response.data
    } catch {
      // 404 means no scenario linked — not an error
      return null
    }
  },

  /** Cuts (false) or restores (true) the cable on a lab run's machine port. */
  async setLabPort(sessionId: string, machine: string, port: string, connected: boolean): Promise<void> {
    await axios.post(`/scenario-sessions/${sessionId}/machines/${encodeURIComponent(machine)}/ports/${encodeURIComponent(port)}`, { connected })
  },

  async getSessionInfo(sessionId: string): Promise<ScenarioSessionInfo> {
    // The /info endpoint, not the entity route this used to call. The entity
    // route answers with the stored row: no scenario_text, so the briefing came
    // back in the language the scenario was written in, and no
    // provisioning_timeout_seconds, which exists for the very pollers that call
    // this after a reload.
    const response = await axios.get(`/scenario-sessions/${sessionId}/info`)
    return response.data
  },

  async getScenario(scenarioId: string): Promise<ScenarioInfo> {
    const response = await axios.get(`/scenarios/${scenarioId}`)
    return response.data
  },

  async getStepByOrder(sessionId: string, stepOrder: number): Promise<CurrentStepResponse | null> {
    try {
      const response = await axios.get(`/scenario-sessions/${sessionId}/step/${stepOrder}`)
      return response.data
    } catch {
      return null
    }
  },

  async getValidatedFlags(sessionId: string): Promise<ValidatedFlag[]> {
    try {
      const response = await axios.get(`/scenario-sessions/${sessionId}/flags`)
      return response.data || []
    } catch {
      return []
    }
  },

  async revealHint(sessionId: string, stepOrder: number, level: number): Promise<RevealHintResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/steps/${stepOrder}/hints/${level}/reveal`)
    return response.data
  },

  /**
   * Re-runs the current step's setup in the learner's existing container.
   *
   * This is the recovery path for a step whose preparation failed: the advance
   * itself is never rolled back, so re-running the setup is the only way back
   * into a playable state — reloading the step would just re-fetch the
   * description of a level that was never built.
   *
   * `force` exports FORCE=1 into the script so it redoes work its idempotency
   * markers would otherwise skip. The body is optional on the backend; omitting
   * it means "retry, without forcing".
   */
  async reprovisionStep(sessionId: string, force = false): Promise<ReprovisionStepResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/reprovision-step`, { force })
    return response.data
  },

  // A trainer moving their own run forward; the backend refuses anyone who
  // may not run the scenario with a class (ScenarioInfo.can_run).
  async skipToStep(sessionId: string, stepOrder: number): Promise<SkipToStepResponse> {
    const response = await axios.post(`/scenario-sessions/${sessionId}/skip-to-step`, { step_order: stepOrder })
    return response.data
  }
}

/**
 * Polls a scenario session until provisioning completes or fails.
 * Throws 'SETUP_FAILED' if setup fails, 'SETUP_TIMEOUT' if max attempts reached.
 * Accepts an optional AbortSignal to cancel polling early.
 * `deadlineSeconds` bounds the wait by the backend's provisioning_timeout_seconds
 * (a rebuild may take longer than a launch); without it, 120 polls of 3 s.
 */
export async function pollProvisioningStatus(
  sessionId: string,
  onPhaseChange?: (phase: string) => void,
  abortSignal?: AbortSignal,
  options?: { maxAttempts?: number; intervalMs?: number; deadlineSeconds?: number }
): Promise<void> {
  const intervalMs = options?.intervalMs ?? 3000
  const maxAttempts = options?.maxAttempts
    ?? (options?.deadlineSeconds ? Math.ceil(options.deadlineSeconds * 1000 / intervalMs) : 120)

  for (let i = 0; i < maxAttempts; i++) {
    if (abortSignal?.aborted) return
    await new Promise(resolve => setTimeout(resolve, intervalMs))
    if (abortSignal?.aborted) return
    try {
      const info = await scenarioSessionService.getSessionInfo(sessionId)
      onPhaseChange?.(info.provisioning_phase || '')
      if (info.status === 'setup_failed') {
        throw new Error('SETUP_FAILED')
      }
      if (info.status !== 'provisioning') return
    } catch (err: any) {
      if (err.message === 'SETUP_FAILED') throw err
      // Ignore transient network errors, keep polling
    }
  }
  throw new Error('SETUP_TIMEOUT')
}
