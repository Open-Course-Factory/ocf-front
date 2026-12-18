<!-- Membres (board 457, Members). -->
<template>
  <PageFrame>
    <section v-if="isOpen" class="labinux-panel">
      <OrganizationMembersManager :organization-id="organizationId" :can-manage="canManage" :is-owner="isOwner" :max-members="organization?.max_members || 100" />
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import PageFrame from '../Common/PageFrame.vue'
import OrganizationMembersManager from '../Organizations/OrganizationMembersManager.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'

const { organizationId, organization, canManage, isOwner, isOpen } = useOrganizationPage('members')
</script>
