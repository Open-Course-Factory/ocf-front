<!-- Preuves de formation (board 457): today's training records, until their redesign (next MR). -->
<template>
  <PageFrame>
    <section v-if="isOpen" class="labinux-panel">
      <OrganizationQualiopiTab :organization-id="organizationId" />
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import PageFrame from '../Common/PageFrame.vue'
import OrganizationQualiopiTab from '../Organizations/OrganizationQualiopiTab.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'

const { organizationId, isOpen } = useOrganizationPage('proofs')
</script>
