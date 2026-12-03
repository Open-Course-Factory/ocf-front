<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.

 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.

 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */
-->

<template>
  <HelpArticle
    :title="t('help.account.rolesAndPermissions.title')"
    :intro="t('help.account.rolesAndPermissions.intro')"
  >
    <section class="help-section">
      <h2>{{ t('help.account.rolesAndPermissions.overviewTitle') }}</h2>
      <p>{{ t('help.account.rolesAndPermissions.overviewDescription') }}</p>

      <div v-for="level in levels" :key="level.key" class="step-card">
        <div class="step-number"><component :is="level.icon" :size="20" aria-hidden="true" /></div>
        <div class="step-content">
          <h4>{{ t(`help.account.rolesAndPermissions.${level.key}Level`) }}</h4>
          <p>{{ t(`help.account.rolesAndPermissions.${level.key}LevelDesc`) }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.rolesAndPermissions.orgRolesTitle') }}</h2>
      <p>{{ t('help.account.rolesAndPermissions.orgRolesDescription') }}</p>

      <div class="ocf-help-table">
        <table class="ocf-data-table">
          <thead>
            <tr>
              <th>{{ t('help.account.rolesAndPermissions.permission') }}</th>
              <th v-for="role in orgRoles" :key="role.key">
                {{ t(`help.account.rolesAndPermissions.${role.key}`) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in orgMatrix" :key="row.key">
              <td>{{ t(`help.account.rolesAndPermissions.${row.key}`) }}</td>
              <td
                v-for="(mark, index) in row.marks"
                :key="index"
                :class="`ocf-help-mark-${mark}`"
                :title="mark === 'partial' ? t('help.account.rolesAndPermissions.cannotPromoteToOwner') : undefined"
              >
                <component :is="markIcons[mark]" :size="18" :aria-label="t(`help.account.rolesAndPermissions.${legendKeys[mark]}`)" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="ocf-help-legend">
        <span v-for="(icon, mark) in markIcons" :key="mark">
          <component :is="icon" :size="16" aria-hidden="true" :class="`ocf-help-mark-${mark}`" />
          {{ t(`help.account.rolesAndPermissions.${legendKeys[mark]}`) }}
        </span>
      </div>
      <p>{{ t('help.account.rolesAndPermissions.cannotPromoteToOwner') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.rolesAndPermissions.groupRolesTitle') }}</h2>
      <p>{{ t('help.account.rolesAndPermissions.groupRolesDescription') }}</p>

      <div class="ocf-help-table">
        <table class="ocf-data-table">
          <thead>
            <tr>
              <th>{{ t('help.account.rolesAndPermissions.permission') }}</th>
              <th v-for="role in groupRoles" :key="role.key">
                {{ t(`help.account.rolesAndPermissions.group${role.label}`) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in groupMatrix" :key="row.key">
              <td>{{ t(`help.account.rolesAndPermissions.${row.key}`) }}</td>
              <td
                v-for="(mark, index) in row.marks"
                :key="index"
                :class="`ocf-help-mark-${mark}`"
                :title="mark === 'partial' ? t('help.account.rolesAndPermissions.groupCannotPromoteToOwner') : undefined"
              >
                <component :is="markIcons[mark]" :size="18" :aria-label="t(`help.account.rolesAndPermissions.${legendKeys[mark]}`)" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>{{ t('help.account.rolesAndPermissions.groupCannotPromoteToOwner') }}</p>
      <p>{{ t('help.account.rolesAndPermissions.orgManagersDeleteAnyClass') }}</p>

      <div class="help-section info">
        <h3>{{ t('help.account.rolesAndPermissions.noTeacherInClassTitle') }}</h3>
        <p>{{ t('help.account.rolesAndPermissions.noTeacherInClassDesc') }}</p>
        <p>{{ t('help.account.rolesAndPermissions.orgManagersManageAllClasses') }}</p>
      </div>
    </section>

    <section class="help-section warning">
      <h2>{{ t('help.account.rolesAndPermissions.platformAdminTitle') }}</h2>
      <p><strong>{{ t('help.account.rolesAndPermissions.platformAdminNoticeTitle') }}</strong></p>
      <p>{{ t('help.account.rolesAndPermissions.platformAdminNoticeDesc') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('help.account.rolesAndPermissions.scenariosTitle') }}</h2>
      <div v-for="n in 4" :key="n" class="step-card">
        <div class="step-number">?</div>
        <div class="step-content">
          <h4>{{ t(`help.account.rolesAndPermissions.scenario${n}Question`) }}</h4>
          <p>{{ t(`help.account.rolesAndPermissions.scenario${n}Answer`) }}</p>
        </div>
      </div>
    </section>

    <section class="help-section info">
      <h2>{{ t('help.account.rolesAndPermissions.reference.title') }}</h2>
      <p>{{ t('help.account.rolesAndPermissions.reference.description') }}</p>
      <router-link :to="`${helpRoot}/account/permissions-reference`" class="btn btn-outline">
        <Lock :size="16" aria-hidden="true" />
        {{ t('help.account.rolesAndPermissions.reference.button') }}
      </router-link>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { Building2, Check, Globe, Lock, Minus, Presentation, X } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { helpRoot } = useHelpAudience()

const levels = [
  { key: 'platform', icon: Globe },
  { key: 'organization', icon: Building2 },
  { key: 'group', icon: Presentation }
]

// Organization hierarchy: member < teacher < manager < owner (ocf-core auth/access).
const orgRoles = [{ key: 'owner' }, { key: 'manager' }, { key: 'teacher' }, { key: 'member' }]

type Mark = 'check' | 'partial' | 'cross'
const y: Mark = 'check'
const p: Mark = 'partial'
const n: Mark = 'cross'

// Column order follows orgRoles: owner, manager, teacher, member.
const orgMatrix: { key: string; marks: Mark[] }[] = [
  { key: 'viewOrganization', marks: [y, y, y, y] },
  { key: 'useOrgPlan', marks: [y, y, y, y] },
  { key: 'createClasses', marks: [y, y, y, n] },
  { key: 'authorScenarios', marks: [y, y, y, n] },
  { key: 'manageAllClasses', marks: [y, y, n, n] },
  { key: 'inviteMembers', marks: [y, y, n, n] },
  { key: 'removeMembers', marks: [y, y, n, n] },
  { key: 'changeRoles', marks: [y, p, n, n] },
  { key: 'promoteToOwner', marks: [y, n, n, n] },
  { key: 'manageBilling', marks: [y, y, n, n] },
  { key: 'editOrgSettings', marks: [y, y, n, n] },
  { key: 'deleteOrganization', marks: [y, n, n, n] },
  { key: 'transferOwnership', marks: [y, n, n, n] }
]

const markIcons: Record<Mark, Component> = { check: Check, partial: Minus, cross: X }
const legendKeys: Record<Mark, string> = { check: 'allowed', partial: 'partial', cross: 'denied' }

const groupRoles = [
  { key: 'owner', label: 'Owner' },
  { key: 'manager', label: 'Manager' },
  { key: 'member', label: 'Member' }
]

// Column order follows groupRoles: owner, manager, member. Owner and manager
// share one authority in ocf-core (GroupService.CanUserManageGroup); only the
// role cap and deleting the class separate them (decided 2026-10-08).
const groupMatrix: { key: string; marks: Mark[] }[] = [
  { key: 'groupViewClass', marks: [y, y, y] },
  { key: 'groupLaunchScenarios', marks: [y, y, y] },
  { key: 'groupAssignScenarios', marks: [y, y, n] },
  { key: 'groupFollowLearners', marks: [y, y, n] },
  { key: 'groupManageMembers', marks: [y, y, n] },
  { key: 'groupChangeRoles', marks: [y, p, n] },
  { key: 'groupRenameArchiveClass', marks: [y, y, n] },
  { key: 'groupDeleteClass', marks: [y, n, n] }
]
</script>
