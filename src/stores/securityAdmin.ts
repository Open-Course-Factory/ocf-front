/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */

import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from 'axios'

// Types
export interface PolicyRule {
  resource: string
  resource_name?: string
  methods: string[]
}

export interface PolicySubject {
  subject: string
  subject_name?: string
  policies: PolicyRule[]
}

export interface PolicyOverview {
  role_policies: PolicySubject[]
  user_policies: PolicySubject[]
  total_policies: number
}

export interface EntityRoleEntry {
  entity_name: string
  role_methods: Record<string, string[]>
}

export interface EntityRoleMatrix {
  entities: EntityRoleEntry[]
}

export interface HealthFinding {
  severity: string
  category: string
  description: string
  details?: string
}

export interface HealthSummary {
  high_count: number
  medium_count: number
  low_count: number
  info_count: number
}

export interface PolicyHealthCheck {
  findings: HealthFinding[]
  summary: HealthSummary
}

export interface UserPermissionLookup {
  user_id: string
  permissions: { resource: string; resource_name?: string; methods: string[] }[]
  roles: string[]
  is_system_admin: boolean
  entity_memberships: Record<string, any[]>
  aggregated_features: string[]
  can_create_organization: boolean
  can_create_group: boolean
  has_any_subscription: boolean
}

export const useSecurityAdminStore = defineStore('securityAdmin', () => {
  // State
  const policyOverview = ref<PolicyOverview | null>(null)
  const userPermissions = ref<UserPermissionLookup | null>(null)
  const entityRoleMatrix = ref<EntityRoleMatrix | null>(null)
  const healthChecks = ref<PolicyHealthCheck | null>(null)
  const isLoading = ref(false)
  const error = ref('')

  // Actions
  async function fetchPolicyOverview() {
    isLoading.value = true
    error.value = ''
    try {
      const response = await axios.get('/admin/security/policies')
      policyOverview.value = response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || err.message
    } finally {
      isLoading.value = false
    }
  }

  async function fetchUserPermissions(userId: string) {
    isLoading.value = true
    error.value = ''
    try {
      const response = await axios.get('/admin/security/user-permissions', { params: { userId } })
      userPermissions.value = response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || err.message
    } finally {
      isLoading.value = false
    }
  }

  async function fetchEntityRoleMatrix() {
    isLoading.value = true
    error.value = ''
    try {
      const response = await axios.get('/admin/security/entity-roles')
      entityRoleMatrix.value = response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || err.message
    } finally {
      isLoading.value = false
    }
  }

  async function fetchHealthChecks() {
    isLoading.value = true
    error.value = ''
    try {
      const response = await axios.get('/admin/security/health-checks')
      healthChecks.value = response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || err.message
    } finally {
      isLoading.value = false
    }
  }

  return {
    policyOverview, userPermissions, entityRoleMatrix, healthChecks,
    isLoading, error,
    fetchPolicyOverview, fetchUserPermissions, fetchEntityRoleMatrix, fetchHealthChecks
  }
})
