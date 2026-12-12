/**
 * Organization type definitions
 */

import type { BaseEntity, MemberRole } from './base'
import type { SubscriptionPlan } from './subscription'
import type { GroupSummary } from './group'
import type { User } from './user'
import type { UsageLimits } from './admin'

/**
 * Organization entity
 */
export interface Organization extends BaseEntity {
  name: string
  display_name: string
  description?: string
  owner_user_id: string
  subscription_plan_id?: string
  organization_type: 'personal' | 'team' // Type of organization
  is_personal?: boolean // Deprecated: use organization_type instead
  max_groups: number
  max_members: number
  is_active: boolean
  incus_ui_enabled?: boolean
  /** Keeps the learners' labs on the servers: a lab in the browser is refused (ocf-core Organization.RequireServerRuns). */
  require_server_runs?: boolean
  metadata?: Record<string, any>
  allowed_backends?: string[] | null
  default_backend?: string
  /**
   * Days between a member's offboarding and their erasure. Null means the
   * platform default; only the owner may change it (ocf-core#492).
   */
  retention_days?: number | null
  /**
   * GB of extra disks the organization's labs may hold at once. Absent means
   * the platform default; only platform administrators set it.
   */
  extra_disk_quota_gb?: number | null
  /** Printed on participation reports. */
  siret?: string
  training_declaration_number?: string

  // Counts (if preloaded)
  group_count?: number
  member_count: number // Number of members in organization

  // Related data (if preloaded with ?includes=members,groups)
  members?: OrganizationMember[]
  groups?: GroupSummary[]
}

/**
 * Organization Membership entity (Phase 3 - business roles)
 */
export interface OrganizationMembership extends BaseEntity {
  organization_id: string
  user_id: string
  role: MemberRole
  invited_by?: string
  joined_at: string
  is_active: boolean
  /** Set once the member is offboarded; the member is then inactive. */
  left_at?: string | null
  /** When the platform erases the offboarded member's account. */
  scheduled_erasure_at?: string | null
  /** Why erasure cannot happen yet; empty when the member is erasable. */
  erasure_blocked_reason?: string
}

/**
 * Organization Member entity (with user details)
 */
export interface OrganizationMember extends OrganizationMembership {
  user?: User // Populated when ?includes=user
  organization?: Organization // Populated when ?includes=organization
}

/**
 * Organization Group entity (bulk import feature)
 */
export interface OrganizationGroup extends BaseEntity {
  organization_id: string
  name: string
  display_name: string
  description?: string
  parent_group_id?: string
  parent_group?: OrganizationGroup
  max_members?: number
  member_count: number
  /** Active members, present when loaded with ?includes=Members. */
  members?: { user_id: string; role: string }[]
  expires_at?: string
  external_id?: string
  /** Set when archived — the one flag to read; is_active is derived from it. */
  archived_at?: string | null
  is_active: boolean
  metadata?: Record<string, any>
}

/**
 * Organization Subscription entity (Phase 2)
 */
export interface OrganizationSubscription extends BaseEntity {
  organization_id: string
  subscription_plan_id: string
  subscription_plan?: SubscriptionPlan
  stripe_subscription_id: string | null
  stripe_customer_id: string
  status: 'active' | 'trialing' | 'past_due' | 'canceled' | 'pending_payment'
  current_period_start: string
  current_period_end: string
  cancel_at_period_end: boolean
}

/**
 * Organization Features (includes subscription + usage limits)
 */
export interface OrganizationFeatures {
  organization_id: string
  organization_name: string
  subscription_plan?: SubscriptionPlan
  has_active_subscription: boolean
  features: string[]
  usage_limits: UsageLimits
}

// Organization API request types (moved from api.ts)

/**
 * Create Organization Request
 */
export interface CreateOrganizationRequest {
  name: string
  display_name: string
  description?: string
  max_groups?: number
  max_members?: number
}

/**
 * Update Organization Request
 */
export interface UpdateOrganizationRequest {
  // The slug is editable after creation: ocf-core's EditOrganizationInput has
  // always accepted it, and `organizations.name` is indexed, not unique, so a
  // rename cannot collide. Omitting it here is what made the field read-only.
  name?: string
  display_name?: string
  description?: string
  max_groups?: number
  max_members?: number
  metadata?: Record<string, any>
  /** Owner-only on the backend; null restores the platform default. */
  retention_days?: number | null
  siret?: string
  training_declaration_number?: string
}

/**
 * Convert Organization to Team Request
 */
export interface ConvertOrganizationToTeamRequest {
  name?: string // Optional new name for the team
}

/**
 * Subscribe Organization Request
 */
export interface SubscribeOrganizationRequest {
  subscription_plan_id: string
  payment_method_id?: string
}

/**
 * Cancel Organization Subscription Request
 */
export interface CancelOrganizationSubscriptionRequest {
  cancel_at_period_end?: boolean
}
