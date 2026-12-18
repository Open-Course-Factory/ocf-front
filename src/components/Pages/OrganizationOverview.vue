<!-- Vue d'ensemble (board 457, Overview). -->
<template>
  <PageFrame>
    <section v-if="isOpen && organization" class="labinux-panel">
      <OrganizationOverviewTab :organization="organization" />
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import PageFrame from '../Common/PageFrame.vue'
import OrganizationOverviewTab from '../Organizations/OrganizationOverviewTab.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'

const { organization, isOpen } = useOrganizationPage('overview')
</script>
