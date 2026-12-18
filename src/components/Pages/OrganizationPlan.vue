<!-- Plan et usage (board 457, Plan). -->
<template>
  <PageFrame>
    <section v-if="isOpen" class="labinux-panel">
      <OrganizationSubscriptionManager :organization-id="organizationId" :can-manage="canManage" />
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import PageFrame from '../Common/PageFrame.vue'
import OrganizationSubscriptionManager from '../Organizations/OrganizationSubscriptionManager.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'

const { organizationId, canManage, isOpen } = useOrganizationPage('plan')
</script>
