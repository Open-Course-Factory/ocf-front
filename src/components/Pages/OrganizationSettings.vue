<!-- Réglages (board 457, Settings). -->
<template>
  <PageFrame>
    <section v-if="isOpen && organization" class="labinux-panel">
      <OrganizationSettingsTab
        :organization="organization"
        :organization-id="organizationId"
        :is-owner="isOwner"
        :can-delete="isOwner"
        @deleted="router.push('/organizations')"
        @converted="reload()"
        @updated="reload()"
      />
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import PageFrame from '../Common/PageFrame.vue'
import OrganizationSettingsTab from '../Organizations/OrganizationSettingsTab.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'

const router = useRouter()
const { organizationId, organization, isOwner, isOpen, reload } = useOrganizationPage('settings')
</script>
