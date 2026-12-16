/**
 * Terminal, backend, and SSH key type definitions
 */

import type { BaseEntity } from './base'
import type { RunDescriptorFields } from './runRuntime'

/**
 * Backend (Incus server) entity
 */
export interface Backend {
  id: string
  name: string
  description?: string
  connected: boolean
  is_default: boolean
  is_active: boolean
}

/**
 * Terminal Session entity. `state` is the SSOT lifecycle field driven by
 * tt-backend (running, stopped, deleted, etc.). The legacy parallel
 * `status` field was removed in MR !239 — readers must consume `state`
 * via getEffectiveSessionState() in utils/sessionState.ts.
 */
export interface TerminalSession extends BaseEntity, Pick<RunDescriptorFields, 'runtime' | 'capabilities'> {
  user_id: string
  session_id: string
  name?: string
  instance_type?: string
  // Size key from catalog (XS/S/M/L/XL) — surfaced so the UI can display
  // the budget weight of each session without re-fetching the catalog.
  machine_size?: string
  console_url?: string
  expires_at?: string
  terms?: string
  backend?: string
  organization_id?: string
  state: 'running' | 'stopped' | 'deleted' | 'starting' | 'resuming' | 'hibernating'
  persistence_mode?: 'ephemeral' | 'persistent'
  idle_until?: string
  // JSON string of the features enabled at composition time, e.g. `{"network":true}`.
  // Omitted/empty for legacy sessions created before the composed-feature model.
  composed_features?: string
  // A trainer cut this session's internet (#384); the feature stays composed.
  network_disabled?: boolean
  // Whether this machine takes CPU/RAM from the plan's quota right now (only
  // while running or starting). Decided by ocf-core — read it, never re-derive
  // it from `state`.
  counts_toward_quota: boolean
}

/**
 * SSH Key entity
 */
export interface SshKey extends BaseEntity {
  user_id: string
  name: string
  public_key?: string
  private_key?: string
  fingerprint?: string
}

/**
 * Distribution available for session creation
 */
export interface Distribution {
  name: string
  prefix: string
  description: string
  os_type?: string
  is_global: boolean
  min_size_key?: string
  default_size_key?: string
  supported_features?: string[]
  // Which runs the distribution supports, for the machine template builder.
  // Absent from a catalog that does not say yet: offered for both.
  instance_kinds?: ('container' | 'vm')[]
}

/**
 * Feature catalog entry returned by GET /terminals/catalog-features (ocf-core
 * dto.TTFeature, from tt-backend's feature table).
 */
export interface CatalogFeature {
  key: string
  name: string
  description?: string
  min_size_key?: string
  default_enabled: boolean
  always_available: boolean
  sort_order: number
}

/**
 * Machine size catalog entry returned by GET /terminals/sizes
 */
export interface Size {
  key: string
  name: string
  description?: string
  // Raw tt-backend cpuset count (NOT the budget cost). For user-facing vCPU display use cpu_mcpu instead.
  cpu: number
  cpu_allowance?: string
  memory: string
  disk: string
  processes: number
  sort_order: number
  // Effective CPU budget cost in millicores (1000 = 1 vCPU). SSOT for vCPU display. 0/undefined means the backend didn't have this size in its budget catalog — fall back to CANONICAL_SIZE_CATALOG.
  cpu_mcpu?: number
}

/**
 * Size option returned by session-options endpoint
 */
export interface SessionOptionSize {
  key: string
  name: string
  description?: string
  // Raw tt-backend cpuset count (NOT the budget cost). For user-facing vCPU display use cpu_mcpu instead.
  cpu: number
  cpu_allowance: string
  memory: string
  disk: string
  processes: number
  sort_order: number
  allowed: boolean
  reason?: string
  /** Parsed memory in MiB (server-computed) */
  memory_mb: number
  /** floor(min(remaining_cpu / cpu, remaining_memory_mb / memory_mb)) — server-computed */
  remaining_count: number
  // Effective CPU budget cost in millicores (1000 = 1 vCPU). SSOT for vCPU display. 0/undefined means the backend didn't have this size in its budget catalog — fall back to CANONICAL_SIZE_CATALOG.
  cpu_mcpu?: number
}

/**
 * Session quota block returned by session-options.
 * Tracks aggregate CPU + memory consumption against plan limits.
 *
 * Every plan carries a positive CPU and memory budget — ocf-core refuses to
 * create one without. A zero here therefore means the figure is not known,
 * never that the plan is uncapped.
 */
export interface SessionQuota {
  max_cpu: number
  max_memory_mb: number
  used_cpu: number
  used_memory_mb: number
  remaining_cpu: number
  remaining_memory_mb: number
  /**
   * `unknown` = no budget could be computed (the quota service was unreachable,
   * or no plan resolved). The numeric fields are meaningless and the per-size
   * remaining counts must NOT be read as "exhausted".
   */
  scope: 'user' | 'organization' | 'unknown'
}

/**
 * Feature option returned by session-options endpoint
 */
export interface SessionOptionFeature {
  key: string
  name: string
  description?: string
  // Smallest size the feature runs on. Sent by ocf-core from !568 on; absent
  // from older backends, which then simply do not say.
  min_size_key?: string
  allowed: boolean
  reason?: string
}

/**
 * Response from GET /terminals/session-options
 */
export interface SessionOptionsResponse {
  distribution: Distribution
  allowed_sizes: SessionOptionSize[]
  allowed_features: SessionOptionFeature[]
  quota: SessionQuota
}

/**
 * Per-user entry in org terminal usage response.
 * Reports the user's aggregate CPU/RAM usage across active sessions.
 */
export interface OrgTerminalUsageUser {
  user_id: string
  display_name: string
  email: string
  /** Running-only session count (display). */
  active_count: number
  /** Budget-scope count (machines using the quota); matches active_cpu/active_memory_mb. */
  occupying_slots: number
  /** Aggregate CPU consumed by this user's active sessions */
  active_cpu: number
  /** Aggregate memory (MiB) consumed by this user's active sessions */
  active_memory_mb: number
}

/**
 * Remaining capacity per catalog size for budget-mode plans.
 * `remaining_count = floor(min(remaining_cpu / cpu, remaining_memory_mb / memory_mb))`.
 */
export interface SizeRemaining {
  key: string
  cpu: number
  memory_mb: number
  remaining_count: number
}

/**
 * Response from GET /organizations/:id/disk-quota: the GB of extra disks
 * (machine templates' disks) the organization's labs may hold at once, and
 * hold now. Teachers and above may read it.
 */
export interface OrgDiskQuota {
  disk_quota_gb: number
  disk_used_gb: number
}

/**
 * Response from GET /organizations/:id/terminal-usage.
 *
 * Reports the aggregate CPU/RAM budget envelope and remaining capacity per
 * catalog size for the organization's active plan.
 */
export interface OrgTerminalUsage {
  organization_id: string
  plan_name: string
  is_fallback: boolean
  users: OrgTerminalUsageUser[]
  /** Org-wide budget-scope count (machines using the quota); matches quota.used_*. */
  occupying_slots: number
  /** Aggregate CPU/RAM quota across the organization */
  quota: SessionQuota
  /** Remaining capacity per catalog size */
  remaining_by_size: SizeRemaining[]
}

/**
 * One row of the active-sessions list returned by GET /terminals/my-usage.
 *
 * Stopped persistent sessions are listed (they keep their disk) but only
 * running/starting ones take CPU/RAM from the quota — `counts_toward_quota`
 * carries that rule from ocf-core. Stopped ephemeral sessions never appear.
 */
export interface ActiveSession {
  session_id: string
  /** Falls back to instance type when blank */
  name: string
  /** "XS" | "S" | "M" | "L" | "XL" */
  size_key: string
  size_cpu: number
  size_memory_mb: number
  state: 'running' | 'starting' | 'stopped'
  persistence_mode: 'ephemeral' | 'persistent'
  /** Takes CPU/RAM from the quota right now. */
  counts_toward_quota: boolean
  /** ISO 8601 */
  last_started_at: string
  /** ISO 8601 */
  expires_at: string
}

/**
 * Response from GET /terminals/my-usage[?organization_id=<id>].
 *
 * The CPU/RAM envelope reflects either the user's personal plan or the org
 * plan when an organization context is passed. Every plan carries a positive
 * budget; when the backend cannot resolve one it leaves `plan_name` empty and
 * zeroes the whole envelope. There is no `quota.scope` on this endpoint, so an
 * empty `plan_name` is the "no budget could be computed" signal (the
 * SessionQuota equivalent of scope 'unknown').
 */
export interface MyTerminalUsageResponse {
  /** Empty when no plan resolved — the envelope below is then meaningless */
  plan_name: string
  plan_source: 'personal' | 'organization'
  /** Org name when source = organization, otherwise empty string */
  plan_source_name: string
  /** Per-plan CPU budget in mCPU; 0 only when no budget could be computed */
  max_cpu: number
  /** Per-plan RAM budget in MiB; 0 only when no budget could be computed */
  max_memory_mb: number
  max_session_duration_minutes: number
  used_cpu: number
  used_memory_mb: number
  active_sessions: ActiveSession[]
}

/** What a started composed session answers (POST /terminals/start-composed-session, POST /machine-templates/:id/start-session). */
export interface ComposedSessionStarted {
  session_id: string
  console_url: string
  expires_at: string
  status: string
}

/** A template session's answer: the session, up before its setup script ends, and the boot that says how that goes (POST /machine-templates/:id/start-session). */
export interface TemplateSessionStarted extends ComposedSessionStarted {
  boot_id: string
}

/** A machine whose start was asked for and not answered yet. */
export interface StartingMachine {
  name: string
  system: string
  size: string
}

/**
 * Request body for POST /terminals/start-composed-session
 */
export interface StartComposedSessionData {
  distribution: string
  size: string
  features: Record<string, boolean>
  terms: string
  recording_enabled: number
  name?: string
  expiry?: number
  backend?: string
  organization_id?: string
  hostname?: string
  packages?: string[]
  persistence_mode?: 'ephemeral' | 'persistent'
}

/**
 * A published port from inside a running terminal session — see
 * POST/GET /terminals/:id/exposed-ports and DELETE .../exposed-ports/:id.
 * Opt-in backend feature: the request can fail with 403 (plan does not
 * allow port exposure) or 404 (operator has not configured the feature at
 * all — EXPOSE_DOMAIN/TRAEFIK_PROVIDER_SECRET unset).
 */
export interface ExposedPort {
  id: string
  port: number
  slug: string
  /** Public URL, already fully formed (scheme + slug + domain) */
  url: string
  created_at: string
  expires_at: string
}
