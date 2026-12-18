<!-- Réglages (board 457, Settings): one section per subject, each saved on its
     own; deleting the organisation is the owner's alone. -->
<template>
  <PageFrame>
    <template v-if="isOpen && organization">
      <PageHeader :title="t('organizationSettings.title')" :intro="t('organizationSettings.intro')" />
      <OrganizationIdentitySettings :organization="organization" @updated="reload" />
      <OrganizationRetentionSettings :organization="organization" :is-owner="isOwner" :owner-name="ownerName" @updated="reload" />
      <OrganizationLabSettings :organization="organization" @updated="reload" />
      <OrganizationAiSettings :organization-id="organizationId" />
      <DeleteOrganizationPanel v-if="isOwner" :organization="organization" :show-admin-badge="showAdminBadge" @deleted="router.push('/organizations')" />
    </template>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import OrganizationIdentitySettings from '../Organizations/OrganizationIdentitySettings.vue'
import OrganizationRetentionSettings from '../Organizations/OrganizationRetentionSettings.vue'
import OrganizationLabSettings from '../Organizations/OrganizationLabSettings.vue'
import OrganizationAiSettings from '../Organizations/OrganizationAiSettings.vue'
import DeleteOrganizationPanel from '../Organizations/DeleteOrganizationPanel.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'
import { memberName, useOrganizationMembers } from '../../composables/useOrganizationMembers'
import { useTranslations } from '../../composables/useTranslations'

const { t } = useTranslations({
  en: { organizationSettings: { title: 'Settings', intro: 'Save each section on its own.' } },
  fr: { organizationSettings: { title: 'Réglages', intro: 'Enregistrez chaque section séparément.' } },
})

const router = useRouter()
const { organizationId, organization, isOwner, showAdminBadge, isOpen, reload } = useOrganizationPage('settings')
const { owner, load } = useOrganizationMembers(() => organizationId.value)
const ownerName = computed(() => (owner.value ? memberName(owner.value) : ''))

onMounted(load)
</script>
