<!--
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
-->

<script setup lang="ts">
import { ref } from 'vue'
import { useClassContext } from '../../composables/useClassContext'
import { useTranslations } from '../../composables/useTranslations'
import GroupMembersManager from '../Groups/GroupMembersManager.vue'
import ImportMembersDialog from '../Organizations/ImportMembersDialog.vue'

const {
  groupId,
  group,
  subgroups,
  canManageClass,
  canDeleteClass,
  isOwner,
  isOrgManager,
  isPlatformAdmin,
  applyMemberCountDelta
} = useClassContext()

const { t } = useTranslations({
  en: { classMembersPage: { import: 'Import a file' } },
  fr: { classMembersPage: { import: 'Importer un fichier' } },
})

const isImportOpen = ref(false)
// The list reads itself again after an import: a new key remounts it.
const rosterKey = ref(0)
</script>

<template>
  <GroupMembersManager
    v-if="group"
    :key="rosterKey"
    :group-id="groupId"
    :group="group"
    :can-edit-group="canManageClass"
    :can-name-owner="canDeleteClass"
    :is-owner="isOwner"
    :is-org-manager="isOrgManager"
    :is-platform-admin="isPlatformAdmin"
    :subgroups="subgroups"
    @member-count-changed="applyMemberCountDelta"
  >
    <!-- ocf-core takes an import from the organisation's managers only. -->
    <template v-if="isOrgManager || isPlatformAdmin" #toolbar-extra>
      <button type="button" class="labinux-btn" :disabled="!!group.archived_at" data-testid="class-import" @click="isImportOpen = true">
        {{ t('classMembersPage.import') }}
      </button>
    </template>
  </GroupMembersManager>
  <ImportMembersDialog
    v-if="group"
    :visible="isImportOpen"
    :organization-id="group.organization_id"
    :target-class="group"
    @imported="rosterKey++"
    @close="isImportOpen = false"
  />
</template>
