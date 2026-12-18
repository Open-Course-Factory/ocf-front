<!-- Membres (board 457, Members): the current members, the former ones, and
     adding people one by one or from a file (managers only, decision 4). -->
<template>
  <PageFrame>
    <template v-if="isOpen">
      <PageHeader :title="t('organizationMembers.title')">
        <template v-if="canManage">
          <button type="button" class="labinux-btn" data-testid="members-import" @click="isImportOpen = true">
            {{ t('organizationMembers.import') }}<AdminBadge v-if="showAdminBadge" icon-only />
          </button>
          <button type="button" class="labinux-btn is-primary" data-testid="members-add" @click="isAddOpen = true">
            {{ t('organizationMembers.add') }}<AdminBadge v-if="showAdminBadge" icon-only />
          </button>
        </template>
        <template #intro>
          {{ t('organizationMembers.count', { n: current.length, max: organization?.max_members ?? 0 }, current.length) }}
          <router-link :to="{ name: 'Help_account_roles-and-permissions' }">{{ t('organizationMembers.roles') }}</router-link>
        </template>
      </PageHeader>

      <p v-if="loadFailed" class="labinux-notice is-danger" role="alert">{{ t('organizationMembers.loadError') }}</p>

      <OrganizationMembersTable :members="current" :actor="actor" :organization-name="organization ? organizationName(organization) : ''" :classes-of="classesOf" @changed="load" />

      <FormerMembersPanel v-if="canManage && former.length" :organization-id="organizationId" :members="former" :actor="actor" :classes-of="classesOf" @changed="load" />

      <AddMemberDialog :visible="isAddOpen" :organization-id="organizationId" :actor="actor" @close="isAddOpen = false" @added="isAddOpen = false; load()" />
      <ImportMembersDialog :visible="isImportOpen" :organization-id="organizationId" :classes="openClasses" @close="isImportOpen = false" @imported="load" />
    </template>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import OrganizationMembersTable from '../Organizations/OrganizationMembersTable.vue'
import FormerMembersPanel from '../Organizations/FormerMembersPanel.vue'
import AddMemberDialog from '../Organizations/AddMemberDialog.vue'
import ImportMembersDialog from '../Organizations/ImportMembersDialog.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'
import { useOrganizationMembers } from '../../composables/useOrganizationMembers'
import { useTranslations } from '../../composables/useTranslations'
import { organizationName } from '../../utils/organizationName'

const { t } = useTranslations({
  en: {
    organizationMembers: {
      title: 'Members',
      count: '{n} member, {max} at most. | {n} members, {max} at most.',
      roles: 'What each role can do',
      import: 'Import a file',
      add: 'Add a member',
      loadError: 'Labinux could not load the members.'
    }
  },
  fr: {
    organizationMembers: {
      title: 'Membres',
      count: '{n} membre, {max} au maximum. | {n} membres, {max} au maximum.',
      roles: 'Ce que chaque rôle peut faire',
      import: 'Importer un fichier',
      add: 'Ajouter un membre',
      loadError: "Labinux n'a pas pu charger les membres."
    }
  }
})

const route = useRoute()
const { organizationId, organization, role, canManage, isOwner, showAdminBadge, isOpen } = useOrganizationPage('members')
const { current, former, classes, classesOf, loadFailed, load } = useOrganizationMembers(() => organizationId.value)

const actor = computed(() => ({ canManage: canManage.value, isOwner: isOwner.value, role: role.value }))
const openClasses = computed(() => classes.value.filter(c => !c.archived_at))
const isAddOpen = ref(false)
// The old import page redirects here with ?import=1.
const isImportOpen = ref(!!route.query.import)

onMounted(load)
</script>
