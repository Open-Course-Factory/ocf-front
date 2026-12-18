<!-- Classes (board 457): today's class manager, until its redesign (next MR). -->
<template>
  <PageFrame>
    <section v-if="isOpen" class="labinux-panel">
      <OrganizationGroupsManager :organization-id="organizationId" :can-manage="canManage" :max-groups="organization?.max_groups || 20" />
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import PageFrame from '../Common/PageFrame.vue'
import OrganizationGroupsManager from '../Organizations/OrganizationGroupsManager.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'

const { organizationId, organization, canManage, isOpen } = useOrganizationPage('classes')
</script>
