<!-- Labs (board 457): today's lab list of the organisation, until its redesign (next MR). -->
<template>
  <PageFrame>
    <section v-if="isOpen" class="labinux-panel">
      <OrganizationScenariosTab :organization-id="organizationId" />
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import PageFrame from '../Common/PageFrame.vue'
import OrganizationScenariosTab from '../Organizations/OrganizationScenariosTab.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'

const { organizationId, isOpen } = useOrganizationPage('labs')
</script>
